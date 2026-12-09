# 02: Data contract (research)

Snapshot: `/var/home/tony/sbx-refs/mbc-app-935e971` (read-only). Paths below are relative to it unless stated.
Ownership: shapes and rules belong to mbconnect-dashboard; this describes, it proposes no change.
Trust order used: `firestore.rules` and code over `dev-notes/*`. Where they disagree it is flagged "DOCS WRONG".
Abbreviations: `R:n` = `firestore.rules` line n. `DS:n` = `src/app/services/data.service.ts`. `BS:n` = `baptism.service.ts`.
`PS:n` = `passport.service.ts`. `PR:n` = `passport-repository.service.ts`.

## 0. Corrections to the map (read first)

### Collections or documents the app touches that are NOT in the map table
None. A grep of every `collection(`, `doc(`, `docData`, `getDoc(s)`, `onSnapshot`, `setDoc`, `runTransaction` call in `src/`
(non-spec) finds exactly the 16 entries in the map table and no others. Only `@angular/fire/{app,auth,firestore}` are
imported: no Storage SDK, no Functions, no Remote Config, no Messaging. Related non-Firestore network use:
- Vimeo thumbnail lookup: `GET https://vimeo.com/api/v2/video/<id>.json` per media item lacking `thumb` (DS:459-475).
  Host not reachable/needed for this research; port will need a decision (map ticket 03/08).
- Firebase Storage URLs appear only as plain strings in `image` fields (menuButtons etc.), never through the SDK.
- Firebase Auth is used (anonymous only).

### Entries in the map table that are wrong or incomplete
- `flags` `read`: correct, but the map omits that `flags` has no data-shape validation and that **only the doc `flags/current` is
  read** (DS:253). Also read (not listed): the whole `flags` field set below includes `meetingStart`, `meetingEnd`, `appMode`.
- `hunts`: "live listener" is right. Also a one-shot `fetchActiveHunts()` exists (PR:35) but is **unused** (no caller outside spec).
- `booths`: "live listener" is right, but it is attached lazily, only once a hunt is in progress, plus one one-shot `getDocs`
  at `startHunt` (PR:64, PS:260-266). The query is the whole collection, not per hunt.
- `baptismUpdates` "read + write (transaction)": the app never lists or reads updates for display. Its only read is
  `tx.get(updateRef)` for the "did my earlier attempt land" idempotency check (BS:122, 133). Effective access: get-of-own-id + create.
- `baptismSubmitters` "read + write": read is `tx.get` of own doc inside the transaction (BS:123). Correct.
- `baptismTotals` "read + write": read is a one-shot `getDoc` per church (BS:110) plus `tx.get` inside the write transaction
  (BS:135). There is no listener.
- `churches`: "read" is a one-shot `getDocs` of the whole collection (about 1691 docs per `dev-notes/church-list.csv`),
  cached in memory for the session, only when the church-picker modal opens (BS:106, church-info-modal.component.ts:118). Used by the
  baptisms flow; the passport start screen also stores `churchOrgId` (see `runs`).
- `news`: map says "read"; omits that the rule rejects any query not constrained by `publishAt <= now` (R:39-44).
- The "In the rules but not used by the app" list is right: `admins`, `workers`, `formerStaff`, `boothCodes`, `redemptions`,
  `newsDrafts` have no client code in the app (grep clean). Not in the rules or the map: no other collections.

### Where `dev-notes/` disagrees with code and rules (trust code and rules)
1. **Alerts/bulletins year filter.** `data-models.md`, `admin-tool-firestore-contract.md` and `firestore-budget.md` variously say
   alerts filter on the compiled-in `initFlags.year` and bulletins on `flags.year` read at construction. Code: both filter on
   `effectiveYear$ = flags.year ?? initFlags.year`, reactive to the live flags doc (DS:286, 452, 497). `offline-cache-and-year-plumbing.md`
   "Slice 2" describes this correctly.
2. **Alerts tab badge.** The contract note says the badge is "driven directly off the alerts collection" and "presence alone flips it".
   Code: badge = count of year-filtered alert ids not in a locally stored "seen" set (`alerts.seen`, DS:32-33, 277-286, 333-357,
   tabs.page.ts:33). `flags.alerts` is read by nothing (grep clean).
3. **Forced-update baseline.** Contract note says compiled `versionIOS/Android` = `'260000'`. `src/app/data/init-flags.ts` has `'262000'`;
   `scripts/passport-seed/generate.mjs:38-39` seeds `'260000'`. Comparison is `parseFloat(remote) > parseFloat(initFlags.version*)`
   (tabs.page.ts:46,50), so the seed never triggers an update prompt.
