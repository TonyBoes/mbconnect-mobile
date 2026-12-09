# State

Updated: 2026-12-09 overnight. True when written; check branches and tickets before acting on it.

## Current work

- Feature: app-foundation (phase: done, reviewed, ready to merge; waiting on the owner)
- Spec: `docs/work/app-foundation/spec.md`; all 12 tickets done
- Branch: `feature/app-foundation` (383 tests, typecheck, lint green; spec + standards review: 0 must-fix, 5 should-fix fixed in `ca11073`)
- Screenshots page: https://claude.ai/artifact/3xmZhsXEMgeQaDYKuQbKVk
- Wayfinding for the port continues in `docs/work/port-mbc-app/map.md`

## Done since the last report

- Toolchain installed and checked: `dev-notes/sandbox-setup.md`
- solo-crew set up: `docs/agents/`, `REVIEW.md`, `.claude/settings.json`

## Next action

- Owner: merge `feature/app-foundation` to main? Then research PDF opening and Media playback in Expo Go (unblocked; Documents, Maps and PDF links wait on it).

## Waiting on the owner

- PDF and Media (research: `docs/work/port-mbc-app/research/15-pdf-and-media.md`): approve `expo-file-system` (PDF download + `File.preview()`), `expo-video` and `expo-audio`? All Expo packages that run in Expo Go. Product questions: keep the large PDFs bundled; ask the dashboard to fill media `thumb`; format of `livestreamLink`.
- Blocked host during research: `vimeo.com` ("Approval required"; a pending approval exists). Not worked around. The app itself will call player.vimeo.com, vimeo.com, *.vimeocdn.com and mobap-media.s3.us-west-2.amazonaws.com from the device.

- Merge `feature/app-foundation` into main.
- On-device checks for the foundation (Expo Go): Chicago time zone formatting on Hermes, Reduce Motion stopping the carousel, text size, background/resume.
- Social buttons are icon-only (labelled) where mbc-app had icon + label: keep or restore labels?

- Blocked host hit by ticket 06: `docs.swmansion.com` (Reanimated/Gesture Handler docs). Not needed now; allow it if we need their Jest setup docs.

- Design round 2 sign-off (review page updated with the large-text fixes).
- Sign-in: which features need an admin-created account (recommended: MB Baptisms only).
- Replacing the live app: accept losing on-device Passport state (recommended, ship outside the meeting window); ship date and when to raise the update flag.

- Optional: screenshots of the live mbc-app (light and dark, iPhone) to sharpen the current-look research.

- Hosting and backend decision (open).
- On-device testing path (Expo account for the iPhone, or iOS Simulator on the Mac): deferred.
- Push `REVIEW.md` to `origin` for the built-in code review to read it.

## Notes for a fresh session

- Setup, ports, network hosts: `dev-notes/sandbox-setup.md`
- Behaviour, data shapes, rules: `/var/home/tony/sbx-refs/mbc-app-935e971` (also the reference for the current look)
