# 01: Release notes cover the prize QR (deploy order, checks, rollback)
Status: done
Blocked by: none
Spec: ../report.md (launch H1, H2, M1, M2, L1, L2)

## What to build
`docs/RELEASE.md` tells the owner: the dashboard's rules (phone-facing md5 `7daf86d8e4a0910f618af96b636b27da`) and
its Prize Desk accepting MBCP2 and MBCP1 go live before the 27.0.0 store uploads; a hand check after release (finish
a hunt, claim a tier early, scan the MBCP2 code at the desk and record it, see "Prize collected", a scan after
finishing is refused, an MBCP1 code from a 26.x phone at the same desk); rollback facts for mixed versions (26.x
finishes only at every booth and shows MBCP1; 27.x runs may finish early with a lower tier; installed 27.x can't be
recalled; the desk keeps both prefixes and the rules are not reverted while 27.x is in use); the no-crash-reporting
decision (Q24) with the stuck-outbox risk it leaves; the app name is now mbConnect.

## Acceptance criteria
- [x] Each item above is in `docs/RELEASE.md`, in plain words for the owner
## Test seam
Read-through.
## Notes
- Written by the coordinator (docs only).
