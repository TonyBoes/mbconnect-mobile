# 11: Schedule, Events, Speakers, Sponsors
Status: done
Blocked by: 02, 10
Spec: ../spec.md
## What to build
The bundled meeting screens with the 2026 bundled data from the snapshot: Schedule (sessions, Pastors' Conference segment, search), Events (Attendees / Committees / Past, chips, links), Speakers (bios through the in-house HTML renderer), Sponsors (sorted by level then name, tap opens link). Split into two tickets if it exceeds one context.
## Acceptance criteria
- [x] Tests: schedule search, events past split (30 minutes), sponsor sort
- [x] Web screenshots of each screen light/dark
## Test seam
Jest; web screenshots.
## Notes
- 4212aa4. Verified by coordinator: 348 tests, typecheck, lint; Events at 200% viewed. All 13 schedule icons exist in Ionicons. Event times parsed in the device zone as mbc-app does. Web search box shows the browser focus outline.
