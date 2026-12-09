# 01: Open a PDF
Status: done
Blocked by: none
Spec: ../spec.md
## What to build
Behaviour 1. Install the approved packages with `pnpm expo install` (expo-file-system, expo-video, expo-audio, expo-asset). Copy the eight referenced PDFs from the snapshot's `src/assets/docs` into the app's assets. One open-PDF entry point for a bundled file or a remote URL (+ optional revision), with the busy state and the two messages. Proved end to end by the Maps screen's two map buttons (rest of Maps is ticket 03).
## Acceptance criteria
- [x] Unit tests: cache key from URL + revision; cached copy reused when the download fails; offline and uncached fails at once with the "Couldn't reach" text; preview unavailable gives the "Couldn't open" text
- [x] Maps placeholder replaced by a screen whose Upper/Lower buttons open the bundled maps (test with the file system mocked)
- [x] Full verify green; web screenshot of the screen
## Test seam
Jest with expo-file-system/expo-asset mocked; web screenshot.
## Notes
- No connectivity package is approved, so "offline and uncached" is detected by the download failing (it fails quickly offline), not by a pre-check. A cached copy is opened without a download, as mbc-app does.
- Maps shows only Facility Layout; the Directions card is ticket 03. Screenshot: screenshots/maps-light.png, maps-dark.png (gitignored).
- Not tested here (on-device list): real Quick Look / Android intent, 18 MB copy time.
- eed3a4a. Verified: 395 tests, typecheck, lint (6 warnings in the two new test files, to clean in ticket 02). Only the four approved packages added. Offline is detected by the download failing (no connectivity package). Device checks: Quick Look, Android intent, 18 MB copy time.
