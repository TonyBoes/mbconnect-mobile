# 01: Release build starts and fails gracefully
Status: in-progress
Blocked by: none
Spec: ../spec.md
## What to build
Behaviours 1 and 2.
## Acceptance criteria
- [ ] Test: dev uses the emulators; release with env values uses them and never the emulators; release without values gives a "not configured" state, no throw at import or first read
- [ ] Test: the root error boundary shows a message and Try again, and Try again re-renders
- [ ] Full verify and emulator suites green; web build still works against the emulators
## Test seam
Jest; web build.
## Notes
