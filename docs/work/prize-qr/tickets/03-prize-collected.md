# 03: The completion page shows "Prize collected"
Status: done
Blocked by: 01
Spec: ../spec.md (behaviour 8)

## What to build
When online, the completion page does one read of `redemptions/{runId}` and, when the record exists,
shows "Prize collected" and the tier given (if any). No record, an error (including permission denied,
which is what a missing record returns) or no connection: nothing extra is shown and nothing breaks.

## Acceptance criteria
- [x] Component tests: record present shows "Prize collected" (+ tier); missing, denied and offline show nothing extra
- [x] Emulator test: the attendee can read their own redemption after a rules-off seed writes one; a missing one is refused and handled
- [x] `pnpm typecheck && pnpm lint && pnpm test` pass, plus the emulator suites

## Test seam
Component test on the completion page; emulator test for the read.

## Notes
- Verified 741ca99: full verify 877 pass, emulator 5 suites / 18 tests, no leftover redemptions.
