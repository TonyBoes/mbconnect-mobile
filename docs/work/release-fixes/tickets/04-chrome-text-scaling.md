# 04: Tab labels and titles at large text
Status: done
Blocked by: none
Spec: ../spec.md
## What to build
Behaviour 6.
## Acceptance criteria
- [x] Test: tab label size follows the font scale up to the chrome cap; a long title wraps above unclampAbove
- [x] Screenshots at ?fs=2, light, of Home and a screen with a long title, viewed
## Test seam
Jest; web screenshots.
## Notes
Tab labels follow the font scale to scaleCaps.tabLabel (1.3) and the bar grows by the extra line; title uses clamp={1} so it wraps above unclampAbove. Screenshots viewed (Home meeting mode, Business Documents at fs=2). Tab bar fits at 390 px.
- b5a849b. Verifier green (806). Tab label cap 1.3; Business Documents title wraps at 200% (coordinator viewed).
