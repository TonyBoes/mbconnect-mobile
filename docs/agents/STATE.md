# State

Updated: 2026-12-09 morning. True when written; check branches and tickets before acting on it.

## Current work

- Main (`4d0a567`) has every screen of mbc-app: foundation, documents and media, design follow-ups, MB Baptisms, Passport, bundled Roboto. Features merged 2026-12-09.
- Release audit done (`docs/work/release-audit/report.md`). Release fixes merged to main 2026-12-10 (`157266b`). Owner answered Q19, Q22-Q25 and Q21 parts 2-3 on 2026-12-10; building Q23 (carousel) and Q25 (name mbConnect) on `feature/owner-answers`. Q21 now only App Check. The web build serves the working tree.
- Distribution is the owner's (manual, local). Release note for him, not a question: raise `flags/current` to 270000 only after 27.0.0 is live in both stores.
- The web build runs for the owner at http://100.83.0.115:8348/ (watch mode, serves the working tree); emulators seeded on 8349/8351, meeting mode on. Agents reuse them; never pkill.
- Wayfinding: `docs/work/port-mbc-app/map.md`

## Next action

- Ready to merge (Q27): `feature/owner-answers` (819 tests; review 0 findings). Then nothing unblocked but Q21.

## Waiting on the owner

- Upcoming: Q21 Firebase App Check (recommend skip for 27.0.0).

Mirrored on the open questions page: https://claude.ai/artifact/2mCipZrVQR5fQV4SdnQv62 (update both).

- On hold, Q4: on-device checks in Expo Go (owner's Expo Go not working yet; the web build gives a general look): Chicago time zone formatting on Hermes, Reduce Motion and VoiceOver/TalkBack stopping the carousel, text size, background/resume; PDFs open in Quick Look / Android viewer (18 MB copy time); a Vimeo video, an mp3 and the livestream play with the silent switch on.
- On hold: Q8 docs.swmansion.com, Q9 live-app screenshots, Q10 hosting/backend, Q11 iPhone / development build testing, Q12 big PDFs to remote.

## Notes for a fresh session

- Setup, ports, network hosts: `dev-notes/sandbox-setup.md`
- Behaviour, data shapes, rules: `/var/home/tony/sbx-refs/mbc-app-935e971` (also the reference for the current look)
