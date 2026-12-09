# 01: Invisible anonymous sign-in
Status: in-progress
Blocked by: none
Spec: ../spec.md
## What to build
Behaviour 1: an `ensureSignedIn()` that waits for auth to be ready, signs in anonymously only when there is no user, times out after 15 s, and returns the uid. Persistence on native through the kv store, on web through the browser. Auth emulator on 8350 in dev.
## Acceptance criteria
- [ ] Unit tests: existing user reused (no second sign-in); timeout gives the offline error
- [ ] Emulator test (Auth emulator): ensureSignedIn returns a uid; a second call returns the same uid
- [ ] Full verify green
## Test seam
Jest; emulator test behind the existing env-var switch.
## Notes
