# 06: Design: today's look and proposed improvements
Type: prototype
Status: in-progress
Blocked by: 05, 01, 14
Spec: ../map.md
## What to build
Show the owner how the new app will look. Two parts:
- **Baseline:** mbc-app's current look rebuilt in React Native.
- **Improvements:** proposed improvements and best practices applied on top, each one separable so the owner can take or leave it.
Both are web-build screenshots, with no real screen built in the repo. The same small set of screens, chosen from the
feature inventory: likely Home, a list (news or schedule), a detail page and the passport scan. Light and dark, phone
size. The owner picks which improvements go in, and the result is recorded as the design decision.
Throwaway: per the prototyping skill, on its own branch `prototype/design-options` (folder `prototype-design/`), never merged to main; kept there as the record. Only the approved stack (Expo's web support is part of its own setup).
## Acceptance criteria
- [ ] Baseline screenshots, light and dark at 390x844, shown to the owner beside the matching current-app screenshots if available
- [ ] Each proposed improvement shown as a before/after pair with its reason (guideline or measurement)
- [ ] The owner's choices recorded in Notes and in `docs/agents/DECISIONS.md`
- [ ] Prototype left on its branch, not merged; main untouched
## Test seam
Owner judgement on the screenshots.
## Notes
- 2026-12-09 owner feedback on round 1 (picks):
  - **Purpose:** not a newspaper. A few stories a week, each one that matters; quantity on screen is not a goal.
  - **Year-round Home: Y1** (today tidied). Drop the "Home" page title. Stories that open somewhere else (Pathway, an event site) need a badge that says so, versus a full article in the app.
  - **Meeting Home: M1.** No 3-column tiles, no Now/Next card. The sponsor carousel is today's: one swiper, slide 1 the app banner, then one full-size white card per sponsor (logo centred, level chip). The large sponsor image is part of what the sponsorship sells. Round 1 got this wrong: it split the banner out and showed three small logos per slide.
  - **Carousel autoplay stays on** (a feature). Open: pause control / Reduce Motion (WCAG 2.2.2).
  - **News list:** N1 cards, with tabs at the top: "Current" shows full cards; each category tab shows the compact rows (older items).
  - **Improvements kept:** status chip contrast, visited booth badge, 48-point chip height, text follows phone text size. **Menu:** a slide-out drawer instead of the grid-icon Menu tab. **Carousel pause:** replaced by the autoplay note above.
- 2026-12-08 design contract (coordinator):
  - **Job:** show the owner today's brand on one unified token set, plus options for the unsettled Home and news layouts.
  - **Tokens:** brand navy `#13314d` (dark `#315c82`), primary `#2e5a85` (dark `#5fa0f0`), cream `#f1e6d4`, tan `#d9a469`, secondary text `#566f84` (dark `#93a9bb`). Spacing 4/8/12/16/24/32. Type scale of 7 named styles. Radii 8/12/pill. 48-point minimum touch target. Every text/background pair at 4.5:1 or better, with a measured table.
  - **Screens:** unified baseline for Alerts, Schedule, Passport hunt and News detail. Options: year-round Home ×3, meeting Home ×2, News list ×2. Improvement before/after pairs for chip contrast, the visited booth state, touch targets, text scaling, the Menu tab icon and the carousel pause.
  - **Reject:** the generated look (gradients, heavy shadows, uniform grids for their own sake) and any value outside the tokens.
- 2026-12-08 prototype built on branch `prototype/design-options` (commits `10a1610`, `53013cc`; folder `prototype-design/`, 44 screenshots, `contrast.md`). Coordinator review caught and fixed: a full-width chip, cropped sponsor logos, debug text in a label. Token change: dark brand navy `#33608a` (was `#315c82`; tile edge 2.98:1 on black). Dark page `#000000`. All 32 contrast pairs pass.
- Shown to the owner as a private review page: https://claude.ai/artifact/BSJWFPUyd2oP54CiRvy8NX. Coordinator recommends Y2 (news first), M2 (now and next), N2 (compact rows) and all six improvements. Awaiting the owner's picks.
- 2026-12-08 (owner): Home, the news listing and related layouts were mid-refresh and are **not settled**; don't reproduce them as the baseline. Show options for them instead, built from the unified system. Elsewhere, "close to today" means the brand and overall feel, rebuilt on one consistent spacing and type scale; the inconsistencies are not carried over.
- 2026-12-08: reworked after the owner dropped matching the dashboard's design.
- 2026-12-09 owner, round 2 inputs: carousel has **no pause button**; autoplay stops only when the phone's Reduce Motion is on (owner accepts this over WCAG 2.2.2's pause-control requirement). Stories with a link and no body open the link directly with an "opens in browser" badge (no stored-shape change). Menu stays a tab button at the bottom right and opens a drawer that slides in from the right. Open: approval for `@react-navigation/drawer`.
- 2026-12-09 owner approved `@react-navigation/drawer`. Round 2 started.
- 2026-12-09 round 2 built on `prototype/design-options` (`3dceaf4`; `prototype-design/screenshots/round2/`, 16 shots + `contrast.md`, all pairs pass). Drawer uses `@react-navigation/drawer` 7.14.6 with peers `@react-navigation/native` 7.5.3, `react-native-gesture-handler` 3.3.0, `react-native-reanimated` 4.7.1, `react-native-worklets` 0.13.0, `react-native-safe-area-context` 5.11.1, `react-native-screens` 4.31.0; bundles and runs on web under SDK 58; opened by clicking the Menu tab in Playwright. Autoplay verified: advances every 5 s, stays put with reduced motion. Coordinator note: the Menu tab should return to today's three-line icon now that it opens a drawer (prototype still shows the grid icon). Review page republished (round 2, same URL); awaiting the owner's sign-off.
- 2026-12-09 owner on round 2: "decent for the most part". Fix: 200% text versions look rough (tab bar, News tabs); tab bar icons need headroom / vertical centring. Fix pass (`554d2a0`, `1ce3041` on the prototype branch): tab bar labels and badge fixed size, icon+label centred with 12 above and below; header and News segment tabs capped at 1.5x; icons beside text scale; story titles unclamped above 1.3x; category rows stack (thumbnail above, link icon beside the date) above 1.3x.
