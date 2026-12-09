# 02: Hunts, booths and sync
Status: done
Blocked by: 01
Spec: ../spec.md
## What to build
Behaviour 7 and the data half of 1: hunts (`active == true`) and booths listeners (booths only once a run exists), closed in background; cached for offline; the outbox flush with its triggers, using invisible sign-in; the emulator seed for two hunts with known codes.
## Acceptance criteria
- [x] Emulator tests (rules on): a run create and update and a scan create succeed with the app's ids; a write for another uid is dropped
- [x] Tests: flush triggers, backoff skip, transient error stops the loop, listeners close on background
- [x] Seed runs against the emulator; raw codes recoverable from the seed string
## Test seam
Jest; emulator tests.
## Notes
- Built: `src/data/passportController.ts` (record, listeners, outbox flush; `change(fn)` for screens, `flush(reason)` for screen-open triggers), `passportSource.ts` (Firestore side, `passportSource` for the app), `scripts/seed/passport.mjs` + `seed.mjs` (`--seed`, default `mbc-passport-test`; `--only passport` writes just hunts and booths; codes to gitignored `screenshots/booth-codes.csv`). Back online = a server (not cache) hunts snapshot or resume; no online package. Not built: the provider that mounts the controller (`bindToAppState`) and the start-hunt helper (sign in + fetch booths + `startRun`): ticket 03.
- Emulator tests: `FIRESTORE_EMULATOR_HOST=127.0.0.1:8349 FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:8350 pnpm jest src/__tests__/passport-emulator`. Rules quirk: a rules-checked `get` of a run that does not exist errors (rules read `resource.data`); the app never does that.
- 0d479b4. Coordinator: full verify green. Seed: `--only passport`, codes in gitignored screenshots/booth-codes.csv. "Back online" = a server hunts snapshot or resume. Provider and start-hunt helper moved to 03.
