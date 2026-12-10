# Rules tests

`rules.test.mjs` is mbc-app's Firestore rules suite (196 tests), copied from
`scripts/rules-tests/rules.test.mjs` in the mbc-app snapshot. Only two lines differ: the emulator port
(env `RULES_PORT`, default 8356) and the rules path (env `RULES_FILE`, default `../../firestore.rules`),
plus the import of the shim below, and one test payload: "an unknown extra field is REFUSED" in
`redemptions` uses `prize` instead of `shareConsent`, which the dashboard's rules allow from 2026-12-10 (MBCP2).

`rules-unit-testing-shim.mjs` stands in for `@firebase/rules-unit-testing`, which this repo does not
depend on. It is built on the `firebase` compat SDK the app already has.

Run: `scripts/rules-tests/run.sh [rules-file]`. It starts a separate Firestore emulator on 8356-8359
(the owner's emulators on 8348-8355 are untouched), runs `node --test`, and stops the emulator, also on
failure. Exit code is non-zero if any test failed.

When a rules file comes from the dashboard team, failures of tests whose payloads predate a dashboard
shape change are expected. Read each failure one by one before judging the rules.
