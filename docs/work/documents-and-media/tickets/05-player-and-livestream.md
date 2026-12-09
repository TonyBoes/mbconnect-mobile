# 05: In-app player and livestream
Status: done
Blocked by: 04
Spec: ../spec.md
## What to build
Behaviour 6. A full-screen player route with expo-video native controls for video, audio (mp3) and the HLS livestream; plays with the silent switch on; error texts as mbc-app; Close returns. Media buttons and the "Watch Live" tile open it (https links only).
## Acceptance criteria
- [x] Tests: Video, Audio and Watch Live open the player with the right URL; a non-https link does nothing; a player error shows the right text
- [x] Full verify green; web screenshot of the player
## Test seam
Jest with expo-video mocked; web screenshot.
## Notes
- Route `/player?kind&url` (src/media/PlayerScreen.tsx); `playMedia` in src/media/playMedia.ts pushes it, https only. Watch Live uses it (assumes the link is a stream URL; a web-page livestream link would not play: needs the owner's real link format).
- Silent switch: expo-video's iOS audio session is `.playback` (node_modules/expo-video/ios/AudioSessionPolicy.swift), so no expo-audio call is needed; expo-audio stays unused.
- Error texts as mbc-app: stream error = "Couldn't reach the media", bad link = "Couldn't open the media". Web screenshot: screenshots/player-light.png (error state; example.org stream).
- 1871142. Coordinator: 457 tests, typecheck, lint. Close button given padding (sat in the corner). expo-audio removed: expo-video plays mp3 and sets the .playback session itself; re-add for background/lock-screen audio with the dev build. Device: real HLS, silent switch.
