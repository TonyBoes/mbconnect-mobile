# Owner answers from the release audit (2026-12-10)

## Problem
Two answers need code: the sponsor carousel keeps autoplaying under VoiceOver/TalkBack (Q23), and the app's name under
the icon is the template's "MBC Connect" (Q25: it's mbConnect).

## Behaviours
1. While a screen reader is on, the meeting Home carousel doesn't advance by itself; people can still swipe. Turning
   the screen reader on or off while the app is open takes effect without a restart. Reduce Motion keeps stopping it.
2. The app's name is "mbConnect" wherever the app names itself (app.json `name`, web page title, any in-app text that
   says the app's name).

## Test seams
Jest for the carousel (screen reader on/off/change events) and for app.json. Misses: real VoiceOver/TalkBack (Q4).

## Out of scope
Slug, scheme, store ids, bundle ids (unchanged).
