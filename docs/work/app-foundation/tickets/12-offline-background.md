# 12: Background, resume and read costs
Status: done
Blocked by: 05, 07, 09
Spec: ../spec.md
## What to build
Prove ticket 08's plan on the web build against the emulators: listeners that must stay live (flags, alerts) close when the app backgrounds and reopen on resume; rarely changing content (menu buttons, categories, calendar) is re-fetched only past its max age; a cold offline start shows cached content with the stale notice. Measure reads per cold start and per resume.
## Acceptance criteria
- [x] A test or scripted check shows listeners detached on background and re-attached on resume
- [x] A cold start with the emulator stopped shows cached alerts, news and calendar with the stale/unavailable notice
- [x] Reads per cold start and per resume recorded in Notes
## Test seam
Scripted check against the emulators; Jest for the lifecycle.
## Notes
- 2026-12-09 (implementer). Checks: `src/__tests__/listener-lifecycle.test.tsx` (real providers, fake sources: flags, alerts, news recent, pinned, categories and an open category all close on background and reopen on active); `scripts/offline-check.mjs online|offline` (web build, seeded emulators, headless Chromium).
- **Read counts.** Method: a dev-only counter in the app (`src/data/diagnostics.ts`, `__mbcReads()` in the browser console) adds the documents the server returned per query: the whole first server answer of each listener, then only changes; cache answers cost nothing. An empty result bills one read in Firestore and shows as 0 here. Seed: 5 alerts, 36 news, 6 categories, 4 menu buttons, 11 calendar events (9 match the query).
  - Cold start, empty cache: **56** (news.recent 30, news.pinned 1, news.categories 6, alerts 5, flags 1, menuButtons 4, calendar 9).
  - Cold start, warm cache (menu and calendar within max age): **43**.
  - Resume, menu and calendar fresh: **43** (same 43: every listener re-reads in full, no persistence). Same cost for the hourly news re-attach (news only: 37).
  - Resume with calendar past 1 h: 52. Also menu past 6 h: 56. (Added from the one-shot counts; not run separately.)
- **Bugs found and fixed.** (1) The flags listener never delivered its server answer on resume (the doc was already in memory, so only metadata changed): added `includeMetadataChanges`. (2) Offline, `getDocs` answered "no documents" from the device and the calendar/menu fetch overwrote the saved copy with an empty list: both now use `getDocsFromServer`, which fails offline. (3) Year-round Home showed cached news with no stale notice: added the news FreshnessNotice.
- **Cold offline start** (emulators stopped, same browser profile). Shots in `screenshots/` (gitignored): `offline-recent-*` (copies minutes old: Alerts and News show "Showing ... saved at"; Home and Calendar show no notice, correctly, as the calendar's 1 h age has not passed) and `offline-aged7h-*` (copies 7+ h old: Home, Alerts, News and Calendar all show the stale notice with cached content).
- **Log noise.** `setLogLevel('silent')` in `firebase.ts`; every listener and one-shot fetch reports failures through `reportFirestoreError`, which stays quiet for `unavailable` (offline) and `console.warn`s anything else (permission-denied, missing index) with the listener's name: visible as a yellow dev toast, not red. Why silent rather than `error`: the SDK's `error` level is exactly what prints the offline retries. Browser "Failed to load resource: ERR_CONNECTION_REFUSED" lines remain; they are Chromium's, not Firestore's.
- ad2e90c verified by coordinator: 357 tests, typecheck, lint; aged-7h offline Home viewed. Fixed along the way: flags not re-delivering on resume (includeMetadataChanges); offline getDocs overwriting the cache with empty (now getDocsFromServer); Home missing the stale notice. Firestore log level silent; non-offline errors go to console.warn via reportFirestoreError.
