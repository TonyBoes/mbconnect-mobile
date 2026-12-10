# Releasing (notes for the owner)

Distribution is the owner's: builds, store submissions and timing happen on his Mac. These are the code-side facts.

- Version lives in `app.json` (`expo.version`); the update-gate code is derived from it (27.0.0 → 270000).
- iOS `buildNumber` and Android `versionCode` are in `app.json`; raise them for every store upload.
- Production Firebase settings come from `EXPO_PUBLIC_FIREBASE_*` variables at build time (see `src/data/firebaseConfig.ts`).
  Without them the app shows "can't connect" instead of crashing.
- Before a build: full verify (`pnpm typecheck && pnpm lint && pnpm test`) and the emulator suites (see `docs/agents/project.md`).

## Rollback
Stores can't roll an app back. Two levers:
1. Keep `flags/current` below the new version's code (270000) until the new version is fine in both stores, so people on
   26.x aren't pushed to update.
2. If the new version is bad, fix forward with 27.0.x; the store's phased release (iOS) or staged rollout (Android) can
   be paused meanwhile.

## What to check after a release
- The app opens and loads News, Alerts and the meeting Home.
- A Passport scan and an MB Baptisms submission reach Firestore (dashboard).
- No surge of errors reported by users; there's no crash reporter yet (open question).
