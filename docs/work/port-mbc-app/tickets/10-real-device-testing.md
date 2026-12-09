# 10: Testing on real devices
Type: decision
Status: done
Blocked by: 03
Spec: ../map.md
## What to build
How the owner checks the app on real iPhone and Android devices. Options:
- Expo Go on the iPhone (needs an Expo account on both the CLI and the app)
- Expo Go on Android (no account)
- the iOS Simulator on the Mac
- a development build, either via EAS (account and credentials) or a local toolchain (Xcode on the Mac, or Android tooling outside this sandbox)
Settle when on-device checks happen, and what they cover that the agent's device-free tests miss.
## Acceptance criteria
- [ ] Owner's choice recorded, with what it needs (accounts, machines, credentials) and where each piece lives
- [ ] Recorded in `docs/agents/DECISIONS.md`; the setup doc updated if the sandbox side changes
## Test seam
One real-device open of a throwaway or the scaffold, by the owner.
## Notes
- 2026-12-08 decided (owner): the owner tests with Expo Go on the iOS Simulator (on the Mac) or on an Android phone. No Expo account, so no Expo Go on the iPhone. Metro at `exp://100.83.0.115:8348`. Anything Expo Go can't show (background audio, the real splash) waits for a development build: see the builds and releases ticket.
- Consequence: anything that needs a development build to run at all can't be tested this way. That bears on the Firebase access decision.
