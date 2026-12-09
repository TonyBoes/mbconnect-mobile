# Research 12: what an updating user keeps or loses (26.2.0 Capacitor to 27.0.0 Expo)
Date: 2026-12-09. Read-only research. "Fact" = cited from the snapshot (`S:` = `/var/home/tony/sbx-refs/mbc-app-935e971`),
the plugin source, or Expo docs. "Inference" = my reasoning, not verified on a device.

## 1. On-device state in 26.2.0

| State | Where / key | Cite | If gone |
|---|---|---|---|
| Passport state, one JSON blob: `uid`, attendee (name, email, church), available hunts, per-hunt progress (visits, shareConsent, start/complete), unsent outbox | Capacitor Preferences key `passport.state.v1` | S:src/app/services/passport.service.ts:14,599,613; S:src/app/models/passport.model.ts:80-92; S:src/app/services/passport-store.ts:14-18 | Worst of the set. Lost mid-hunt: booth visits and any unsent run/scan writes vanish; attendee must restart. Outside a hunt: nothing of value. |
| Read-alert ids (cap 500) | Preferences key `alerts.seen` | S:src/app/services/data.service.ts:33,336,357 | Every alert shows unread once (badge). Trivial. |
| Last-synced time per collection | Preferences keys `sync.lastSyncedAt.<collection>` | S:data.service.ts:361,435 | Re-fetch once. Trivial. |
| Firebase anonymous Auth session (uid + refresh token) | Firebase `indexedDBLocalPersistence` inside the WebView on native | S:src/main.ts:28-33 | New anonymous uid on first write. Matters only with passport/baptism data (below). |
| Firestore offline cache | Firestore `persistentLocalCache` (IndexedDB, WebView) | S:src/main.ts:35-41 | Re-download; needs signal once. Low. |
| Downloaded PDFs | Capacitor Filesystem, `Directory.Cache`, `<hash>/<name>.pdf` and `bundled/<hash>/` | S:src/app/services/pdf.service.ts:132-176,207-213 | Re-download on next open. The OS may purge a cache dir anyway. Trivial. |
| Bundled data (events, schedule, speakers, maps, media, sponsors, init flags) | Inside the app binary | S:src/app/data/init-flags.ts:1-12 | Ships with 27.0.0; nothing to migrate. |

- Fact: these are the only two Preferences wrappers (grep of `src` for `Preferences.`, `localStorage`, `sessionStorage`: only
  sync-store.ts and passport-store.ts hit). `Preferences.configure` is never called, so the default group applies.
- Fact: baptisms keep no local state; they use `auth.currentUser` and sign in anonymously on demand (S:baptism.service.ts:101-102).
- Inference: the real cost is the identity pair. State carries `uid` (passport.service.ts:267-270) and the run id is
  `${huntId}_${uid}`; the rules require `request.auth.uid == data.uid` (research/02-data-contract.md:67-69,167-178). If
  Preferences were imported but the auth session were not, the old uid would not match the new one: queued writes would be
  rejected `permission-denied` and silently dropped (the 02 note observes this at PS:21,443-446).

## 2. Where Capacitor Preferences stores data (plugin source, not guessed)
Snapshot has no `node_modules`. Lockfile: `@capacitor/preferences` 8.0.1 (S:package-lock.json:1823-1824; package.json:41).
I fetched the 8.0.1 tarball from `registry.npmjs.org` (allowed) and read it (scratch copy, not in the repo):
- Fact, iOS: `ios/Sources/PreferencesPlugin/Preferences.swift:10,18-29,61-63`: `UserDefaults.standard`, key = `"CapacitorStorage." + key`
  (default group "CapacitorStorage"). So `passport.state.v1` is `CapacitorStorage.passport.state.v1`. Value is a String.
- Fact, Android: `android/.../Preferences.java:17` and `PreferencesConfiguration.java:9`: `getSharedPreferences("CapacitorStorage", MODE_PRIVATE)`,
  key stored unprefixed, `putString`. File: `shared_prefs/CapacitorStorage.xml`.
- Fact: Filesystem 8.1.2 (S:package-lock.json:1775-1776) is used with `Directory.Cache` only (pdf.service.ts).
- Not verified: Filesystem's native path for `Directory.Cache` (iOS Library/Caches, Android cacheDir is the documented behaviour; I did not read that plugin).

## 3. Can the Expo app read it?
- Fact: the OS keeps UserDefaults and SharedPreferences across an update with the same bundle id / package and signing key
  (platform behaviour, not tested here). Play App Signing is in use (research/04-current-release.md:95), so the signing key stays.
  Inference: the data is therefore still on the device when 27.0.0 starts, and only needs reading.
- Fact (checked in the latest tarballs from the npm registry): no Expo package I scanned reads arbitrary UserDefaults or SharedPreferences.
  `expo-sqlite` 58.0.18, `expo-file-system` 58.0.17, `expo-application` have no such code; `expo-secure-store` 58.0.4 only reads
  its own prefs file on Android (SecureStoreModule.kt:91,361) and the Keychain on iOS (docs.expo.dev/versions/latest/sdk/securestore/).
  Expo Go cannot load custom native code either.
