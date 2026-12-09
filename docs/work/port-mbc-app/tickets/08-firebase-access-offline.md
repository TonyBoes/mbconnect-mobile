# 08: Firebase access and offline
Type: decision
Status: done
Blocked by: 02, 03
Spec: ../map.md
## What to build
How the app reaches Firestore and Auth, and what it does offline. Questions:
- Which Firebase client: the JS SDK, or a native SDK (which needs a development build)?
- How the app's offline behaviour today is matched: cached content, bundled fallback data, the passport outbox, baptism transactions that never queue.
- Where cache and outbox state live.
- How the app is pointed at the emulators in development, and at the real backend later.
Each option is checked against the dependency rule and the Expo Go question.
## Acceptance criteria
- [ ] Owner's choice recorded with the trade-offs it accepts
- [ ] Any new dependency it implies has the owner's explicit approval recorded
## Test seam
Owner's recorded answer; later proved by an emulator test in the spec.
## Notes
- 2026-12-08 decided (owner): **Firebase JS SDK** (`firebase` package approved).
  - Content is cached by the app itself in `expo-sqlite/kv-store` (Expo SDK, in stack), with the existing fresh/stale/unavailable notice and bundled fallback data.
  - Anonymous auth is persisted through `getReactNativePersistence` with the same store.
  - Read costs are kept close to today's: rarely changing content (bulletins, media, menu buttons, categories, calendar) is fetched, cached with a timestamp and re-fetched only past a maximum age; the listeners that must stay live (flags, alerts, hunts, booths) close when the app backgrounds and reopen on resume.
  - Passport outbox and online-only baptism transactions keep their current mechanics.
  - To prove against the emulators once scaffolded: uid survives a restart; cache serves a cold offline start; reads per resume measured.
Checked 2026-12-08, after expo.fyi, rnfirebase.io and firebase.google.com were allowed:
- **Auth persistence (JS SDK).** `expo.fyi/firebase-js-auth-setup` redirects to `github.com/expo/fyi/.../firebase-js-auth-setup.md`. It says to use `initializeAuth(app, { persistence: getReactNativePersistence(store) })`, where the store is any object with `getItem`, `setItem` and `removeItem` (the "custom persistence manager" example). `expo-sqlite/kv-store` has that shape, so the AsyncStorage package isn't needed. Still to prove at runtime: the anonymous uid surviving a restart.
- **React Native Firebase on web** (`rnfirebase.io/platforms`): off iOS/Android it falls back to the Firebase JS *Lite* Firestore SDK, which has no `onSnapshot` and no offline persistence. mbc-app's content is listener-based, so the agent's web-build tests couldn't exercise it. RNFB cannot run in Expo Go (`rnfirebase.io` install page). On iOS/Android its Firestore persistence is native (`rnfirebase.io/firestore/usage`, "Platform notes"). From v26 it requires the New Architecture.
- **Billing** (`firebase.google.com/docs/firestore/pricing`, listener billing): with offline persistence, a listener is billed as a brand-new query only after more than 30 minutes disconnected; without it, on every reconnect. With the JS SDK on React Native (no persistence), every cold start and every reconnect re-reads each listened query in full, including mbc-app's hourly news and calendar re-attach. That's a cost to plan around, not a user-facing loss.
- Coordinator recommendation to the owner: the Firebase JS SDK, with an app-level content cache in `expo-sqlite/kv-store`. It runs in Expo Go (the owner's testing choice) and in the web build. Awaiting the owner's decision and approval of the `firebase` package.
