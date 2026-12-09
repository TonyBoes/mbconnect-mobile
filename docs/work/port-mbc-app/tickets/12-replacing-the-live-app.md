# 12: Replacing the live app
Type: decision
Status: done
Blocked by: none (11 done)
Spec: ../map.md
## What to build
How the new app takes over from mbc-app while both are in use. Questions:
- Does it update the same store listings or ship as a new listing?
- Can old and new clients use the same data side by side?
- How is the takeover verified, and the order pieces move in?
- What does a user who updates keep (local passport progress, cached content)?
- When is the old app retired?
## Acceptance criteria
- [x] Owner's choice recorded with the takeover sequence and the check that ends each step
## Test seam
Owner's recorded answer.
## Notes
- 2026-12-09: unblocked; builds and releases decided (ticket 11).
- 2026-12-09 research done: `../research/12-replacing-the-live-app.md`. On-device state that matters is only the Passport blob (`passport.state.v1`) and the anonymous uid (WebView IndexedDB, unreachable from React Native). Reading Capacitor Preferences needs a small local native module (dev/release build only). 26.x and 27.0.0 can share the data side by side if 27.0.0 writes the frozen shapes. Update gate: 27.0.0 compiles in `270000`; raise `flags/current` only after 27.0.0 is live on each store.
- Coordinator recommendation: accept the loss and ship outside the meeting window (no native module); install-over-26.2.0 upgrade test on a real device; ship both stores, then raise the flag, then retire 26.x after a quiet period.
- Owner questions: accept the loss (vs a migration module)? Ship date relative to the next meeting, and when to raise the flag.
- 2026-12-09 decided (owner): accept the loss of on-device Passport progress; no migration module. No release ships during a meeting hunt. Sequence as in the research note §5 (upgrade test on a device, ship both stores, then raise `flags/current` to 270000, then retire 26.x). Ship date and the flag date: owner, at release time.
