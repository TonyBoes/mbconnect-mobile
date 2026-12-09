# 05: Scan by typing the code
Status: done
Blocked by: 04
Spec: ../spec.md
## What to build
Behaviour 5 without the camera: the scan screen with manual entry and the seven result dialogs and their buttons.
## Acceptance criteria
- [x] Tests: normalisation inputs; each dialog's title, text and buttons; completing scan goes to completion
- [x] Web screenshot with a dialog open
## Test seam
Jest; web screenshots.
## Notes
- Tests: src/__tests__/passport-scan.test.tsx. Matching lives in `ScanPage` `resolve(text)` (calls `onSubmit`, shows the dialog from `scanDialog`); ticket 07 adds the camera beside the typed box and calls `resolve`.
- New `src/ui/Dialog.tsx` (alertdialog, titled, not dismissable outside); `TextField` gained onSubmit/placeholder/capitalize.
- Screenshots: `node scripts/screenshot-passport-scan.mjs` (Already visited, Not recognised; light/dark/200%). The Booth visited! dialog is not shot, as it would queue a write to the emulator.
- 55862a8. Coordinator: full verify 727; viewed a dialog (light). New Dialog primitive (alertdialog, buttons only close). Focus return on close unchecked in a real browser.
