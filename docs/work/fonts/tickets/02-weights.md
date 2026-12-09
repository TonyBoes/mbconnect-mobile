# 02: Weights as mbc-app
Status: in-progress
Blocked by: 01
Spec: ../spec.md
## What to build
Behaviours 2 and 3: map each type variant to a bundled weight from mbc-app's styles; record the mapping (variant → weight → mbc-app source) in the theme file; bold in body text uses Roboto Bold.
## Acceptance criteria
- [ ] Test: each variant's family is bundled; no unbundled fontWeight anywhere in src
- [ ] Screenshots of Home (both modes), News, Calendar detail, Alerts, a meeting screen, at 100% and 200%, light and dark, viewed
## Test seam
Jest; web screenshots.
## Notes
