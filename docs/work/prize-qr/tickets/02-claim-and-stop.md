# 02: Claim a reached tier; a finished hunt takes no more scans
Status: in-progress
Blocked by: 01
Spec: ../spec.md (behaviours 5-7)

## What to build
On a tiered hunt the attendee can end the hunt and claim the tier reached, after confirming. Once a run
is finished (claim or every booth), scans stop counting. Queued run updates go after earlier scans.

## Acceptance criteria
- [ ] Domain: claiming sets `completedAt` and the highest reached tier, queues the run; refused when no tier
      is reached, when the hunt has no tiers, or when already finished
- [ ] Domain: `scan()` on a finished run returns a "finished" result, records no visit, queues nothing
- [ ] Domain: a run update queued while scans are waiting is sent after them (enqueue moves it to the end)
- [ ] Hunt screen: "Claim my {tier} prize" shows only when a tier is reached and the hunt isn't finished;
      the confirm dialog has the spec's title, body (with the next-tier line when there is one) and the
      buttons "Keep going" / "Claim prize"; "Claim prize" opens the completion page
- [ ] Booth page: no Scan button on a finished hunt; the scan dialog's "finished" message offers the completion code
- [ ] Every-booth finish still works as today (existing tests unchanged)
- [ ] `pnpm typecheck && pnpm lint && pnpm test` pass, plus the emulator suites

## Test seam
Domain unit tests; component tests on the hunt screen, booth page and scan dialog.

## Notes
