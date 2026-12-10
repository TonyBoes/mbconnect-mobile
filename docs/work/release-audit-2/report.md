# Release audit, round 2 (changes since the first audit)

Range: `157266b..main` (owner answers: carousel and name; dashboard rules: alt text, rules-test script; prize QR:
MBCP2, claim a tier, stop scans after finish, strict outbox order, "Prize collected"). 2026-12-10.

## Packages and project checks
- `pnpm audit`: the same 7 advisories as in round 1 (grpc-js via Firestore's Node build, not shipped; minimatch and
  glob in build and test tools). None new. Pass.
- `expo install --check`: up to date. Full verify: 881 pass. Emulator suites: 18/18. Rules tests: 196/196.
- Dialog focus check: passes, but only with the emulators in meeting mode (the passport runs only then). It
  failed at first because the preview is in year-round mode; run again in meeting mode and the mode restored.

## Security: pass (no Critical or High)
- M1 Name/email/church in the code: line breaks and control characters aren't cleaned, there's no length cap on
  name/email at sign-up, and a QR that can't be made would crash the page. A name over 120 characters or an email over
  254 would also make every run write be refused by the rules and dropped (found while checking M1). → ticket 02
- L1 The code holds the attendee's name, email and church in plain text, shown only on their own screen.
  Intended design; noted.
- L2 A refused redemption read is silent. → ticket 02
- L3 The rules-test script only touches its own ports 8356-8359. No action.

## Accessibility: pass after fixes (one Medium)
- M1 A failed claim shows nothing, and after a claim focus isn't moved. → ticket 03
- L1 "Prize collected" may not be announced. L2 The claim button disappears with focus on it. L3 A finished hunt's
  booth page doesn't say why Scan is gone. → ticket 03

## Performance: pass after fixes (two Mediums)
- M1 The outbox retry can re-arm a zero-delay timer while the queue head waits out its backoff (busy loop up to
  15 minutes, foreground only). → ticket 04
- M2 The QR draws one view per module (up to ~12,000), twice on first show. → ticket 04
- L1 The payload is rebuilt on every render. → ticket 04
- Firestore reads added: at most one per visit to the completion page.

## Launch: fail until ticket 01 (two Highs, documentation only)
- H1 `docs/RELEASE.md` has no deploy order: the dashboard's `redemptions` rules and its Prize Desk must be live
  before 27.0.0 is in use, or the desk can't record prizes for 27.x attendees. → ticket 01
- H2 No post-release check for the prize flow. → ticket 01
- M1 Rollback doesn't cover mixed versions and early finishes. M2 The stuck-queue risk with no crash reporting
  (Q24 decided: none for 27.0.0). L1 The required rules version (phone md5) isn't recorded. L2 The rename to mbConnect isn't noted. → ticket 01

## Limits
These checks read the code. They don't replace a test with VoiceOver or TalkBack users, a device run, or a
penetration test.
