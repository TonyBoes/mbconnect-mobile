# Port mbc-app to React Native

## Destination

A spec for a first release that replaces mbc-app for its current users on iOS and Android, on the decided stack
(Expo SDK 58, TypeScript, Expo Router, pnpm). It carries every feature mbc-app has today unless a ticket here
decides to drop one. Because mbc-app is in use, the spec includes how the new app runs alongside the old one and
takes over: one piece of use at a time, verified, and the old one retired only when nothing relies on it.

## Notes

- Standing rules apply to every ticket (`docs/agents/STANDING-RULES.md`). In particular: the snapshot is the reference for
  behaviour, data shapes, rules and look: the new app looks close to mbc-app today, with improvements I suggest and the owner approves. No new dependency without the owner's approval. Develop against
  the emulators. The dashboard owns shapes and rules. No Expo account or build credentials here.
- Snapshot: `/var/home/tony/sbx-refs/mbc-app-935e971` (Angular 20, Ionic 8, Capacitor 8, `@angular/fire`). Store ids: iOS
  `org.mobaptist.2017mbc`, Android `org.mobaptist.mbc` (Capacitor's `org.mobaptist.mbc2017` is used by neither store). Display
  name "MBC 2026". Latest recorded release 26.2.0.
- **"Today" (settled 2026-12-08):** the snapshot's main including the 2027 work; see the first-release scope ticket.
- **(Was) "Today" is ambiguous.** The snapshot's main includes work built 2026-12-07 and awaiting review for the 2027 build:
  meeting mode vs year-round mode, news, the calendar, and the Menu tab. That is more than the version in the stores now.
  The first-release scope ticket settles which baseline counts.
- **Screens in the snapshot (routes):** home (meeting and year-round), meeting, menu, alerts, news and news detail,
  calendar and calendar detail, schedule, events, speakers, maps, media (video/audio), docs (PDFs), sponsors, baptisms
  (submission), passport (hunt, booth, QR scan, completion QR).
- **Native capabilities in use:** QR scanning (ML Kit), PDF download and open, native video/audio streaming,
  external links and in-app browser, network status, local key-value storage (passport state and outbox), splash.
  (Haptics, keyboard and status-bar plugins are installed but never imported.) Plus a sponsor carousel and bundled offline data (events, schedule, speakers, maps, media,
  sponsors, initial flags).
- **Sign-in today:** Firebase anonymous auth only, used by the passport and baptisms. No user accounts in the app.
  Admin, worker and former-staff roles exist in the rules but are used by the dashboard, not the app.
- **Push notifications:** mbc-app has none. There's no push plugin. "Alerts" is a Firestore collection the app reads.
  So push isn't a ticket; it's out of scope unless the owner adds it.
- **Collections the app touches** (from the snapshot source; the data-contract research confirms fields, queries and rules):

  | Collection | App access |
  |---|---|
  | `flags` (doc `current`) | read |
  | `alerts` | read |
  | `bulletins` | read |
  | `media` | read |
  | `menuButtons` | read |
  | `news` | read (query must bound `publishAt <= now`, or the rules refuse it) |
  | `newsCategories` | read |
  | `calendarEvents` | read |
  | `churches` | read (one-shot) |
  | `hunts` | read (query `active == true`, live listener) |
  | `booths` | read (live listener) |
  | `runs` | write (passport outbox, deterministic id) |
  | `scans` | write (passport outbox, deterministic id) |
  | `baptismUpdates` | get + create (transaction; no listing) |
  | `baptismSubmitters` | read + write (transaction, cooldown) |
  | `baptismTotals` | read (one-shot) + write (transaction) |

  Confirmed complete by the data-contract research. Also one unauthenticated Vimeo HTTP call (media). In the rules but
  not used by the app: `admins`, `workers`, `formerStaff`, `boothCodes`, `redemptions`, `newsDrafts`.
- **Design (owner, 2026-12-08):** one unified system, with the same spacing, type sizes and rules everywhere. The Home, news listing and related layouts were mid-refresh and are not settled; the design work proposes them. "Close to today" means brand and feel.
- Agent testing is device-free: Jest, the web build in headless Chromium, and emulator tests. On-device checks are the
  real-device ticket's question.

## Decisions so far

- mbc-app ships from Tony's Mac; ids, versions and update-in-place constraints are recorded → tickets/04-current-release.md
- Data contract recorded: reads need no sign-in; writes need the same anonymous uid that's in the payload → tickets/02-data-contract.md
- Every native capability has an in-stack Expo route that runs in Expo Go, except background audio and the real splash (dev build only); QR generation and the Firebase client need owner approval; PDF open needs a prototype → tickets/03-native-capabilities.md
- Feature inventory recorded: stores run 26.x (tabs Alerts/Home/Schedule); snapshot main adds the unreleased 2027 modes, Menu, news and calendar → tickets/01-feature-inventory.md
- Current look recorded (navy-led palette, Roboto, 3 tabs, 2-column navy tile Home) with measured improvement candidates; Ionic default colours corrected to 8.8.11 → tickets/05-current-look.md
- First release = snapshot main with all 2027 work, nothing dropped; this is the first 2027 version to ship. Passport stays meeting-only → tickets/07-first-release-scope.md
- Owner tests in Expo Go on the iOS Simulator or an Android phone; development-build-only checks wait for the builds ticket → tickets/10-real-device-testing.md
- Firebase JS SDK (approved); app-level content cache in expo-sqlite kv-store; listeners closed in background; rarely changing content re-fetched by age → tickets/08-firebase-access-offline.md
- Design round 1: Y1 Home without title + external-link badge, M1 with today's banner-then-sponsor carousel (autoplay on), news cards with Current/category tabs, slide-out drawer menu; four improvements kept → tickets/06-design-options.md
- Builds on the owner's Mac, manually at release time; agents never build or submit; next version 27.0.0; 26.1.0 and 26.2.0 are live → tickets/11-builds-and-releases.md
- Design round 2 inputs: carousel pauses only with Reduce Motion, link-only stories open directly with a badge, Menu tab opens a right-hand drawer → tickets/06-design-options.md
- Replacing the live app: same store listings; accept losing on-device Passport progress; raise the update flag only after 27.0.0 is live → tickets/12-replacing-the-live-app.md
- PDFs open in the system viewer via expo-file-system, big PDFs stay bundled; video, audio and the HLS livestream via expo-video/expo-audio → research/15-pdf-and-media.md
- Sign-in: invisible anonymous sign-in for Passport and Baptisms, as today; no accounts → tickets/09-sign-in-and-roles.md
- Design system: own typed tokens and a few shared primitives, no library; enforced by review rule and a test → tickets/14-design-system-approach.md

## Built (all merged to main by 2026-12-09)

Every screen of the first-release scope is built: app-foundation, documents-and-media, design-followups, mb-baptisms,
passport, fonts (each in `docs/work/<feature>/`). Now: release audit (`docs/work/release-audit/report.md`).
Since then: dashboard-rules (2026-12-10, merged `915014f`): the dashboard's first rules set checked (rules-test
script `scripts/rules-tests/run.sh`), picture alt text read from the dashboard, reply in `docs/work/dashboard-rules/`. Then prize-qr (on `feat/prize-qr`): MBCP2 completion code, claim a tier, "Prize collected".

