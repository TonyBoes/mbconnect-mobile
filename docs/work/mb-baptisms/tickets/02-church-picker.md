# 02: Church list and picker
Status: done
Blocked by: none
Spec: ../spec.md
## What to build
Behaviour 2. Church source with a 24 h device cache; port mbc-app's search normalisation and ranking (with its tests if the snapshot has any); the "Church Information" modal with search and manual entry. Seed churches from the snapshot CSV (`dev-notes/church-list.csv`) through the existing REST seed.
## Acceptance criteria
- [x] Tests: normalisation and ranking cases; max 25 results; list failure shows manual entry only; confirm rules
- [x] Tests: cache reused within 24 h (no second read)
- [x] Web screenshots of the modal: search with results, manual entry
## Test seam
Jest; web screenshots.
## Notes
- Picker: `src/baptisms/ChurchPicker.tsx` (props: visible, churches, initial, onConfirm, onClose); list hook `useChurches` in `src/data/useChurches.ts`; ticket 03 wires them into the screen. Button gained `disabled` and `filled`.
- Cache: 24 h in `churchesController`; an expired copy is used if the re-read fails; an empty answer is not cached.
- Seed: churches (1,691 from `scripts/seed/church-list.csv`, a copy of the snapshot CSV) written with `:commit` batches of 500. The `baptismTotals` demo doc is left for ticket 03.
- Screenshots (390 px, light and dark) checked in a temporary route and not kept: search with results; manual entry. 200% text not checked.
- fa42f4b. Coordinator: 504 tests, typecheck, lint; CSV copied byte-identical (1,690 churches + header). 200% text of the modal to check in ticket 03. Stale cached list used when a re-read fails.
