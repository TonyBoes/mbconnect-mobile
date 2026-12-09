# State

Updated: 2026-12-09 morning. True when written; check branches and tickets before acting on it.

## Current work

- Merged to main: app-foundation (`7cac94b`), documents-and-media (`c2ea1ea`; 469 tests)
- Ready to merge (owner): `feature/design-followups` (Q15) and `feature/mb-baptisms` (Q16, branched from it; 547 tests; reviews: 1 must-fix + 6 should-fix fixed in `7564ef8`)
- Next: Passport (scanning and completion QR wait on Q14 packages; manual code entry can go first)
- Target release: before the end of December 2026 (owner, no fixed date)
- The web build runs for the owner at http://100.83.0.115:8348/ (Metro PID in /tmp/metro-web.pid, log /tmp/metro-web.log); emulators seeded on 8349/8351. Restart the web build after merges; agents reuse it instead of starting their own.
- Screenshots pages: foundation https://claude.ai/artifact/3xmZhsXEMgeQaDYKuQbKVk; design https://claude.ai/artifact/BSJWFPUyd2oP54CiRvy8NX
- Wayfinding for the port continues in `docs/work/port-mbc-app/map.md`

## Next action

- Owner: Q14, Q15, Q16. Then spec Passport.

## Waiting on the owner

Mirrored on the open questions page: https://claude.ai/artifact/2mCipZrVQR5fQV4SdnQv62 (update both).

- Q4 On-device checks in Expo Go (owner's Expo Go not working yet; the web build gives a general look): Chicago time zone formatting on Hermes, Reduce Motion stopping the carousel, text size, background/resume; PDFs open in Quick Look / Android viewer (18 MB copy time); a Vimeo video, an mp3 and the livestream play with the silent switch on.
- Q14 Passport packages (expo-camera, qrcode-generator). Q15/Q16 merges.
- Q6 Ship date for 27.0.0 (target: before the end of December) and when to raise the update flag.
- On hold: Q8 docs.swmansion.com, Q9 live-app screenshots, Q10 hosting/backend, Q11 iPhone / development build testing, Q12 big PDFs to remote.

## Notes for a fresh session

- Setup, ports, network hosts: `dev-notes/sandbox-setup.md`
- Behaviour, data shapes, rules: `/var/home/tony/sbx-refs/mbc-app-935e971` (also the reference for the current look)
