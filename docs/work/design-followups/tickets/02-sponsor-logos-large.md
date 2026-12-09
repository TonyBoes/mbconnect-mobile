# 02: Large sponsor logos
Status: done
Blocked by: none
Spec: ../spec.md
## What to build
Outcome 2.
## Acceptance criteria
- [x] Test: each sponsor's logo renders before its description, at full card width
- [x] Web screenshots of Sponsors, light, dark and 200%
## Test seam
Jest; web screenshots.
## Notes
Done: SponsorsView stacks a full-width logo (white backing, aspect read on load) above name, chip and description. Screenshots: screenshots/sponsors-new-{100,200}-{light,dark}.png (checked by eye).
- Coordinator fix: on web an Image given only a width kept the file's pixel height (tall logos made 900 px cards) and the on-load aspect never fired. Now a fixed 16:9 box with the logo contained: same shape on every card, checked in the browser.
