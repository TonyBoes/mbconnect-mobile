# 07: News list, categories and detail
Status: in-progress
Blocked by: 05
Spec: ../spec.md
## What to build
News data as mbc-app: recent (publishAt <= now-5min, newest first, limit 30) and pinned (limit 10) merged, expired dropped, pinned first; bound retry on permission-denied; categories with image fallback. List: "Current" tab with full cards, category tabs with compact rows (stacking above 1.3x). Detail renders the restricted body format (port of mbc-app's body-format: paragraphs, ###, lists, bold, italic, links, line breaks; https/mailto/tel only). A story with a link and empty body opens the link directly from the list and Home and shows "Opens in browser" or "PDF". Not-found state.
## Acceptance criteria
- [ ] Emulator check: the rules refuse an unbounded news query and accept the app's bounded one
- [ ] Tests for merge/order/expiry and the link-only rule
- [ ] Body-format tests ported from the snapshot's own spec cases pass
- [ ] Web screenshots: Current, a category, detail, light/dark/200%
## Test seam
Jest; emulator check for the bounded query; web screenshots.
## Notes
