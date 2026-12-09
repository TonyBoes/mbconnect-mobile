# 08: Firebase access and offline
Type: decision
Status: blocked
Blocked by: 02, 03
Spec: ../map.md
## What to build
How the app reaches Firestore and Auth, and what it does offline. Questions:
- Which Firebase client: the JS SDK, or a native SDK (which needs a development build)?
- How the app's offline behaviour today is matched: cached content, bundled fallback data, the passport outbox, baptism transactions that never queue.
- Where cache and outbox state live.
- How the app is pointed at the emulators in development, and at the real backend later.
Each option is checked against the dependency rule and the Expo Go question.
## Acceptance criteria
- [ ] Owner's choice recorded with the trade-offs it accepts
- [ ] Any new dependency it implies has the owner's explicit approval recorded
## Test seam
Owner's recorded answer; later proved by an emulator test in the spec.
## Notes
