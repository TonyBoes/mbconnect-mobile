# 03: Firebase client, emulator seed, flags and app mode
Status: done
Blocked by: 01
Spec: ../spec.md
## What to build
The app connects to the Firestore emulator (project `demo-mbc`) in development, listens to `flags/current`, caches it in the app's content cache (expo-sqlite kv-store) and decides meeting vs year-round mode exactly as mbc-app (Saturday on/before `meetingStart` through Thursday on/after `meetingEnd`, Chicago dates inclusive; `appMode` override; bundled fallback flags), at launch and on resume. Home shows which mode it is in (placeholder). Rules and indexes are copied verbatim from the snapshot for the emulator; a seed script writes flags, alerts, menu buttons, news categories, news and calendar (content from the snapshot's content-seed) through the emulator REST API with no admin SDK.
## Acceptance criteria
- [x] Unit tests cover the mode rule: the 2026 window Sat 24 Oct to Thu 29 Oct inclusive, the override values, missing or invalid dates = year-round
- [x] With the emulators running and seeded, the web build's Home shows the mode from the seeded flags; changing `appMode` in the emulator and resuming (or reloading) changes it
- [x] With the emulator stopped, a reload shows the cached mode (cold offline start from the cache)
- [x] Seed script is idempotent (fixed ids) and refuses to run unless the emulator host is set
- [x] `firebase` is the only new runtime package
## Test seam
Jest unit tests for the mode rule and the cache; an emulator-backed check for the flags read; web screenshots.
## Notes
- c18af08. Verified by coordinator: typecheck, lint, 86 tests; rules and indexes identical to the snapshot. firebase 13.4.0, expo-sqlite 58.0.18. Cache: kv-store on native, localStorage fallback on web (expo-sqlite web needs COOP/COEP headers; hosting undecided). Emulator host from expo-constants hostUri on native. Native unverified on device. Follow-up: Firestore console.error when offline shows a red dev toast (consider setLogLevel).
