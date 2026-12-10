# 01: The completion code carries the booth list and church (MBCP2)
Status: done
Blocked by: none
Spec: ../spec.md (behaviours 1-4); format: ../handoff-2026-12-10.md §1

## What to build
The completion page shows an MBCP2 code built from local state, offline included, and the QR is drawn
as large as the screen allows with a brightness hint.

## Acceptance criteria
- [x] Unit tests on the payload builder: 11 fields; fields 1-8 identical to today's MBCP1 values; booths
      in visit-time order, each once; tokens 5 characters when unique, longer on a shared start, the whole id
      for `booth1` beside `booth10`, ids shorter than 5 whole; tokens unique against every booth the app
      holds plus visited ids; ids with `|` or `,` left out; at most 100 tokens (oldest kept); picked church
      gives only field 10; typed church gives only field 11 with `|` replaced by a space, trimmed, cut to 160;
      no church gives both empty; no visits gives an empty field 9
- [x] The handoff's two examples are reproduced by a test (same inputs, same string)
- [x] Component test: the completion page encodes the MBCP2 string; QR stays black on white in dark mode
- [x] QR size: at least 280 and at most 400 points, limited by the content width; brightness hint shown
- [x] Screenshot of the completion page (web) with a 13-booth finish, light and dark
- [x] `pnpm typecheck && pnpm lint && pnpm test` pass

## Test seam
Domain unit tests on the builder; component test on the completion page.

## Notes
- Church fields come from `attendee.churchOrgId` / `attendee.churchName` (the values the run is built from).
- QR size is `min(400, content width)`, 280 until first layout; the white square fills the content width and modules are whole points.
- Passport only runs in meeting mode: the screenshot script needs `flags/current.appMode` = `meeting` while it runs (the emulator is on `yearRound`; I set it to meeting for one run and restored it). Script now pads the finish to 13 booths with made-up 20-character ids.
- Screenshots: screenshots/passport-complete-{light,dark,fs200-light,fs200-dark}.png (gitignored).
- Verified b2d7198: 77 targeted, full verify green, emulator 14/14, appMode restored to yearRound.
