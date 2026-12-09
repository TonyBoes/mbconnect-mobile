# 01: Feature inventory
Type: research
Status: in-progress
Blocked by: none
Spec: ../map.md
## What to build
What does every user-facing feature of mbc-app do today? For each screen and mode, record:
- its behaviour, the content it shows and where that comes from (Firestore, bundled data, remote URL)
- offline behaviour and empty or error states
- the native capability it uses
- whether it's in the version in the stores now or only in the unreleased 2027 work on the snapshot's main
Include the settled items in the snapshot's worklog, backlog and the standing-decisions table, so nothing settled is
re-raised.
## Acceptance criteria
- [ ] `../research/01-feature-inventory.md` lists every route and mode, each with behaviour, data source, offline behaviour, native capability and shipped/unreleased, each citing snapshot file:line
- [ ] Features hidden behind flags or modes (meeting/year-round, livestream, baptisms, passport) are listed with their switch
- [ ] Nothing about design: no styling or layout notes
## Test seam
The cited note; the coordinator spot-checks three citations.
## Notes
