# 02: Data contract
Type: research
Status: in-progress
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
