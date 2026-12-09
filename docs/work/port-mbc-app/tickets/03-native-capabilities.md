# 03: Native capabilities on Expo SDK 58
Type: research
Status: done
Blocked by: none
Spec: ../map.md
## What to build
For each native capability mbc-app uses, and for the Firebase client, how is it done on Expo SDK 58? Does it work in
store Expo Go, or does it need a development build? Is it part of Expo's own SDK (inside the approved stack) or a third
party package (needs the owner's approval)? Capabilities:
- QR scanning
- PDF download and open
- video/audio streaming, including background audio
- haptics
- external links and in-app browser
- network status
- local key-value storage
- splash and status bar
- keyboard
- image carousel
- the Firebase client: the JS SDK vs a native SDK; Firestore offline persistence; anonymous-auth persistence across launches; connecting to the emulators from a device
Primary sources only: Expo docs (docs.expo.dev) and package metadata from the npm registry.
## Acceptance criteria
- [ ] `../research/03-native-capabilities.md` has a table: capability | Expo SDK 58 module or package | Expo Go yes/no | in approved stack yes/no | source URL
- [ ] The Firebase section states plainly what offline persistence and auth persistence each option gives, with sources
- [ ] Any capability that forces a development build is flagged at the top
## Test seam
The cited note; the coordinator spot-checks three sources.
## Notes
- 2026-12-08 done: `../research/03-native-capabilities.md`. Spot-checked against docs.expo.dev: `expo-sqlite/kv-store` is a documented drop-in for AsyncStorage; Expo's Firebase guide says the JS SDK works in Expo Go and React Native Firebase doesn't; `expo-camera` scans barcodes and is included in Expo Go.
- **Blocked hosts, reported, not worked around:** `expo.fyi` (Expo's Firebase auth-persistence guide links there), `rnfirebase.io`, `firebase.google.com`.
- Everything mbc-app does natively has an `expo-*` or React Native core route that runs in store Expo Go. Exceptions:
  - background audio and the real splash screen can only be verified in a development build
  - React Native Firebase forces a development build
- Outside the approved stack (owner approval needed):
  - QR generation (e.g. `qrcode`)
  - the Firebase client itself (`firebase` JS SDK or `@react-native-firebase/*`)
  - possibly a carousel or keyboard helper, though core React Native likely suffices
- Gap: opening a downloaded PDF has no Expo equivalent of Capawesome's file opener; `expo-sharing` is the nearest, so it needs a prototype.
- Firebase JS SDK on Hermes: no IndexedDB, so no Firestore disk cache. The app would need its own cache. Read from SDK source, not run. Anonymous auth persists across restarts only with `getReactNativePersistence` plus a key-value store; whether `expo-sqlite/kv-store` serves as that store is unverified.
- Unverified: whether plain-HTTP emulator traffic to `100.83.0.115` works from Expo Go on iOS and Android.
