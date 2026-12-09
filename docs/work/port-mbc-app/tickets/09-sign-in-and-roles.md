# 09: Sign-in and roles
Type: decision
Status: done
Blocked by: 02, 08
Spec: ../map.md
## What to build
Does the first release keep anonymous sign-in only, as mbc-app does today for the passport and baptisms, or does it
need accounts or roles? If anonymous: how is the uid kept across launches and updates? Does a user moving from the old
app to the new one keep their passport progress and baptism cooldown? Any role or rule change is the dashboard's, and
goes to the owner as a question.
## Acceptance criteria
- [x] Owner's answer recorded: sign-in method, roles (if any), uid continuity from old app to new
- [ ] Any rules question for the dashboard written up for the owner
## Test seam
Owner's recorded answer.
## Notes
- 2026-12-09 owner: doesn't want anonymous sign-in. Wants people to sign in with accounts the owner creates in the admin tool (mbconnect-dashboard). Today anonymous sign-in is invisible and used only for writes: Passport (`runs`, `scans`) and MB Baptisms (`baptismUpdates`, `baptismSubmitters` cooldown, `baptismTotals`); all reads need no sign-in. The write rules check `request.auth.uid == data.uid`, not the sign-in method, so they would accept account users unchanged; creating Auth users is the dashboard's work. Open: which features require an account (Passport for every attendee?), and what happens to reading without one.
- 2026-12-09 owner asked why anonymous sign-in would go: he remembers it being needed. Explained: it is still needed today, only by Passport and MB Baptisms writes (the rules check that the signed-in ID matches the record's `uid`); reading needs nothing. Recommendation sent: keep invisible anonymous sign-in for both, as mbc-app does (no dashboard work, no attendee accounts); admin-created accounts only if baptism reporting should be limited to known people. Waiting on the owner's choice.
- 2026-12-09 decided (owner, Q1): keep invisible anonymous sign-in for Passport and MB Baptisms, as today. No accounts, no roles in the app. Uid persisted on the device; no continuity from the old app (ticket 12).
