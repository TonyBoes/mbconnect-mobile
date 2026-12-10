# 05: Calendar and media lists virtualised
Status: done
Blocked by: none
Spec: ../spec.md
## What to build
Behaviour 7.
## Acceptance criteria
- [x] Test: with 500 items only a window of rows is rendered; headers/sections and pull-to-refresh behave as before
- [x] Screenshots of calendar and media unchanged in look
## Test seam
Jest; web screenshots.
## Notes
Screen gained a `list` variant (FlatList, header = children, footer). Calendar rows are flattened (month header + one row per event, each drawing its slice of the month card). No pull-to-refresh exists in either screen today, so none was added. Screenshots before/after compared: media byte-identical; calendar upcoming/past differ only in PNG bytes, looked at, no visible change.
- 7b5ebfa. Verifier green on the branch (808 + 14 emulator + dialog focus). Media was already a FlatList (audit misread); test added as guard. Screen gained a list prop.
