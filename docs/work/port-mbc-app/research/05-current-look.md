# 05: Current look of mbc-app

Source: `/var/home/tony/sbx-refs/mbc-app-935e971` (read-only snapshot, taken 2026-12-08). All paths below are relative to that root unless they start with `docs/`. Citations are `file:line`.

How to read the labels:
- **App value**: set by the app's own CSS/templates. Cited.
- **Ionic default (not verified at runtime)**: the app does not override it, so Ionic 8's stock look applies. There is no `node_modules` in the snapshot and no screenshots, so these are recalled from Ionic 8 and are not checked. Treat every one as a hypothesis until the owner supplies screenshots.
- **Measured**: computed here from hex values (WCAG 2.x relative-luminance formula). Ratios are rounded to 2 places.

The app is a thin Ionic-component app. Most of what the user sees (tab bar, toolbar, card shape, shadows, chip and button geometry, type sizes of titles) is Ionic's stock look recoloured by a small token set. The rebuild effort is therefore mostly "reproduce Ionic's iOS and Material looks", and that is the main thing screenshots would settle.

---

## 1. Design tokens

### 1.1 Colours, light mode

| Role | Hex | Where defined / used |
|---|---|---|
| primary | `#2e5a85` (contrast `#ffffff`, shade `#284f75`, tint `#436b91`) | `src/theme/variables.scss:11-16`. Text/icon accent: links, outline chips, calendar date block, selected filter chip fill (`src/app/shared/_filter-chips.scss:14`), schedule highlight (`schedule.page.scss:46-47`) |
| secondary | `#13314d` (contrast `#f1e6d4` cream, shade `#112b44`, tint `#2b465f`) | `variables.scss:18-23`. The main fill: every Home tile, every `color="secondary"` button (37 uses in templates), schedule card headers (`schedule.page.html:43`) |
| tertiary | `#d9a469` tan (contrast `#13314d`) | `variables.scss:25-30`. Used once: committee note card (`events.page.html:45`). Also the tan in the banner art |
| medium | `#566f84` (contrast `#ffffff`) | `variables.scss:32-37`. Secondary text and icon colour: month headings, locations, hints, placeholders |
| success / warning / danger | Ionic defaults, deliberately not overridden (`variables.scss:9-10`). Ionic default (not verified at runtime): success `#2dd36f`, warning `#ffc409`, danger `#eb445a`. Used on: unread-alerts banner (warning), stale notice (warning), offline/unavailable notice (danger), "complete" cards (success), chips |
| light / dark | not overridden: Ionic default `light` `#f4f5f8` (confirmed by `dev-notes/image-specs.md`: "redefines from `#f4f5f8` (light mode) to `#222428` (dark mode)"). Used as the image placeholder fill (`home-base.scss:405`, `passport.page.scss:60`, `passport-booth.page.scss:9`) |
| Neutral text ramp | `--ion-text-color-step-50 #0d0d0d` ... `-950 #f2f2f2`, in 5% steps, pure grey | `variables.scss:39-57`. Light-mode text steps; `schedule.page.scss:12,27,33` read steps 300 (`#4d4d4d`) and 450 (`#737373`) |
| Neutral background ramp | `--ion-background-color-step-50 #f2f2f2` ... `-950 #0d0d0d` | `variables.scss:59-77` |
| iOS grouped form fill | `#f2f2f7` (page), same inside cards | `variables.scss:5,7` |
| Page background / body text | Not set. Ionic default (not verified at runtime): white `#ffffff` page, `#000000` text in light |
| Hard-coded whites | Swiper card `background-color: white` (`home-base.scss:318`), sponsor logo box `white` (`sponsors.page.scss:13`), logo fallback text `#1a1a1a` (`sponsors.page.scss:20`), skeleton `#f4f4f4` (`media.page.scss:46`) |

Sponsor-level chip text overrides (light only): Gold `#7a5800`, Emerald `#1a7a35` (`variables.scss:175-178`); on the always-white Home carousel cards Platinum `#284f75`, Silver `#4c6274`, Gold `#7a5800`, Emerald `#1a7a35` in both schemes (`variables.scss:184-187`). Chip colour mapping Platinum=primary, Gold=warning, Silver=medium, Emerald=success (`src/app/pages/home/home-base.ts:230-243`).

### 1.2 Colours, dark mode

Dark follows the OS only (`@media (prefers-color-scheme: dark)`, `variables.scss:80`; Ionic palette `dark.system.css`, `src/global.scss:43`). No in-app toggle. `index.html:10` declares `color-scheme: light dark`.

| Role | Hex | Source |
|---|---|---|
| primary | `#5fa0f0` (contrast `#0b1a2b`, shade `#5b9be8`, tint `#7ab0f2`) | `variables.scss:144-149`. A light blue because Ionic uses primary as text/icon colour (tab labels, segments, toolbar titles, chips) |
| secondary | `#315c82` (contrast `#ffffff`, shade `#2b5172`, tint `#466c8e`) | `variables.scss:151-156`. Fill only; owner-chosen (comment `:127-131`) |
| medium | `#93a9bb` (contrast `#000`) | `variables.scss:161-166` |
| tertiary | unchanged `#d9a469` | `variables.scss:167` |
| iOS grouped fills | `#1c1c1e` (page group), `#2c2c2e` (inside card) | `variables.scss:82-83` |
| Text/background step ramps | mirrored (50 = `#f2f2f2` text, `#0d0d0d` background) | `variables.scss:84-122` |
| Page / card backgrounds | Not set by the app. The app's comments cite dark cards `#1c1c1e` (`variables.scss:6`, iOS) and `#1e1e1e` (Material, `:129`), page `#121212` (`:139`). Ionic default (not verified at runtime): iOS dark page `#000000`, Material dark page `#121212` |
| Modal backdrop | `rgba(0,0,0,.5)` light, `.6` dark, `blur(12px)` | `variables.scss:253,264`, `:258-259` |
| Splash/launch | light splash field `#12314d`, dark splash `#0b1d2d` (`dev-notes/worklog.md:507-535`) |

