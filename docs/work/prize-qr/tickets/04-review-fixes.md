# 04: Review fixes for the prize QR
Status: done
Blocked by: 01, 02, 03
Spec: ../spec.md

## What to build
Fixes from the feature review (main...feat/prize-qr):
1. Field 10 carries `churchOrgId` only when it is 1 to 20 digits; otherwise the run's typed `churchName`
   form is used (same `|`-to-space, trim, 160 rule), so the desk never refuses the code for it.
2. Booth ids whose token would be over 100 characters are left out, like ids with `|` or `,`.
3. Queued writes go out strictly in order: when the item at the head of the outbox is waiting out its
   backoff, nothing behind it is sent. Permanent failures are still dropped, so they don't block the queue.
   Spec behaviour 7 then holds after a failed scan too.
4. Completion page: no empty catch and no new `eslint-disable` for the redemption read. Keep the read
   function stable (e.g. a ref) so the effect has honest dependencies, and say in a comment why a failed
   read shows nothing (the record is optional; the page must not break or nag).

## Acceptance criteria
- [x] Unit tests: a non-digit or 21-digit `churchOrgId` gives the typed-name form; a valid one still gives field 10 only
- [x] Unit test: an id whose token would exceed 100 characters is left out
- [x] Unit/controller test: scan A fails (transient) and backs off, the run queued after it is not sent until A has been sent
- [x] No `eslint-disable` added by this feature in CompletionPage; no empty catch
- [x] `pnpm typecheck && pnpm lint && pnpm test` pass, plus the emulator suites

## Test seam
Domain tests on the builder and outbox; controller test on flushing.

## Notes
- Verified 76fa8c4: full verify 881 pass, emulator 5/18, no eslint-disable added, no dependency change.
