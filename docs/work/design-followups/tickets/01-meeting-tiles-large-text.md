# 01: Meeting Home tiles at large text
Status: done
Blocked by: none
Spec: ../spec.md
## What to build
Outcome 1.
## Acceptance criteria
- [x] Test: above the large-text threshold the meeting Home tiles render in one column; below it, two columns
- [x] Web screenshots of the meeting Home (seed `--set-mode meeting`) at 100% and 200%, light and dark: no label outside its tile
## Test seam
Jest; web screenshots.
## Notes
Done: HomeTiles uses one column above unclampAbove (1.3x). Test in home-mode.test.tsx. Screenshots: screenshots/meeting-tiles-{100,200}-{light,dark}.png (checked by eye; no overflow).
