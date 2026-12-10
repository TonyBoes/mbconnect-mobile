# Decision log

One entry per decision a future session would otherwise re-argue or get wrong. Newest first. Read when working in an area a decision touches.

### 2026-12-09 Passport consent required; distribution is the owner's

- Why: in hunts that share details with booths, ticking the sharing box is required to join (owner, Q17), as both apps already do; the sample disclaimer is corrected. Shipping, store builds, dates and the update flag are the owner's, done manually and locally; agents only write code and don't track release timing (Q6 withdrawn). On-device checks in Expo Go are on hold (Q4).
- Decided by: owner
- Reversible: yes

### 2026-12-09 Dependencies approved for Passport: `expo-camera`, `qrcode-generator`

- Why: booth QR scanning (Expo's camera package, runs in Expo Go) and drawing the completion QR for the prize desk (small pure-JS library, no dependencies; the app draws the matrix itself). Typing a booth code works without either.
- Instead of: ML Kit and the `qrcode` package (mbc-app).
- Decided by: owner (Q14)
- Reversible: yes

### 2026-12-09 Sign-in: keep invisible anonymous sign-in for Passport and MB Baptisms

- Why: the rules accept Passport and baptism writes only with the writer's own uid; anonymous sign-in gives every attendee one with no sign-up, exactly as mbc-app does, and needs no dashboard work. Reading needs no sign-in. The uid is kept on the phone (Firebase Auth React Native persistence over the existing kv store), so restarts and updates keep progress; deleting the app loses it (accepted).
- Instead of: admin-created accounts for Baptisms or for every Passport player.
- Decided by: owner (Q1)
- Reversible: yes

### 2026-12-09 Design signed off, with two changes; target release before the end of December

- Why: owner signed off on the design except: (1) the meeting Home tiles at 200% text overflow their buttons and look bad; (2) Sponsors must show each logo large, stacked above its description card, because some logo files are unreadable as thumbnails. Target for 27.0.0: before the end of December 2026 (no fixed date). Vimeo stays blocked in the sandbox: test media without it. REVIEW.md push, docs.swmansion.com and live-app screenshots: owner's own schedule, later.
- Decided by: owner (Q3, Q5-Q9)
- Reversible: yes

### 2026-12-09 `expo-audio` not used for now

- Why: `expo-video` plays the mp3 links in the same full-screen player (as mbc-app does) and sets the iOS `.playback` session itself, so `expo-audio` added nothing. Removed to keep dependencies minimal; re-add (already approved) for background and lock-screen audio with the first development build.
- Decided by: coordinator
- Reversible: yes

### 2026-12-09 Dependencies approved: `expo-file-system`, `expo-video`, `expo-audio`

- Why: open PDFs (download or copy, then the system viewer through `File.preview()`), play the stored Vimeo HLS videos, the livestream and audio. All Expo packages that run in Expo Go. Research: `docs/work/port-mbc-app/research/15-pdf-and-media.md`.
- Also: the large PDFs stay bundled in the app (a feature: packaged for the meeting); thumbnails come from the dashboard's upload, else Vimeo's default, as today; the livestream link is an HLS `.m3u8` (for years `resi.media`), so it plays in `expo-video`.
- Instead of: in-browser PDFs (no offline), WebView or `react-native-pdf` (third party, dev build).
- Decided by: owner
- Reversible: yes

### 2026-12-09 Replacing the live app: accept losing on-device Passport progress

- Why: no release ships during a meeting hunt, and the old app's anonymous ID can't be read by the new one. Lost progress (an update mid-hunt, a deleted app) is acceptable; no migration code. Within 27.x the ID is kept on the phone, so restarts and updates keep progress.
- Instead of: a native module that imports the old app's Passport blob.
- Decided by: owner
- Reversible: yes

### 2026-12-09 Social buttons stay icon-only; foundation merged

- Why: owner accepted icon-only (screen-reader labelled). `feature/app-foundation` merged to main with the owner's OK.
- Decided by: owner
- Reversible: yes

### 2026-12-09 Dependency approved: `@react-navigation/drawer`

- Why: the Menu tab opens a drawer from the right; the package gives the gesture and screen-reader handling, and Expo Router's `expo-router/drawer` wraps it. Its required peers (gesture handler, Reanimated) come with it.
- Instead of: a hand-built drawer.
- Decided by: owner
- Reversible: yes

### 2026-12-09 Builds and releases: the owner's Mac, manual, at release time

- Why: the owner clones the repo locally and builds and submits where the credentials live; agents work between releases. Next version 27.0.0 (26.1.0 and 26.2.0 are live). Details: `docs/work/port-mbc-app/tickets/11-builds-and-releases.md`.
- Instead of: EAS Build in Expo's cloud.
- Decided by: owner
- Reversible: yes

### 2026-12-09 Design round 2 inputs: no carousel pause button, direct-open stories, right-hand drawer

- Why: the carousel autoplays and stops only with Reduce Motion on (owner accepts the gap against WCAG 2.2.2). A story with a link and no body opens the link directly, with a badge, so no stored shape changes. The Menu tab button stays bottom right and opens a drawer from the right.
- Instead of: a pause button on the slide; a new story field; a top-left menu button.
- Decided by: owner
- Reversible: yes

### 2026-12-09 Design round 1 picks: Y1 Home, M1 meeting Home, card news with tabs, drawer menu

- Why: the app carries a few important stories a week, not a news feed, so Home stays close to today's layout (Y1, no page title). The meeting carousel's large sponsor slide is sold to sponsors, so it stays one full-size slide per sponsor after the banner, autoplay on. News: "Current" tab with full cards, category tabs with compact rows. Menu becomes a slide-out drawer. Kept improvements: chip contrast, visited badge, 48-point chips, text scaling. Details: `docs/work/port-mbc-app/tickets/06-design-options.md`.
- Instead of: Y2 news-first Home, M2 Now/Next card with 3-column tiles and separate sponsor strip, compact-row news only, grid-icon Menu tab, autoplay off by default.
- Decided by: owner
- Reversible: yes (no screens built yet)

### 2026-12-08 Firebase JS SDK, with an app-level content cache

- Why: runs in Expo Go (the owner's testing path) and in the web build (the agent's testing path). React Native Firebase needs a development build and falls back to Firestore Lite (no listeners) on web. The JS SDK has no Firestore disk cache on React Native, so the app caches content itself in `expo-sqlite/kv-store`; listeners close in the background to keep read costs near today's. Details: `docs/work/port-mbc-app/tickets/08-firebase-access-offline.md`.
- Instead of: React Native Firebase (`@react-native-firebase/*`).
- Decided by: owner (approves the `firebase` package)
- Reversible: with effort

### 2026-12-08 Design system: own tokens and primitives, no library

- Why: no added dependencies and simple maintenance. Consistency is enforced by a review rule and a test that fails on raw colours or sizes outside the theme.
- Instead of: `@shopify/restyle`, `react-native-paper`, `nativewind`, `tamagui`, `react-native-unistyles`.
- Decided by: owner (on the coordinator's recommendation)
- Reversible: with effort

### 2026-12-08 First release = mbc-app's 2027 work, nothing dropped; Passport meeting-only

- Why: this app will be the first 2027 version to ship (the Angular 2027 build won't). Passport isn't needed in year-round mode.
- Instead of: porting the 26.x store version first.
- Decided by: owner
- Reversible: with effort

### 2026-12-08 Device testing: Expo Go on the iOS Simulator or an Android phone

- Why: no Expo account, so no Expo Go on the iPhone. Development-build-only checks (background audio, the real splash) wait for the builds ticket.
- Instead of: Expo Go on the iPhone with an account; a development build for day-to-day testing.
- Decided by: owner
- Reversible: easily

### 2026-12-08 One unified design system; Home and news layout not settled

- Why: owner's direction. mbc-app was mid-refresh of its front page, so the Home, news listing and related layouts were never settled, and spacing, font sizes and rules are inconsistent across screens. The port standardizes all of it. "Look close to today" applies to the brand (colours, type, overall feel), not to the unsettled Home and news layouts or to the inconsistencies.
- Instead of: copying each screen's current look as is.
- Decided by: owner
- Reversible: with effort

### 2026-12-08 Design: look close to mbc-app today, with suggested improvements

- Why: owner's direction. The app should look close to the current mbc-app; the coordinator suggests improvements and best practices, and the owner chooses.
- Instead of: following mbconnect-dashboard's design philosophy (owner withdrew it), and the earlier standing rule that the snapshot was never a design reference.
- Decided by: owner
- Reversible: with effort

### 2026-12-08 Permission prompts in `.claude/settings.json` prompt even under bypassPermissions

- Why: tested with `git push --dry-run origin main` (owner's request). A permission prompt appeared and the owner declined it; the command did not run. So the `permissions.ask` stop-gate rules hold in this sandbox, whose default mode is `bypassPermissions`. Only `git push` was tested; the other rules use the same mechanism.
- Instead of: relying on written rules alone.
- Decided by: owner
- Reversible: easily

### 2026-12-08 Stack: React Native with Expo SDK 58, TypeScript, Expo Router, pnpm; Metro on 8348

- Why: port of mbc-app (Angular + Ionic + Firebase) to React Native. SDK 58 because store Expo Go supports only the latest SDK (Expo docs, checked 2026-12-08); the project must track whatever SDK store Expo Go supports.
- Instead of: staying on Angular + Ionic + Capacitor.
- Decided by: owner
- Reversible: no

### 2026-12-08 On-device testing deferred; agent tests without a device

- Why: Expo Go on a physical iPhone requires an Expo account on both CLI and app, and the sandbox has no account. No KVM, so no Android emulator; the iOS Simulator needs macOS. Agent testing is Jest + React Native Testing Library, the web build in headless Chromium (Playwright), and Firebase SDK tests against the emulators.
- Instead of: an Expo account now, or the iOS Simulator on the Mac.
- Decided by: owner
- Reversible: easily

### 2026-12-08 Firebase emulators only, `demo-` project id, ports 8349–8355

- Why: hosting and backend are open; a `demo-` id needs no credentials and never contacts a real backend. Port map in `dev-notes/sandbox-setup.md` §1.
- Instead of: a real Firebase project.
- Decided by: owner
- Reversible: easily

### 2026-12-08 No Expo account, EAS or tunnel

- Why: no build credentials in the sandbox; phone reaches Metro over Tailscale at 100.83.0.115.
- Instead of: EAS builds, `expo start --tunnel`.
- Decided by: owner
- Reversible: with effort

## 2026-12-10: Release audit answers
- Worker/admin access to hunt players' names and emails stays; no sign-up text needed.
- Booth codes stay short (manual entry matters more than guessing resistance: "they can have the free pen and mug").
- No "Forget my details" in Passport.
- The sponsor carousel also stops autoplaying while a screen reader is on (adds to the Reduce Motion rule).
- No crash reporting for 27.0.0; revisit later.
- App name under the icon: mbConnect.
- Font weights close enough; recheck on real devices.
- Decided by: owner
- Reversible: yes

## 2026-12-10: No Firebase App Check for now
- It needs the native React Native Firebase library and development builds; the only exposure is scripted baptism totals.
- Instead of: App Check (App Attest / Play Integrity).
- Decided by: owner
- Reversible: yes
