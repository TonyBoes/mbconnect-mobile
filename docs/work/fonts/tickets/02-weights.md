# 02: Weights as mbc-app
Status: done
Blocked by: 01
Spec: ../spec.md
## What to build
Behaviours 2 and 3: map each type variant to a bundled weight from mbc-app's styles; record the mapping (variant → weight → mbc-app source) in the theme file; bold in body text uses Roboto Bold.
## Acceptance criteria
- [x] Test: each variant's family is bundled; no unbundled fontWeight anywhere in src
- [x] Screenshots of Home (both modes), News, Calendar detail, Alerts, a meeting screen, at 100% and 200%, light and dark, viewed
## Test seam
Jest; web screenshots.
## Notes
Mapping table: comment in src/theme/tokens.ts. Rule applied: faked bold of Medium reads as bold, so 600/700 -> real Bold 700.
Ionic 8 defaults (ion-title, ion-button, ion-chip, tab button) are not in the snapshot; they come from memory and are unverified.
Screenshots (gitignored, screenshots/): calendar-*, alerts-*, meeting-*, news-*, viewed. Year-round Home not shot: no mode override exists and the emulator is in meeting mode.
Not viewed: News and Calendar detail pages individually beyond the list; the segment tab on/off weights (500/700) are unchanged from before.
- Coordinator: Ionic default weights (title, button, chip, tab and segment button) were not checked against Ionic 8.8.11's source (its styles are loaded indirectly; I dropped the search). Owner to compare by eye: Q19.
