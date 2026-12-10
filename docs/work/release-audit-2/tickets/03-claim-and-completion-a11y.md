# 03: Claiming and the completion page work with a screen reader
Status: done
Blocked by: 02
Spec: ../report.md (accessibility M1, L1-L3)

## What to build
- If saving a claim fails, the hunt screen shows an error banner ("Couldn't claim your prize. Try again.") and
  the claim stays available.
- After a successful claim (and on any arrival at the completion page), the screen reader lands on the completion
  page's title, which has the header role.
- "Prize collected", when it appears after the read, is announced once.
- The booth page on a finished hunt, for a booth not visited, says "Your hunt has ended." where the Scan button was.

## Acceptance criteria
- [x] Test: a failing claim shows the banner and keeps the claim button
- [x] Test: completion title has the header role and receives focus on arrival (focus call asserted)
- [x] Test: "Prize collected" triggers one announcement
- [x] Test: finished hunt + unvisited booth shows "Your hunt has ended."
- [x] `pnpm typecheck && pnpm lint && pnpm test` pass
## Test seam
Component tests.
## Notes
- Verified d14a159: 64 targeted, full verify 891 pass, emulator 18/18. Focus via sendAccessibilityEvent; not tried on a device (Q4).
