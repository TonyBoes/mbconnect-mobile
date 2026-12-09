# 01: Feature inventory of mbc-app (snapshot 935e971, taken 2026-12-08)

Source: `/var/home/tony/sbx-refs/mbc-app-935e971`. Cites are `path:line` relative to that root; `src/app/` is
abbreviated `app/`. Behaviour only: no design notes. Where docs and code disagree, the code is trusted and the
disagreement is listed in section 10.

## 0. Baselines used in this note

| Label | Meaning | Evidence |
|---|---|---|
| **STORES** | The 26.x line built from the snapshot's history up to 2026-10-24. Release table: 26.0.0 (iOS build 1, Android versionCode 9), 26.0.1 (Android 10), 26.1.0 (MB Baptisms, Android 11), 26.2.0 (church popup, platform forms, hunt page restructure, `runs.churchOrgId`, Android 12) (`dev-notes/mac-build-and-release.md`, "Release history"). Compiled-in identity of the snapshot is still `'262000'` (`app/data/init-flags.ts:8`), i.e. 26.2.0. Only "26.0.0 approved and live" (iOS) is stated outright (`mac-build-and-release.md`, "Archive and upload" heading). Whether 26.0.1, 26.1.0 and 26.2.0 are live in each store is **unknown** from the snapshot (a log of uploads, not of approvals). Ticket 04 owns that. Android 26.0.0 was a stopgap with different content from iOS 26.0.0. |
| **2027** | Work built 2026-12-07 on main, awaiting review, target build 27.0.0 with the `270000` version mapping: app modes, Menu tab, news, news categories, calendar. "Not in a store build" per backlog open item #4 (`dev-notes/backlog.md:18`). Nothing about it is deployed server side either: news, calendar, newsCategories rules and three indexes are not live (`backlog.md:15`, `worklog.md:7-23`). |
| **UNDATED** | Built between the two (menu buttons 2026-10-06, unread alerts 2026-10-05, etc.). Presumed STORES (built before the 26.2.0 row) but not confirmed per build. Marked "STORES*". |

What changed between STORES and 2027 for a user: tab bar was Alerts / Home / **Schedule** (`dev-notes/year-round-news-and-calendar-plan.md` "Current state"; `app-modes-plan.md` "Tabs"); it is now Alerts / Home / **Menu** (`app/pages/tabs/tabs.page.html:5,19`). Home was a single page (the layout now called "meeting Home", minus Schedule tile); it is now one of two Homes chosen by mode.

## 1. Shell, tabs and mode logic

