# 06: Menu drawer from the right
Status: in-progress
Blocked by: 02, 03
Spec: ../spec.md
## What to build
Pressing the Menu tab (bottom right) opens a drawer from the right (`@react-navigation/drawer` via Expo Router, `drawerPosition: right`, front, scrim) with News, Calendar, Media, MB Baptisms (only when `flags.baptismUpdates === true`) and Annual Meeting (only in October and November, Chicago time). Media and MB Baptisms lead to placeholders in this feature.
## Acceptance criteria
- [ ] Tests: item visibility rules (flag on/off; Oct/Nov vs other months in Chicago time)
- [ ] Pressing the Menu tab opens the drawer instead of navigating (Playwright clicks the tab and the screenshot shows the drawer)
- [ ] The drawer closes on scrim tap and on selecting an item, which navigates
## Test seam
Jest tests for the rules; Playwright for the open gesture.
## Notes
