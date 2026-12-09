# 03: Hub, tile and sign-up
Status: done
Blocked by: 02
Spec: ../spec.md
## What to build
Behaviours 1 and 2.
## Acceptance criteria
- [x] Tests: tile shown/hidden rules; hub sections and empty state; single hunt opens directly; form validation, consent only in booths mode; start errors
- [x] Web screenshots light, dark, 200%
## Test seam
Jest; web screenshots.
## Notes
- Built: `PassportProvider` (meeting mode only; `usePassportTile` is false without a provider), controller `startHunt` + source `fetchBooths`, `src/passport/` (HuntHub, HuntCard, HuntDetails, SignUpForm, HuntPage), routes `src/app/passport/`, `domain/passportSignUp.ts`. Church box, TextField, Checkbox moved to shared places (Baptisms unchanged). Tile icon is trophy (ribbon is Sponsors); no slideshow.
- HuntPage for a started hunt is a stub (details + count); ticket 04 replaces it. A hunt that leaves the list mid-request swaps the form for the not-available card (as mbc-app).
- Screenshots: `node scripts/screenshot-passport.mjs` (screenshots/passport-*). Emulator flags had appMode `auto`; I set it to meeting for the shots and set it back to `auto`.
