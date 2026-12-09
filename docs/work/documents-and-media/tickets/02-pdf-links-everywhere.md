# 02: PDF links everywhere
Status: done
Blocked by: 01
Spec: ../spec.md
## What to build
Behaviour 7: news stories with `linkType: 'pdf'` (Current cards, category rows, Home latest news, detail), alert `pdfLink`/`pdfLabel`, and PDF admin menu buttons open the PDF through ticket 01's entry point. Remove the disabled states and "not available" notes. Alerts' PDF button gets a document icon (mbc-app wrongly used a video icon).
## Acceptance criteria
- [x] Tests: each of the four places calls the PDF opener with the right URL; no "not available" text remains
- [x] Existing tests updated, full verify green
## Test seam
Jest screen tests with the opener mocked.
## Notes
- 60d3113. Verified by coordinator: 398 tests, typecheck, lint clean. News/alert/menu PDFs pass no revision (cache key = URL). Tile's disabled/note props now unused (left).
