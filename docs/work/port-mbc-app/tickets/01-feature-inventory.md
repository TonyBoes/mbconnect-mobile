# 01: Feature inventory
Type: research
Status: done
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
- 2026-12-08 done: `../research/01-feature-inventory.md`. Spot-checked: haptics, keyboard and status-bar plugins are never imported; the tab bar is Alerts/Home/Menu; the hunt card shows only on the meeting Home (`home-base.ts:146`).
- Stores line is 26.x (latest recorded 26.2.0; which of 26.0.1–26.2.0 are live is unknown). The unreleased 2027 work is the modes, the Menu tab, news and categories, and the calendar; its rules and indexes aren't deployed either. The store version's tabs were Alerts/Home/Schedule.
- **Undecided consequence of the 2027 modes:** in year-round mode there's no way into the Passport. An attendee with unsynced passport progress has no entry point and no upload retry outside the meeting window. Raised for the first-release scope decision.
- Docs vs code: code trusted. Notable: nothing reads `flags.alerts`; the Senior Care PDF is bundled; offline video taps now show an alert.
