# 01: Invisible anonymous sign-in
Status: done
Blocked by: none
Spec: ../spec.md
## What to build
Behaviour 1: an `ensureSignedIn()` that waits for auth to be ready, signs in anonymously only when there is no user, times out after 15 s, and returns the uid. Persistence on native through the kv store, on web through the browser. Auth emulator on 8350 in dev.
## Acceptance criteria
- [x] Unit tests: existing user reused (no second sign-in); timeout gives the offline error
- [x] Emulator test (Auth emulator): ensureSignedIn returns a uid; a second call returns the same uid
- [x] Full verify green
## Test seam
Jest; emulator test behind the existing env-var switch.
## Notes
- `src/data/ensureSignedIn.ts` (logic, deps injected) + `src/data/auth.ts` (app wiring) + `getAppAuth()` in `firebase.ts`. Persistence: `authPersistence.native.ts` (kvStore via getReactNativePersistence) / `authPersistence.ts` (web, getAuth default).
- firebase 13 default types omit getReactNativePersistence (react-native build only): declared in `src/firebase-auth-rn.d.ts`. Metro bundles checked: ios has it, web does not. Jest resolves the non-RN build, so do not call the native createAuth in Jest.
- Emulator test needs `src/test-support/nodeFetch.js` because jest-expo mocks global fetch. Run with `FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:8350`. It leaves one anonymous account, never clears.
- 46e70b9. Coordinator: typecheck, lint, 474 tests (emulator tests pass per implementer with the env var). getReactNativePersistence declared locally (RN build only). Native persistence unverified until a device restart (device list).
