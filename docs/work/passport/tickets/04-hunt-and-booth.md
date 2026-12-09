# 04: Hunt in progress and booth pages
Status: done
Blocked by: 03
Spec: ../spec.md
## What to build
Behaviours 3 and 4, including Edit / Save of the attendee details.
## Acceptance criteria
- [x] Tests: milestone texts, grids, Scan button rules, edit flow and its error, booth states
- [x] Web screenshots light, dark, 200%
## Test seam
Jest; web screenshots.
## Notes
- Scan and Completion routes are placeholders (tickets 05 and 06 replace `scan.tsx` and `complete.tsx`). Scan is an inline button under the milestone card, not a floating one (no floating slot in `Screen`).
- Screenshots: `node scripts/screenshot-passport-run.mjs` seeds the saved record into localStorage (no emulator writes); files `screenshots/passport-run-*`.
- c77c0f9. Coordinator: full verify 713 tests; viewed hunt page (light). Scan is an inline button under the milestone card, not a floating button (Screen has no floating slot).
