# 08: Year-round Home (Y1)
Status: done
Blocked by: 05, 07
Spec: ../spec.md
## What to build
Year-round Home as round-2 Y1: no title, unread banner, latest news (lead card, up to two small cards, All News), tiles (Media plus active admin menu buttons sorted by priority then label, image or icon tile, odd last tile full width), social card, resources card (website, mailto, tel). Menu buttons fetched and cached by age.
## Acceptance criteria
- [x] Tests: news section hidden when no news; menu buttons filter/sort; broken image falls back to icon
- [x] Web screenshots light/dark/200% match the round-2 design
## Test seam
Jest; web screenshots.
## Notes
- 7db820c, 7ff55df. Verified by coordinator: 274 tests, typecheck, lint; dark top and light scrolled viewed. Menu buttons cached, max age 6 h, re-checked on resume (no listener). PDF admin tiles disabled with the shared note. Social buttons are icon-only (labelled, 48 pt) where mbc-app had icon+label buttons: flag for owner review.
