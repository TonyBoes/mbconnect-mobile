# 05: The completion page doesn't crash on web
Status: in-progress
Blocked by: 03
Spec: ../report.md; ticket 03

## What to build
Ticket 03 moves screen-reader focus to the completion title with `AccessibilityInfo.sendAccessibilityEvent`, which
react-native-web doesn't provide: on the web build the completion page throws "sendAccessibilityEvent is not a
function" and the root error screen shows (found by `scripts/screenshot-passport-complete.mjs`). Make the focus
move safe everywhere: use it only where the function exists; on web, focus the title element itself if that is
simple, otherwise skip. Same check for `announceForAccessibility` if web lacks it. Also, the redemption read's log
line calls itself a "listener"; it is a one-time read, so word it as such.

## Acceptance criteria
- [ ] Test: with `sendAccessibilityEvent` (and `announceForAccessibility`) undefined, the completion page renders and
      shows the title, the code and "Prize collected" when collected
- [ ] `node scripts/screenshot-passport-complete.mjs` completes with the emulators in meeting mode (set
      `flags/current.appMode` to `meeting` first and back to `yearRound` after; check it), and the light screenshot
      shows the completion page with the QR
- [ ] `pnpm typecheck && pnpm lint && pnpm test` pass
## Test seam
Component test with the functions removed; the web screenshot script.
## Notes
