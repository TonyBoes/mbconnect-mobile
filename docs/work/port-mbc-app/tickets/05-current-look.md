# 05: Current look of mbc-app
Type: research
Status: done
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
- 2026-12-08 done: `../research/05-current-look.md`. Spot-checked: brand colours (`variables.scss:11-19`) and `user-scalable=no` in `index.html:11`.
- **Correction (coordinator, checked against the `@ionic/core` 8.8.11 package from npm, the version in the snapshot's lockfile):** the note's Ionic default colours are Ionic 7's. Ionic 8.8.11's are success `#2dd55b` (shade `#28bb50`), warning `#ffc409` (shade `#e0ac08`), danger `#c5000f` (shade `#ad000d`), and Ionic's own default primary `#0054e9`. A coloured chip is its colour's *shade* on an 8% tint (`ion-chip`: `background: rgba(base, .08); color: shade`). Recomputed WCAG contrast over white:
  - success chip 2.39:1 — fails 4.5:1
  - warning chip 2.00:1 — fails
  - danger chip 6.53:1 — passes
  - white on danger 6.21:1 — passes
  So the note's danger failures (≈4.1:1 chip, 3.81:1 white-on-danger) are wrong and its success figure is understated. Its other contrast figures use the app's own colours and stand.
- Brand: primary `#2e5a85` (dark `#5fa0f0`), secondary navy `#13314d` (dark `#315c82`), tertiary tan `#d9a469`. Roboto 300/400/500 bundled. Three tabs over header/back-button pages; Home is a 2-column grid of 16:9 navy tiles.
- Improvement candidates that stand: success and warning chip contrast; translucent media chips (1.82:1); visited booth cards at 0.6 opacity (2.41:1); probably small touch targets (Ionic defaults, check at runtime); no font scaling (`user-scalable=no`, no Dynamic Type); a 5 s autoplay carousel with no pause; and a hamburger icon on a tab. The dark tile edge (2.37:1) was already accepted by the owner.
- 2026-12-08: replaces "Dashboard design philosophy". The owner withdrew matching the dashboard: the app should look close to mbc-app today, with suggested improvements and best practices.
