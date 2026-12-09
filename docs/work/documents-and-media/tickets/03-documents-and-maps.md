# 03: Documents and Maps screens
Status: done
Blocked by: 01
Spec: ../spec.md
## What to build
Behaviours 2 and 3. Bulletins source/controller/cache following the menu-buttons pattern (6 h max age), seeded in the emulator seed with two bulletins for the flags year and one for another year. Documents screen with the three cards. Maps "Directions" card with the navigate button (platform URLs as mbc-app, fallback link).
## Acceptance criteria
- [x] Tests: bulletin filter (year) and order (priority); empty text only when fresh; stale and unavailable notices; bundled buttons open the right files
- [x] Tests: navigate builds the iOS and Android URLs and falls back to the link
- [x] Web screenshots: Documents and Maps, light/dark/200%
## Test seam
Jest; web screenshots against the seeded emulator.
## Notes
Done in 8da6c3b. Bulletins: domain/bulletins.ts, data/bulletins{Source,Controller}.ts, BulletinsProvider (in _layout), seed `bulletins` (2 for 2026, 1 for 2025).
Added `openOwnUrl` to html/openUrl.ts (the only file allowed to call Linking.openURL) for the maps deep links.
Screenshots (gitignored): screenshots/documents-*.png, maps-*.png (light, dark, fs200-light).
Not covered: real Apple/Google Maps launch (on-device checklist); remote bulletin PDF download against a real host (seed links are example.com).
- Coordinator: verified 418 tests, typecheck, lint; viewed Documents light and Maps 200%. Fix: Button primitive gets vertical padding (labels touched the border at 200%); Maps text says "Tap" (mbc-app said "Click").
