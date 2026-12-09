# 01: Release build starts and fails gracefully
Status: done
Blocked by: none
Spec: ../spec.md
## What to build
Behaviours 1 and 2.
## Acceptance criteria
- [x] Test: dev uses the emulators; release with env values uses them and never the emulators; release without values gives a "not configured" state, no throw at import or first read
- [x] Test: the root error boundary shows a message and Try again, and Try again re-renders
- [x] Full verify and emulator suites green; web build still works against the emulators
## Test seam
Jest; web build.
## Notes
Not configured: Firestore kept offline (disableNetwork) so existing unavailable/stale states show, plus a danger Banner above the drawer. Auth in that state still tries the network and fails as an offline/submit error (placeholder key). Env names: EXPO_PUBLIC_FIREBASE_{API_KEY,AUTH_DOMAIN,PROJECT_ID,APP_ID} required; STORAGE_BUCKET, MESSAGING_SENDER_ID, MEASUREMENT_ID optional.
- fb627a4. Verifier green (788 + 14 emulator). Env names EXPO_PUBLIC_FIREBASE_{API_KEY,AUTH_DOMAIN,PROJECT_ID,APP_ID} required. Without them Firestore stays offline and a danger banner shows. pnpm screenshot hangs on networkidle: fix the script.
- pnpm screenshot fixed: waits for 'load' plus 3 s instead of networkidle (scripts/screenshot.mjs).
