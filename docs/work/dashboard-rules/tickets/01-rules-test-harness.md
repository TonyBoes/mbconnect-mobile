# 01: Run mbc-app's rules tests against any rules file
Status: done
Blocked by: none
Spec: none (tooling; see "What to build")

## What to build
The dashboard team sends new `firestore.rules` files and asks us to run mbc-app's 196 rules tests
(`/var/home/tony/sbx-refs/mbc-app-935e971/scripts/rules-tests/rules.test.mjs`) against them. Those
tests import `@firebase/rules-unit-testing`, which this repo does not have, and adding it is a new
dependency (not allowed without asking). A working stand-in exists in the coordinator's scratch folder:
`/tmp/claude-1000/-var-home-tony-Development-mbconnect-mobile/0f60e60c-3696-4d3d-afed-9264e80b68ab/scratchpad/rules-run/`
(`node_modules/@firebase/rules-unit-testing/index.mjs` is the shim, built on the `firebase` compat SDK
the app already has; `emu/firebase.json` is a separate Firestore emulator on 8356, hub 8357, logging 8358,
websocket 8359, UI off). With it the suite gave 196/196 on our `firestore.rules`.

Move that into the repo as one command, `scripts/rules-tests/run.sh [rules-file]` (default: the repo's
`firestore.rules`), that:
- starts the separate emulator on 8356–8359 (never touch 8348–8355: the owner's preview and seeded
  emulators run there), with proxy variables unset as in `dev-notes/sandbox-setup.md` §6;
- runs the suite with `node --test` against the given rules file;
- stops that emulator (process group, then any listener left on 8356–8359), also on failure;
- prints the node test summary and exits non-zero if any test failed.

Keep a verbatim copy of mbc-app's `rules.test.mjs` with only the port line changed (read the port from
an env var, default 8356) and the rules path taken from an env var. Add a short README saying where the
tests come from, that the shim stands in for `@firebase/rules-unit-testing`, and that failures of tests
whose payloads predate a dashboard shape change are expected and must be read one by one.
No new dependency, no change to `package.json` dependencies. Keep the shim out of `node_modules`
(e.g. resolve it with an import map or a relative import in the copied test, whichever is simplest).

## Acceptance criteria
- [x] `scripts/rules-tests/run.sh` on the repo's `firestore.rules`: 196 pass, 0 fail, exit 0
- [x] `scripts/rules-tests/run.sh docs/work/dashboard-rules/handoff-2026-12-10/firestore.rules`: 184 pass, 12 fail, exit non-zero
- [x] After either run, nothing listens on 8356–8359, and 8348–8351 still listen
- [x] `pnpm typecheck && pnpm lint && pnpm test` still pass (the new files must not be picked up by Jest or break lint)

## Test seam
The two runs above.

## Notes
- Done in e1765fd. Verified: 196/196 on the repo's rules; 184/12 on the handoff file (the 12 are admin writes with
  pre-shape-check payloads, a wrong-shape boothCodes write, and church delete, all intended); ports clean; full verify green.
  Jest ignores `scripts/rules-tests/` (config only).
