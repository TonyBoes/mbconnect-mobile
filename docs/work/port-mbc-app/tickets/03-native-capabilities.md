# 03: Native capabilities on Expo SDK 58
Type: research
Status: in-progress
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
