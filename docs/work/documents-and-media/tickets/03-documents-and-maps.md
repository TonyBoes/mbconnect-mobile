# 03: Documents and Maps screens
Status: in-progress
Blocked by: 01
Spec: ../spec.md
## What to build
Behaviours 2 and 3. Bulletins source/controller/cache following the menu-buttons pattern (6 h max age), seeded in the emulator seed with two bulletins for the flags year and one for another year. Documents screen with the three cards. Maps "Directions" card with the navigate button (platform URLs as mbc-app, fallback link).
## Acceptance criteria
- [ ] Tests: bulletin filter (year) and order (priority); empty text only when fresh; stale and unavailable notices; bundled buttons open the right files
- [ ] Tests: navigate builds the iOS and Android URLs and falls back to the link
- [ ] Web screenshots: Documents and Maps, light/dark/200%
## Test seam
Jest; web screenshots against the seeded emulator.
## Notes
