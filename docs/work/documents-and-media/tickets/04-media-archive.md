# 04: Media archive
Status: done
Blocked by: none
Spec: ../spec.md
## What to build
Behaviours 4 and 5. Media source/controller/cache (6 h), seeded from the snapshot's media seed data. Screen with year tabs (newest default) and search, cards, empty and no-result texts, offline notice. Thumbnail: `thumb`, else Vimeo's default for the id in `/external/<id>.` fetched once per id and cached; placeholder on failure. Video/Audio buttons call a play entry point that ticket 05 implements (stub that does nothing until then is fine).
## Acceptance criteria
- [x] Tests: hold dropped; order (year desc, event rank am/pc/other, priority); year tabs; search by title, speaker, year; empty and no-result texts
- [x] Tests: thumbnail fallback fetched once per id and cached; placeholder on error (fetch mocked; vimeo.com is blocked here, never call it from tests)
- [x] Web screenshots light/dark/200%
## Test seam
Jest with fetch mocked; web screenshots.
## Notes
Seam: Jest + RNTL (media-domain, media-controller, vimeo-thumbnails, media-screen; fetch mocked, Vimeo never called). Web screenshots (gitignored): screenshots/media-*.png via scripts/screenshot-media.mjs (light, dark, fs200-light); the script aborts vimeo requests.
Play entry point: src/media/playMedia.ts (stub; ticket 05 implements). Snapshot seed has no `thumb`, so none set; the dashboard's `thumb` shows the first-card image only when set. Placeholder is news-placeholder.jpg (screenshots show it).
Found, out of scope: at 200% text the header title "Audio & Video Archive" ends in an ellipsis (Screen header is one line, capped at 1.5x); search box is duplicated from ScheduleView (extract if a third appears).
- 3ad5aa1. Coordinator viewed light and 200%: fine. 447 tests. Header title truncates at 200% ("Audio & Video…"), shared one-line header; left for now. 2024 seed items have no links, so no buttons show on them (correct).