Brand source: the 2026 banner art (`src/assets/images/branding/app-banner.jpg`, 1600x900): navy `#12314d`, cream `#f1e6d4`, tan `#d9a469`, steel blue. Palette was "sampled from" it (`variables.scss:9`).

### 1.3 Fonts and type scale

- Font stack: `@fontsource/roboto` weights 300/400/500 self-hosted (`src/global.scss:12-16`). `--ion-font-family` is never set (grep: no `font-family` outside `passport-complete.page.scss:12` `monospace`). `<body class="mat-typography">` (`src/index.html:22`) and the Angular Material azure-blue prebuilt theme (`angular.json:34`) are loaded, but no Material component is used in the app (grep `mat-`: only a spec). So what actually renders is either Ionic's stock stack (iOS: system San Francisco; Android: Roboto) or Roboto forced by `.mat-typography`: **Unknown, runtime-only** (see 6).
- Roboto 600/700 are requested (`home-base.scss:444`, `calendar.page.scss:7,31,38`, `passport.page.scss:38`, `_news-card.scss:21`) but only 300/400/500 are bundled, so where Roboto renders, 600/700 draw as the 500 file (CSS font matching picks the nearest available; no synthetic bold unless the face is 400-only). Fact from the files; the visible effect is unverified.
- No type scale is defined. Sizes are ad hoc, in rem/em and px (assuming a 16px root, which Ionic does not set; not verified):

| Use | Size | Weight | File:line |
|---|---|---|---|
| Home tile label | 1rem | 600 | `home-base.scss:442-447` |
| Tile icon | 2em | - | `home-base.scss:274-276` |
| Card title / subtitle / body | Ionic default (not verified at runtime), roughly 22px/14px/14px md; 28px-ish title iOS |
| Calendar month heading | .9rem, 700, uppercase, +.04em | `calendar.page.scss:3-10` |
| Calendar title / date mon / day | 1.1rem 600 / .7rem 700 / 1.5rem 700 | `calendar.page.scss:49-52,30,37` |
| Date block | 52px wide | `calendar.page.scss:20` |
| Schedule time / title / detail / icon | .9rem / .9rem / .8rem / .8rem | `schedule.page.scss:11,18,24,32` |
| Passport section heading / intro h2 | 1rem 600 / 1.2em 600 | `passport.page.scss:35-39,29-33` |
| Booth name / location | .9rem 600 / .8rem | `passport.page.scss:85-100` |
| Footnote | 13px iOS, .875rem (14px) Material | `passport-hunt.page.scss:29-37`, `baptisms.page.scss:100-105` |
| Small news date / title | .85em / default 600 | `home-base.scss:474-488` |
| News detail h3 | 1.1rem 600 | `body-text.component.scss:9-14` |
| Completion code | monospace 1.4rem, +.1em | `passport-complete.page.scss:11-15` |
| Unread banner | 700, icon 1.5em | `home-base.scss:354-367` |

- Font scaling / Dynamic Type: no opt-in anywhere (grep for `--ion-dynamic-font`, `-apple-system-body`, text zoom: none). Many sizes are px (13px footnote; 8px/12px/16px paddings).

### 1.4 Spacing

- Page inset: `ion-content` padding `1em` all sides (`src/global.scss:51-56`). Passport pages assume this and pull grids back by `-10px` (`passport.page.scss:4-6`).
- Card margin `1rem 0 2rem 0` (`variables.scss:2`, `global.scss:47-49`): 16px top, 32px bottom, 0 sides. (So stacked cards are 32px+16px = 48px apart in normal lists; Home uses `.5em` margins instead.)
- Home gutter: `.5em` on every tile/banner/news card (`home-base.scss:379,356,451,457`); grid padding zeroed (`:254-257`).
- Card content top padding forced to 20px (`global.scss:65-67`); buttons in cards get `margin-top: 8px` (`:69-71`).
- Button groups: `gap: 1em` (`home-base.scss:299-303`, `calendar-detail.page.scss:28-37`, `news-detail.page.scss:20-27`).
- Booth card info padding `6px 10px 10px` (`passport.page.scss:81`). Chip margin `4px` (`_filter-chips.scss:9`), filter row padding `0 12px` (`:5`).
- Spacing is mixed em/rem/px; no 4/8 scale is declared.

### 1.5 Radii

- App values: date block 8px (`calendar.page.scss:22`), church-info modal 12px (`variables.scss:248`), booth image 8px (`passport-booth.page.scss:10,17`), skeleton 8px (`media.page.scss:47`), scan viewfinder 16px (`passport-scan.page.scss:18`), church-field empty box 4px / iOS grouped rows 10px / Material outlined 4px (`church-field.component.scss:13,34,39`), PDF error toast 8px (`pdf-error-notice.component.scss:15`).
- Card, button, chip radii: Ionic default (not verified at runtime): iOS card 8px, Material card 4px; iOS button ~14px, Material 4px; chip 16px.

### 1.6 Shadows and elevation

