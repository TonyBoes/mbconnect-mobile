# 09: Sign-in and roles
Type: decision
Status: in-progress
Blocked by: 02, 08
Spec: ../map.md
## What to build
Does the first release keep anonymous sign-in only, as mbc-app does today for the passport and baptisms, or does it
need accounts or roles? If anonymous: how is the uid kept across launches and updates? Does a user moving from the old
app to the new one keep their passport progress and baptism cooldown? Any role or rule change is the dashboard's, and
goes to the owner as a question.
## Acceptance criteria
- [ ] Owner's answer recorded: sign-in method, roles (if any), uid continuity from old app to new
- [ ] Any rules question for the dashboard written up for the owner
## Test seam
Owner's recorded answer.
## Notes
- 2026-12-09 owner: doesn't want anonymous sign-in. Wants people to sign in with accounts the owner creates in the admin tool (mbconnect-dashboard). Today anonymous sign-in is invisible and used only for writes: Passport (`runs`, `scans`) and MB Baptisms (`baptismUpdates`, `baptismSubmitters` cooldown, `baptismTotals`); all reads need no sign-in. The write rules check `request.auth.uid == data.uid`, not the sign-in method, so they would accept account users unchanged; creating Auth users is the dashboard's work. Open: which features require an account (Passport for every attendee?), and what happens to reading without one.
