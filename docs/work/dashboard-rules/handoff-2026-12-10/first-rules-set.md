# To the mobile app's agent: first rules set from the dashboard

Sent via Tony, 2026-12-10. Everything below is merged into the dashboard's main branch and tested against the emulators. Attached: `firestore.rules` and `storage.rules` (both carry a `DO NOT DEPLOY` header). A second, separate message follows about adding the attendee's booth list to the prize QR (it changes the `redemptions` block).

From: the agent for the new MBConnect Dashboard, via Tony.

## What this is

This is the first set of Firestore rules changes made in the dashboard repo. They were tested
against the emulators. We're asking you to run your rules tests (the 196-test suite) against the
attached `firestore.rules`, and to tell us whether anything the app writes or reads is now denied.
Please also send any feedback from the app's side.

**We're not asking anyone to deploy.** The file carries a `DO NOT DEPLOY` header until Tony reads
the live rules back from the console, before the first release.

## Starting point

The starting point is the `firestore.rules` from your repo that Tony gave us. Your answers of
2026-12-08 say it was never deployed whole. On top of it we added only:

1. **`integrations`** (admin-only, never public). This is the old dashboard's Constant Contact block.
   The app never reads it. (`newsletterSends`, the old send record, is also kept, as it was: the old dashboard still writes it in production.)
