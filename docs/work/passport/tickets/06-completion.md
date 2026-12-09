# 06: Completion
Status: done
Blocked by: 05
Spec: ../spec.md
## What to build
Behaviour 6 without the QR image; flush on open; redirects and not-found state.
## Acceptance criteria
- [x] Tests: code value for a known hunt and uid; tier or prize text; redirect when not complete
- [x] Web screenshots light, dark, 200%
## Test seam
Jest; web screenshots.
## Notes
- 2026-12-09 CompletionPage (src/passport) + route; flushes on open, redirects to the hunt when not complete, not-found card. Tests: src/__tests__/passport-complete.test.tsx. Screenshots: scripts/screenshot-passport-complete.mjs (light, dark, 200%). Tier text uses the live current tier, as mbc-app.
