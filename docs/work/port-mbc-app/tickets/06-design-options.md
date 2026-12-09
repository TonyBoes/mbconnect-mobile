# 06: Design: today's look and proposed improvements
Type: prototype
Status: blocked
Blocked by: 05, 01, 14
Spec: ../map.md
## What to build
Show the owner how the new app will look. Two parts:
- **Baseline:** mbc-app's current look rebuilt in React Native.
- **Improvements:** proposed improvements and best practices applied on top, each one separable so the owner can take or leave it.
Both are web-build screenshots, with no real screen built in the repo. The same small set of screens, chosen from the
feature inventory: likely Home, a list (news or schedule), a detail page and the passport scan. Light and dark, phone
size. The owner picks which improvements go in, and the result is recorded as the design decision.
Throwaway: built outside the repo, deleted after. Only the approved stack (Expo's web support is part of its own setup).
## Acceptance criteria
- [ ] Baseline screenshots, light and dark at 390x844, shown to the owner beside the matching current-app screenshots if available
- [ ] Each proposed improvement shown as a before/after pair with its reason (guideline or measurement)
- [ ] The owner's choices recorded in Notes and in `docs/agents/DECISIONS.md`
- [ ] Throwaway deleted
## Test seam
Owner judgement on the screenshots.
## Notes
- 2026-12-08 (owner): Home, the news listing and related layouts were mid-refresh and are **not settled**; don't reproduce them as the baseline. Show options for them instead, built from the unified system. Elsewhere, "close to today" means the brand and overall feel, rebuilt on one consistent spacing and type scale; the inconsistencies are not carried over.
- 2026-12-08: reworked after the owner dropped matching the dashboard's design.
