# State

Updated: 2026-12-09 morning. True when written; check branches and tickets before acting on it.

## Current work

- Merged to main: app-foundation (`7cac94b`), documents-and-media (`c2ea1ea`; 469 tests)
- Merged to main 2026-12-09: design follow-ups and MB Baptisms (`23d7841`)
- Ready to merge (Q18): Passport on `feature/passport` (all 8 tickets; 760 tests + 14 emulator tests; reviews 0 must-fix, 7 should-fix fixed in `2944409`, emulator test fix `26e5102`)
- Next: font fix (Roboto not bundled: browsers/iPhones without Roboto show a fallback; weights heavier than mbc-app's 300/400/500). Plus: Dialog focus on web (a11y), PlayerScreen height 80 raw size.
- Distribution is the owner's (manual, local). Release note for him, not a question: raise `flags/current` to 270000 only after 27.0.0 is live in both stores.
- The web build runs for the owner at http://100.83.0.115:8348/ (Metro PID in /tmp/metro-web.pid, log /tmp/metro-web.log); emulators seeded on 8349/8351. Restart the web build after merges; agents reuse it instead of starting their own.
- Screenshots pages: foundation https://claude.ai/artifact/3xmZhsXEMgeQaDYKuQbKVk; design https://claude.ai/artifact/BSJWFPUyd2oP54CiRvy8NX
- Wayfinding for the port continues in `docs/work/port-mbc-app/map.md`

## Next action

- Spec and tickets for the font fix; update `docs/work/port-mbc-app/map.md` with the finished features after the Passport merge.

## Waiting on the owner

Mirrored on the open questions page: https://claude.ai/artifact/2mCipZrVQR5fQV4SdnQv62 (update both).

- On hold, Q4: on-device checks in Expo Go (owner's Expo Go not working yet; the web build gives a general look): Chicago time zone formatting on Hermes, Reduce Motion stopping the carousel, text size, background/resume; PDFs open in Quick Look / Android viewer (18 MB copy time); a Vimeo video, an mp3 and the livestream play with the silent switch on.
- On hold: Q8 docs.swmansion.com, Q9 live-app screenshots, Q10 hosting/backend, Q11 iPhone / development build testing, Q12 big PDFs to remote.

## Notes for a fresh session

- Setup, ports, network hosts: `dev-notes/sandbox-setup.md`
- Behaviour, data shapes, rules: `/var/home/tony/sbx-refs/mbc-app-935e971` (also the reference for the current look)
