# 02: Data contract
Type: research
Status: done
Blocked by: none
Spec: ../map.md
## What to build
What exactly does the app read and write in Firestore, and what do the rules allow it? For each collection in the map's
Notes, record:
- the fields the app uses, the queries and listeners, and its writes (ids, transactions, server timestamps, outbox and retry)
- the security rule that governs it, including what anonymous users may do
- the flags document's fields and what each switches
Cite the snapshot's own data-model and contract notes, but check them against the code and rules. Find any collection
the map missed. List the snapshot's emulator seeding scripts and what they seed.
## Acceptance criteria
- [ ] `../research/02-data-contract.md` has one section per collection, with fields, access pattern and rule, citing file:line
- [ ] Any collection not in the map's Notes table is called out at the top
- [ ] Rules the app depends on (cooldowns, deterministic ids, anonymous uid matching) are listed explicitly
- [ ] Seeding scripts listed with what they seed
## Test seam
The cited note; the coordinator spot-checks three citations against the rules file.
## Notes
- 2026-12-08 done: `../research/02-data-contract.md`. Spot-checked: the `runs` rule (uid and deterministic id), the `news` `publishAt <= request.time` rule and its client-side bound, and the outbox backoff (5 s doubling to 15 min). Correction: the outbox drops an item on `permission-denied`, `invalid-argument` or `failed-precondition` (`passport.service.ts:21`), not only the first.
- No collection outside the map's table. Firestore and anonymous Auth only; no Storage, Functions or push SDK; plus one unauthenticated Vimeo HTTP call.
- Every read works signed out. Anonymous sign-in is needed only for writes (`runs`, `scans`, the three baptism collections), and the rules match `request.auth.uid` to the payload's `uid`. **Losing the anonymous uid while local passport state survives would make its queued writes fail permanently**, which bears on sign-in continuity.
- Baptism writes are online-only transactions with a 10-minute per-uid cooldown in the rules; `year` must equal the server's UTC year.
- Seeds exist for news, categories, calendar, one hunt with 12 booths, flags and churches; nothing seeds `alerts`, `bulletins`, `media` or `menuButtons`.
- Unknown: whether the live project's deployed rules and indexes match the snapshot.
