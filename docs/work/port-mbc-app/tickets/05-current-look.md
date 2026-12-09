# 05: Current look of mbc-app
Type: research
Status: in-progress
Blocked by: none
Spec: ../map.md
## What to build
What does mbc-app look like today, in enough detail to rebuild that look in React Native? Record:
- colours (light and dark), typography, spacing, icons and imagery
- tab bar and header
- cards, tiles, lists and buttons; the look of each main screen
- platform differences (iOS mode vs Android/Material)
- the splash and app icon
Sources are the theme variables, global and page styles, page templates and assets. Then note design weaknesses a
mobile best-practice review would flag, as candidates for improvement:
- contrast
- touch-target size
- Dynamic Type / font scaling
- dark mode gaps
- inconsistency between screens
- platform conventions
Each weakness cites what it's measured against.
The snapshot has no screenshots of the running app. The owner may supply phone screenshots of the live app; if they
arrive, check the note against them.
## Acceptance criteria
- [ ] `../research/05-current-look.md` has design tokens (colours with hex for light and dark, type scale, spacing, radii), a per-screen description of layout and components, and the platform differences, each citing file:line
- [ ] A separate "improvement candidates" list, each with the guideline or measurement behind it (e.g. WCAG 2.2 contrast ratio computed from the hex values, 44pt/48dp touch targets)
- [ ] Unknowns, like anything only visible at runtime, are marked as such
## Test seam
The cited note; checked against owner screenshots if supplied.
## Notes
- 2026-12-08: replaces "Dashboard design philosophy". The owner withdrew matching the dashboard: the app should look close to mbc-app today, with suggested improvements and best practices.
