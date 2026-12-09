# Passport (Scavenger Hunts)

## Problem
The meeting's booth scavenger hunt has no screens in the new app; the "Scavenger Hunts" tile is left out of the
meeting Home.

## Outcome
During the meeting, an attendee opens "Scavenger Hunts" from the meeting Home, signs up for a hunt (church, name,
email, consent when the hunt shares with booths), checks off booths by scanning or typing the booth worker's code,
sees progress and tiers, and on finishing shows a completion code at the prize desk. It works on bad venue wifi:
progress is kept on the phone and synced when the connection returns. Signing in is invisible (anonymous, Q1).

## Behaviours (texts, rules and order exactly as mbc-app; reference notes in Decisions)
1. Entry: the meeting Home "Scavenger Hunts" tile shows when at least one hunt is listed or a run is saved on the
   phone. Hub with the empty state, intro, "Your Hunts" / "Available" / "Completed" sections and "Changes waiting to
   sync"; exactly one listed hunt opens directly.
2. Hunt details and sign-up: description, how it works, prizes and tiers, redeem location, scanning window; form
   with the church field (the Baptisms picker), full name, email; consent checkbox only in `booths` sharing mode;
   privacy policy link; Start; the three start errors and the two not-found states.
3. Hunt in progress: milestone card, "Still to Visit" / "Visited" grids, Scan button only while scanning is open and
   the hunt isn't complete, "Your information" with Edit / Save, consent line, completion banner.
4. Booth page: image, name, location, description, Visited chip with date or "Not visited yet" with "Scan this
   booth" / "Scanning isn't open right now.", not-found state.
5. Scan by typing the code ("Booth code", normalisation to `MBCB1:XXXX-XXXX-XXXX-XXXX`, SHA-256 against the booth's
   `codeHash`) and the seven result dialogs with their buttons. Camera scanning is ticket 07 (waits on Q14).
6. Completion: latches when every booth is visited (also after a booth-list change), tier latched then; page with
   name, tier and prize, "Code: XXXXXX" (first 6 hex of SHA-256 of `huntId_uid`, uppercased), "Take this screen
   to: …". The QR code is ticket 08 (waits on Q14); until then the 6-character code stands alone.
7. Offline and sync: state kept on the phone (one record, as mbc-app's v2 shape); writes to `runs` and `scans` go
   through an outbox with deterministic ids, retried with backoff (5 s doubling, max 15 min), flushed on the same
   triggers as mbc-app (after each change, on opening the hub/hunt/completion, on resume, when back online);
   permission-denied / invalid-argument / failed-precondition drop the item; 15 s write timeout.

## Decisions
- Reference: `/var/home/tony/sbx-refs/mbc-app-935e971` passport pages and services; data contract
  `docs/work/port-mbc-app/research/02-data-contract.md`; scout notes in this folder's tickets.
- Hunts and booths listeners close in the background like every other listener here (mbc-app never closed them);
  they reopen on resume.
- SHA-256: port mbc-app's pure-JS implementation (no package). No migration from the old app's saved state (ticket
  12 decision). No "online" package: offline is learned from failed writes, as elsewhere in this app.
- Seed: port the snapshot's passport seed with a fixed `--seed` so tests know the raw codes; one `internal` hunt and
  one `booths` hunt; scanning window open around "now" in the emulator.
- Shapes and rules unchanged.

## Test seams
Pure domain tests (state, matching, tiers, completion, code, normalisation, outbox policy); emulator tests with
rules on for run and scan writes; Jest screen tests; web screenshots light, dark, 200%.
Misses: camera scanning, a real venue network, persistence across an app restart on a phone.

## Out of scope
Prize-desk tooling (dashboard). Booth worker features.

## Stop gates touched
New packages for tickets 07-08 (Q14).
