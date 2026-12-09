# 03: Contrast and chip announcements
Status: done
Blocked by: none
Spec: ../spec.md
## What to build
Behaviour 5.
## Acceptance criteria
- [x] Token test computes contrast: filled button label >= 4.5:1 and input border >= 3:1 against page and surface, light and dark (fails on today's tokens first)
- [x] Chip exposes selected state and its label to screen readers (test)
- [x] Screenshots: a dialog with a filled button and a form with fields, light and dark, viewed
## Test seam
Jest; web screenshots.
## Notes
Tokens: controlBorder light #7b838c (3.44 page, 3.90 surface) dark #7a7a80 (4.92 page, 3.99 surface); onPrimary light #ffffff (7.20), dark #000000 (7.77). Screenshots viewed (baptisms form, Church Information dialog, light and dark).
- 940d76b. Verifier green (800). onPrimary 7.2/7.77:1; controlBorder 3.44-4.92:1. Chip test not seen failing first. LinkButton and ChurchBox still on colors.border: review to judge.
