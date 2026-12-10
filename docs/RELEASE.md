# Releasing (notes for the owner)

Distribution is the owner's: builds, store submissions and timing happen on his Mac. These are the code-side facts.

- The app's name is now **mbConnect** (was "MBC Connect"); check the store listings say the same.
- Version lives in `app.json` (`expo.version`); the update-gate code is derived from it (27.0.0 → 270000).
- iOS `buildNumber` and Android `versionCode` are in `app.json`; raise them for every store upload.
- Production Firebase settings come from `EXPO_PUBLIC_FIREBASE_*` variables at build time (see `src/data/firebaseConfig.ts`).
  Without them the app shows "can't connect" instead of crashing.
- Before a build: full verify (`pnpm typecheck && pnpm lint && pnpm test`) and the emulator suites (see `docs/agents/project.md`).

## What must be live first (deploy order)
27.0.0 shows the new prize code (MBCP2: booth list and church). The Prize Desk must be able to take it before any
attendee has 27.0.0:
1. The dashboard's Firestore rules, at least the version whose phone-facing part has md5
   `7daf86d8e4a0910f618af96b636b27da` (`sed -n '/match \/workers/,$p' firestore.rules | md5sum`). Older rules refuse
   the desk's prize record for a 27.x attendee.
2. The dashboard's Prize Desk accepting both MBCP2 (27.x) and MBCP1 (26.x).
3. Then the 27.0.0 store uploads.

## Rollback
Stores can't roll an app back. Two levers:
1. Keep `flags/current` below the new version's code (270000) until the new version is fine in both stores, so people on
   26.x aren't pushed to update.
2. If the new version is bad, fix forward with 27.0.x; the store's phased release (iOS) or staged rollout (Android) can
   be paused meanwhile.

Both versions will be in use at once, and installed 27.x phones can't be recalled:
- 26.x phones finish a hunt only at every booth and show MBCP1.
- 27.x phones can finish early by claiming a tier, so a finished run may have fewer than all booths and a lower tier.
  That data stays valid under the current rules whatever happens to the app.
- So the Prize Desk must keep accepting both codes, and the `redemptions` rules must not be reverted, while any 27.x
  phone is in use.

## What to check after a release
- The app opens and loads News, Alerts and the meeting Home.
- A Passport scan and an MB Baptisms submission reach Firestore (dashboard).
- The prize flow, by hand, at the dashboard's Prize Desk:
  - finish a hunt at every booth, and on a hunt with tiers claim a lower tier early;
  - scan each 27.x code at the desk and record the prize;
  - the phone's completion page then shows "Prize collected";
  - scanning a booth after finishing says the hunt is finished;
  - an MBCP1 code from a 26.x phone still records at the same desk.
- There is no crash reporter (decided for 27.0.0, Q24). Uploads from a phone go out strictly in order. A write that
  keeps failing for connection reasons (the server refusing one drops it) therefore holds back everything behind it on that phone until it goes through. That would show
  only as missing scans or runs in the dashboard. Watch for that at the meeting.
