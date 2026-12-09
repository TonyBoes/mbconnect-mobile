# 05: Alerts, unread badge and banner
Status: done
Blocked by: 02, 03
Spec: ../spec.md
## What to build
Alerts tab lists `alerts` for `flags.year`, sorted by priority, each with title, subtitle, content (HTML rendered by a small in-house renderer for p, br, b/strong, i/em, a, ul/ol/li, h3; anything else shown as plain text), thumb, web link and PDF link label (PDF opening is out of scope: show the button disabled with a note). Opening Alerts marks all listed alerts read; the tab badge and the Home banner show the unread count (seen ids on the device, cap 500). Shared freshness notice (fresh / stale / unavailable) and empty state only when fresh.
## Acceptance criteria
- [x] Tests: unread count and badge, marking read on open, cap 500, alerts with no id count as read
- [x] Tests: HTML renderer handles the listed tags, strips script/style, only opens https/mailto/tel links
- [x] Freshness notice states covered by tests; empty state only when fresh
- [x] Web screenshots light/dark/200% with seeded alerts
## Test seam
Jest screen tests with a faked data layer; web screenshots.
## Notes
- 6eaad41. Verified by coordinator: 148 tests, typecheck, lint; dark screenshot viewed. `bindToAppState` lifecycle helper shared by flags and alerts. In-house HTML renderer with safe-URL gate. PDF button disabled with a note.
