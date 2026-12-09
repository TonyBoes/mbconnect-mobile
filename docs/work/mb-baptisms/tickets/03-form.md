# 03: Baptisms form and totals
Status: done
Blocked by: 02
Spec: ../spec.md
## What to build
Behaviour 3: the form screen replacing the placeholder, with the totals card (one read of `baptismTotals/{orgId}_{year}`), recent-update warning and checkbox, validation, enabled state of "Send update" (send itself is ticket 04: call a stub).
## Acceptance criteria
- [x] Tests: each validation message; checkbox required only within 14 days; totals texts (singular/plural, none, error); typed-church note
- [x] Web screenshots light, dark, 200%
## Test seam
Jest; web screenshots.
## Notes
Totals year is UTC (as mbc-app and the rules). Send is a stub (src/data/sendBaptism.ts) that rejects with the generic message until 04. Screenshots: scripts/screenshot-baptisms.mjs. Seed: baptismTotals/9001845_{year}, last update 3 days ago.
- 1382815. Coordinator: 524 tests, typecheck, lint; viewed form (light) and picker (dark). Year is UTC to match the rules' request.time.year(), not Chicago (Dec 31 evening CT counts toward the next year, as in mbc-app).