- App: PDF error toast `0 2px 8px rgba(0,0,0,.35)` (`pdf-error-notice.component.scss:17`); scan viewfinder `0 0 0 999px rgba(0,0,0,.35)` mask and white 3px border (`passport-scan.page.scss:17-19`); scan hint text-shadow (`:25`).
- Card shadows: Ionic default (not verified at runtime): iOS cards have a soft shadow, Material cards elevation 1-ish. Not overridden.
- No borders on cards. Tile dark-mode edge note at `variables.scss:128-131`.

### 1.7 Icon set

- Ionicons 8 (`package.json`: `ionicons ^8.0.13`), outline vs filled mixed: filled names `notifications`, `home`, `menu`, `newspaper`, `calendar`, `videocam`, `time`, `book`, `map`, `people`, `ribbon`, `water`, `mic`, `headset`, `checkmark-circle`, `storefront`, `warning`, `pin`, `cloud-offline`; outline names `scan-outline`, `trophy-outline`, `location-outline`. Registered list at `src/app/app.component.ts:7-18`; Home also registers `link`, `water`, `pin` (`home-base.ts:176`).
- Admin-chosen menu icons come from a Firestore-stored Ionicons name through `MENU_BUTTON_ICON_SVGS` (`home-base.ts:26-36`), default `link`.
- Social buttons use brand glyphs `logo-facebook`, `logo-x`, `logo-instagram`, `logo-linkedin` (`home-base.html:192-214`).
- Sizes: tile icon 2em, banner icon 1.5em, empty-image icon 2-2.5rem at 50% opacity (`home-base.scss:416-420`, `passport.page.scss:70-74`), booth placeholder 6rem, trophy 5rem, check badge 1.4rem.

---

## 2. App chrome

### 2.1 Tab bar
`src/app/pages/tabs/tabs.page.html:1-25`. `ion-tab-bar slot="bottom"`, three tabs in this order: Alerts (`notifications`, with danger count badge, `:5-11`), Home (`home`, `:14-17`), Menu (`menu` hamburger glyph, `:19-22`). The labels are plain text beside the icon. Only `padding-top: .5em` on the bar and a `-8px/-8px` badge nudge are app-styled (`tabs.page.scss:1-7`). Everything else (height, label size, selected colour = primary, unselected grey, background blur on iOS) is Ionic default (not verified at runtime). Home is the redirect target of `''` (`src/app/app.routes.ts:92-96`). All screens are children of the tabs route (`app.routes.ts:4-9`), so the tab bar stays visible on every pushed page, including the scan and complete pages. Menu lists only News, Calendar, Media, MB Baptisms, Annual Meeting (`menu.page.ts`, `allItems`); meeting-only tiles live on Home.

### 2.2 Headers and back navigation
Every pushed page has `<ion-header [translucent]="true"><ion-toolbar><ion-buttons slot="start"><ion-back-button defaultHref="..."/></ion-buttons><ion-title>...` (e.g. `alerts.page.html:1-8`, `news.page.html:1-9`, `speakers.page.html:1-8`). No back-button text or icon override, so Ionic default (not verified at runtime): iOS chevron + previous page title ("Back" fallback), Material arrow with no text. No toolbar colour set, so default: iOS translucent/blurred, collapsing large titles are not used (no `collapse` attributes anywhere). `ion-content [fullscreen]="true"` on every page.
- Home tab: no header at all (`home-base.html:1-10` renders one only when `backButton()` is true, for the pushed `/meeting` page, where the title is "Annual Meeting"). Content then pads for the notch with `env(safe-area-inset-top)` (`home-base.scss:249-252`).
- Menu: header "Menu", no back (`menu.page.html:1-6`).
- Second toolbar with segments on Calendar (`calendar.page.html:8-17`), Schedule (`schedule.page.html:8-24`), Events (`events.page.html:8-24`), Media (`media.page.html:11-22`, with an indeterminate progress bar between toolbars `:8-10`).
- Indeterminate `ion-progress-bar` at the top while a PDF downloads: Home overlays it fixed at the safe-area top (`home-base.html:17-19`); Docs and Maps put it in the toolbar (`docs.page.html:7-9`, `maps.page.html:7-9`).
- Schedule title has `text-center` attribute (`schedule.page.html:6`), which is not a valid Ionic utility (it would be `class="ion-text-center"`), so it has no effect (inference; not verified at runtime).
- Titles are inconsistent with menu labels: tile "Events" opens "Related Events"; "Documents" opens "Business Documents"; "Media" opens "Audio & Video Archive"; "Speakers" opens "Speaker Bios"; the Schedule back button goes to `/home` for pages reached from Menu (e.g. News `defaultHref="/home"`, `news.page.html:5`, though the entry is the Menu tab) while Calendar uses `/menu` (`calendar.page.html:4`).

