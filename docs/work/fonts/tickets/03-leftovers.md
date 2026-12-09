# 03: Review leftovers
Status: in-progress
Blocked by: none
Spec: ../spec.md
## What to build
Two items carried from the Passport review: the in-app Dialog on web moves keyboard focus into the dialog on open, keeps it inside while open, and returns it to the trigger on close; PlayerScreen's raw height 80 becomes a token and the raw-size check catches sizes under 100 too.
## Acceptance criteria
- [ ] Web check in Chromium (Playwright): Tab stays inside an open dialog; focus returns on close
- [ ] Raw-size check fails on the old PlayerScreen value, passes after
## Test seam
Chromium check; Jest.
## Notes
