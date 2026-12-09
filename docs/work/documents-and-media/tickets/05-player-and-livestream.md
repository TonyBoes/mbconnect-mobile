# 05: In-app player and livestream
Status: in-progress
Blocked by: 04
Spec: ../spec.md
## What to build
Behaviour 6. A full-screen player route with expo-video native controls for video, audio (mp3) and the HLS livestream; plays with the silent switch on; error texts as mbc-app; Close returns. Media buttons and the "Watch Live" tile open it (https links only).
## Acceptance criteria
- [ ] Tests: Video, Audio and Watch Live open the player with the right URL; a non-https link does nothing; a player error shows the right text
- [ ] Full verify green; web screenshot of the player
## Test seam
Jest with expo-video mocked; web screenshot.
## Notes