4. **`admins` write.** Docs say `allow write: if false` for every client. Rule is `isAdmin() && uid != request.auth.uid` (R:52-57).
5. **Flags model in `data-models.md`** lists `year: number` (required) and omits `meetingStart`, `meetingEnd`, `appMode`. Code (flags.model.ts)
   has `year?` and the three extra fields.
6. **`PassportLocalState` in `data-models.md`** is v1 (`activeHuntId`, global `shareConsent`). Code is v2 with per-run `shareConsent`, `tier`
   latched at completion, `migrateState` (PS:81-114). `ScanResult` also gained `hunt-not-started`, `window-closed`, and `other-hunt.otherHunts`.
7. **Passport seed README** claims `flags.json` includes `meetingStart`/`meetingEnd`/`appMode: "auto"`. `generate.mjs:36-46` FLAGS has none of
   them (only alerts, livestream, livestreamLink, versions, links, year). Result: against the emulator the app resolves to `yearRound`
   mode unless the flags doc is edited.
8. **Rules deploy status.** `admin-tool-baptisms.md` says baptism rules "written and tested but not yet deployed". `dashboard-requests.md`
   says the dashboard now owns deploys. Whether the live project currently has these rules: **unknown** (checked: both notes, no deploy log in snapshot).
9. **`dev-notes/data-models.md` table row for `media`** says "filtered to !hold and sorted ascending by priority"; code sorts year desc, then event rank (am, pc, other), then priority (`compareMedia`, DS:41-46).

### Anonymous-auth dependencies (decision-relevant)
- Reads need **no auth** for: `flags`, `alerts`, `bulletins`, `media`, `menuButtons`, `news` (time-bound query), `newsCategories`,
  `calendarEvents`, `churches`, `hunts`, `booths`, `baptismTotals` (R:30-48, 193-196, 263-294). An unsigned-in client can read all of the app's read paths.
- Anonymous sign-in is needed only for writes: `runs`, `scans`, `baptismUpdates`, `baptismSubmitters`, `baptismTotals` (create/update). Sign-in is
  lazy: `ensureSignedIn()` runs at first `startHunt`, at each outbox flush, and at baptism submit (PR:26-33, BS:99-104, PS:430-434).
- Native persistence: `initializeAuth(..., indexedDBLocalPersistence)` on native, `getAuth()` on web (main.ts:28-37).
- **Observation (unverified by test):** the run/scan payload carries `uid` copied from local state at `startHunt` (PS:269-290). The flush never compares it
  to the current `auth.currentUser.uid`. If the anonymous identity is lost (reinstall, cleared auth storage) while local state survives, writes would fail
  `owns(request.resource.data.uid)` with `permission-denied`, and `permission-denied` is in `PERMANENT_ERROR_CODES` so the item is silently dropped (PS:21, 443-446).

---

## 1. `flags` (doc `current`)

- Read: `docData(doc(db,'flags/current'))`, one always-on listener, attached in `initDataService()` at app start (DS:253, 259, 291-303, 599-603).
  No query. Missing doc emits `undefined`, replaced by bundled `initFlags` (DS:602). Initial `flagSubject` value is `initFlags` (DS:265), so first paint uses bundled defaults.
- Writes: none. Rule: `allow read: if true; allow write: if isAdmin()` (R:33). Anonymous: read yes, write no. No shape validation.
- Fields: see section 17 (flags document reference).

## 2. `alerts`

- Read: whole-collection listener via hand-wrapped `onSnapshot(..., {includeMetadataChanges:true})` (DS:252, 257, 323-331), attached at start.
- Fields read (alert.model.ts): `id` (attached from doc id), `title`, `subtitle?`, `content`, `priority` (number), `webLink?`, `webLabel?`, `pdfLink?`,
  `pdfLabel?`, `thumb?`, `color?`, `year` (number).
- Year scoping: client-side `item.year == effectiveYear` (loose `==`), sorted by `priority` ascending (DS:487-500). No server filter, so every year's alerts download.
- Local state: seen ids in local KV key `alerts.seen` (JSON string array, capped 500, oldest dropped, DS:32-33, 346-357). Unread count = year-filtered alerts with an id not in seen.
  `markAlertsSeen()` called only by the alerts page. Per-collection `sync.lastSyncedAt.alerts` stored when a non-cache snapshot arrives (DS:429-436).
- Rule: `allow read: if true; allow write: if isAdmin()` (R:32). Anonymous: read yes.

## 3. `bulletins`

