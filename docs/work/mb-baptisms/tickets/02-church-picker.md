# 02: Church list and picker
Status: in-progress
Blocked by: none
Spec: ../spec.md
## What to build
Behaviour 2. Church source with a 24 h device cache; port mbc-app's search normalisation and ranking (with its tests if the snapshot has any); the "Church Information" modal with search and manual entry. Seed churches from the snapshot CSV (`dev-notes/church-list.csv`) through the existing REST seed.
## Acceptance criteria
- [ ] Tests: normalisation and ranking cases; max 25 results; list failure shows manual entry only; confirm rules
- [ ] Tests: cache reused within 24 h (no second read)
- [ ] Web screenshots of the modal: search with results, manual entry
## Test seam
Jest; web screenshots.
## Notes
