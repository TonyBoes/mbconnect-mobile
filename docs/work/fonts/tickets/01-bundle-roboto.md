# 01: Bundle Roboto
Status: done
Blocked by: none
Spec: ../spec.md
## What to build
Behaviour 1 with the weights mbc-app loads (300, 400, 500) plus 700 for real bold. expo-font installed with `pnpm expo install expo-font`, plugin in app.json, fonts in assets/fonts with LICENSE, loaded before the first screen.
## Acceptance criteria
- [x] Test: app waits for fonts and starts anyway on a load error
- [x] Web check in Chromium: the bundled faces report loaded and the rendered text uses them (not a system Roboto)
- [x] Full verify green
## Test seam
Jest; Chromium check.
## Notes
Web check (Chromium, 15 s after load): document.fonts reports Roboto_400Regular, 500Medium, 700Bold loaded (300Light unloaded: no text uses it yet, the browser loads lazily); computed font-family on text is those names, so the system Roboto is not in use. 600 maps to Bold for now (no 600 file); ticket 02 remaps.
Licence: the font files are SIL Open Font License 1.1 (not Apache as the spec says); copied as assets/fonts/LICENSE.txt.
Text now drops fontWeight and chooses the family from it (style override or variant).
- a7facff. Verifier green (766 + 14 emulator). expo-font ~58.0.12 added (Expo standard). Fonts SIL OFL 1.1 (spec corrected). 300Light bundled file present but unused so far.