- Read: whole-collection listener at start (DS:251, 256, 438-457). Fields: `title`, `link` (PDF URL), `revision?`, `year?`, `priority`.
- Year scoping: client-side `item.year == effectiveYear`, then priority ascending. A bulletin with no `year` never shows (DS:452).
- Rule: `allow read: if true; allow write: if isAdmin()` (R:31). Anonymous: read yes.

## 4. `media`

- Read: whole-collection listener, attached lazily by `initMedia()` when the media page first opens (DS:250, 255, 309-313, 459-485).
- Fields (media.model.ts): `id` (attached), `year`, `videoLink?`, `audioLink?`, `thumb?`, `title`, `speakerName`, `priority`, `notes?`, `event`, `hold`.
  App ignores `notes`. `event` ranking: 'am' = 0, 'pc' = 1, other = 2 (DS:21-29).
- Filtering: `hold` items dropped; sort year desc, event rank asc, priority asc (DS:41-46, 480). **Not** filtered by flags year; the media page offers its own
  year segment (media.page.ts:114-124).
- Side effect: items lacking `thumb` with a `videoLink` fire an HTTP GET to Vimeo (DS:466-475); id regex `external/(\d+)\.` (`getVimeoID`, DS:614).
- Rule: `allow read: if true; allow write: if isAdmin()` (R:30). Anonymous: read yes.

## 5. `menuButtons`

- Read: whole-collection listener at start (DS:258, 504-511). Fields (menu-button.model.ts): `id`, `label`, `active`, `priority`, `icon?` (must be one of the 20 curated Ionicons
  names else falls back to `link`), `image?` (Storage URL), `link`, `linkType: 'web'|'pdf'`.
- Filtering: `active === true`, sort priority then label. **No year scoping** (documented as deliberate, DS:202). Cache guard: an empty snapshot `fromCache`
  does not wipe held buttons (DS:509).
- Rule: `allow read: if true; allow write: if isAdmin()`, unvalidated (R:36-38). Anonymous: read yes.

## 6. `news`

- Queries (all listeners, each carries a `publishAt <= bound` constraint; bound = now - 5 min, retried with now - 5 min - 1 h, then - 1 day on `permission-denied`; DS:123-141, 516-549):
  - recent: `where publishAt <= bound`, `orderBy publishAt desc`, `limit 30` (DS:519-520)
  - pinned: `where pinned == true`, `where publishAt <= bound`, `orderBy publishAt desc`, `limit 10` (DS:522-523); failure is swallowed so recent still shows (DS:524-528)
  - per-category (News page chip): `where category == id`, `publishAt <= bound`, `orderBy desc`, `limit 30` (DS:566-574); live only while that chip is selected.
- Merge: dedupe by id, drop `expiresAt <= now` (client side), pinned first then `publishAt` desc (DS:145-153).
- Re-attach: every hour and on app resume (DS:131, 591-597) because the bound is fixed per attach.
- Fields (news-item.model.ts): `id`, `title`, `summary`, `body` (restricted Markdown), `publishAt` (Timestamp), `expiresAt?`, `image?`, `link?`, `linkLabel?`, `linkType?: 'web'|'pdf'`, `category?` (a `newsCategories` doc id),
  `pinned?`, `issue?`, `updatedAt?`, `updatedBy?` (last two unused by the app).
- Indexes the app needs (`firestore.indexes.json`): `news(pinned asc, publishAt desc)`, `news(category asc, publishAt desc)`, `calendarEvents(active asc, end asc)`. The plain recent query uses the automatic single-field index.
- Rule (R:39-44): `allow read: if isAdmin() || resource.data.publishAt <= request.time; allow write: if isAdmin()`. Anonymous: **read only with a query provably constrained to `publishAt <= request.time`**;
  an unconstrained list, or a bound in the future by server clock, is refused whole. A doc missing `publishAt` is unreadable. The device clock must not be ahead; hence the 5-minute margin and retries. Verified by `scripts/rules-tests/rules.test.mjs:187-268`.

## 7. `newsCategories`

- Read: whole-collection listener at start (DS:552-562). Fields: `id`, `name`, `image`, `order`, `active`. Active-only for filter chips and labels; inactive still supply placeholder images (news-category.model.ts:23-38). Cache guard against empty snapshot (DS:556).
- Rule: `allow read: if true; allow write: if isAdmin()` (R:46). Anonymous: read yes.

## 8. `calendarEvents`

