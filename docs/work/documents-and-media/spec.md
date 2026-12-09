# Documents, maps and media

## Problem
Documents, Maps and Media are "coming soon" placeholders. Every PDF link (news, alerts, admin menu buttons) is shown
disabled, and "Watch Live" sends the stream URL to the browser instead of playing it.

## Outcome
In Expo Go (and the web build where the platform allows), a user can open the bundled meeting PDFs and the posted
bulletins, open the facility maps and get directions, browse and play the audio and video archive, and watch the
livestream in the app's own player. PDF links anywhere in the app open the PDF.

## Behaviours
1. Opening a PDF (bundled or remote) shows it in the system viewer (iOS Quick Look, Android's PDF app). A remote PDF
   is cached by URL + revision and reused when the download fails; offline and uncached fails at once with
   "Couldn't reach the document. Please check your connection and try again."; any other failure shows
   "Couldn't open the document. Please try again. If it keeps happening, see a staff member." A busy indicator shows
   while it prepares. Web: the PDF URL (or bundled file) opens in a new tab.
2. Documents ("Business Documents"): card "Book of Reports" (2026 Book of Reports, BHHM/MBCH Recommendation,
   bundled); card "Bulletins" from Firestore `bulletins` (year == flags.year, priority ascending) with the
   fresh/stale/unavailable notice and "No bulletins have been posted yet." only when fresh; card "Documents from 2025"
   (four bundled files). Wording as mbc-app.
3. Maps: "Facility Layout" with Upper and Lower Level maps (bundled PDFs); "Directions" with the venue sentence and
   "Navigate to the Meeting" (Apple Maps driving directions on iOS, Google navigation on Android, the stored link on
   web or on failure).
4. Media ("Audio & Video Archive"): `media` collection (hold items dropped), year tabs newest first plus search
   (title, speaker or year), cards with thumbnail, event and year chips, speaker, title, Video / Audio buttons; empty
   and no-result texts as mbc-app; offline notice as other content screens.
5. Thumbnails: `thumb` when set; otherwise Vimeo's default for the video id, fetched once and cached on the device
   (not every launch); placeholder on any failure.
6. Playing video, audio or the livestream opens a full-screen in-app player with native controls; it plays with
   the silent switch on; errors show "Couldn't reach the media" / "Couldn't open the media" with mbc-app's texts.
7. PDF links work everywhere: news `linkType: 'pdf'` (list, Home, detail), alert `pdfLink`, PDF admin menu buttons.
   The disabled states and "not available yet" notes are removed.

## Decisions
- Packages (owner-approved 2026-12-09): `expo-file-system`, `expo-video`, `expo-audio`; `expo-asset` (part of Expo's
  own install) to resolve bundled PDFs. No `expo-sharing`: when no viewer is available, show the "Couldn't open" text.
- Bundled PDFs (all eight referenced by mbc-app, ~40 MB) are app assets, as the owner wants. `2025-upper/lower.pdf`
  are not referenced and are not copied.
- New collections follow the existing source/controller/cache pattern (one server read, 6 h max age).
- Livestream: `flags.livestreamLink` is HLS (`.m3u8`); it plays in the in-app player. Non-https links are ignored.

## Test seams
- Jest + RNTL at screen level, packages mocked at their module boundary (file system, video, audio, Linking).
- PDF helper unit-tested for cache key, reuse on failure, offline fast-fail and both messages.
- Web screenshots (light, dark, 200%) for Documents, Maps, Media and the player.
- Misses: real Quick Look / Android intent, HLS playback, silent switch, Vimeo thumbnails (vimeo.com is blocked in the
  sandbox). These go on the owner's on-device checklist.

## Out of scope
Background and lock-screen audio (needs a development build), moving PDFs to remote hosting, Passport, Baptisms.

## Assumptions
- [confirmed by owner] Big PDFs stay bundled; thumbnails are the dashboard's upload else Vimeo's default; livestream is HLS.
- [coordinator's call] Audio plays in the same full-screen player as video (as mbc-app does), not a custom audio screen.
- [coordinator's call] Vimeo thumbnail fallback is cached per video on the device, unlike mbc-app's every-launch call.

## Stop gates touched
New dependencies (approved). No shapes or rules change.
