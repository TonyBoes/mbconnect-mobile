# 09: Calendar list and detail
Status: in-progress
Blocked by: 05
Spec: ../spec.md
## What to build
Calendar as mbc-app: active events ending within the last 90 days; Upcoming / Past, month headers, category chips when more than one; all-day events upcoming through their last day; Chicago times with a CT label when the device zone differs; detail with Register / More info (https only), Annual Meeting button in Oct-Nov for that category; not-found state.
## Acceptance criteria
- [ ] Tests port the snapshot's calendar-format cases (time zones, all-day, CT label, https-only)
- [ ] Web screenshots light/dark/200%
## Test seam
Jest; web screenshots.
## Notes