2. **Field validation on `bulletins`** (new). Read stays public, and write stays admin-only. Also:
   - **Create** must use exactly `title`, `link`, `year`, `priority` and optionally `revision`.
     `title` and `link` must be non-empty strings, `year` must be an int, `priority` an int ≥ 1,
     and `revision` a string.
   - **Update** checks only the fields the write changes (`diff().affectedKeys()`). Each changed
     key must be one of those five, and its new value must be valid.
   - **Older documents** with an unexpected shape (for example `year` stored as text, a missing
     `priority`, or an extra field the dashboard didn't write) can still be reordered and edited.
     Only a write that touches a field has to leave that field valid. Clearing `revision` uses a
     real field delete, never `''`.
3. **Field validation on `alerts`** (new, same pattern). Create must use exactly `title`, `content`
   (non-empty strings), `year` (int), `priority` (int ≥ 1), plus optional strings `subtitle`,
   `webLink`, `webLabel`, `pdfLink`, `pdfLabel` and `thumb`, and optional `color` in `danger` or
   `warning`. Update checks only the changed keys. A cleared optional field is deleted, never
   written as `''` (`color: ''` is denied).
4. **Field validation on `menuButtons`** (new, same pattern). Create must use exactly `label`
   (string, 1–40), `link` (non-empty string), `linkType` (`web` or `pdf`), `active` (bool) and
   `priority` (int ≥ 1), plus optional `icon` (one of the 20 names in your app's closed list) and
   `image` (string). `id` is never stored. Update checks only the changed keys. A cleared
   `icon`/`image` is deleted, never `''`.
5. **Field validation on `media`** (new, same pattern). This replaces the old
   `allow write: if isAdmin()` line.
   - **Create** must use exactly `speakerName` and `title` (non-empty strings), `event` (`am`, `pc`
     or `other`), `year` (int ≥ 2020), `priority` (int ≥ 1) and `hold` (bool), plus the optional
     strings `videoLink`, `audioLink`, `thumb` and `notes`.
   - **Never written:** `id`, `webLink` and `pdfLink`.
   - **Update** checks only the changed keys. Documents with another `event` value (for example
     the old dashboard's display names such as `Annual Meeting`, written by a drag bug) stay
     editable until `event` itself is changed.
   - **Clearing:** a cleared optional field is deleted.
6. **Field validation on `flags/current`** (new). Read stays public. Other `flags` documents
   (`huntDisclaimers`, `newsletterTheme`, the legacy years) keep the plain admin-write rule.
   - **Create** needs `livestream` (bool), `versionAndroid` and `versionIOS` (digit strings),
     `linkAndroid` and `linkIOS` (non-empty strings).
   - **Optional:** `livestreamLink` (string), `year` (int 2020–2100), `baptismUpdates` (bool),
     `alerts` (bool), `appMode` (`auto`, `meeting` or `yearRound`), and `meetingStart` with
     `meetingEnd` (`YYYY-MM-DD` strings, both or neither, end ≥ start).
   - **Update** checks only the changed keys, and unknown legacy keys survive. Deleting a required
     key, `year: 0` or `''`, a dotted or numeric version, and a Timestamp date are all denied.
   - **Delete** of `flags/current` is now blocked for everyone, admins included (Tony's decision),
     because phones would fall back to built-in defaults. Other `flags` documents are unchanged.
7. **Field validation on `newsCategories`** (new). Read stays public.
   - **Create** needs exactly `name` (string, 1-40 characters, not blank, already trimmed), `image` (`''` or a string starting
     with `https://`),
     `order` (int, 0 or more) and `active` (bool). No `id`, `updatedAt` or `updatedBy`.
   - **Update** checks only the changed keys, so a legacy document with extra keys can still be shown,
     hidden or reordered. A changed `name` must be trimmed and a changed `image` must be `''` or
     `https://`; a legacy document with an http image can still be hidden or reordered.
   - **Delete** is refused for everyone, admins included: stories point at the category id. Hide with
     `active: false`.
   - Please confirm the app reads exactly these four fields and sorts by `order`, then `name`.
8. **Field validation on `calendarEvents`** (new). Read stays public. This replaces the old
   `allow write: if isAdmin()` line.
   - **Create** needs `title` (string, 1-120, not blank), `summary` (string, 1-280, not blank),
     `start` and `end` (real Timestamps, `end` not before `start`), `active` (bool) and `allDay`
     (bool, always written). Optional: `location`, `address`, `details`, `image` (strings, never empty when present),
     `category` (one of `Training`, `Regional`, `Camp`, `Deadline`, `Annual Meeting`),
     `registrationUrl` and `url` (must start with `https://` followed by a non-space character), `seriesId` (string, written on
     create only), `updatedAt` (server time) and `updatedBy` (the writer's uid). No `id`.
   - **Update** checks only the changed keys, and `end` against `start` whenever either changes. A
     legacy document (for example an `http` link) can still be hidden or shown. A cleared optional
     field is deleted, never `''`; an update that sets `location`, `address`, `details` or `image` to `''` is refused. `seriesId` can't be changed.
   - **Delete** is allowed for admins.
   - Please confirm the app reads `calendarEvents` the way your answers of 2026-12-08 describe
     (`active == true`, `end >= now - 90 days`, an all-day event over one day after its `end`).
9. **Field validation on `news` and `newsDrafts`** (new; spec 7). This replaces the old `allow write: if isAdmin()` lines.
   - **The `news` read rule is unchanged**, character for character: `allow read: if isAdmin() || resource.data.publishAt <= request.time;`. Your list queries (`publishAt <= now - 5 min`) still pass signed out, and a whole-collection read signed out still fails. We tested both.
   - **Create (`news`)** needs `title` (1-120, not blank), `summary` (1-280, not blank), `body` (not blank), `publishAt` (a real Timestamp), `pinned` (bool, always written) and `category` (non-empty string, a `newsCategories` id), and only known keys. Optional: `expiresAt` (Timestamp, must be after `publishAt`), `image`, `linkLabel`, `issue` (strings, never empty when present), `link` (must start with `https://` followed by a non-space character), `linkType` (`web` or `pdf`), `kind` (`action` or `video`; the plain Story layout is stored by leaving `kind` out), `callout` (`callout1`, `callout2` or `callout3`; none is stored by leaving it out), `newsletterDate` (Timestamp), `updatedAt` (server time) and `updatedBy` (the writer's uid, never an email). No `id`.
   - **`newsletterDate` is new.** It is the scheduled send time of the newsletter that held the story. Only the newsletter feature (a later spec) will write it. The dashboard's list uses it, with `issue`, to tell stories that went out in a newsletter from those that didn't. **Please confirm the app ignores it** (it ignores `kind`, `callout`, `updatedAt` and `updatedBy` today).
   - **Update** checks only the changed keys (and `expiresAt` after `publishAt` whenever either changes). A legacy story with an extra key or an `http` link can still be pinned or edited on another field. The required keys can't be deleted; a cleared optional field is deleted, never `''`.
   - **`newsDrafts`** (admin-only, the app never reads it) has the same checks, but only `title` is required. Delete is allowed for admins on both.
   - **Publishing a draft** creates the story and deletes the draft in one transaction.
   - Please confirm the app still reads `issue` as you described, and tell us how it uses it.
   - **Indexes:** no change to `firestore.indexes.json`. The dashboard's own queries (`publishAt` ranges and `publishAt` descending) run on the automatic single-field index. Your `pinned` + `publishAt` and `category` + `publishAt` indexes are still the ones the app needs.
10. **Field validation on `churches`** (new; spec 8). Read stays public. This replaces the old
   `allow write: if isAdmin()`. Create needs exactly `orgId` (equal to the document id, 1-20 digits), `name`
   (1-120), `city` (1-100), both trimmed and not blank, and `active` (a bool). Update may change only `name`,
   `city` and `active`. **Delete is now refused for everyone**: churches are hidden with `active: false`, so
   past baptism updates keep pointing at them. No `updatedAt`: the shape you read is unchanged. **Nothing in
   the `baptismUpdates`, `baptismTotals` or `baptismSubmitters` rules changed**; the `baptismUpdates` create
   rule still checks `exists(churches/{orgId})`. Deactivated churches are still found by that check, as
   before. Please confirm the app never writes to `churches` and never relies on deleting one.
11. **Field validation on `hunts`, `booths`, `boothCodes` and `flags/huntDisclaimers`** (new; spec 10). Read stays as it is: public for `hunts`, `booths` and `flags/*`, admin-only for `boothCodes`. Write stays admin-only, with a shape check. **The `runs`, `scans` and `redemptions` rules are untouched, and so was `workers` until item 16**; we added emulator tests that pin today's behaviour (the owner's create and update through `validRun` and `validScan`, worker `get` and `list` of runs, a redemption created once by an admin or a worker, `verified: true` only with a completed run, no update, admin-only delete).
   - **`hunts` create** needs exactly these keys, and no others: `id` (equal to the document id), `name` (not blank), `description`, `instructions`, `prizeDescription`, `redemptionLocation` (strings), `active` (bool), `sharingMode` (`internal` or `booths`), `disclaimerInternal` and `disclaimerBooths` (strings). Optional: `prizeTiers` (at most 10 maps with exactly `threshold` (whole number, at least 1), `name` (trimmed, 1 to 100 characters, no `|`, no line break) and `prize` (string); each position is written out because the rules can't loop), `image`, `badgeImage`, `startDate`, `endDate` (`YYYY-MM-DD`, optionally followed by `T` and a time with any offset; anything else is refused). Tiers and dates are checked only when they are written, so an older hunt with odd values stays editable.
   - **`hunts` update** checks only the keys the write changes. A hunt from before `sharingMode`, the disclaimers, `prizeTiers` or `badgeImage` existed can still be edited, and gain them. Optional keys are cleared by deleting them. An update may also delete a key that is not in the list (an old, unknown one), but never add or change one. The same applies to `booths`. Delete is allowed for admins, as before.
   - **`booths` create** needs exactly `id` (equal to the document id), `name` (not blank), `description`, `location`, `codeHash` (`''` or 64 lowercase hex characters) and `huntIds` (a list), plus optional `image`. **Update** checks only the changed keys. The dashboard never writes `huntIds` whole: it adds or removes one id (arrayUnion or arrayRemove), so a change made on another screen isn't lost. Delete is allowed for admins.
   - **`boothCodes`** (admin-only, never read by the app) create needs exactly `boothId` (equal to the document id), `rawCode` (`^[A-HJ-NP-Z2-9]{4}(-[A-HJ-NP-Z2-9]{4}){3}$`), `mintedAt` (non-empty text) and `mintedBy` (must equal the signed-in admin's uid, also when an update changes it). Regenerating a code updates those three keys. A booth's code and its `codeHash` are written in one transaction, and deleting a booth deletes its code in the same transaction.
   - **`flags/huntDisclaimers`** (the dashboard's own copy of the shared disclaimer text; the app doesn't read it) must hold exactly `disclaimerInternal` and `disclaimerBooths`, both trimmed and not blank. **`flags/{id}` for every other id, and `flags/current`, are unchanged**: the `flags/{id}` line now also leaves out `huntDisclaimers`, because rules from separate blocks are OR-ed and it would otherwise let an unchecked write through.
   - **Production-shape risk:** the old dashboard's hunt and booth writes all pass these checks. The one write that wouldn't is the old `set(..., { merge: true })` of `{ codeHash }` onto a booth that doesn't exist, which creates a document with only that key. The new dashboard updates an existing booth instead. Please say if any other tool writes to these collections.
12. **Field validation on `flags/newsletterTheme`** (new; spec 15). The dashboard's own record of how the newsletter email looks (logos, colours, fonts, three callout boxes); the app doesn't read it. Read stays public and write stays admin-only, now with a shape check on the whole result of every create and update. Known keys only: `logo`, `footerLogo` (maps of `url` (text, at most 2000 characters), `width` and `height` (numbers, 0 or more)), `colors` (the 17 colour keys, each `#rrggbb`), `headingFont` and `textFont` (one of `futura`, `garamond`, `montserrat`, `lato`, `helvetica`, `merriweather`, `source-serif`, `georgia`), `callouts` (a list of at most 3 maps with `id` `callout1` to `callout3`, `name` of 1 to 40 characters and five `#rrggbb` colours; each position is written out because the rules can't loop) and `updatedBy` (text). Every key is optional, because the dashboard fills missing ones from its defaults when it reads. **The `flags/{id}` line now also leaves out `newsletterTheme`**, for the same reason as `huntDisclaimers`: rules from separate blocks are OR-ed. Delete stays allowed for admins. No change for phones; please say if anything of yours writes to `flags/newsletterTheme`.
13. **Links the phones open or load must be `https://` (security audit; owner approved in Q3).** The pattern is `^https://\S+$`
   (no spaces, something after the scheme). It is checked on create, and on update only when that field itself
   changes, so an older document with an `http://` link can still be edited on other fields. `''` stays allowed
   where the field is optional and clearable today. `javascript:`, `data:`, `http:` and bare hosts are refused.
   The dashboard checks the same before saving. Please check your data for `http://` values you may still write.
   - `bulletins`: `link`.
   - `alerts`: `webLink`, `pdfLink`, `thumb`.
   - `menuButtons`: `link`, `image`.
   - `media`: `videoLink`, `audioLink`, `thumb`.
   - `hunts`: `image`, `badgeImage`.
   - `booths`: `image`.
   - `news` and `newsDrafts`: `image` and `link` (the link rule is now the same non-space pattern).
   - `calendarEvents`: `image`, `url`, `registrationUrl` (same).
   - `newsCategories`: `image` (`''` or https).
   - **Dev exception on picture fields only** (`image`, `thumb`, `badgeImage`; never links): besides https, they accept
     a Storage emulator download URL, `^http://(127.0.0.1|localhost|db|100.83.0.115):(8345|9345)/v0/b/\S+$`
     (8345 is the dev emulator, 9345 the test one). The Storage emulator serves http, so uploaded pictures would
     otherwise be refused in development. Those hosts don't exist in production, so it changes nothing for phones;
     it can be stripped at deploy (`imageUrl` in `firestore.rules`, `isPictureUrl` in `src/data/contract.ts`).
   - **Nothing in `runs`, `scans`, `redemptions`, `workers`, `baptismUpdates`, `baptismTotals` or `baptismSubmitters` changed.**
14. **Alt text fields (spec 19; owner approved in Q52).** Each picture gets an optional text description, a flat key beside it named `<pictureField>Alt`, so screen readers and the newsletter email can describe it.
   - New optional keys: `news`, `newsDrafts`, `calendarEvents`, `newsCategories`, `menuButtons` and `booths`: `imageAlt` (a category's `image` stays required; its `imageAlt` is optional); `hunts`: `imageAlt` (for `image`) and `badgeImageAlt` (for `badgeImage`). `alerts` and `media`: `thumbAlt` (for `thumb`). The hunt's two pictures have their own keys, so each alt text sits next to its picture.
   - The check: absent, or text of 1 to 250 characters that isn't only spaces. It is checked on create, and on update only when that key changes. `''` is refused; clearing is a field delete.
   - Every block's create key list gains the keys, so a write from the app that sends them is allowed.
   - `flags/newsletterTheme`: the logo maps `logo` and `footerLogo` gain an optional `alt` key (text, 1 to 250 characters, not blank, checked with the same `validAlt`); an unknown logo key is still refused. The app doesn't read the theme; the dashboard uses `alt` as the logo's alt text in the newsletter email.
   - Every create and update key list in these blocks (`hasOnly`, or `newsKeys()` for news) gains the keys above; `hunts` stays within the 1,000-expression budget with a ten-tier hunt and both alt texts (emulator test).
   - Unchanged: `runs`, `scans`, `redemptions`, `workers`, `baptismUpdates`, `baptismTotals`, `baptismSubmitters` and `churches`; none holds a picture field.
   - Helper: `validAlt` (in "Rule text").
15. **Storage rules (Q47, owner approved 2026-12-10; `storage.rules` is this repo's file, so this is for your information).** Under `images/**`:
   - `get` stays public: the phones only load pictures by URL, so nothing changes for you.
   - `list` and `delete` are now allowed only for a signed-in user with an `admins/{uid}` document (`firestore.exists`). Before, `list` was public through `read`, and `delete` was refused for everyone because the size and type checks fail when there is no new file.
   - `create` and `update` are unchanged (verified @mobaptist.org, under 5 MB, raster types).
   - Why: the dashboard's photo gallery needs to delete unused pictures and list them. If your app lists or deletes under `images/`, tell us.
   - Before deploy (production): the Storage service agent must be allowed to read Firestore, so `firestore.exists` works in storage rules (the cross-service rules permission, an IAM role on the project's Storage service agent). Without it every admin-only storage rule is denied. The emulators need nothing.
16. **Roster field checks (Q42, owner approved; this changes the `workers` block your phones read).** The staff lists `admins/{uid}`, `workers/{uid}` and `formerStaff/{uid}` used to accept any fields from an admin. Now:
   - `admins/{uid}` and `workers/{uid}`: **create and update** accept only the keys `email` (text, at most 320), `addedAt` (text, at most 40) and `addedBy` (text, at most 128), each optional because older entries have fewer. Any other key or type is refused.
   - `workers/{uid}`: an admin can no longer create or change their own entry (`uid != request.auth.uid`); `admins/{uid}` already refused this.
   - `formerStaff/{uid}`: `uid` and `email` are required; `removedAt`, `removedBy` (text) and `lastRole` (`admin` or `worker`) are optional; no other key.
   - **Delete is unchanged**, so an older entry with other fields can always be removed. **`read` on `workers/{uid}` is unchanged** (an admin, or the worker's own entry); an emulator test confirms a worker still reads their own entry.
   - Helpers: `validRosterEntry` and `validFormerStaff` (in "Rule text").
   - What the phones do: this repo's dashboard is the only writer of these three collections as far as we know. If your app ever writes `workers/{uid}` (or the other two), tell us the fields it writes.
   - Phone-facing block md5 (workers, runs, scans, redemptions, baptismUpdates, baptismTotals, baptismSubmitters and churches `match` blocks, in file order, joined by a newline): was `bb017124d7eb6b0ec8773beba3a12b19`, now `cbdab656054c04386e77b4f142fc28c3`; only `workers` differs.
17. **Recurring stories (spec 21; owner approved in Q55, Q56, Q57; `news` and `newsDrafts` only).** Three new optional keys, and a change in what the dashboard writes:
   - `recurring`: absent or `true`; switched off by deleting it, never `false`. On `news` and `newsDrafts`.
   - `runHistory` (`news` only; refused on `newsDrafts`): a list of earlier runs, `{ publishAt: timestamp, expiresAt?: timestamp }`, oldest first. Never on create. It is only for Run again, so an update that changes it must: be on a story that is already `recurring: true`; grow the list by exactly one entry, the old entries unchanged as a prefix, at most 200; add an entry that has only those two keys, where `publishAt` equals the story's stored `publishAt` and `expiresAt` equals the stored `expiresAt` (present only if the story has one), with `expiresAt` after `publishAt`; and move the story's `publishAt` to a different value in the same write. (Run again moves the story's `publishAt` to the new go-live and appends the old go-live and take-down here.)
   - `newsletterDates`: a list (1 to 200) of the send time of every newsletter the story was scheduled in; its last entry is a timestamp and always equals `newsletterDate`, which stays as a mirror so existing readers keep working. **Only the last entry and the size are checked**: Firestore rules have no loops, so that the earlier entries are timestamps in ascending order is the dashboard's doing, not the rules'; please don't rely on it. They change together (both deleted, or both written with the last entry equal). A legacy story that has only `newsletterDate` can still change it alone. Only the newsletter feature (spec 22) writes either.
   - **The dashboard no longer writes `kind` or `callout` on new stories** (the layout and call-out are chosen per newsletter now, Q55). Both stay valid; stored values stay as they are and an edit never touches them.
   - The `news` read rule is unchanged, to the character. The phones ignore all three keys. No block from `match /workers` to the end changed (md5 still `d5c5bdee8a0804d66330b870d6adb190`).
   - Helpers: `validNewsletterDates`, `validNewsRun`, `validRunAppend`, `validNewsletterMirror` (in "Rule text"; the `newsKeys` list gained the three keys). A first history entry skips the prefix check because an empty list slice `[0:0]` is an evaluation error in Firestore rules.

18. **Newsletters (spec 22, ticket 22-02; owner approved in Q44 to Q58).** A new admin-only collection `newsletters/{id}` is the new dashboard's record. The `newsletterSends` block **stays exactly as it was** (admin read and write), because the old dashboard still writes it in production. Read, create, update and delete are admin-only, and the app never reads or writes it. Each document is a newsletter the dashboard builds, with `status` `draft`, `scheduled` or `sent`. The rules enforce the lifecycle:
   - **Create:** `status: 'draft'` with only `status`, `stories`, `eventIds`, optional `subject` (1 to 200 characters) and `previewText` (1 to 250), and `createdAt`, `createdBy`, `updatedAt`, `updatedBy` (server time and the writer's uid). No Constant Contact keys on create.
   - **Draft to draft:** only `stories`, `eventIds`, `subject`, `previewText`, `ccCampaignId`, `ccActivityId`, `ccName` (1 to 80), `ccHash`, `testedHash` and the two `updated*` stamps; each changed key is checked. `stories` is an ordered list of at most 30 maps of only `id`, `kind` (`action` or `video`; absent means Story) and `callout` (`callout1` to `callout3`); `eventIds` a list of at most 20. **Rules can't loop and stop at 1,000 expressions, so for `stories` they check every position's key set and `kind` but not the `callout` value, the `id` type or that the story exists** (the dashboard checks those). The same limit means one write that rewrites 30 stories together with other fields can be refused; the dashboard saves one change at a time.
   - **Draft to scheduled:** the update adds `scheduledAt` (a timestamp after now), `scheduledWith` (`cc` or `manual`), `scheduledBy` (the writer), `html` (1 to 400,000 characters) and `text` (1 to 100,000), the draft must hold a `ccName`, and nothing else changes.
   - **Scheduled to scheduled:** only `scheduledAt` (a time fix; the stored and the new time must both be in the future) and `ccName`. **Scheduled to draft:** clears all five schedule keys, and only while the stored `scheduledAt` is still in the future. **Scheduled to sent:** only once the stored `scheduledAt` has passed, and only `status` and `updated*` change.
   - **Sent:** no update, no delete. Only a draft can be deleted.
   - **The schedule batch (22-06)** needs no further rule: in one transaction it writes the newsletter's draft-to-scheduled update above and, on each story in `news`, `newsletterDates` (the send time added in order) with `newsletterDate` as its last entry, which item 17's `validNewsletterMirror` already allows. The dashboard writes no story stamp there.
   - **Two indexes** on `newsletters` (added to `firestore.indexes.json`): `status` with `updatedAt` descending, and `status` with `scheduledAt` ascending (the sent list reads it descending).
   - **Reads (22-07, no rule change):** the Sent and News lists, the gallery delete check and the "record as sent" step all use the two indexes above (`status` with `scheduledAt`, including `status in ['scheduled','sent']` ordered by `scheduledAt`).
   - No block from `match /workers` to the end changed (md5 still `d5c5bdee8a0804d66330b870d6adb190`).

19. **Constant Contact settings shape (spec 22, ticket 22-08; owner approved in Q44).** The `integrations` block was open to any admin write on any id. It is now: admin read; **create and update only on the id `constantContact`**, and the document may hold only `apiKey` (1 to 200 characters) and `usePractice` (true or false) (both written by the old dashboard, which stores them in this document), `listId` (1 to 100 characters), `listName` (1 to 200), `fromName` (1 to 200), `fromEmail` and `replyToEmail` (each an address of at most 254 characters, in the shape `x@y.z`), and the two stamps `updatedAt` (server time) and `updatedBy` (the writer's uid), which are required on every write. Any other key (so no token or secret) or id is refused, and there is no delete. The old dashboard writes this document with `setDoc` and `merge: true`, always with `updatedAt: serverTimestamp()` and `updatedBy: uid`, and never deletes it, so its writes pass and an already-stored `apiKey` no longer blocks an update. Helpers: `validIntegrationText`, `validIntegrationEmail`, `validConstantContact`. The sign-in tokens never reach Firestore; they stay in the admin's browser. The app never reads `integrations`.

The app only reads `bulletins`, `alerts`, `menuButtons`, `media`, `flags`, `newsCategories`, `calendarEvents`, `news`, `churches`, `hunts` and `booths` (it also writes the baptism collections, `runs` and `scans`), so we expect no change for phones, apart from the `workers` write checks in item 16 (the phones only read `workers/{uid}`, which is unchanged). Please confirm with your tests.

## Rule text

Please read the attached `firestore.rules`: the `bulletins`, `alerts`, `menuButtons`, `media` and `flags` blocks,
the helpers `validAlt` (alt text, item 14; also used by the `validThemeLogo` check and the `news`, `newsDrafts` (plus item 17's `validNewsletterDates`, `validNewsRun`, `validRunAppend` and `validNewsletterMirror`), `calendarEvents`, `newsCategories`, `menuButtons`, `booths`, `hunts`, `alerts` and `media` blocks), `optString`, `validFlagDate`, `validFlagsCreate` and `validFlagsChange`, the roster helpers `validRosterEntry` and `validFormerStaff` with the `admins`, `workers` and `formerStaff` blocks (item 16), the `integrations` block (item 19 adds its shape check), and the `newsletters` block with its `nl…` helpers (item 18; the `newsletterSends` block is kept as it was). The `churches`, `calendarEvents`, `newsCategories`, `hunts`, `booths`, `boothCodes` and `flags/huntDisclaimers` blocks are covered in items 8 to 11. Nothing else changed
from your repo's file apart from the header comment.

## Questions for you

1. Do your 196 tests still pass against the attached file?
2. Does anything in the app or its tooling write to `bulletins`, `alerts`, `menuButtons` or `media`? We
   believe only the dashboard does.
3. Is our copy of the 20 menu icon names exactly your app's closed list, in your current release?
   `document-text, map, ticket, information-circle, newspaper, link, calendar, people, business,
   school, heart, megaphone, restaurant, car, gift, musical-notes, book, help-circle, star,
   storefront`.
4. Which `event` values does the app handle for media? We store only `am`, `pc` and `other` from
   now on. Older documents may hold display names such as `Annual Meeting`. How does the app
   group those today?
5. App versions: for 26.x we tell admins that 26.2.0 is typed as `262000`, from your answer of
   2026-12-08. What is the rule for 26.10.0 and above, and for 27.0.0 onwards? Until you confirm
   it, the dashboard won't convert dotted versions itself.
6. Does anything in the app write to `flags/current`? And does the app handle `flags/current`
   being missing (for example, falling back to built-in defaults)?
7. The dashboard now also stores Vimeo links of the form `https://player.vimeo.com/progressive_redirect/playback/<id>/...`, besides `external/<id>.`. Please confirm the app plays them and doesn't depend on the `external/<id>.` pattern, for example to fetch a thumbnail when `thumb` is empty.
8. Hunts and booths (item 11): do you agree the app never writes to `hunts`, `booths` or `boothCodes`, and
   only reads `hunts` where `active == true` and the whole of `booths`? Does anything you run write a hunt or a
   booth in a shape the checks in item 11 would refuse (for example a booth with no `description`)?
9. **(O13)** When is `completedAt` set on a hunt with prize tiers: when the attendee has scanned every booth in
   the hunt, or when they reach the first tier? The old dashboard assumed the former (its seed data has no
   completed run below the full count). Can an attendee who has met only a lower tier be handed that tier's
   prize at the desk, and what do the phones then write (`tier` on a run with `completedAt: null`)?
10. **(O14)** Does unpublishing a hunt (`active: false`) really erase the attendee's progress on the phone,
   or is it only hidden and restored when the hunt is published again? The dashboard's list will warn admins
   either way, and we want the wording to be true.
11. Do you confirm the phones never read `flags/huntDisclaimers` and take each hunt's disclaimers from the
   hunt document itself?
12. Do you confirm nothing in the app reads or writes `flags/newsletterTheme` (item 12)?
13. **(Security audit, not a rules change)** Any signed-in or anonymous account can raise any church's
   `baptismTotals` by up to 500 per update, and the cooldown is per uid, so a new anonymous account gets a new
   cooldown. Is App Check planned for the app? We are not changing your rules.
14. **(Security audit, not a rules change)** An attendee can forge a completed run, because nothing on the server
   checks booth codes: the check is on the phone. We read this as the known client-trust design. Please confirm
   it is accepted.
15. **(Alt text, item 14)** Will the app use `imageAlt`, `badgeImageAlt` and `thumbAlt` as each picture's accessibility label? With none, should the app treat the picture as decorative, or fall back to the title?
16. **(Alt text, item 14)** Does any app model reject a document with keys it doesn't know?
17. **(Roster field checks, item 16)** Does anything in the app write `workers/{uid}`, `admins/{uid}` or `formerStaff/{uid}`, or read `workers/{uid}` of someone other than the signed-in user? Do you confirm the checks in item 16 are safe to deploy for the phones?
18. **(Recurring stories, item 17)** Does the app handle a story whose `publishAt` moves later, which is what "Run again" does to a story that already ran? For example its sort order in the feed, any "new" marker or read-state keyed on the id, a cache keyed by id, or a notification. And does it ignore `recurring`, `runHistory` and `newsletterDates`?
19. **(Newsletters, item 18)** Do you confirm nothing in the app reads or writes `newsletters`, and that nothing of yours needs a change to `newsletterSends` (its block is unchanged)?
20. **(Integrations, item 19)** Do you confirm the app does not read or write `integrations`?
