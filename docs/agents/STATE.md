# State

Updated: 2026-12-10. True when written; check branches and tickets before acting on it.

## Current work

- Main (`dfe67d6`) has every screen of mbc-app plus the release-audit fixes and the owner's answers (carousel stops with a screen reader, name mbConnect). Release audit: `docs/work/release-audit/report.md`. Release notes for the owner: `docs/RELEASE.md`.
- Distribution is the owner's (manual, local). Release note for him, not a question: raise `flags/current` to 270000 only after 27.0.0 is live in both stores.
- The web build runs for the owner at http://100.83.0.115:8348/ (watch mode, serves the working tree on main); emulators seeded on 8349/8351, year-round mode on (owner asked 2026-12-10; `flags/current.appMode`). Agents reuse them; never pkill.
- Wayfinding: `docs/work/port-mbc-app/map.md`

- Branch `feat/dashboard-rules` (ready to merge, Q28): the dashboard's first rules set checked (`scripts/rules-tests/run.sh`: 184/196 on their file, 12 intended admin-shape failures; app emulator suites 14/14), picture alt text read from the dashboard (ticket 02), reply drafted in `docs/work/dashboard-rules/reply-2026-12-10.md`. The repo's `firestore.rules` stays the old copy until the owner says the new set is live.

## Next action

- Nothing unblocked. Waiting on Q28 (send the reply, merge), the owner's on-device checks (Q4, on hold) and his feedback. A second dashboard message (booth list in the prize QR, `redemptions`) is expected: run `scripts/rules-tests/run.sh <file>` on it.

## Waiting on the owner

- Blocking, Q28: send the reply to the dashboard (confirm item 14, faked finished hunts accepted) and merge `feat/dashboard-rules`.

Mirrored on the open questions page: https://claude.ai/artifact/2mCipZrVQR5fQV4SdnQv62 (update both).

- On hold, Q4: on-device checks in Expo Go (owner's Expo Go not working yet; the web build gives a general look): Chicago time zone formatting on Hermes, Reduce Motion and VoiceOver/TalkBack stopping the carousel, text size, background/resume; PDFs open in Quick Look / Android viewer (18 MB copy time); a Vimeo video, an mp3 and the livestream play with the silent switch on.
- On hold: Q8 docs.swmansion.com, Q9 live-app screenshots, Q10 hosting/backend, Q11 iPhone / development build testing, Q12 big PDFs to remote.

## Notes for a fresh session

- Setup, ports, network hosts: `dev-notes/sandbox-setup.md`
- Behaviour, data shapes, rules: `/var/home/tony/sbx-refs/mbc-app-935e971` (also the reference for the current look)
