# 01: Passport rules on the phone
Status: done
Blocked by: none
Spec: ../spec.md
## What to build
The pure core: saved state (v2 shape) read and written through the kv store; SHA-256 port; code normalisation; scan matching (visited, already visited, different hunt with started-hunt names, closed, not started, not recognised); tiers and completion latching (including after a booth-list change); completion code and the QR payload text; outbox policy (enqueue replaces same doc id keeping attempts, backoff, drop codes).
## Acceptance criteria
- [x] Tests ported from the snapshot's own spec files where they exist, plus cases for each rule above
- [x] SHA-256 matches known vectors and the seed's code hashes
## Test seam
Jest, pure.
## Notes
Pure functions over the saved state in `src/domain/passport.ts` (state in, next state out; `scan` returns
`{result, state}`), synchronous SHA-256 in `src/domain/sha256.ts`, store in `src/data/passportStore.ts` (factory,
testable) and `passportStoreInstance.ts` (the kvStore singleton). Tests: `src/__tests__/passport-*.test.ts`.
Differences from mbc-app: sha256 is sync (no crypto.subtle on RN); no v1 migration; `tier` is always set (the
"persisted without a tier" fallback is dropped with the old shape). Seed vectors use `--seed mbc-passport-test`
(first three booths); ticket 02 should use the same seed. Not ported (belongs to the later service/controller
ticket): listener wiring, flush loop, 15 s write timeout, flush triggers.
- 3ca9cc5. Coordinator: full verify green. Dropped tier fallback only served state saved before tiers existed (none: no migration). Seed vectors use --seed mbc-passport-test; ticket 02's seed must match.
