# Prize QR with booth list and church; claiming a reached tier

## Problem
At the meeting, phones often can't upload `scans` or the finished run, so the dashboard's reports miss
visits and churches. And an attendee who reached a lower prize tier can't claim it: the hunt only
finishes at every booth.

## Outcome
The completion QR carries the booths visited and the church, so the Prize Desk records them from one
scan on its own Wi-Fi. An attendee who has reached a tier can end the hunt and claim that tier. The
completion page shows when the prize has been collected.

## Behaviours
1. When a hunt is finished, the completion page shows an **MBCP2** code, exactly as defined in
   `handoff-2026-12-10.md` §1 (11 fields; booth tokens in visit order; church id or typed name, never both).
2. Booth tokens are computed against every booth id the app holds (all hunts), plus the visited ids.
   Visit order is the visit time, oldest first. Ids containing `|` or `,` are left out. At most 100 tokens
   (the oldest 100).
3. Church: `churchOrgId` when the run has one; otherwise the run's `churchName` with `|` turned into a
   space, trimmed, at most 160 characters; empty when there is neither.
4. The QR grows with the screen: as wide as the content area allows (at least today's 280 points,
   at most 400), error correction M, 4-module quiet zone, black on white in both themes. A line under it
   says to turn the screen brightness up if the desk can't read it.
5. On a hunt with prize tiers, once the visited count reaches the lowest threshold and the hunt isn't
   finished, the hunt screen offers **"Claim my {tier} prize"**. Tapping it asks first:
   title "Claim the {tier} prize?", body "Your hunt ends here. Booths you visit later won't count."
   plus, when a higher tier exists, "{n} more booth(s) would reach {next tier}." Buttons "Keep going"
   and "Claim prize". Claiming sets `completedAt` and `tier` (highest tier reached) and opens the
   completion page. A hunt without tiers has no claim. Every booth still finishes automatically.
6. Once a run is finished (either way) no more scans count: scanning a booth code shows
   "This hunt is finished" with a button to the completion code, no visit is recorded and no `scans`
   write is queued; the booth page shows no Scan button.
7. Queued writes keep their order: a run update is sent after the scans queued before it.
8. The completion page reads the attendee's own prize record (`redemptions/{runId}`) when online.
   When it exists it shows "Prize collected" (with the tier given, if any). A missing record, an error
   or no connection shows nothing new.

## Decisions
- Builds on the passport domain's run state (`visits` map with times, `progress.booths`), the outbox, and
  the existing QR component. The MBCP1 builder is replaced; the desk accepts both prefixes.
- The prize record read is a single `get`; the rule refuses a `get` of a missing document
  (`resource` is null), so "denied" is read as "not collected yet".
- Wording above is the coordinator's suggestion to the dashboard (their question 10).

## Test seams
- Domain unit tests: payload builder (fields, tokens incl. shared prefixes and `booth1`/`booth10`, order,
  cap, church forms, `|` handling), claim, scan refusal after finish, outbox order.
- Component tests: claim button and confirm dialog, booth page, completion page "Prize collected".
- Emulator test: the attendee can `get` their own redemption once an admin has written it; a missing
  one is refused (not an exception that breaks the page).

## Out of scope
Booth scanning itself, the `runs`/`scans` shapes, the rules (the dashboard's), raising screen brightness
(would need a new dependency), a hard minimum app version.

## Assumptions
- [confirmed by owner, via dashboard Q71/Q72] early claim ends the hunt; faked runs accepted.
- [coordinator's call] confirm dialog before claiming; button wording; brightness hint as text.
- [coordinator's call] after finishing, scans stop entirely (also for booths added later; today those were recorded).

## Stop gates touched
None in the app. The `redemptions` rules change is the dashboard's; we confirm it.
