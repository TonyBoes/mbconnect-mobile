# 09: Calendar list and detail
Status: done
Blocked by: 05
Spec: ../spec.md
## What to build
Calendar as mbc-app: active events ending within the last 90 days; Upcoming / Past, month headers, category chips when more than one; all-day events upcoming through their last day; Chicago times with a CT label when the device zone differs; detail with Register / More info (https only), Annual Meeting button in Oct-Nov for that category; not-found state.
## Acceptance criteria
- [x] Tests port the snapshot's calendar-format cases (time zones, all-day, CT label, https-only)
- [x] Web screenshots light/dark/200%
## Test seam
Jest; web screenshots.
## Notes
- 96e099e. Verified by coordinator: 327 tests, typecheck, lint; Upcoming light viewed. One-shot query with 1 h max age + resume re-check (no hourly re-attach). Offsets computed from formatToParts, not longOffset; Hermes Intl unverified until Expo Go (add to the owner's on-device checklist). Event images render only for https URLs (mbc-app rendered any src).
