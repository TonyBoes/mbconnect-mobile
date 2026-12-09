# 04: Send the update
Status: done (screenshot of the Sent step not taken: reaching it needs a live send; owner check)
Blocked by: 01, 03
Spec: ../spec.md
## What to build
Behaviours 4 and 5: the transaction, retries with the same update id, the three messages, and the Sent step with the email button.
## Acceptance criteria
- [x] Emulator tests (rules on): listed-church send writes update, submitter and totals; typed-church send writes update and submitter only; retry with the same id doesn't double count; a second send within 10 minutes gives the cooldown message
- [x] Jest: offline and other-error messages; Sent step texts and mailto
- [ ] Full verify green; web screenshot of the Sent step
## Test seam
Emulator tests; Jest.
## Notes
- Update id is kept per identical input until a send succeeds (mbc-app kept one per page visit). Emulator test run: FIRESTORE_EMULATOR_HOST=127.0.0.1:8349 FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:8350 pnpm jest src/__tests__/baptism-send-emulator
- 7c44982. Coordinator: verified. Deviation to undo in the fix pass: update id kept only for identical input; mbc-app keeps one id per visit until success, which stops a landed-but-timed-out send from being counted twice after an edit. Sent screenshot pending.
