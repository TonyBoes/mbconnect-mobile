# App foundation and public content

## Problem
There is no app yet. The port's open decisions (sign-in, backend, takeover) block Passport, MB Baptisms and the
release, but not the app shell or the content anyone can read without signing in.

## Outcome
On the web build and in Expo Go, against the Firebase emulators (`demo-mbc`), a user can move between Alerts,
Home and the Menu drawer, read alerts, news and calendar, see the year-round or meeting Home by mode, and use the
bundled meeting screens (Schedule, Events, Speakers, Sponsors). Content shows offline from the app's own cache.

## Behaviours
1. Tabs Alerts, Home, Menu; Menu (bottom right) opens a drawer from the right with today's menu items and their
   rules (MB Baptisms only when `flags.baptismUpdates`; Annual Meeting only in October and November, Chicago time).
2. Mode: meeting vs year-round Home decided from `flags/current` exactly as mbc-app does (Saturday before
   `meetingStart` through the Thursday after `meetingEnd`, Chicago dates; `appMode` override), at launch and on resume.
3. Forced-update prompt when the flags version for the platform is higher than the app's own.
4. Alerts list for the current year, sorted by priority; opening Alerts marks them read; unread badge on the tab and
   the unread banner on Home; seen ids kept on the device (cap 500).
5. Year-round Home (design Y1, round 2): unread banner, latest news (lead + two small), tiles incl. admin menu
   buttons, social and resources cards. No page title.
6. News: "Current" tab with full cards, category tabs with compact rows; detail renders the restricted body format.
   A story with a `link` and an empty `body` opens the link directly and shows "Opens in browser" (or "PDF").
7. Calendar: Upcoming/Past, month headers, Chicago times with "CT" when the device zone differs; detail with
   Register / More info (https only).
8. Meeting Home (M1, round 2): carousel (banner, then one full-size card per sponsor; autoplay 5 s; still when
   Reduce Motion is on; no pause button), unread banner, two-column tiles.
9. Schedule, Events, Speakers, Sponsors from bundled data, behaving as in mbc-app.
10. Offline: each content screen shows its last cached content with the fresh / stale / unavailable notice; empty
    states only when the answer is fresh.
11. Text follows the phone's text size with the round-2 caps (tab bar fixed, headers and segment tabs 1.5x).

## Decisions
- Expo Router app at the repo root; Firebase JS SDK; content cache in `expo-sqlite/kv-store`; listeners close in the
  background; rarely changing content re-fetched by age (ticket 08 of the port map).
- Design: tokens and primitives from the prototype (branch `prototype/design-options`), rebuilt test-first. No raw
  colours or sizes outside the theme; a test enforces it.
- Firestore shapes and rules are read from the snapshot and copied verbatim for the emulator; never edited here.
- Rich text: mbc-app's restricted body format is ported as is (no library). Alert, event and speaker HTML is
  rendered by a small in-house renderer for the tags actually used (no library, no WebView).
- Emulator seed: the snapshot's news/calendar seed content plus flags, alerts, menu buttons, written through the
  emulator's REST API (no admin SDK).

## Test seams
- Jest + React Native Testing Library at the screen level, with the data layer faked at its boundary.
- The data layer against the Firestore emulator (rules on), for queries the rules constrain (news `publishAt`).
- Playwright screenshots of the web build at 390x844, light, dark and 200% text, checked by eye per screen ticket.
- Misses: native-only behaviour (Expo Go on a device), real Reduce Motion and text-size settings, background/resume
  timing on a phone. These go on the owner's on-device checklist.

## Out of scope
Passport, MB Baptisms, Documents, Maps and PDF opening, Media playback and livestream, account sign-in, release
builds, data migration from the old app.

## Deferred
Account sign-in (waiting on the owner: which features need it). PDF open (needs a prototype and a dev build).

## Assumptions
- [confirmed by owner] Y1, M1, card news with tabs, right-hand drawer, kept improvements, carousel autoplay with
  Reduce Motion pause only, link-only stories open directly.
- [coordinator's call] Round 2 is the design basis; the owner hasn't signed it off, so visual detail may change.
- [coordinator's call] Work happens on branch `feature/app-foundation`; merging to main waits for the owner.
- [coordinator's call] In-house HTML renderer instead of a library, to keep dependencies minimal.

## Stop gates touched
None if kept to the approved stack. Any new package beyond Expo's own setup, `firebase`, the drawer and the agreed
test tools (jest-expo, React Native Testing Library, playwright-core) stops for the owner.
