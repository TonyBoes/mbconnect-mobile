# State

Updated: 2026-12-09 morning. True when written; check branches and tickets before acting on it.

## Current work

- Feature: app-foundation merged to main 2026-12-09 (`7cac94b`; 383 tests)
- Feature: documents-and-media (phase: done, reviewed, ready to merge; waiting on the owner, Q13)
- Spec: `docs/work/documents-and-media/spec.md`; tickets 01-05 done
- Branch: `feature/documents-and-media` (469 tests, typecheck, lint green; spec + standards review: 0 must-fix, 6 should-fix + 3 notes fixed in `64d71a4`)
- Screenshots page: https://claude.ai/artifact/3xmZhsXEMgeQaDYKuQbKVk
- Wayfinding for the port continues in `docs/work/port-mbc-app/map.md`

## Done since the last report

- Toolchain installed and checked: `dev-notes/sandbox-setup.md`
- solo-crew set up: `docs/agents/`, `REVIEW.md`, `.claude/settings.json`

## Next action

- Owner: merge `feature/documents-and-media` (Q13). Passport and Baptisms wait on Q1 (sign-in).

## Waiting on the owner

Mirrored on the open questions page: https://claude.ai/artifact/2mCipZrVQR5fQV4SdnQv62 (update both).

- Blocked host during research: `vimeo.com` ("Approval required"; a pending approval exists). Not worked around. The app itself will call player.vimeo.com, vimeo.com, *.vimeocdn.com and mobap-media.s3.us-west-2.amazonaws.com from the device.

- On-device checks (Expo Go, Q4): Chicago time zone formatting on Hermes, Reduce Motion stopping the carousel, text size, background/resume; PDFs open in Quick Look / Android viewer (and the 18 MB copy time); a Vimeo video, an mp3 and the livestream play, with the silent switch on.
- Merge `feature/documents-and-media` into main (Q13).

- Blocked host hit by ticket 06: `docs.swmansion.com` (Reanimated/Gesture Handler docs). Not needed now; allow it if we need their Jest setup docs.

- Design round 2 sign-off (review page updated with the large-text fixes).
- Sign-in: keep invisible anonymous sign-in for Passport and Baptisms as today (recommended), or admin-created accounts for one or both? Explained 2026-12-09; Passport and Baptisms wait on it.
- Ship date for 27.0.0 and the date to raise the update flag (after both stores are live).

- Optional: screenshots of the live mbc-app (light and dark, iPhone) to sharpen the current-look research.

- Hosting and backend decision (open).
- On-device testing path (Expo account for the iPhone, or iOS Simulator on the Mac): deferred.
- Push `REVIEW.md` to `origin` for the built-in code review to read it.

## Notes for a fresh session

- Setup, ports, network hosts: `dev-notes/sandbox-setup.md`
- Behaviour, data shapes, rules: `/var/home/tony/sbx-refs/mbc-app-935e971` (also the reference for the current look)