- Query: `where active == true`, `where end >= now - 90 days`, one listener (DS:577-581). Re-attached hourly and on resume (DS:591-597). Sort start asc then title (DS:171-173). Past/upcoming split client-side by `calendarEventEnded`.
- Fields (calendar-event.model.ts): `id`, `title`, `start` (Timestamp), `end` (Timestamp, always written), `allDay?` (00:00 America/Chicago on first and last day), `location?`, `address?`, `summary`, `details?` (Markdown), `category?`
  (one of Training, Regional, Camp, Deadline, Annual Meeting), `registrationUrl?`, `url?`, `image?`, `active`, `seriesId?`, `updatedAt?`, `updatedBy?`.
- Rule: `allow read: if true; allow write: if isAdmin()` (R:48). Anonymous: read yes. Index required (above).

## 9. `churches`

- Read: one-shot `getDocs(collection(db,'churches'))` of all docs, 15 s timeout, filtered `active !== false`, sorted by name, cached for the session; an empty result is not cached (BS:105-108, 237-255).
  Triggered by the church-info modal (church-info-modal.component.ts:118).
- Fields (baptism.model.ts): `orgId` (string, equals doc id by convention), `name`, `city`, `active`. Search is local (`searchChurches`, BS:161-187).
- Rule: `allow read: if true; allow write: if isAdmin()` (R:193-196). Anonymous: read yes.
- Seeded by `scripts/import-churches` (section 20).

## 10. `hunts`

- Read: live query `where active == true` via hand-wrapped `onSnapshot` (PR:48-62), attached once in `PassportService.init()` (PS:224-231, 456-461). `fetchActiveHunts()` exists but unused.
- Fields (hunt.model.ts): `id`, `name`, `description`, `instructions`, `prizeDescription`, `prizeTiers?: {threshold:number,name:string,prize:string}[]`, `redemptionLocation`, `image?`, `active`, `startDate?`, `endDate?`
  (date-only `YYYY-MM-DD` compared in device-local calendar, or full ISO instant; end inclusive; unparseable never blocks; PS:36-76), `sharingMode: 'internal'|'booths'`, `disclaimerInternal`, `disclaimerBooths`.
- Local behaviour: copy persisted in local state `availableHunts`; each run pins a snapshot of the hunt and re-pins when the live copy changes (PS:497-508). Empty cached snapshot never wipes a non-empty list; a server-confirmed empty list does (PS:486-491). Date window gates scanning only, not visibility (PS:36-76).
- Rule: `allow read: if true; allow write: if isAdmin()` (R:34). Anonymous: read yes.

## 11. `booths`

