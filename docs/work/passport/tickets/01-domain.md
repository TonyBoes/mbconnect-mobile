# 01: Passport rules on the phone
Status: in-progress
Blocked by: none
Spec: ../spec.md
## What to build
The pure core: saved state (v2 shape) read and written through the kv store; SHA-256 port; code normalisation; scan matching (visited, already visited, different hunt with started-hunt names, closed, not started, not recognised); tiers and completion latching (including after a booth-list change); completion code and the QR payload text; outbox policy (enqueue replaces same doc id keeping attempts, backoff, drop codes).
## Acceptance criteria
- [ ] Tests ported from the snapshot's own spec files where they exist, plus cases for each rule above
- [ ] SHA-256 matches known vectors and the seed's code hashes
## Test seam
Jest, pure.
## Notes