- (a) Local Expo module: a ~20-line Swift function (`UserDefaults.standard.string(forKey:"CapacitorStorage.passport.state.v1")`)
  and Kotlin function (`getSharedPreferences("CapacitorStorage", 0).getString(...)`). Works only in a development or release
  build, not Expo Go, so it cannot be exercised in the agent's device-free tests beyond a mocked wrapper. Inference: feasible and
  small, but it is new native code; the stack rule says ask first. A third-party package for this would be a new dependency: ask.
- (b) No existing SDK package. Closest, `@react-native-async-storage/async-storage`, uses its own storage, not UserDefaults (inference from its design; not checked).
- WebView IndexedDB (Firebase Auth): inference, not proven by test. Reading it from RN has no public API. The data sits in the
  WebView store inside the app sandbox (WebKit data directory on iOS, `app_webview/.../IndexedDB` on Android; paths from my
  memory of the platforms, not verified), in WebKit's/Chromium's private storage format. Even with the refresh token, the Firebase
  JS SDK has no supported call to adopt another SDK's persisted session. Treat as unreachable; do not build on it.
- (c) Accept the loss: cost is as in section 1. Passport is meeting-only (tickets/07-first-release-scope.md, per map.md), and the
  2026 meeting window was 2026-10-26/27 (S:init-flags.ts:10-11), so a release outside a meeting loses nothing of value.
  Inference: if 27.0.0 ships mid-hunt, option (a) saves visits but cannot save the uid (above).

## 4. Data side: old and new clients together
- Fact: both clients use the same Firebase project and collections; rules are per-collection and per-uid, not per-client-version
  (S:firestore.rules:30-48; research/02-data-contract.md:61-69,167-178). `flags/current` is public read (S:firestore.rules:33).
  Inference: so 26.x and 27.0.0 coexist as long as 27.0.0 writes exactly the frozen shapes (`runs`, `scans`, `baptism*`). The dashboard owns shapes (stop gate).
- Fact, update gate: S:src/app/pages/tabs/tabs.page.ts:44-52 shows a dismissible "Update Available" alert when
  `parseFloat(flags.versionIOS|versionAndroid) > parseFloat(initFlags.version*)`; `initFlags` is compiled in
  (S:init-flags.ts:7-8 = `'262000'`), link from `flags.linkIOS/linkAndroid` (`https://mobaptist.org/app`). Intended 27.0.0 value is `270000`
  (research/04-current-release.md:49-54,210-211; MBR:316-324). Live Firestore values: unknown (not in the snapshot).
- Must do in 27.0.0: compile in `initFlags.versionIOS/Android = '270000'` and keep the same comparison (so it does not nag itself);
  keep reading `flags/current` unchanged and keep the update prompt dismissible (review risk, research/04).
- Must not do: raise `flags/current.versionIOS/Android` to `270000` before 27.0.0 is live on that store; every 26.x user would be
  told to update to something not yet downloadable (inference from the comparison above). The owner or dashboard sets it, after approval.
- Inference: the flag is advisory only; nothing forces 26.x off the data side. Retiring 26.x means no data change, only the prompt, plus rules changes the dashboard owns.

## 5. Proposed takeover sequence (each step ends with a check)
1. Owner decides the owner questions below. Check: answers in the ticket.
2. Build 27.0.0 with ids/signing preserved (iOS `org.mobaptist.2017mbc`, Android `org.mobaptist.mbc`; versionCode > 12, iOS version > 26.2.0)
   and `initFlags` 270000. Check: TestFlight / Play internal track install-over-26.x on a real device keeps the same app, no second icon.
3. Upgrade test on both OSes: install 26.2.0, start a hunt and open a PDF, then install 27.0.0 over it. Check: the recorded outcomes
   match the chosen option (a or c) and the 27.0.0 app signs in anonymously and writes a run that the rules accept (emulator and a test project first).
4. Ship the stores (owner; stop gate). Check: both listings show 27.0.0; the release uses the same listing.
5. Only then bump `flags/current.versionIOS/Android` to `270000` (dashboard/owner). Check: a 26.2.0 device shows the prompt, a 27.0.0 device does not.
6. Observe adoption and write errors for a period; retire 26.x (stop pointing at it, no more builds) when the owner is satisfied. Check: no `permission-denied` spikes.

## Owner decisions needed
1. Migrate Preferences (local Expo module, native code, needs a dev build) or accept the loss? Recommendation: accept the loss if 27.0.0 ships outside the meeting window; otherwise a one-off module is justified.
2. If migrating: import the passport blob without the old uid and outbox (re-key on first sign-in), or skip passport entirely? Importing re-keyed runs creates a second run document for the same person (dashboard impact; ask).
3. Ship timing relative to the next meeting, and the date for step 5.
4. Which of 26.0.1 to 26.2.0 are live (research/04-current-release.md:228), so the upgrade test starts from the real versions.
5. Anonymous uid loss is accepted for baptisms (no local record)? Inference: baptism submitter cooldown is keyed by uid, so a new uid may bypass a cooldown (check with the dashboard).

## Blocked hosts
None blocked. Used `registry.npmjs.org` and `docs.expo.dev` (both allowed).
