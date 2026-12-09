# 04: Send the update
Status: in-progress
Blocked by: 01, 03
Spec: ../spec.md
## What to build
Behaviours 4 and 5: the transaction, retries with the same update id, the three messages, and the Sent step with the email button.
## Acceptance criteria
- [ ] Emulator tests (rules on): listed-church send writes update, submitter and totals; typed-church send writes update and submitter only; retry with the same id doesn't double count; a second send within 10 minutes gives the cooldown message
- [ ] Jest: offline and other-error messages; Sent step texts and mailto
- [ ] Full verify green; web screenshot of the Sent step
## Test seam
Emulator tests; Jest.
## Notes