### 2.3 Splash and app icon
- Icon: 1024x1024, flat navy `#12314d` field with white "mb" cross-in-b mark and soft drop shadow, centred, no text (`resources/icon.png`, `assets/icon-only.png`; viewed). Adaptive: `assets/icon-foreground.png` 2732x2732 white mark on transparency, `assets/icon-background.png` 1024x1024. `src/assets/icon/favicon.png` 64x64 and `src/assets/icons/icon-{48..512}.webp` are web/PWA only (`src/manifest.webmanifest`, which even types the webp files as `image/png`).
- Splash: 2732x2732 flat navy `#12314d` with the white mark, no text (`resources/splash.png`, `assets/splash.png`); dark variant `#0b1d2d` (`resources/splash-dark.png`, `assets/splash-dark.png`; the dark variant's existence per `dev-notes/worklog.md:530-533`; pixel colours not re-sampled here). In the 2732 canvas the mark sits at roughly x 40-60%, y 23-35% (upper third), not at the centre (viewed). Whether the native splash crops or recentres it: unknown.
- Behaviour: `launchAutoHide: false`, spinner shown (`large`, white `#ffffff`), full-screen, Android immersive (`capacitor.config.ts:22-30`). It is hidden manually in Home's `ngAfterViewInit` (`home-base.ts:213-220`), so it stays until the first Home view renders. Android 12+ system splash precedes it (`dev-notes/mac-build-and-release.md:213-215`).
- Sources are expanded by `npx capacitor-assets generate` on the Mac (`dev-notes/worklog.md:540-546`); no native projects in the snapshot.

### 2.4 Status bar
`@capacitor/status-bar` is a dependency (`package.json:43`) but no code imports or calls it (grep). So no style/colour/overlay configuration exists; behaviour is plugin/native default (not verified at runtime). `index.html:19` has `apple-mobile-web-app-status-bar-style: black`, which only affects an add-to-home-screen web app. Safe areas are handled by Ionic and by `env(safe-area-inset-top)` on Home. `viewport-fit=cover` (`index.html:11`).

### 2.5 Other global chrome
- Toast-like banner: PDF error is an `ion-item color="danger"` pinned 8px above the tab bar, with shadow, `pointer-events: none` (`pdf-error-notice.component.html:1-7`, `.scss:3-18`).
- Freshness notice: card, warning (stale, "cloud-offline" icon) or danger (unavailable), margin .5em, `role=status` (`freshness-notice.component.html:1-17`, `.scss`).
- No modals other than the church picker (`ion-modal.church-info-modal`, centred card 92vw/max 420px, `variables.scss:244-266`), the alert-style native Ionic components, and accordion (passport "About this hunt").
- Haptics plugin is installed; no calls found in app code (grep), so no haptic feedback is wired in the UI.
- Pinch zoom disabled: `maximum-scale=1.0, user-scalable=no` (`index.html:11`).

---

## 3. Per screen

Common patterns first, since most screens are compositions of these.
- **Card page**: `ion-content` of stacked `ion-card`s, each `ion-card-header` (title, optional subtitle) plus `ion-card-content` with paragraph and `ion-button color="secondary"` (solid navy, Ionic default shape). Used by Maps, Docs, Events, Speakers, Baptisms, Schedule, News detail, Calendar detail, Alerts.
- **Empty state**: a plain card with one bold sentence (e.g. "No alerts have been posted yet." `alerts.page.html:47-51`; "No news yet." `news.page.html:60-64`; "No upcoming events"/"No past events" `calendar.page.html:54-62`), shown only when freshness is "fresh". No illustration or icon, no call to action.
- **Loading**: crescent `ion-spinner` centred, 60vh (`passport.page.html:12-14`, `.scss:8-13`); thin indeterminate progress bar (PDF, media); skeleton + spinner overlay for media thumbnails (`media.page.html:38-62`); button label swaps to spinner (`baptisms.page.html:100-104`). Lists show nothing while checking.
- **Error**: coloured card notices. Danger cards for passport start failures (`passport-hunt.page.html:250-269`), freshness "unavailable" (red), stale (yellow), PDF error toast (red).
- **Offline/stale**: yellow "cloud-offline" card at top of list pages.

### 3.1 Home, year-round (`home-base.html`, `year-round-home.component.ts`)
Single scroll, no header. Top to bottom: (1) unread-alerts banner, warning-yellow card with bell icon, bold text, whole card tappable, `aria-live` (`home-base.html:45-54`, `.scss:354-367`); (2) latest news: lead card with 16:9-ish thumb, title, subtitle line (pin icon + "Pinned" + category + date, separated by middots), summary (`:61-81`), two small cards side by side (16:9 thumb, date .85em, title clamped to 3 lines) (`:83-99`, `.scss:455-488`), then an "All News" solid secondary button (`:101`); (3) 2-column tile grid with one Media tile (navy, `videocam` icon 2em above a 1rem/600 label, 16:9 box) plus any admin menu buttons, which can be image tiles (image fills the 16:9 box, label hidden) or navy icon tiles; an odd last tile spans full width at the same height as a two-up tile (`:107-177`, `.scss:259-272,369-407`); (4) "Follow Us On Social Media" card with banner photo (`social-media-banner.jpg`) and a 2x2 grid of navy icon+label buttons (`:181-219`); (5) "Looking for more resources?" card with three navy buttons that wrap (`:221-239`, `.scss:299-303`). Tiles are white-on-navy in light; in dark they use `#315c82`.

### 3.2 Home, meeting (same template, `meeting-home.component.ts:25-33`)
Differs from year-round by: (a) a swiper carousel at the top (`:23-41`): slide 1 is the baked-in banner image `app-banner.jpg` (1600x900), then one slide per sponsor, a white card with logo (70% x 60% box, `contain`) and a sponsor-level chip ("Gold Level Sponsor"); autoplay 5000 ms; each slide card is a fixed 800:450 box, max 70vh, white background in both schemes (`home-base.scss:305-347`); the sponsor slide is a clickable `ion-card` that opens the sponsor link; (b) no latest-news block (`:58` requires `!meeting`); (c) tiles: optional Watch Live (the blurred stage photo with a white play-circle, `live-stream.jpg`, image-only tile with `aria-label` `:109-116`), optional Scavenger Hunts (rotating crossfade of hunt images, 1.2 s fade, honours reduced motion, falls back to a navy `ribbon` icon tile, `:117-137`, `.scss:422-440`), optional MB Baptisms (navy, `water`), then Schedule (`time`), Documents (`book`), Maps (`map`), Events (`calendar`), Speakers (`people`), Media (`videocam`), admin buttons, Sponsors (`ribbon`); the same `ribbon` icon is used for Sponsors and for Scavenger Hunts.

### 3.3 Meeting page (`src/app/pages/meeting/meeting.page.ts:7`)
The meeting Home pushed from Menu with `backButton=true`: header with back button (default `/menu`) and title "Annual Meeting" (`home-base.html:1-10`).

### 3.4 Menu (`menu.page.html:1-16`)
`ion-list` of `ion-item button detail` rows (start icon, label, chevron). iOS: list `inset` and page background `light` (`:7-8`), i.e. grey page with white rounded group (Ionic default look, not verified at runtime). Material: flat full-width list on the page background.

### 3.5 Alerts (`alerts.page.html`)
Freshness notice, then one card per alert. The card colour comes from data: `[color]="item.color"` (`:17`), so any Ionic colour name can paint an entire card (contrast therefore depends on admin data; unverified). Optional full-width thumb (`:18-22`), title, subtitle, HTML body (`[innerHTML]`, `:28`), and clear-fill buttons with a `videocam` icon for a PDF link and a `headset` icon for a web link (`:29-39`), mismatched icons for what they do (inconsistency). Empty: "No alerts have been posted yet." card (`:47-51`).

### 3.6 News list (`news.page.html`)
Freshness notice, a wrapping row of filter chips (`All` plus categories, selected = solid primary fill with white text and weight 600, others outlined, `_filter-chips.scss`, `news.page.html:13-20`), then cards: full-width thumb, title, subtitle (pin, label, date), summary (`:27-39`). Empty states `:51-65`.

### 3.7 News detail (`news-detail.page.html`)
One card: thumb, title, subtitle (label, date), formatted body (`app-body-text`: paragraphs, `h3` 1.1rem 600, lists, primary-coloured links, `body-text.component.scss`), optional "Read more" navy button. Missing story: card "This story is not available" with "Back to News" button (`:39-48`). Header title is the generic "News", not the story.

### 3.8 Calendar (`calendar.page.html`, `.scss`)
Header with 2-segment control (Upcoming / Past), category filter chips (same as News), month groups: uppercase 0.9rem/700 medium-colour heading, then cards with a 52px-wide primary-coloured date block (month 0.7rem, day 1.5rem, white, radius 8) at left and title 1.1rem/600, "when" 500, location in medium, summary on the right (`.scss:12-63`). Whole card is a button.

### 3.9 Calendar detail (`calendar-detail.page.html`)
Card: optional image, title, subtitle=when, category chip (default outline chip), Location/Address, summary, rich details, navy "Register", "More info", "Annual Meeting" buttons wrapping with 1em gap. Not-available card with "Back to Calendar" (`:57-67`).

### 3.10 Schedule (`schedule.page.html`)
Header segment: search icon, "Annual Meeting", "Pastor's Conf." (conditional) (`:8-24`). If no schedule: "Schedule Coming Soon" card (`:29-39`). Provisional-program notice in a green (`success`) card with check icon (`:98-108`). Each session is a card with a navy `color="secondary"` header (title + cream subtitle) and a list of items: title .9rem, right-aligned time 25% column in grey step-300, detail with icon in step-450, highlighted rows turn primary and weight 500 (`schedule.page.scss`). Search mode shows a searchbar and result cards with two chips (primary for Annual Meeting, success for Pastor's Conference) (`:63-85`). Dates ("October 26", "Oct. 26, 2026") are hard-coded in the template (`:71,91-112`).

### 3.11 Events (`events.page.html`)
Segment Attendees / Committees / Past. Optional "More Events May Be Added" plain card (`:30-40`) and a tan (`tertiary`) note card on Committees (`:44-51`). Event cards: image (16:9 per `dev-notes/image-specs.md`), title, subtitle "Day, date, time", chips (red "By Invitation Only", yellow "Registration Required", `:64-73`), Location/Level/Room, HTML details, navy buttons. Past empty card (`:104-113`). The "Find Out More" button has no click handler (`:97-99`).

### 3.12 Speakers (`speakers.page.html`)
Card per speaker: 16:9 branded graphic (`assets/images/people/*.jpg`, 6 files), name, subtitle "title, company, location", bio as HTML. No tap action.

### 3.13 Maps (`maps.page.html`)
Two cards: "Facility Layout" with two navy buttons that open PDFs ("Upper Level Map", "Lower Level Map"), "Directions" with a "Navigate to the Meeting" button. Progress bar in toolbar while a PDF loads. Hard-coded 2026 file names and venue.

### 3.14 Media (`media.page.html`)
Header: title, optional progress bar, segment with search icon + year buttons. Search mode adds an `ion-searchbar`. Cards: 16:9 thumbnail (tap plays), two semi-transparent grey chips top-right (event label, year) (`.scss:86-97`), skeleton + spinner overlay while the thumb loads, placeholder image `placeholder.png` 640x360 (`:38-62`), title=speaker, subtitle=title, clear-fill "Video" (`videocam`) and "Audio" (`headset`) buttons. Empty: search prompt, "No media found for ...", "No media has been posted yet." (`:91-121`).

### 3.15 Docs (`docs.page.html`)
Three cards (Book of Reports, Bulletins, Documents from 2025), each a paragraph plus stacked navy buttons that open PDFs; long labels e.g. "2025 Credentials Committee Task Force Report". Bulletins section shows freshness notice and empty text.

### 3.16 Sponsors (`sponsors.page.html`)
Card per sponsor: white logo box (`max-height 150px`, `max-width 70%`, `contain`, `sponsors.page.scss:1-16`) or a text fallback, centred sponsor-level chip, description. The logo is the only tap target (an `<img>` with `(click)`, no button semantics, `:16`). 33 files in `src/assets/images/sponsors/`; roughly 25 sponsors in data (counts of levels: Platinum 7, Gold 10, Silver 5, Emerald 3).

### 3.17 Baptisms (`baptisms.page.html`)
Card "Share your baptisms" with intro and the church field (grey "Tap to provide church information" box 120px min-height, or a summary with a "Change" outline button); totals card with spinner/text; warning card "Recent update received" with `warning` icon; "Your update" card with name and number fields (platform-specific form, see 4) and a navy "Send update" button, disabled until valid; success card "Thank you!" with "Email photos & videos" and outline "Done" (`:11-24`).

### 3.18 Passport (hunt list, `passport.page.html`)
Spinner while loading; empty "Scavenger Hunt Coming Soon" card; an intro `h2` "Join a hunt, win prizes"; sections "Your Hunts", "Available", "Completed" as a 2-column grid (`size-md=4` on tablets): cards with a 16:9 image (or a `map` icon at 50% opacity), name (2-line clamp), progress bar and "n / m" or Upcoming/Ended/Not started; completed cards at 60% opacity with a green check badge (`.scss:41-116`).

### 3.19 Passport hunt (`passport-hunt.page.html`)
Banner 16:9 (cover). Signed-up state: collapsible "About this hunt" accordion card, success card with "Show my completion code" when complete, milestone card, "Still to Visit (n/m)" and "Visited (n)" booth grids (image `contain` on a `light` fill, or `storefront` icon), secondary-coloured FAB with `scan-outline` at bottom-right (`:121-127`), "Your information" card with label/value rows and outline Edit, disclaimer + "Privacy policy" small clear button. Start state: hunt card, "Sign Up for This Hunt" form (church field, name, email, consent checkbox on a one-row group), danger error cards, full-width navy Start button. Not-found card with outline "Back to hunts".

### 3.20 Passport booth / scan / complete
Booth: 16:9 rounded image box (placeholder `storefront` 6rem), `h1`, location with pin icon, description, green "Visited" chip + time or blue "Scan this booth" block button (`passport-booth.page.html`). Scan: full-screen camera behind a transparent WebView; white 3px rounded 16px viewfinder square (70vw, max 280px), centred white hint text with shadow, two white-outline block buttons (`passport-scan.page.scss`). Fallback/manual: booth code input and Submit. Complete: centred layout, trophy icon in warning yellow 5rem, "You've completed the hunt!", name, tier or prize, QR image, monospace code, "Take this screen to ..." (`passport-complete.page.html`, `.scss`).

### 3.21 Church picker modal
Centred card in a transparent modal with blurred backdrop (`variables.scss:244-266`, `church-info-modal.component.*` not detailed here).

### 3.22 Images and their use
- Branding: `app-banner.jpg` (1600x900, year baked in, navy/cream/tan), `social-media-banner.jpg` (~1663x999 photo of a speaker). `live-stream.jpg` is a blurred stage photo with a white play circle (720x405).
- Event images 7 (`assets/images/events`), speaker graphics 6 (`assets/images/people`), 33 sponsor logos (PNG/JPG, `assets/images/sponsors`), `placeholder.png` 640x360, 10 PDFs in `src/assets/docs`.
- Remote: hunt/booth images, news images, calendar images, menu-button images, media thumbs (data-driven). Spec: 16:9, 1280x720+, <200 KB (`dev-notes/image-specs.md`). Two speaker images are known off-ratio (`image-specs.md` Open items).

---

## 4. Platform differences (iOS mode vs Material mode)

Ionic picks `ios` on iOS and `md` on Android (`provideIonicAngular()` with no mode override, `src/main.ts:23`; the app reads `Config.get('mode')`, `src/app/shared/platform-form.ts:10-17`). App-defined differences:

| Area | iOS | Material (Android) | Source |
|---|---|---|---|
| Form fields | inset grouped rows on `#f2f2f7` (dark `#1c1c1e`, in cards `#2c2c2e`), label fixed on left, no outline | outlined fields, floating label, no group, rows 16px apart | `platform-form.ts`, `variables.scss:189-239` |
| Field helper | note under group, 13px | helper text in input, 14px | `baptisms.page.html:77,83-85`, `passport-hunt.page.scss:27-37` |
| Menu list | inset rounded list on grey `light` page | flat list on page | `menu.page.html:7-8` |
| Consent checkbox | within one-row group | 24px checkbox, plain row | `passport-hunt.page.scss:70-73` |
| Card paddings | header/content 20px | 16px | `passport-hunt.page.scss:267-271`, `baptisms.page.scss:118-121` |
| Church box | grouped fill, 10px radius | outlined, 4px radius | `church-field.component.scss:36-51` |

Everything else follows Ionic default (not verified at runtime) mode styling: tab bar (iOS: icon over label, translucent blur; Material: icon over label, flat), headers (iOS: centred title, "back" text chevron, translucent; Material: left title, arrow, shadow line), buttons (iOS rounded, Material uppercase text ripple), segment (iOS pill, Material underline), chips, switches, page transitions (iOS slide, Material fade/zoom), and scroll bounce. The Home tiles, cards, chips and typography colours are identical in both.

---

## 5. Improvement candidates

Facts and measurements are stated as such. Items marked **(opinion)** are judgement calls. Guidelines: WCAG 2.2 (1.4.3 text 4.5:1, large 3:1; 1.4.11 non-text 3:1; 2.5.8 target 24 CSS px minimum, 2.5.5 AAA 44 px), Apple HIG (44x44 pt), Material (48x48 dp).

### 5.1 Contrast

Ratios computed from the hexes (relative luminance, WCAG formula).

| Pair | Ratio | Verdict |
|---|---|---|
| white on tile / button navy `#13314d` | 13.34:1 | pass |
| cream `#f1e6d4` on `#13314d` (schedule card header) | 10.81:1 | pass |
| primary `#2e5a85` on white (links, selected chip) | 7.20:1 | pass |
| medium `#566f84` on white | 5.25:1 | pass |
| medium on `#f2f2f7` (iOS form group) | 4.70:1 | pass, thin margin |
| schedule detail `#737373` on white | 4.74:1 | pass, thin margin |
| dark primary `#5fa0f0` on `#121212` / `#1e1e1e` | 6.93 / 6.17:1 | pass (also in `variables.scss:139-140`) |
| dark medium `#93a9bb` on `#121212` / `#1e1e1e` | 7.70 / 6.85:1 | pass |
| white on dark secondary `#315c82` | 7.04:1 | pass |
| navy `#13314d` on tan `#d9a469` (committee note) | 6.01:1 | pass |
| **white on tan `#d9a469`** (if ever used) | 2.22:1 | fail |
| **Chip text, warning default** (Registration Required chip, `events.page.html:70`) | about 1.8:1 (app's own measurement 1.88:1, `variables.scss:172-174`; mine 1.83:1 assuming a 12% tint) | fails 4.5:1; only Gold sponsor chips were patched |
| **Chip text, success default** (Visited chip `passport-booth.page.html:31`, schedule search chip `schedule.page.html:76,79`) | about 2.3:1 (app: 2.38:1) | fails 4.5:1 |
| **Chip text, danger default** ("By Invitation Only", `events.page.html:67`) | about 4.1:1 (assumed 12% tint, Ionic default (not verified at runtime) `#cf3c4f` shade) | marginal fail |
| **White on default danger `#eb445a`** (offline/unavailable notice, passport error cards) | 3.81:1 | fails 4.5:1 for body text (Ionic default (not verified at runtime) colour) |
| **White chip text on media thumb chips** `rgba(150,150,150,.6)` (`media.page.scss:94-97`) | 1.82:1 over a white image area, 3.32:1 over mid-grey, 6.90:1 over black | depends on the image; fails on light thumbnails |
| **Warning yellow trophy `#ffc409` on white** (`passport-complete.page.scss:3`) | 1.60:1 | decorative-ish, but fails 3:1 for a graphic |
| **Success check badge `#2dd36f` on white** | 1.97:1 | fails 3:1 (`passport.page.scss:104-112`); it is reinforced by position and card state |
| **Visited cards at `opacity: .6`** (`passport.page.scss:49-51`): medium text over white | 2.41:1 (from 5.25:1); text `#000` drops to 5.74:1 | fails 4.5:1 for the location and counter lines. In dark: medium at .6 over `#1e1e1e` = 3.33:1 |
| **Dark secondary tile edge vs card** `#315c82` / `#1e1e1e` | 2.37:1; vs `#121212` page 2.66:1; vs `#000` (iOS page, Ionic default (not verified at runtime)) 2.98:1 | fails 1.4.11 (3:1); known and accepted by the owner (`variables.scss:128-131`) |
| Calendar date block in dark: `#0b1a2b` on `#5fa0f0` | 6.49:1 | pass |
| White on `#5fa0f0` (if the date block used white) | 2.70:1 | n/a, dark contrast colour is used |
| iOS tab unselected grey (Ionic default (not verified at runtime) `#8a8a8f`) on white | 3.44:1 | below 4.5:1 for 10px labels (opinion: stock Ionic, not an app decision) |

Also: card colour is data-driven for alerts (`[color]=item.color`, `alerts.page.html:17`), so alert text contrast depends on admin choices (unknown). Hunt, booth and news images carry their own text (e.g. the banner), no alt text on banners other than the home banner.

### 5.2 Touch targets
No explicit sizing anywhere; all targets are Ionic defaults (not verified at runtime). Candidates to check against 44 pt (iOS) / 48 dp (Android):
- Filter chips on News and Calendar (`_filter-chips.scss`, `news.page.html:15-19`): they behave as buttons (`role="button"`) but are plain `ion-chip`s, default height roughly 32px, margin 4px. Below 44 and 48; at or above the WCAG 2.5.8 24px minimum.
- `size="small"` clear "Privacy policy" and "Back to hunts" buttons (`passport-hunt.page.html:202,248,254`), default roughly 28-30px tall, below 44/48.
- Segmented controls (Calendar, Schedule, Events, Media): default roughly 28-32px segment height, below 44/48 (Media has up to N year segments plus search).
- `fill="clear"` Video/Audio buttons (`media.page.html:76-86`) and Alerts clear buttons: default height about 40px.
- Sponsor tap targets are bare `<img (click)>` (`sponsors.page.html:16`) and a non-button `ion-card (click)` in the carousel (`home-base.html:32`): no role/keyboard/focus semantics; sizes are large.
- Passing by construction: Home tiles (about 160x90 pt at a 390pt-wide phone, assuming 16px/.5em gutters), booth cards, list rows, FAB (Ionic default 56px).
- 5 of the above are Ionic defaults not read from the files; a quick runtime pass with the devtools box model would settle them.

### 5.3 Font scaling / Dynamic Type
- No Dynamic Type opt-in on iOS; text sizes are px and rem. `user-scalable=no` / `maximum-scale=1` (`index.html:11`) blocks pinch zoom in the WebView (WCAG 1.4.4 concerns text resize to 200%; whether OS-level text size reaches the WebView on each platform: unknown, see 6).
- Smallest sizes: .7rem (11.2px) month label in the date block, .8rem (12.8px) booth location and schedule detail, 13px footnotes, .85em labels. (Android's minimum recommended body size is 12sp; Apple's smallest HIG text style is 11pt.) These are measured sizes, assuming a 16px root.
- Truncation risk: booth names clamp to 2 lines, small-news titles to 3 lines, booth location is `nowrap` + ellipsis (`passport.page.scss:95-102`); at large text sizes information would be cut. Fixed `height: 0` / `padding-bottom` trick for the wide tile (`home-base.scss:391-395`) and 16:9 fixed boxes for tiles mean label text can overflow the 16:9 tile at large text (the label is centred absolutely, `home-base.scss:260-272`).

### 5.4 Dark mode gaps
- Hard-coded light surfaces stay light in dark: carousel card `white` (`home-base.scss:318`, intentional for logos, documented `variables.scss:180-183`), sponsor logo box `white` (`sponsors.page.scss:13`), media skeleton `#f4f4f4` (`media.page.scss:46`), loading overlay `rgba(255,255,255,.8)` (`:65`).
- Dark tile edge contrast (see 5.1).
- Hard-coded fallbacks `var(--ion-text-color, #000)` (`home-base.scss:482`, `calendar.page.scss:53`, `body-text.component.scss:11`) are fine as long as the Ionic variable exists in dark (comment says it is unset only in the light theme).
- The Ionic "success / warning / danger" notices in dark use Ionic's dark-palette values (not read from the files; unknown).
- No in-app light/dark override; follows the OS only (opinion: acceptable, common).
- `schedule.page.scss:2-4` sets `ion-item { --background: revert }`; its dark behaviour is unknown without a screenshot.
- `index.html:19` status bar `black`.

### 5.5 Inconsistencies between screens
- Card margins: global cards are `1rem 0 2rem` (`variables.scss:2`) but Home, freshness notices and unread banner use `.5em` (`home-base.scss:356,379,451`, `freshness-notice.component.scss:2`), and the passport pages zero them (`passport.page.scss:46`); different vertical rhythm per page.
- Headers: the Home tab has none while Menu has one; Schedule/News/Events/etc. use `defaultHref="/home"` even when opened from Menu; titles differ from tile labels (2.2).
- Icons: `videocam` for a PDF button and `headset` for a web link (`alerts.page.html:31,37`); `ribbon` for both Sponsors and Scavenger Hunts; hamburger icon on a tab (non-standard for a tab bar; HIG/Material prefer a "More" tab or explicit labels, **opinion**).
- Buttons: navy solid (most), clear-fill (media, alerts), outline (edit, done, back), primary-blue default (scan, complete passport pages use default `primary`, e.g. `passport-booth.page.html:41`, `passport-scan.page.html:32,41` have no `color`), so the passport screens' primary actions are blue while elsewhere they are navy. FAB uses secondary (`passport-hunt.page.html:123`).
- Chips: outline for filters, tinted for status, grey translucent for media labels.
- Empty states: plain one-line cards, no icons; passport has more complete copy.
- Filter chips (News, Calendar) vs segments (Events, Media) for the same "filter" job.
- Hard-coded text: schedule dates and the 2026 file names in templates (`maps.page.html:23-37`, `docs.page.html:23-69`, `schedule.page.html:71,91-112`) mean the look is bound to one year.
- Dead UI: "Find Out More" button with no handler (`events.page.html:97-99`), commented-out filter FAB (`media.page.html:127-139`).

### 5.6 Platform conventions
- iOS: collapsing large titles not used (HIG default for top-level lists; **opinion**); tab bar has three tabs with Alerts first (**opinion**: unusual order; Home first is conventional); back title shows previous page; haptics installed but unused.
- Android: edge-to-edge/status bar not configured (plugin installed, no calls); system back behaviour not examined; Material mode uses a floating label forms pattern (good).
- Both: pinch zoom disabled; interactive non-button elements (carousel card, logo images, chips with `role=button` + `(keydown.enter)` only, not Space).
- Reduced motion is honoured only for the hunt crossfade (`home-base.scss:436-440`); the swiper autoplay (5000 ms) has no pause control and is not tied to `prefers-reduced-motion` (WCAG 2.2.2 requires a pause control for moving content over 5 seconds; **fact**: the carousel advances every 5 s, the files show no pause).
- Scan page tells the user to point at "the booth worker's badge", fine; no torch or permission-rationale styling seen.

---

## 6. Unknowns (runtime-only)

- Actual rendered font family on each platform (Ionic stack vs forced Roboto via `.mat-typography` and the azure-blue Material theme), and whether Material typography rules change `h1`-`h6` and body sizes.
- All Ionic default dimensions/colours marked above: tab bar height/label size, toolbar height, card radii/shadows, chip/segment/button heights, default title sizes, dark page and card colours, success/warning/danger dark values.
- How the splash image is scaled/cropped by the native splash (the mark sits in the upper third of the source), spinner position, and the status bar appearance on both platforms.
- Whether OS font-size settings reach the WebView text (iOS Dynamic Type, Android font scale) and what `user-scalable=no` does inside Capacitor's WKWebView / Android WebView.
- Rendering of data-driven pieces: alert card colours, hunt/booth/news/media images and their aspect ratios, admin menu button icons and images, sponsor logo legibility on white.
- Large-text and small-screen behaviour of the 16:9 tiles and carousel; truncation of titles.
- Animation timings and page transitions (Ionic defaults).
- Anything about the live store build vs this snapshot (the map notes "today" is ambiguous; the snapshot includes unreleased Menu/News/Calendar work).
- No screenshots were available. If the owner supplies phone screenshots, check Sections 2-4 and the Ionic defaults against them first.

Blocked hosts: none.