| Item | Behaviour | Source / data | Offline / error | Native | Status |
|---|---|---|---|---|---|
| Tab bar | Three tabs: Alerts (with unread badge, hidden at 0), Home, Menu. Same in both modes. | `app/pages/tabs/tabs.page.html:5-23`; badge from `DataService.unreadAlertCountSubject` (`tabs.page.ts:33`) | Badge is derived locally from cached alerts and a seen-id list. | none | Tabs Alerts/Home/**Menu**: 2027. Alerts+Home: STORES. Schedule tab: STORES only, removed in 2027. |
| Forced-update prompt | On every `flags/current` emission: iOS compares `flags.versionIOS` with compiled `initFlags.versionIOS` via `parseFloat`; Android same with `versionAndroid`. If Firestore value is higher, shows "Update Available" with No (cancel) / Yes (opens `linkIOS`/`linkAndroid` in in-app browser). Shown once per process. Dismissible. | `flags/current`; `tabs.page.ts:46-50,66`; compiled-in fallback `init-flags.ts:6-10` | If flags doc missing or offline, bundled `initFlags` apply (no prompt). `NaN` (empty/missing version) silently never prompts (`mac-build-and-release.md` "Format warnings"). | `@capacitor/browser` | STORES |
| App mode (meeting vs year-round) | Decides which Home the Home tab renders. Auto: meeting mode from the Saturday on/before `meetingStart` through the Thursday on/after `meetingEnd`, Chicago dates, inclusive (2026: Sat 24 - Thu 29 Oct). `flags.appMode` `meeting`/`yearRound` forces it; `auto` or missing = auto. Missing/invalid dates = year-round. Decided at launch (first real flags answer, else cache) and re-decided on app resume; other flag changes do not flip it live. | `flags/current` fields `meetingStart`, `meetingEnd`, `appMode` (`app/models/flags.model.ts:12-15`); `app/services/app-mode.service.ts:40-56,66-88`; seed dates in `init-flags.ts:13-14` so a first offline launch still works | Offline: uses cached flags, else bundled `initFlags` dates. Starts as `yearRound` until evaluated (`app-mode.service.ts:70`). If the flags doc is absent the bundled dates still give the right mode for the 2026 window only. | `Platform.resume` event | 2027 |
| Annual Meeting menu availability | `meetingMenuAvailable` true only when Chicago month is October or November. Independent of the override (override affects Home tab only). | `app-mode.service.ts:56-60,74` | n/a | none | 2027 |
| Splash screen | `SplashScreen.hide()` is called in the Home component's `ngAfterViewInit`; `launchAutoHide: false`, so the splash stays until Home renders. | `app/pages/home/home-base.ts:219`; `capacitor.config.ts:23` | If Home never initialises, splash is not hidden (unknown if any other hide path exists; grep finds only this call). | `@capacitor/splash-screen` | STORES |
| Navigation allowlist | Webview may navigate to `*.mobaptist.org`, vimeo, vimeocdn, facebook, streammonkey, akamaihd, bitmovin, gstatic, boxcast, resi.io, resi.media. | `capacitor.config.ts:33-48` | n/a | WebView | STORES |
| Deep links | None. No `App.addListener('appUrlOpen')` or equivalent (only `App.getInfo()` is used, `app/services/pdf-plugins.ts:44`). The mode plan says meeting-only routes "stay registered in both modes so a link or notification still opens them" but no link or notification handling exists. | grep over `src/` | n/a | none | n/a |

## 2. Routes (complete list, `app/app.routes.ts`)

All routes are lazy children of `TabsPage`; `''` redirects to `/home` (`app.routes.ts:94-96`). All routes are registered in both modes; "reached from" is what the UI offers.

| Route | Page | Reached from | Content and source | Status |
|---|---|---|---|---|
| `/home` (L10) | Mode-switched Home (section 3) | Home tab | Mixed (section 3) | Split Home: 2027. Single Home: STORES |
| `/meeting` (L14) | Meeting Home as a pushed page with back button, header "Annual Meeting" | Menu item "Annual Meeting" (Oct-Nov), calendar detail button for category `Annual Meeting` (Oct-Nov) | Same as meeting Home | 2027 |
| `/menu` (L18) | Menu list | Menu tab | Bundled item list, flag-gated (section 4) | 2027 |
| `/alerts` | Alerts | Alerts tab, unread banner on Home | Firestore `alerts` (section 5) | STORES |
| `/news`, `/news/:id` | News list, detail | Menu "News", Home news cards (year-round Home only) | Firestore `news`, `newsCategories` | 2027 |
| `/calendar`, `/calendar/:id` | Calendar list, detail | Menu "Calendar" | Firestore `calendarEvents` | 2027 |
| `/schedule` | Meeting schedule | Meeting Home tile (was a tab in STORES) | Bundled `app/data/schedule.ts` | STORES (tab); tile: 2027 |
| `/events` | Related events | Meeting Home tile | Bundled `app/data/events.ts` | STORES |
| `/speakers` | Speaker bios | Meeting Home tile | Bundled `app/data/speakers.ts` | STORES |
| `/maps` | Venue maps and navigation | Meeting Home tile | Bundled PDFs and `app/data/maps.ts` | STORES |
| `/media` | Audio and video archive | Home tile (both modes), Menu | Firestore `media`, Vimeo thumbnail API | STORES |
| `/docs` | Business documents (PDFs) | Meeting Home tile | Bundled PDFs, Firestore `bulletins` | STORES |
| `/sponsors` | Sponsor list | Meeting Home tile | Bundled `app/data/sponsors.ts` | STORES |
| `/baptisms` | MB Baptisms update form | Home card (both modes, flag), Menu (flag) | Firestore `churches`, `baptismTotals`, writes `baptismUpdates`/`baptismTotals`/`baptismSubmitters` | STORES (26.1.0, flagged) |
| `/passport` | Hunt list (skips itself when exactly one hunt is listed) | Meeting Home card | Firestore `hunts` | STORES |
| `/passport/hunt/:huntId` | Start form, or the run's booth list | Hunt list, scan alert | Firestore `hunts`, `booths`; local state | STORES |
| `/passport/hunt/:huntId/scan` | QR scan or manual code | Hunt page FAB, booth page | Local, matches hash against cached booths | STORES |
| `/passport/hunt/:huntId/booth/:boothId` | Booth detail | Hunt page | Cached booth | STORES |
| `/passport/hunt/:huntId/complete` | Completion QR and short code | Hunt page, scan success | Local state | STORES |

The route table in `dev-notes/architecture.md` (`passport/booth/:id`, `passport/scan`, `passport/complete`, no `/menu`, `/news` etc.) is stale; see section 10.

## 3. Home (`/home` and `/meeting`)

One template and one base class serve both Homes (`app/pages/home/home-base.html`, `home-base.ts`). `/home` picks by mode (`home.page.ts:10`). `/meeting` always renders the meeting variant with a back button to `/menu` (`meeting.page.ts:7`, `home-base.html:1-10`).

| Element | Meeting Home | Year-round Home | Source | Offline / empty | Native |
|---|---|---|---|---|---|
| Sponsor carousel (banner then sponsors, autoplay) | yes | no | Bundled `sponsors`, banner image bundled; tapping a sponsor opens its link | Fully offline (bundled) | in-app browser |
| Unread-alerts banner "You have N unread alert(s)" to `/alerts`, not dismissible, clears only by opening Alerts | yes | yes | `DataService.unreadAlertCountSubject`; seen ids in local store key `alerts.seen` (cap 500) | Works from cached alerts; alert with no id counts as read (`data.service.ts:32-47`) | Preferences |
| Latest news: featured card, up to two small cards, "All News" | no | yes, hidden when no news | `newsSubject` (section 6) | Hidden when empty | none |
| Livestream card, opens `flags.livestreamLink` in the native video player | if `flags.livestream` | if `flags.livestream` | `flags/current`; `home-base.ts:199-200`; `home-base.html:112` | Needs network to play; failure shows an alert (section 5, Media) | native streaming player |
| Scavenger Hunts card to `/passport` | if `featureAvailable()` (a published hunt is known, or any run exists locally) | **never** (`huntAvailable` requires `meeting`) | `hunts` listener; local state; `home-base.ts:146`, `passport.service.ts:187` | Uses cached hunt list; cached empty snapshot never wipes a held list (`passport.service.ts:549-556`) | none |
| MB Baptisms card to `/baptisms` | if `flags.baptismUpdates === true` | same | `flags/current` (`home-base.ts:201`) | Cached flag | none |
| Route tiles | Schedule, Documents, Maps, Events, Speakers, Media, Sponsors (`meeting-home.component.ts:26-32`) | Media only (`year-round-home.component.ts:22`) | Static | n/a | none |
| Admin menu buttons ("dashboard buttons"), inserted just before the Sponsors tile (or last) | yes | yes | `menuButtons` live listener, only `active === true`, sorted by `priority` then label (`data.service.ts:504-511`). Fields: `label`, `active`, `priority`, `icon` (one of 20 curated Ionicons, else `link`), `image`, `link`, `linkType` `web`/`pdf` (`app/models/menu-button.model.ts`). Tap opens PDF via PDF service or URL in in-app browser (`home-base.ts:124-130`). No year filter. | Cached empty snapshot does not wipe held buttons; server-confirmed empty clears. Broken image falls back to icon mode (`home-base.html:159-173`). No freshness notice. | PDF open, in-app browser |
| Social card (Facebook, X, Instagram, LinkedIn links, `target=_blank`) | yes | yes | Hard-coded URLs `home-base.html:184-217` | Links need network | external browser/app |
| "Looking for more resources?" card: website, `mailto:info@mobaptist.org`, `tel:5736360400` | yes | yes | Hard-coded `home-base.html:228-235` | mailto/tel via AppLauncher | `@capacitor/app-launcher` |
| PDF loading bar and PDF error notice | yes | yes | `PdfService.isLoading`, `errorMessage` | see PDF behaviour in section 5 | n/a |

Status: meeting-Home content and the flags, menu buttons, unread banner: STORES (menu buttons STORES*). Year-round Home, news section, mode switch: 2027.

## 4. Menu (`/menu`) - 2027

`app/pages/menu/menu.page.ts:41-50`. Same list in both modes. Items:

| Item | Route | Shown when | Switch |
|---|---|---|---|
| News | `/news` | always | none |
| Calendar | `/calendar` | the `/calendar` route is registered (always true now) | `needsRoute` check against router config (`menu.page.ts:43,49`) |
| Media | `/media` | always | none |
| MB Baptisms | `/baptisms` | `flags.baptismUpdates === true` | Firestore flag |
| Annual Meeting | `/meeting` | Chicago month is October or November | `AppModeService.meetingMenuAvailable` (calendar-based, not the override) |

No data fetched by the page itself; flags come from the cached `flags/current` listener. Nothing for Passport, Schedule, Sponsors, Documents, Maps, Events, Speakers in year-round navigation.

## 5. Per-feature detail

### Alerts (`/alerts`) - STORES
- Content: `alerts` collection, whole collection listened, filtered client-side to `year == flags.year` (fallback compiled `initFlags.year` 2026), sorted by `priority` (`data.service.ts:487-501`). Fields: `title`, `subtitle`, `content` (HTML rendered through `[innerHTML]`, `alerts.page.html:28`), `priority`, `webLink`/`webLabel`, `pdfLink`/`pdfLabel`, `thumb`, `color`, `year` (`app/models/alert.model.ts`). Web link opens in-app browser; PDF link uses the PDF service.
- Opening the page marks all listed alerts read (also alerts arriving while it is visible) (`alerts.page.ts:40,53`).
- Offline/empty: shared freshness notice (section 7). Empty-state card "No alerts have been posted yet." only when freshness is `fresh` (`alerts.page.html:49`). `flags.alerts` exists in the model and bundled defaults but nothing reads it.
- Native: Preferences (seen ids), in-app browser, PDF open.

### News (`/news`, `/news/:id`) - 2027
- Content: `news` documents, two listeners merged on the device: recent (`publishAt <= bound`, `orderBy publishAt desc`, `limit 30`) and pinned (`pinned == true`, same bound, `limit 10`) (`data.service.ts:516-537`). `bound` = device clock minus 5 minutes; on `permission-denied` retries with the bound 1 hour then 1 day earlier (`:540-550`). Both re-attach on app resume and hourly (`:591-597`). Expired (`expiresAt`) items dropped client-side; pinned first, then newest (`:145-154`). Rules: `read: isAdmin() || publishAt <= request.time` (`firestore.rules:41-44`), so an unconstrained query is refused. Pinned listener failure (e.g. index still building) is swallowed, recent still shows (`:524-528`). Needs composite indexes (`firestore.indexes.json`).
- Fields: `title`, `summary`, `body` (restricted Markdown), `publishAt`, `expiresAt`, `image`, `link`, `linkLabel`, `linkType` `web`/`pdf`, `category` (a `newsCategories` id), `pinned`, `issue`, `updatedAt`, `updatedBy` (`app/models/news-item.model.ts`).
- Categories: `newsCategories` (`name`, `image`, `order`, `active`) whole collection (`data.service.ts:552-561`). Image fallback: item image, else its category's image, else bundled placeholder (`news-category.model.ts:15,308-312`). Chips shown only when more than one active category; choosing a chip starts its own listener (`category ==`, `limit 30`), torn down on switching back to All or leaving the page (`news.page.ts:29-31,61-69`; `data.service.ts:568-575`).
- Detail: looks the id up in the in-memory feed (not a separate fetch). Not found (expired, never existed, not yet arrived): "This story is not available" with Back to News, only once freshness is not `checking` (`news-detail.page.html:41`). Body rendered from an AST by templates (no `innerHTML`): paragraphs, `###` headings, `-` and `1.` lists, bold, italic, links, line breaks; link schemes `https:`, `mailto:`, `tel:` only (`app/shared/body-format/body-format.ts:20`); links open via the browser service. Link button (`linkLabel` or "Read more") opens PDF or URL.
- Offline: cached list via persistent Firestore cache, freshness notice; empty "No news yet." only when `fresh` (`news.page.html:62`); category filter empty "No news in this category yet." only once loaded and not a cached-empty answer (`news.page.ts:53-56`).
- Native: in-app browser, PDF open. No share button (no `@capacitor/share`).

### Calendar (`/calendar`, `/calendar/:id`) - 2027
- Content: `calendarEvents`, query `active == true` and `end >= now - 90 days`, whole result sorted by `start` (`data.service.ts:577-589`), re-attached hourly/on resume. Fields in `app/models/calendar-event.model.ts` (`title`, `start`, `end`, `allDay`, `location`, `address`, `summary`, `details` Markdown, `category`, `registrationUrl`, `url`, `image`, `active`, `seriesId`).
- List: Upcoming / Past segments; Past most recent first; month headers; category chips only if more than one category in the segment; all-day events count as upcoming through their last day (`calendar-format.ts:74-80`); the segment re-splits every 60 s while open (`calendar.page.ts:32`). All times shown in `America/Chicago`; a "CT" label is appended to timed events when the device zone has a different offset (`calendar-format.ts:5,46-54`).
- Detail: image, title, when, category chip, location and address as plain text (not a maps link), summary, Markdown details, buttons "Register" (`registrationUrl`) and "More info" (`url`), both only if `https:` (`safeHttpsUrl`, `calendar-format.ts:138`), plus an "Annual Meeting" button to `/meeting` only when category is `Annual Meeting` and it is Oct-Nov (`calendar-detail.page.html:47`). Not found: "This event is not available".
- Empty: "No upcoming events" / "No past events" only when `fresh`. Offline: cached, freshness notice.
- Native: in-app browser. No add-to-device-calendar.

### Schedule (`/schedule`) - STORES (tab until 2027, tile after)
- Bundled `scheduleData`: 69 Annual Meeting rows plus 14 Pastors' Conference rows, `PROGRAM_DATE` "October 21, 2026" (`app/data/schedule.ts:8`). Annual Meeting view (4 sessions) with a "Provisional Program" note dated from `PROGRAM_DATE`; Pastors' Conference segment appears only if pc rows exist (`schedule.page.html:17`); search (title/detail substring, case-insensitive) across all rows. Session dates in the template are hard-coded Oct 26/27 2026.
- Kill switch `scheduleAvailable` hard-coded `true`; false hides the schedule and shows "Schedule Coming Soon" (`schedule.page.ts:33`).
- Offline: fully bundled. Icons named in data must be registered in `app/app.component.ts` `addIcons`.

### Events (`/events`) - STORES
- Bundled `Events` (23 items: 14 `open` "Attendees", 9 `committee`), sorted by `datetime`; past = started more than 30 minutes ago; split recomputed each minute (`events.page.ts:30-32,63-72`). Segments Attendees, Committees (if any), Past (if any). Chips "By Invitation Only", "Registration Required"; button "Register / More Info" or "More Information" opens `url`. Details HTML via `[innerHTML]`. Images bundled.
- `appLink` renders a "Find Out More" button with no handler (`events.page.html:98`); no event sets it. "More Events May Be Added" notice behind `showMoreEventsNotice = false` (`events.page.ts:24`).
- Offline: fully bundled.

### Speakers (`/speakers`), Sponsors (`/sponsors`) - STORES
- Speakers: bundled 5 speakers, bio HTML via `[innerHTML]`, bundled photos (`speakers.page.html:14,21`). Sponsors: bundled 25, sorted Platinum, Gold, Silver, Emerald then name; tapping logo or name opens the sponsor URL (`sponsors.page.html:16`). Fully offline except the sponsor link.

### Maps (`/maps`) - STORES
- Bundled PDFs `2026-upper.pdf`, `2026-lower.pdf` (`maps.page.html:23`), opened through the PDF service. "Navigate to the Meeting": iOS `maps://?daddr=...&dirflg=d`, Android `google.navigation:q=...` via AppLauncher; web or any failure falls back to a Google Maps URL in a new window (`maps.page.ts:33-41`). Venue is St. Charles Convention Center (`app/data/maps.ts`). Offline: PDFs work (bundled); navigation needs the maps app.

### Documents (`/docs`) - STORES
- Static buttons: `2026-bor.pdf`, `2026-bhhm-recommendation.pdf`, four 2025 PDFs, all bundled in `src/assets/docs` (about 39 MB total on disk) (`docs.page.html:23-62`, `docs.page.ts:15`). Dynamic: `bulletins` collection filtered to `year == flags.year`, sorted by `priority`; each opens `link` with optional `revision` (`docs.page.html:45`; `data.service.ts:438-457`). Empty "No bulletins have been posted yet." only when `fresh` (`docs.page.html:41`).
- Section titles and the "Documents from 2025" card are hard-coded to 2026/2025 (rollover is manual).

### PDF open behaviour (shared by Docs, Maps, Alerts, News, menu buttons) - STORES
- Native (iOS/Android): bundled PDFs are copied to `Directory.Cache` under `bundled/<hash of app version+build>/` then opened with the file opener; remote PDFs download natively via `Filesystem.downloadFile` into `Cache/<hash(url|revision)>/<last URL segment>.pdf` (native download avoids CORS) and are opened; a previously cached copy is reused/opened if the download fails; offline and not cached fails immediately (`app/services/pdf.service.ts:122-178`). Web: blob opened in a new tab.
- Errors: inline notice for 5 s: "Couldn't reach the document..." for download failures, "Couldn't open the document..." otherwise (`pdf.service.ts:108-114`).
- Native: `@capacitor/filesystem`, `@capawesome-team/capacitor-file-opener`, `@capacitor/network`, `@capacitor/app` (`getInfo`).

### Media (`/media`) - STORES
- Content: `media` collection (whole), attached lazily on first visit (`media.page.ts:99`), `hold` items hidden, sorted year desc, event rank (am, pc, other), priority (`data.service.ts:459-485`). Year segments generated from data, default newest year; search (title, speaker, year text) across all years. Cards show thumb, event and year chips; Video and Audio buttons.
- Thumbnails: if a doc has no `thumb`, the app calls `https://vimeo.com/api/v2/video/<id>.json` (unauthenticated) per item per load and uses `thumbnail_large` (`data.service.ts:468-476`); skeleton until it arrives. A failing call is not handled (no error callback, `data.service.ts:472`).
- Playback: native iOS/Android use the Cordova streaming-media plugin in a full-screen player (`shouldAutoClose`, `controls`); audio also goes through the plugin's `playVideo` (`app/services/media.service.ts:36,53`); web opens `https://vimeo.com/<id>` or the raw audio URL in a new tab. Failure alerts: "Couldn't reach the media" (plugin error callback) or "Couldn't open the media" (`media.service.ts:83-96`).
- Offline: list shown from cache with a stale notice; spinner stops once `unavailable`; empty states are distinct (search prompt, search miss, nothing posted when `fresh`) (`media.page.ts:47-61`, `media.page.html:96-115`). Playback needs network.
- Native: streaming-media Cordova plugin, in-app browser.

### MB Baptisms (`/baptisms`) - STORES (26.1.0, switch `flags.baptismUpdates`)
- User flow: tap "church" box opens a popup (Ionic modal): search the `churches` list (search tolerant of case, punctuation, word boundaries; 25 results; `baptism.service.ts:161`) or "Manual Entry" (name + city, no orgId). Picking a listed church loads its totals for the current UTC year (`baptismTotals/{orgId}_{year}`) and shows total and last update date. If that church's last update is under 14 days old, a required confirmation checkbox must be ticked (`baptisms.page.ts:17,141-145`). Then submitter name (1-100 chars), count (whole number 1-500) and Send. Success card with "Email photos & videos" (mailto to `webmaster@mobaptist.org`, prefilled subject "Church Baptism Update"), and Done (`baptism.service.ts:12,190-205`; `baptisms.page.html:14-20`). Page has two states, `form` and `sent` (`baptisms.page.ts:19,48`).
- Data: reads `churches` (one-shot `getDocs`, active only, cached for the session, empty answers retried on next open, `baptism.service.ts:105,237-255`), `baptismTotals` (one-shot `getDoc`). Writes: transaction on `baptismUpdates/{autoId}` + `baptismSubmitters/{uid}` (+ `baptismTotals/{orgId}_{year}` when a listed church was picked), id fixed per submission so a retry is a no-op; cooldown 10 minutes per uid, enforced by the app and the rules (`baptism.service.ts:36,118-141`). Church not found: update document only, `churchNotFound: true`, no totals bump.
- Auth: anonymous sign-in on first submit (`baptism.service.ts:99-104`).
- Offline/errors: transactions never queue; offline send fails with "You need an internet connection to send this update."; cooldown message "Wait about N minute(s)"; other failures a generic message; 15 s timeout on every call (`baptism.service.ts:11-14,207-220`). Totals load failure does not block sending. Church list failure or empty leaves only manual entry.
- Native: in-app browser/AppLauncher for the mailto, Ionic modal. Year is UTC to match the rules (`baptism.service.ts:56`).
- Never shown: orgId; no submitter name public (`worklog.md:179-189`).

### Booth Passport / scavenger hunt (`/passport/**`) - STORES (see note on year-round)
- **Discovery.** `hunts where active == true` live listener attached on `PassportService.init()` (`passport-repository.service.ts:48-62`, `passport.service.ts:464`); `booths` whole collection live listener attached lazily when any run exists (`passport.service.ts:232,476`). Hunt fields: name, description, instructions, prizeDescription, prizeTiers (`threshold`, `name`, `prize`), redemptionLocation, image, active, `startDate`/`endDate` (date-only compared as local calendar date, end inclusive; bad data never blocks), `sharingMode` `internal`/`booths`, `disclaimerInternal`, `disclaimerBooths` (`app/models/hunt.model.ts`; window logic `passport.service.ts:67-71`). Booth fields: name, description, location, image, `codeHash`, `huntIds` (`app/models/booth.model.ts`).
- **List `/passport`.** Sections In Progress, Available, Completed; with exactly one listed hunt it replaces itself with that hunt's page (`passport.page.ts:50-54`). Empty: "Scavenger Hunt Coming Soon" and a note that the first open needs a connection (`passport.page.html:21`).
- **Hunt page, no run yet.** Sign-up form: name, email (format check only), church (same popup/church box as baptisms; church name and city required, `churchOrgId` stored when picked from the list), and for `sharingMode: booths` a consent checkbox that must be ticked to start (agree to share name, email and church with visited booths; `passport-hunt.page.ts:154-160`); privacy-policy button opens `https://mobaptist.org/app-privacy-policy/` (`passport-hunt.page.ts:51`). Start needs a connection: anonymous sign-in, one-shot `fetchAllBooths()`, then queues the `runs` document. Errors: hunt gone, connection ("We couldn't reach the server..."), other (`passport-hunt.page.ts:186-191`, html `:250-270`). Dates gate scanning only, not visibility (`passport.service.ts:63-71`).
- **Hunt page, run in progress.** Booth lists "Still to Visit (n/total)" and "Visited"; milestone card when a prize tier is reached with the next tier's remaining count; completion card with "Show my completion code"; "Changes waiting to sync" when the outbox is non-empty; "Your information" card (view/edit name, email, church; edit re-queues every run) and consent status; scan FAB only if not complete and the hunt's window is open (`passport-hunt.page.html:117-125,133-193`). Pinned hunt snapshot keeps an unpublished hunt usable for a run already started (`passport.service.ts:194-201`). Several concurrent runs (one per hunt) with per-hunt consent.
- **Scan `/scan`.** Native: ML Kit scan (QR only), camera permission request, Android installs the Google Barcode Scanner module if absent (`passport-scan.page.ts:121-169`); denied: message and Open Settings; unsupported: "This device can't scan codes." Manual code entry always available (also the only path on web): prefix `MBCB1:` optional, case/dash/space tolerant, 16 chars regrouped `XXXX-XXXX-XXXX-XXXX` (`passport-scan.page.ts:335-340`). Matching: payload must start `MBCB1:`, SHA-256 of the code compared to cached `codeHash` (`passport.service.ts:359-363`). Results as alerts: visited, already visited, different hunt (names started hunts only, with "Go to" buttons), not recognised, scanning closed, hunt not started. A booth shared by two hunts counts only from the hunt screen the scan started on.
- **Booth page.** Cached booth detail with visited timestamp and "Scan this booth"; not in cache: redirects to the hunt (`passport-booth.page.ts:40`; html "Booth Not Found").
- **Completion page.** Redirects away unless complete. Shows QR (client-side `qrcode`, `MBCP1|huntId|uid|name|email|consent|tier|completedAt`, pipes stripped from fields, `passport.service.ts:398-410`) plus a 6-character code = first 6 hex of SHA-256(`huntId_uid`) uppercased (`:414-418`); tier is latched at completion. Completion latches when every booth of the hunt is visited, also when a later booth-list change makes it true, and stays complete (`passport.service.ts:525-547`). Contract for the prize-desk scanner: `dev-notes/admin-tool-completion-qr.md`.
- **Local state and sync.** One JSON blob in Capacitor Preferences, key `passport.state.v1`, schema version 2 with a v1 migration (`passport.service.ts:14,93-120`). Writes go through a durable outbox of `runs/{huntId}_{uid}` and `scans/{runId}_{boothId}` (deterministic ids, `setDoc`), flushed on app resume, network-back, page entry, after local mutation; backoff 5 s doubling to 15 min; stops at first transient failure; `permission-denied`, `invalid-argument`, `failed-precondition` drop the item (`passport.service.ts:18-21,131-133,425-459`). Run fields include `name`, `email`, `churchName`, `churchCity`, `churchOrgId`, `shareConsent`, `startedAt`, `completedAt`, `tier`, `visitedCount`, `totalBooths` (`app/models/passport.model.ts`).
- **Offline.** After start, the run works fully offline (cached booths, local visits); only sync waits. Empty cached booth list is ignored even if server-confirmed (`passport.service.ts:490-493`).
- **Auth.** Anonymous Firebase auth, persisted with `indexedDBLocalPersistence` on native (`main.ts:29-33`).
- **Native.** ML Kit barcode scanning, Preferences, camera permission, `qrcode` library, browser.
- **Reachability caveat (code, not docs).** The hunt card exists only on the meeting Home (`home-base.ts:146`), Menu has no Passport item, and `PassportService.init()` (which wires the hunt listener and the resume/network outbox flush) runs only from the meeting Home or a passport page (`home-base.ts:204`, `passport.service.ts:227-243`). In year-round mode an attendee with an unsynced run has no UI entry to it and no flush trigger until a passport page loads. In STORES the single Home always showed the card (and ran `init()`), so this is a regression for any in-progress run outside the meeting window. Whether the product wants Passport out of year-round is not recorded; the mode plan lists it as meeting-only (`app-modes-plan.md` "Decisions").

## 6. Features gated by flags or modes (switch and where it is read)

| Feature | Switch | Default / fallback | Read at |
|---|---|---|---|
| Livestream card (both Homes) | `flags/current.livestream` (boolean) with `livestreamLink`; also the native player opens that URL | `false`, link `'#'` (`init-flags.ts:5-6`) | `home-base.ts:199-200` |
| MB Baptisms Home card and Menu item | `flags/current.baptismUpdates === true` | `false` | `home-base.ts:201`, `menu.page.ts:39` |
| Home mode (meeting vs year-round) | `flags/current.meetingStart`, `meetingEnd`, `appMode` (`auto`/`meeting`/`yearRound`) | 2026-10-26 / 2026-10-27, missing mode = auto | `app-mode.service.ts:48-53` |
| Annual Meeting Menu item and calendar-detail button | Chicago month Oct/Nov (no flag, no override) | n/a | `app-mode.service.ts:56-60` |
| Scavenger Hunts card | `meeting` Home only AND (a hunt with `active == true` exists in Firestore, or a local run exists) | no hunt = hidden | `home-base.ts:146`, `passport.service.ts:187` |
| Hunt scanning | per-hunt `startDate`/`endDate` window; `sharingMode` and consent per hunt | no dates = always open | `passport.service.ts:67-71` |
| Admin Home buttons | per-document `active === true` | none | `data.service.ts:510` |
| News visibility | per-document `publishAt` (also enforced by rules), `expiresAt`, `pinned` | n/a | `data.service.ts:145-154`, `firestore.rules:41` |
| News categories chips | at least two `newsCategories` with `active == true` | no chips | `news.page.ts:29-31` |
| Calendar visibility | per-document `active`; window `end >= now - 90 days` | n/a | `data.service.ts:579-581` |
| Calendar category chips | at least two categories in the current segment | none | `calendar.page.ts:39-42` |
| Forced-update prompt | `flags/current.versionIOS` / `versionAndroid` greater than compiled value | compiled `262000` | `tabs.page.ts:46-50` |
| Year filter for alerts and bulletins | `flags/current.year`, fallback compiled `year: 2026` | 2026 | `data.service.ts:285-288,449-453,495-498` |
| Schedule "Coming Soon" | code constant `scheduleAvailable` (rebuild to flip) | `true` | `schedule.page.ts:33` |
| Events "More Events May Be Added" | code constant `showMoreEventsNotice` | `false` | `events.page.ts:24` |
| Flags doc missing | app uses compiled `initFlags` (no livestream, no baptisms, no update prompt; the bundled meeting dates still pick the mode) | | `data.service.ts:602` |
| `flags.alerts` | present in model/defaults, **read nowhere** | `false` | `flags.model.ts:2`, `init-flags.ts:4` |

## 7. Offline, cache and freshness (cross-cutting)

- Firestore: `persistentLocalCache` with single-tab manager (`main.ts:38-45`), so cached reads survive a cold start; was never tested in WKWebView on a real iPhone (open item #6, `backlog.md:19`).
- Freshness state per collection (bulletins, alerts, media, news, calendar): `checking` for 5 s, then `fresh` (last snapshot from server), `stale` (from cache, content present or has synced before), or `unavailable` (from cache, never synced, empty) (`data.service.ts:79-94`). A shared notice shows "Showing {noun} saved at {time}. Reconnect to check for updates." (stale) or "Can't load {noun}. Check your connection and try again." (unavailable) (wording from `worklog.md:881-910`, component `app/components/freshness-notice`). Empty-state text appears only when `fresh`. Last-synced time persists in Preferences key `sync.lastSyncedAt.<collection>`.
- `NetworkService.networkStatus` is initialised `false` and read by no page; deliberately not used for UI (`network.service.ts:25`, `data.service.ts:84-88`). The network plugin is used by `PdfService.isOnline()` and by Passport's flush trigger.
- No Firestore persistence for menu buttons / news categories sync state (no notice); both guard against a cached empty snapshot wiping held data.
- Bundled offline content: events, schedule, speakers, sponsors, maps, venue and 2025/2026 PDFs, banners, sponsor logos, initial flags (settled, section 9).
- Firestore read budget: all listeners attached once per process except news and calendar (re-attached hourly and on resume) and per-category news (`dev-notes/firestore-budget.md`).

## 8. Native capabilities actually used in code

| Capability | Plugin | Used by |
|---|---|---|
| QR scanning | `@capacitor-mlkit/barcode-scanning` (Android also installs Google Barcode Scanner module) | Passport scan (`passport-scan.page.ts`, `barcode-scanner.ts`) |
| Camera permission | via ML Kit plugin | Passport scan |
| PDF download/open | `@capacitor/filesystem` + `@capawesome-team/capacitor-file-opener` | `pdf.service.ts` |
| Native video/audio | `cordova-plugin-streaming-media` via `@awesome-cordova-plugins/streaming-media` | `media.service.ts`, livestream card |
| In-app browser | `@capacitor/browser` | `browser.service.ts` (everything not `tel:`/`mailto:`) |
| tel/mailto/maps deep links | `@capacitor/app-launcher` | browser service, Maps navigation, baptism mailto |
| Network status | `@capacitor/network` | `pdf.service.ts`, passport flush |
| Local key-value store | `@capacitor/preferences` | Passport state and outbox, alerts seen-ids, last-synced times |
| App version info, resume event | `@capacitor/app`, Ionic `Platform.resume` | PDF cache key, mode re-eval, listener re-attach, outbox flush |
| Splash | `@capacitor/splash-screen` | `home-base.ts:219` |
| Anonymous auth persistence | IndexedDB persistence on native | `main.ts:29-33` |
| Sponsor carousel | `swiper` web component | meeting Home |
| QR generation | `qrcode` (JS) | completion page |

**Installed but not used by any TypeScript file:** `@capacitor/haptics`, `@capacitor/keyboard`, `@capacitor/status-bar` (`package.json:37,39,43`; grep of `src/` finds no import). The map's note lists haptics, status bar and keyboard as "in use"; only their default native behaviour could apply, which the snapshot cannot show (native projects are not in the repo). Push notifications: none (no plugin, no handler).

Remote URLs the app touches at runtime: Firebase project `mbc-annual-meeting-application` (Firestore, Auth), `https://vimeo.com/api/v2/video/<id>.json` (thumbnails), Vimeo-hosted video URLs from `media.videoLink` and `flags.livestreamLink`, any admin-authored `link`/`pdfLink`/`webLink` (hosts vary; PDFs on `media.mobaptist.org` are served by CloudFront without CORS headers, the reason remote PDFs use native download), Firebase Storage URLs for hunt, booth, menu-button, news, category and calendar images (plain `<img>`, no Storage SDK), social URLs and `https://mobaptist.org/` (home-base.html), privacy policy `https://mobaptist.org/app-privacy-policy/`.

## 9. Settled items a port must not re-raise

From `dev-notes/2026-update-checklist.md` "Standing decisions" (Tony, dates as recorded), `CLAUDE.md`, worklog, backlog, app-store notes. Content decisions are for the annual-meeting data; a port still has to carry the behaviour they imply.

**Product and content**
- Child care: website-only, never in the app (Tony 2026-08-06).
- DOM Appreciation Dinner stays link-less, `invitation: true`, even though a public RSVP exists (2026-08-06, reaffirmed 2026-10-06).
- Bi-Vocational Pastors & Wives Dinner time is 5:15 PM (printed schedule), not the website's 5:00 PM (2026-10-06).
- Venue maps are supplied by Tony; never fetched from the website. 2026 maps are the recovered 2024 plans (2026-08-06).
- Static content stays compiled into the build (events, schedule, sponsors, maps, speakers, PDFs): venue internet is unreliable. Do not propose moving it to Firestore; a new meeting needs a new build; rollover is several independent steps (Tony 2026-09-22). Genuinely dynamic data (livestream, version gating, bulletins, alerts, media) stays in Firestore.
- Pastors' Conference times follow `schedule.ts` over the venue list (worklog 2026-10-06). Missouri Right to Life logo: no change (2026-10-23). Women early-bird offer left out (expired).
- MB Baptisms: button label is "MB Baptisms", never call it a "report", "update" is the word; orgId never shown; no public submitter name; church-not-found has no running total and is discarded if unmatched on review; no contact field; no in-app edits (corrections by email); count capped at 500; church list lives in Firestore (`worklog.md:179-189`).
- Passport: agreeing to share name, email, church is a condition of joining a `booths` hunt; consent cannot be withdrawn in-app (withdrawal via the privacy policy contact) (Tony 2026-10-07, `booth-passport-spec.md`). A booth shared by two hunts counts only for the hunt whose screen the scan started on (2026-10-05). The app does not police sharing, rate-limit scans or geofence. Booth workers never touch a phone; no clues; full booth list always visible. Prizes first come, first served.
- Heading case rule: names/labels in Title Case, true sentences in sentence case (worklog 2026-10-07). (Copy rule, not behaviour.)
- Media list shows cached archive offline (Tony, 2026-10-06). Home alerts banner is not dismissible (time-sensitive; clears only by reading).
- Documents from the website are evidence, not authority (worklog 2026-10-07).

**Release and platform**
- Native work done by Tony locally and never to be asked about again: `NSCameraUsageDescription`, display name "MBC 2026", `npx capacitor-assets generate`, privacy manifest `PrivacyInfo.xcprivacy` (2026-10-07; manifest done on the Mac 2026-10). The Android `CAMERA` permission is done (2026-10-08).
- App IDs never change: `capacitor.config.ts` `appId` `org.mobaptist.mbc2017`, iOS bundle `org.mobaptist.2017mbc`, Android `applicationId` `org.mobaptist.mbc`. Changing a store identifier creates a new listing and orphans installs (`mac-build-and-release.md`).
- Version gate: flat integer strings with `parseFloat`, not semver; 2026 mapping stays for 26.x; switch to `MMmmpp` at 27.0.0 (`270000`) (Tony 2026-10-24). Raise Firestore version flags only after the build is live.
- Forced-update prompt stays dismissible (a blocking wall risks rejection) (`app-store-submission.md` "Settled").
- PDFs cache in `Directory.Cache`, not `Documents` (deliberate). Download filename is always the URL's last path segment, never a button label (Tony). `CapacitorHttp` deliberately not enabled. Web PDF path stays CORS-bound (store builds are what ship).
- Sign in with Apple does not apply (anonymous auth only). No IAP, no user-generated content shown to others.
- Privacy manifest: ML Kit statically linked so its reasons are copied into the app manifest. iPad stays supported (`TARGETED_DEVICE_FAMILY "1,2"`); Android minSdk 24 reduces device support (accepted 2026-10-08). `MBC_SIM=1` simulator builds omit the scanner and must never be archived.
- Angular stays at 20 (AngularFire caps it); not relevant to RN but the decision is recorded.
- Firestore rules, Storage rules and indexes are owned by the dashboard repo; this repo mirrors them (Tony 2026-12-08). Tony deploys. Churches/baptism rules were deployed 2026-12-07. No other rules or indexes deploy, and no console read-back is requested, until the whole 2027 update is ready; do not ask before then (Tony 2026-12-07).
- App Check: agreed to add after the annual meeting, enforcement staged so old installs do not break (not built). `persistentLocalCache` device test, mailto device test, 2020 privacy policy update remain open items (#6, #7, #8), not settled items.
- Do not carry the old `year` hard-coding as a design: de-hardcoded 2026-09-23 (`data.service.ts:285`); the remaining hard-coded 2026 strings in schedule and docs templates are known and manual (backlog).
- Process: asking again about anything settled is itself the recorded failure (worklog 2026-10-07).

**Explicitly deferred (not settled, but not scheduled either)**: background audio playback, replacing `cordova-plugin-streaming-media`, iPad grid layouts, add-to-calendar, news unread badge, share button, lodging/resolutions/registration info in-app, official Angel Tree logo (all `backlog.md`, `year-round-news-and-calendar-plan.md`).

## 10. Docs versus code (code trusted)

| Topic | Doc says | Code says |
|---|---|---|
| Route table | `dev-notes/architecture.md` "Routing": `passport/booth/:id`, `passport/scan`, `passport/complete`, tabs `alerts/home/schedule`, no menu/news/calendar | `app/app.routes.ts` lists hunt-scoped passport routes, `/menu`, `/meeting`, news, calendar; tabs are Alerts/Home/Menu |
| Senior Care recommendation PDF | Worklog 2026-10-06: served remotely at `media.mobaptist.org/...` with `SENIOR_CARE_REVISION` | Bundled `2026-bhhm-recommendation.pdf`, opened as a local asset; comment says a revision needs a release (`docs.page.ts:13-15`, `assets/docs/2026-bhhm-recommendation.pdf`) |
| PDF cache dir | `architecture.md` PdfService row: `Directory.Documents` | `Directory.Cache` (`pdf.service.ts:132`) |
| Offline video tap | `backlog.md`: "Tapping a video offline fails silently" | Alerts shown on plugin failure (`media.service.ts:83-96`); only the not-started-at-all path stays unmessaged |
| MB Baptisms form | Worklog 2026-10-23: three steps | Single form + sent state, church picked in a popup (`baptisms.page.ts:19,48`) |
| MB Baptisms release | `backlog.md:134` "needs a new build (26.0.x)... Needs Tony's Mac" (unchecked) | Release table lists 26.1.0 as MB Baptisms (`mac-build-and-release.md`); whether live: unknown |
| `flags.alerts` | Checklist: "Presence flips flags.alerts" | Nothing reads it |
| News `linkType` | Plan's field table lists only `link`, `linkLabel` | Code also reads `linkType` `web`/`pdf` and opens PDFs natively (`news-item.model.ts:16`, `news-detail.page.ts` `openLink`) |
| Calendar address | Plan: "Address opens maps, same as /events" | Address is plain text on calendar detail; `/events` also plain text; only `/maps` launches navigation |
| Year-round Home contents | Mode plan: "Media, MB Baptisms (when on), buttons, social card, no sponsor carousel" | Matches; also shows livestream card and "Looking for more resources?" card in both modes |
| Haptics, keyboard, status-bar | Listed among capabilities | In `package.json` only, no code imports |
| Production backend `media.ts` | `data/media.ts` has `initMediaData` | Unused; Firestore is the only media source |
| Unit test counts, etc. | Various | Not verified; irrelevant to the port |

## 11. Unknown or unverifiable from the snapshot

- Which store builds (26.0.1, 26.1.0, 26.2.0) are actually approved and live on each platform, and the exact content of the Android 26.0.0 stopgap: no approval log; checked release table, mac-build, worklog, backlog.
- Which build first shipped menu buttons and the unread banner: worklog dates only.
- Native project configuration for splash, status bar, keyboard, camera permission strings, and anything in `ios/` or `android/`: not in the snapshot (`.gitignore`, `mac-build-and-release.md`).
- Production Firestore content: counts of hunts, booths, alerts, bulletins, media, menuButtons, news; whether `flags/current` has `meetingStart`/`meetingEnd`/`appMode` yet (the dashboard built revision 3 against emulators only, `worklog.md:7-12`); whether `baptismUpdates` and `livestream` are currently true in production.
- Behaviour of `persistentLocalCache` in WKWebView on a real device; native PDF download against the CloudFront URL on device (worklog "Still open"); mailto on real devices.
- Remote sponsor URLs: four changed on 2026-10-06 were never loaded (`backlog.md`).
- Whether `SplashScreen.hide()` has any other trigger if Home fails to render: only one call found.
- Whether a user can be in meeting mode outside Oct-Nov via the override and then lack a Menu entry back to `/meeting`: the code allows it (override affects Home tab only); not a stated problem.

## 12. Blocked hosts

None. No network access was needed or attempted.
