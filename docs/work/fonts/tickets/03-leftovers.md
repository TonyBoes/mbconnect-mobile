# 03: Review leftovers
Status: done
Blocked by: none
Spec: ../spec.md
## What to build
Two items carried from the Passport review: the in-app Dialog on web moves keyboard focus into the dialog on open, keeps it inside while open, and returns it to the trigger on close; PlayerScreen's raw height 80 becomes a token and the raw-size check catches sizes under 100 too.
## Acceptance criteria
- [x] Web check in Chromium (Playwright): Tab stays inside an open dialog; focus returns on close
- [x] Raw-size check fails on the old PlayerScreen value, passes after
## Test seam
Chromium check; Jest.
## Notes
Dialog: the Chromium check (scripts/check-dialog-focus.mjs) passed on the first run with no Dialog change: react-native-web's Modal already moves focus in, traps Tab/Shift+Tab and returns focus to the opener. So no code was added (no red step possible); the check stays as a regression guard and the Dialog comment is corrected.
Raw size: regex widened to any fixed width/height; failed on PlayerScreen.tsx:57 (height: 80), passes after sizes.audioBar.
- 53016d2. Dialog focus already handled by react-native-web's Modal; check script added as a guard (not shown to fail). audioBar size token. 770 tests per implementer.
