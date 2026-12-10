# Release fixes (from the release audit)

## Problem
The release audit (`../release-audit/report.md`) found code-side problems that would hurt the first release: a release
build crashes at launch (production config throws and the emulators are always connected), no error screen, the
version and store ids aren't set, splash and icon are Expo template art, dark-mode filled buttons fail contrast, faint
text-field borders, chips don't announce selection, tab labels and titles don't scale, calendar and media lists draw
every item.

## Outcome
A release build starts, shows a clear message instead of crashing if something goes wrong, carries the right version
and store ids, looks like MBC at launch, and passes the accessibility contrast and announcement checks.

## Behaviours
1. The emulators are used only in development. A release build reads its Firebase settings from the build's
   environment (`EXPO_PUBLIC_FIREBASE_*`); without them it shows a plain "can't connect" message, not a crash. The
   values themselves are the owner's (Q10).
2. An unexpected error in a screen shows a friendly message with Try again, not a blank or crashed app.
3. The app's version is 27.0.0 in one place; the update-gate code (270000) is derived from it. iOS bundle id
   `org.mobaptist.2017mbc`, build 1; Android package `org.mobaptist.mbc`, versionCode 13. Cleartext traffic off.
4. Splash and app icon use mbc-app's own art (`resources/` in the snapshot), sized for Expo, icon file kept small.
5. Filled buttons reach 4.5:1 in both schemes; text-field borders reach 3:1; chips announce selected state.
6. Tab labels scale with text size (capped like other chrome); a long screen title wraps at large text sizes.
7. Calendar and media lists render only what's on screen (virtualised), with the same look.

## Decisions
- Production config by environment variables, a standard Expo feature: no new package, no project chosen.
- Crash reporting is a new service and dependency: owner question, not built here.
- App display name stays as it is until the owner answers (Q21).

## Test seams
Jest for config selection, error boundary, version derivation, contrast ratios (a token test computing ratios), chip
state, list virtualisation. app.json checked by a test. Web screenshots for look. Misses: a real release build.

## Out of scope
Anything in Q21 (security rule/backend points, Forget my details, carousel with a screen reader, crash reporter).

## Assumptions
- [coordinator's call] versionCode 13 (last recorded 12) and iOS build 1; the owner can change both at build time.
- [coordinator's call] mbc-app's splash and icon are the brand art to use.