## Tickets

| Ticket | Type | Blocked by | Status |
|---|---|---|---|
| Feature inventory → tickets/01-feature-inventory.md | research | none | done |
| Data contract → tickets/02-data-contract.md | research | none | done |
| Native capabilities on Expo SDK 58 → tickets/03-native-capabilities.md | research | none | done |
| How mbc-app ships today → tickets/04-current-release.md | research | none | done |
| Current look of mbc-app → tickets/05-current-look.md | research | none | done |
| Design system approach → tickets/14-design-system-approach.md | decision | none | done |
| Design: today's look and proposed improvements → tickets/06-design-options.md | prototype | 05, 01, 14 | done |
| First-release scope → tickets/07-first-release-scope.md | decision | 01, 03 | done |
| Firebase access and offline → tickets/08-firebase-access-offline.md | decision | 02, 03 | done |
| Sign-in and roles → tickets/09-sign-in-and-roles.md | decision | 02, 08 | done |
| Testing on real devices → tickets/10-real-device-testing.md | decision | 03 | done |
| Native builds and store releases → tickets/11-builds-and-releases.md | decision | 04, 10 | done |
| Replacing the live app → tickets/12-replacing-the-live-app.md | decision | none | done |
| Backend the release points at → tickets/13-release-backend.md | decision | owner | needs-owner |

## Not yet specified

- Changes the app may need from the dashboard's data or rules. These will come out of the data contract and scope
  tickets, as questions for the owner.
- Seed data for the emulators. The snapshot has seeding scripts; whether to reuse their content depends on the data
  contract.
- Store listing, privacy policy and data-disclosure changes, which depend on the scope, sign-in and release tickets.
- Accessibility and performance targets: settled by the release audit's checklists.

## Out of scope

- Building any screen before the design decision.
- Push notifications (mbc-app has none), unless the owner adds them.
- The dashboard (mbconnect-dashboard) and any change to stored shapes or rules.
- Executing native builds or store submissions (stop gates, outside this sandbox).
- Features mbc-app doesn't have.
- Matching mbconnect-dashboard's design (dropped by the owner 2026-12-08).