- Reads: `getDocs(collection('booths'))` once inside `startHunt` (PS:260-266, PR:64-67), then a live `onSnapshot` on the whole collection (all hunts' booths), attached lazily when any run exists or at the end of `startHunt` (PS:468-482, PR:73-84).
- Fields (booth.model.ts): `id`, `name`, `description`, `location`, `image?`, `codeHash` (SHA-256 hex of the raw code including dashes; raw code never stored here), `huntIds: string[]`.
  Booth counted for a hunt only if `huntIds` includes it (PS:174-176).
- Local behaviour: the booth list is copied into each run's local state. An empty snapshot is ignored regardless of `fromCache` (asymmetric with hunts, deliberate, PS:486-490). Completion re-latches on booth list changes (PS:493-520).
- QR: `MBCB1:<code>`; code trimmed, hashed with `sha256Hex` (WebCrypto, with a pure-JS fallback for non-secure contexts, passport-crypto.ts:1-95), compared to `codeHash` (PS:358-364).
- Rule: `allow read: if true; allow write: if isAdmin()` (R:35). Anonymous: read yes. Raw codes sit in admin-only `boothCodes` (R:85-87), which the app never touches.

## 12. `runs` (write)

- Doc id: `${huntId}_${uid}` (`runIdFor`, PS:122-124). Written via `setDoc(doc(db,'runs',docId), data)` with no merge (PR:86-89), always the full document.
- Written: at `startHunt` (PS:268-291); every identity edit re-queues all runs (`updateAttendee`, PS:297-320); every consent change (`setShareConsent`, PS:322-343); at completion latch (`latchCompletion`, PS:521-547).
  `dev-notes/admin-tool-firestore-contract.md` says the run is "written exactly twice"; in code it can be re-sent after any edit.
- Fields (exact key set; `hasOnly` plus `hasAll` over 12 required, `churchOrgId` optional): `id`, `huntId`, `uid`, `name`, `email`, `churchName`, `churchCity`, `shareConsent` (bool), `startedAt` (ISO string),
  `completedAt` (string|null), `tier` (string|null), `visitedCount` (int), `totalBooths` (int), `churchOrgId?` (null or digit string 1-20 chars). The app always sends `churchOrgId` (null when typed by hand, PS:583-592).
  Timestamps are **ISO strings, not Firestore Timestamps**.
- Rule (R:90-135):
  - create: `request.auth.uid == data.uid`, `runId == huntId + '_' + auth.uid`, `data.id == runId`, `validRun` (R:90-108: string length caps id 200, huntId 100, uid 128, name 120, email 254, churchName 160, churchCity 100, startedAt/completedAt 40, tier 100; counts int 0-1000).
  - update: owner only, `uid` and `huntId` unchanged, `id == runId`, `validRun`.
  - get/list: admin, worker, or owner (`resource.data.uid`). Client list would need a `uid ==` filter. The app never reads runs.
  - delete: admin only.
- Anonymous: may create/update only own run under the deterministic id. Frozen shape per `admin-tool-firestore-contract.md` (new required key would break all installs; code confirms `hasAll` at R:94).
- Year scoping: none. Hunt id scopes a run.

## 13. `scans` (write)

- Doc id: `${huntId}_${uid}_${boothId}` (`scanIdFor(runId, boothId)`, PS:126-128). `setDoc` via outbox, created once on first accepted scan per booth (PS:371-393).
- Fields (exact): `id`, `runId`, `huntId`, `boothId`, `uid`, `scannedAt` (ISO string).
- Rule (R:137-146): create/update iff `auth.uid == data.uid`, `data.runId == huntId + '_' + auth.uid`, `scanId == runId + '_' + boothId`, `data.id == scanId`, `validScan` (R:109-114, length caps). Read: admin or owner. Delete: admin.
  Re-writing the same scan with identical data succeeds (idempotent retry; test rules.test.mjs:697).
- Anonymous: create/update own scans only. Note: **no rule checks that the scan's run exists, that the booth exists, or that the hash matched**; validity is client-trusted.

### Passport outbox mechanics (applies to `runs` and `scans`)
- Local state is the source of truth, stored as one JSON blob in the KV store under key `passport.state.v1` (Capacitor Preferences), version 2 (PS:14, 599-615). Contains `uid`, `attendee`, `availableHunts`, `hunts` (progress incl. cached booths, visits, `completedAt`, `tier`, `shareConsent`), `outbox`.
- `OutboxItem {collection:'runs'|'scans', docId, data, attempts, lastAttemptAt}`. `enqueue` replaces an existing item with the same docId, keeping attempts and lastAttemptAt (PS:621-627).
- Flush triggers (never on a timer, never concurrent): after start, scan, attendee edit, consent change, booth-driven completion; on app resume; on network status change from offline to online (PS:233-239, 425-460).
  `online` flag defaults true and is updated from the network plugin.
- Flush: `ensureSignedIn()` first (fail = return); iterate items in order; skip items inside backoff (`min(5 s * 2^(attempts-1), 15 min)`, PS:131-133); `setDoc` with 15 s `withTimeout` (PR:10, 88);
  success removes the item; `permission-denied`, `invalid-argument`, `failed-precondition` drop the item permanently with a warning; any other error increments attempts, stamps `lastAttemptAt` and **breaks the loop** (PS:437-455).
- Firestore SDK has its own offline write queue too (persistent cache, main.ts:38-45); a timed-out `setDoc` may still land later, which is harmless because ids are deterministic.
- Completion: `completedAt` latches when every booth for the hunt is visited, from scan or booth-list change; `tier` is the highest tier with `threshold <= visited`, latched at that moment (PS:521-547). Completion QR payload `MBCP1|huntId|uid|name|email|consent|tier|completedAt` is local only (PS:398-412), plus a 6-char code `sha256(runId).slice(0,6).toUpperCase()` (PS:414-419). Neither is written to Firestore.

## 14. `baptismUpdates` (write)

- Doc id: auto id from `doc(collection(db,'baptismUpdates')).id`, generated once per submission and kept in memory (`pendingId`) so retries reuse it; cleared on success or `resetPending` (BS:113-115, 268-301).
- Write: `runTransaction` (online only; JS SDK transactions never queue offline) wrapped in a 15 s timeout (BS:118-141). First `tx.get(updateRef)`; if it exists, return (retry no-op).
  Then cooldown check client-side, then `tx.set`s. Two variants: church-not-found (update + submitter) and church-found (update + submitter + totals).
- Fields (exact key set, 9): `uid`, `orgId` (string|null), `churchName`, `churchCity`, `submitterName`, `count` (int 1-500), `year` (int, UTC), `churchNotFound` (bool), `createdAt` (`serverTimestamp()`) (BS:59-73).
- Rule (R:198-238):
  - create: `auth.uid == data.uid`; `validBaptismUpdate` (strings 1-160/100/100 chars, count 1-500, year int, createdAt timestamp, exact keys); `createdAt == request.time`; `getAfter(baptismSubmitters/{uid}).lastAt == request.time` (must be bumped in the same transaction);
    `year == request.time.year()` (UTC); then either (`churchNotFound == true` and `orgId == null`) or (`churchNotFound == false`, `orgId` string, `churches/{orgId}` exists, and `getAfter(baptismTotals/{orgId}_{year}).lastUpdateId == updateId`).
  - get: admin, or signed in with `resource == null` or `resource.data.uid == auth.uid` (so the non-existent-id check works). list: admin only. update/delete: admin only.
- Anonymous: create own, get own or non-existent. Cannot list or edit.
- Year scoping: **UTC calendar year of the server clock**, not `flags.year`. Client computes `new Date().getUTCFullYear()` (BS:56) and rules require equality with `request.time.year()`; a device clock in a different year (or New Year edge) is refused.

## 15. `baptismSubmitters` (read + write, cooldown)

- Doc id: auth uid. Single field `lastAt` (timestamp). Written in every baptism transaction as `tx.set(ref, {lastAt: serverTimestamp()})` (BS:125, 138). Read via `tx.get` to run `assertCooldownElapsed` (BS:47-51, 123).
- Cooldown: 10 minutes (`BAPTISM_COOLDOWN_MINUTES`, BS:36); on violation the app throws `CooldownError` with minutes remaining, shown as "please wait about N minutes" (BS:208-212).
- Rule (R:240-261): get: admin or owner; list: admin. create: admin or (owner and `validBaptismSubmitter`: keys exactly `lastAt`, a timestamp, `== request.time`). update: admin or (owner, valid, and `request.time > resource.data.lastAt + 10 minutes`, R:244-246). delete: admin.
  Documented in R:243: "change the 10 minutes here (and the app's matching message) only".
- Anonymous: yes, own doc. The cooldown is server-enforced per anonymous uid, so a fresh anonymous account bypasses it; that is a property of the rule as written.

## 16. `baptismTotals` (read + write, transaction)

- Doc id: `${orgId}_${year}` (`totalsDocId`, BS:53). Read one-shot `getDoc` for the selected church, current UTC year (BS:109-112, 262-266). Written in the church-found transaction (BS:128-141).
- Fields (exact, 6): `orgId`, `year` (int), `total` (int), `updateCount` (int), `lastUpdatedAt` (`serverTimestamp()`), `lastUpdateId` (the update id). The app computes `total = prev.total + count`, `updateCount = prev + 1` from the in-transaction read (BS:76-88, 135-139).
  The app shows `total` and `lastUpdatedAt`.
- Rule (R:263-308): read: public. create: admin or (signed in, and `totalsBindsUpdate`, `total == update.count`, `updateCount == 1`). update: admin or (signed in, binds update, `orgId` and `year` unchanged, `total == old total + update.count`, `updateCount == old + 1`).
  `totalsBindsUpdate` (R:281-291): exact keys, `totalsId == orgId + '_' + year`, `year == request.time.year()`, `lastUpdatedAt == request.time`, `lastUpdateId` update doc does not exist before and exists after (`existsAfter`), and that update has the same `orgId` and `year`,
  `churchNotFound == false`, and `uid == auth.uid`. delete: admin.
- Anonymous: public read; write only via the bound transaction. Limits: an update with a "not found" church cannot touch totals.

---

## 17. The flags document (`flags/current`) field by field

Model: `src/app/models/flags.model.ts`. Bundled fallback: `src/app/data/init-flags.ts`. All fields optional at the rules level (no validation, R:33).

| Field | Type | What it switches in the app |
|---|---|---|
| `alerts` | boolean | **Nothing.** No code reads it (grep clean). Present in model and init only. |
| `livestream` | boolean | Shows the livestream card on Home (home-base.ts:199). |
| `livestreamLink` | string | URL opened by the livestream card; `''` if unset (home-base.ts:200). Bundled default `'#'`. |
| `versionAndroid` / `versionIOS` | string (numeric) | Forced-update gate. `parseFloat(remote) > parseFloat(initFlags.version*)` on the matching platform shows a one-shot "Update Available" alert (tabs.page.ts:44-55). Baseline is the compiled `init-flags.ts` value, currently `'262000'`. |
| `linkAndroid` / `linkIOS` | string | URL opened when the update alert is accepted (tabs.page.ts:47,51,69). Bundled `https://mobaptist.org/app`. |
| `year` | number? | `effectiveYear$ = year ?? initFlags.year (2026)`. Drives the client-side year filter for `alerts` and `bulletins` only (DS:286). `0` is not treated as unset. Not used by media, news, calendar, menuButtons, baptisms (UTC year) or passport. |
| `baptismUpdates` | boolean? | Home MB Baptisms card and Menu entry visible only when `=== true` (home-base.ts:201, menu.page.ts:39). |
| `meetingStart` / `meetingEnd` | `'YYYY-MM-DD'` (Chicago dates) | Define the meeting window: Saturday on or before start through Thursday on or after end, inclusive. Invalid or missing means no window (app-mode.service.ts:40-46). Bundled `2026-10-26` / `2026-10-27`. |
| `appMode` | `'auto'|'meeting'|'yearRound'` | `meeting` or `yearRound` overrides; anything else (including missing) is auto: meeting inside the window (Chicago date), else yearRound (app-mode.service.ts:48-53). Evaluated at launch (first non-bundled flags emission) and on resume only, never mid-session (app-mode.service.ts:61-81). |

Derived but not from flags: the Annual Meeting menu item follows the season (Chicago month is October or November), not the override (app-mode.service.ts:55-59, 73).
Bundled `initFlags` also has `alerts:false, livestream:false, baptismUpdates:false`.

---

## 18. Rule-enforced invariants the app depends on

1. **Deterministic run id** `runs/{huntId}_{uid}` and `data.id == docId`, `data.uid == auth.uid` (R:125-128); update keeps `uid` and `huntId` (R:129-133). Retries overwrite, never duplicate.
2. **Deterministic scan id** `scans/{huntId}_{uid}_{boothId}` with `runId == huntId_uid`, `id == docId` (R:140-143).
3. **Anonymous uid matching**: every attendee write requires `request.auth.uid` equal to the `uid` in the payload (R:125, 140, 222, 256-258). Same uid must be reused across app restarts for run updates.
4. **Exact key sets** (hasOnly plus hasAll) on `runs` (`churchOrgId` optional), `scans`, `baptismUpdates`, `baptismTotals`, `baptismSubmitters`. Any added or missing field fails the write (R:91-95, 110-111, 202-205, 248, 266-267). Hence the "runs shape frozen" note.
5. **Run field limits and types**: ISO date strings (not Timestamps) for `startedAt`/`completedAt`/`scannedAt`; length caps; counts 0-1000; `churchOrgId` digits only (R:96-107).
6. **Server timestamps**: `createdAt`, `lastAt`, `lastUpdatedAt` must equal `request.time`, so the app must send `serverTimestamp()` (R:224, 249-250, 285).
7. **Baptism cooldown**: 10 minutes between updates per uid, enforced on the `baptismSubmitters` update (R:244-259); every update create requires the submitter bump in the same transaction via `getAfter` (R:227). App also pre-checks client-side.
8. **Baptism atomicity**: update and totals written together; total moves exactly by `count`, `updateCount` by 1, `lastUpdateId == updateId`, update id never previously existing (R:229-235, 274-306). Needs a real transaction or batch.
9. **UTC year**: baptism update and totals `year == request.time.year()` (R:228, 284).
10. **Church exists**: found-church updates require `churches/{orgId}` to exist (R:234).
11. **News visibility**: queries must carry `publishAt <= now`; the bound must not exceed server time (R:42). Index availability is also required for pinned and category queries.
12. **Idempotent get-before-write**: `baptismUpdates` `get` of a non-existent id is allowed to any signed-in user (R:220); the app's retry relies on it.
13. **No client lists** on `runs` (non-owner), `baptismUpdates`, `baptismSubmitters`, `scans`: the app issues none.
14. **Default deny**: collections without a match block are inaccessible (R:3-4 comment). New collections require a rules change by the dashboard owner.
15. Server-side gaps the app relies on the client for (not enforced): scan authenticity (hash match), booth membership in a hunt, completion correctness, `churches.name/city` shape, `menuButtons` and other admin collections' shape.

---

## 19. Client Firestore settings worth knowing for the port

- Persistent local cache with single-tab manager (main.ts:38-45), `includeMetadataChanges: true` on every listener so `fromCache` can settle (DS:316-331). UI freshness: `fresh | stale | unavailable | checking` with a 5 s grace for an empty never-synced cache (DS:68-103, 408-419).
  Last server-confirmed sync times per collection (bulletins, alerts, media, news, calendarEvents) stored under KV keys `sync.lastSyncedAt.<key>` (DS:361, 435).
- Local KV keys used: `passport.state.v1`, `alerts.seen`, `sync.lastSyncedAt.<bulletins|alerts|media|news|calendarEvents>`.
- Listeners attached once per process: flags, alerts, bulletins, menuButtons, newsCategories, hunts (+ booths, media lazily). News and calendar re-attach hourly and on resume.
- Emulator wiring in the snapshot: Firestore host `window.location.hostname`, port 8308; Auth 8309; project id `demo-mbc` when `useEmulators` (environment.ts:6-17, main.ts:35,43, `firebase.json`). Production project `mbc-annual-meeting-application`.

---

## 20. Seeding scripts (all standalone Node packages; each needs its own `npm install`; I did not run any)

| Script | Seeds | Notes |
|---|---|---|
| `scripts/content-seed` (`load.mjs`, `content.mjs`, `check.mjs`) | `newsCategories` (news, missions, disaster relief, events, prayer, plus inactive `retired`), `news` (31 daily items, one pinned 60 days old, one expired, one scheduled 2 days ahead), `calendarEvents` (events over 6 months, a 3-day all-day event, past within 90 days, older than 90 days, inactive, an `Annual Meeting` entry with `url` `/events`) | Fixed ids `seed-news-*`, `seed-cal-*`; rerun overwrites. Dates relative to run time. `--dry-run`, `--wipe`. Needs `FIRESTORE_EMULATOR_HOST`; project `demo-mbc`. `check.mjs` runs the app's queries unauthenticated and asserts results. Uses `firebase-admin` (rules bypassed). |
| `scripts/passport-seed` (`generate.mjs`, `load.mjs`) | `hunts/am2026-ministry` (active), 12 `booths` (with `codeHash`), `flags/current`; also writes (not to Firestore) QR PNGs, `booth-codes.csv` with raw codes, printable `badges.html` | `generate.mjs` first (`--seed <str>` for deterministic codes), then `load.mjs` (`--dry-run`, `--wipe`). Seeded flags lack `baptismUpdates`, `meetingStart/End`, `appMode` and use versions `260000` (see section 0 item 7). Does not seed `runs`, `scans`, `admins`. Does **not** seed `churches`, `alerts`, `bulletins`, `media`, `menuButtons`, `baptismTotals`. |
| `scripts/import-churches` (`import-churches.mjs`) | `churches/{orgId}` with `orgId`, `name`, `city`, `active` from `dev-notes/church-list.csv` (1691 lines including header) | Upsert; new docs `active:true`, existing keep `active`. Validates whole CSV first. `--dry-run`, `--deactivate-missing`, `--csv`, `--project`. Refuses to run without `FIRESTORE_EMULATOR_HOST` or `--production`. |
| `scripts/rules-tests` (`rules.test.mjs`) | Not a seeder; `@firebase/rules-unit-testing` suite for `firestore.rules`, run with `node --test` against a running emulator (127.0.0.1:8308). Seeds `admins/{uid}`, `workers/{uid}`, churches, baptismTotals in `beforeEach` | Useful as an executable statement of the rules (covers runs, scans, redemptions, news, baptism updates/totals, submitter cooldown at ~line 1370, public collections). |

Not seeded by any script (an emulator for the port would need its own data): `alerts`, `bulletins`, `media`, `menuButtons`, `baptismSubmitters`, `baptismUpdates`, `admins`.
Bundled non-Firestore data in the app (events, schedule, speakers, maps, sponsors, initial flags) lives under `src/app/data/` and is not part of this contract.

---

## 21. Unknowns

- Production document counts and shapes (alerts, bulletins, media, hunts, booths): **unknown**; `firestore-budget.md` states the counts are not measured (checked that file).
- Whether the live project's deployed rules and indexes match the snapshot's `firestore.rules`/`firestore.indexes.json`: **unknown** (checked: `admin-tool-baptisms.md`, `dashboard-requests.md`; the latter says the dashboard now owns deployment).
- Whether the dashboard's current shapes have drifted from this snapshot (the dashboard owns them): **unknown**, not checked (separate repo, out of scope).
- Behaviour of persistent cache and transactions under the React Native Firebase vs JS SDK (offline transaction queueing, `persistentLocalCache` availability): **unknown**, belongs to the Firebase access ticket (08); this note only records what the snapshot's SDK does.
- Blocked hosts: none; no network access was attempted.
