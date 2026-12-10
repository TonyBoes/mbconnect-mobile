# 02: Completion code and sign-up can't break on odd input
Status: done
Blocked by: none
Spec: ../report.md (security M1, L2)

## What to build
- Sign-up and "Your information" cap the name at 120 characters and the email at 254 (the `runs` rule's limits),
  so a run write is never refused for length (a refused write is dropped for good today).
- In the completion code, line breaks, tabs and other control characters in name, email and typed church name
  become spaces (as `|` does now).
- If the QR can't be made (too much data), the completion page still shows the short code and the rest, with a
  line saying the QR couldn't be drawn and to show the short code; no crash.
- The redemption read logs a refused or failed read through the existing diagnostics, with the error code only.

## Acceptance criteria
- [x] Tests: name input stops at 120, email at 254 (both forms)
- [x] Tests: a name with a line break and a tab gives one line in the payload with spaces
- [x] Test: when QR creation throws, the page renders the short code and the fallback line
- [x] Test: a permission-denied read logs its code through diagnostics and still shows nothing extra
- [x] `pnpm typecheck && pnpm lint && pnpm test` pass
## Test seam
Domain and component tests.
## Notes
- Verified 038cf64: 83 targeted, full verify green, emulator 18/18. Note: a missing prize record logs one permission-denied warning per completion-page visit (the rule refuses a get of a missing doc).
