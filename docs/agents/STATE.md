# State

Updated: 2026-12-09 overnight. True when written; check branches and tickets before acting on it.

## Current work

- Feature: app-foundation (phase: building, unattended overnight at the owner's request)
- Spec: `docs/work/app-foundation/spec.md`; tickets in `docs/work/app-foundation/tickets/`
- Branch: `feature/app-foundation` (merge to main waits for the owner)
- Wayfinding for the port continues in `docs/work/port-mbc-app/map.md`

## Done since the last report

- Toolchain installed and checked: `dev-notes/sandbox-setup.md`
- solo-crew set up: `docs/agents/`, `REVIEW.md`, `.claude/settings.json`

## Next action

- Run app-foundation tickets in order (01 scaffold first). If one blocks on the owner, park it with a question here and take the next unblocked one.

## Waiting on the owner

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
