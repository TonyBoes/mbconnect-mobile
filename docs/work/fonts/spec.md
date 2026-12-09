# Fonts match mbc-app

## Problem
The app names Roboto but never ships it. Browsers and iPhones without Roboto installed (the owner's Mac) show a
fallback font; the sandbox has Roboto, so screenshots hid it. Weights are also heavier than mbc-app's: titles 700 and
headlines 600, where mbc-app loads Roboto 300/400/500 only (its 600/700 rules render as a browser-faked bold).

## Outcome
Every platform (iOS, Android, web on any machine) shows Roboto, bundled with the app, and each text style uses the
weight the matching element has in mbc-app, so screens read the same as today.

## Behaviours
1. Roboto files ship with the app and load before the first screen shows (splash held until loaded; on failure the
   app still starts with the system font rather than hanging).
2. Each type variant maps to a bundled Roboto weight chosen from mbc-app's rendering of the matching element
   (headers, card titles, tile labels, list rows, chips, buttons, body, captions). Where mbc-app asks for 600/700
   (faked bold from 500), use real Roboto Bold 700 only if the faked bold reads as bold; otherwise Medium 500. The
   mapping is written down with its mbc-app source line.
3. Bold inside body text (news body format `**bold**`, HTML `<strong>`) uses a real bold face, not a synthetic one.

## Decisions
- `expo-font` (part of Expo's standard install, like `expo-asset`) and its config plugin embed the fonts in builds;
  `useFonts` loads them in Expo Go and on web. Font files: Roboto TTFs taken from the npm registry (the
  `@expo-google-fonts/roboto` package's files, SIL OFL 1.1) copied into `assets/fonts` with the licence; the package
  itself is not added.
- On native, each weight is its own family name (React Native picks files by family, not by fontWeight); the Text
  primitive maps a variant to the family.

## Test seams
Jest: every variant resolves to a bundled family; the theme test rejects a fontWeight that has no bundled file.
Web: in Chromium, `document.fonts` shows the bundled Roboto faces loaded; screenshots with the system Roboto hidden
(a fresh profile with local fonts blocked, or a check that the used font is the web font) at 100% and 200%.
Misses: iOS and Android rendering (device list, on hold).

## Out of scope
Changing sizes or layout. Other design changes.

## Assumptions
- [confirmed by owner] Match mbc-app's Roboto (his question: unintentional difference).
- [coordinator's call] Bundle only the weights the mapping uses.
