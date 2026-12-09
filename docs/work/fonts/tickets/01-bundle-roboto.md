# 01: Bundle Roboto
Status: in-progress
Blocked by: none
Spec: ../spec.md
## What to build
Behaviour 1 with the weights mbc-app loads (300, 400, 500) plus 700 for real bold. expo-font installed with `pnpm expo install expo-font`, plugin in app.json, fonts in assets/fonts with LICENSE, loaded before the first screen.
## Acceptance criteria
- [ ] Test: app waits for fonts and starts anyway on a load error
- [ ] Web check in Chromium: the bundled faces report loaded and the rendered text uses them (not a system Roboto)
- [ ] Full verify green
## Test seam
Jest; Chromium check.
## Notes
