# 04: No retry busy loop; the QR draws cheaply
Status: done
Blocked by: 03
Spec: ../report.md (performance M1, M2, L1)

## What to build
- The outbox retry timer waits for the item that blocks the queue (the first item still in its backoff), not the
  earliest due time over all items, so it never fires repeatedly with nothing to send.
- The QR is drawn with one view per run of adjacent dark modules in a row (not one per module), and the drawing
  and the payload are memoised so a re-render or the first layout doesn't rebuild them needlessly.
- `scripts/check-dialog-focus.mjs` says in its usage line that the emulators must be in meeting mode
  (`flags/current.appMode`), since the passport runs only then.

## Acceptance criteria
- [x] Controller test: blocked head A (later due) and B behind it (earlier due): one timer for A's due time, no
      zero-delay re-arming, nothing sent before A's time
- [x] Test: the QR for a given matrix renders the same dark cells as before (compare against a module-by-module
      expectation) with far fewer views (assert the count for a known matrix)
- [x] `pnpm typecheck && pnpm lint && pnpm test` pass, plus the emulator suites
## Test seam
Controller and component tests.
## Notes
- Verified 1d12ab1: 43 targeted, full verify 893 pass, emulator 18/18, rules tests 196/196. Review: 0 must-fix.
