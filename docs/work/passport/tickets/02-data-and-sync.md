# 02: Hunts, booths and sync
Status: in-progress
Blocked by: 01
Spec: ../spec.md
## What to build
Behaviour 7 and the data half of 1: hunts (`active == true`) and booths listeners (booths only once a run exists), closed in background; cached for offline; the outbox flush with its triggers, using invisible sign-in; the emulator seed for two hunts with known codes.
## Acceptance criteria
- [ ] Emulator tests (rules on): a run create and update and a scan create succeed with the app's ids; a write for another uid is dropped
- [ ] Tests: flush triggers, backoff skip, transient error stops the loop, listeners close on background
- [ ] Seed runs against the emulator; raw codes recoverable from the seed string
## Test seam
Jest; emulator tests.
## Notes
