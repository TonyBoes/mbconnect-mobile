# 04: Media archive
Status: in-progress
Blocked by: none
Spec: ../spec.md
## What to build
Behaviours 4 and 5. Media source/controller/cache (6 h), seeded from the snapshot's media seed data. Screen with year tabs (newest default) and search, cards, empty and no-result texts, offline notice. Thumbnail: `thumb`, else Vimeo's default for the id in `/external/<id>.` fetched once per id and cached; placeholder on failure. Video/Audio buttons call a play entry point that ticket 05 implements (stub that does nothing until then is fine).
## Acceptance criteria
- [ ] Tests: hold dropped; order (year desc, event rank am/pc/other, priority); year tabs; search by title, speaker, year; empty and no-result texts
- [ ] Tests: thumbnail fallback fetched once per id and cached; placeholder on error (fetch mocked; vimeo.com is blocked here, never call it from tests)
- [ ] Web screenshots light/dark/200%
## Test seam
Jest with fetch mocked; web screenshots.
## Notes
