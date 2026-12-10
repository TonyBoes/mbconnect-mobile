# Release audit (first release, whole app, main)

## Packages (pnpm audit, 2026-12-09)
- `expo install --check`: all versions match SDK 58.
- @grpc/grpc-js < 1.13.6 (1 high, 1 low), via firebase > @firebase/firestore: not shipped. Firestore's react-native
  (`dist/index.rn.js`) and browser (`dist/index.esm.js`) builds don't import grpc; only its Node build does, used by
  the Jest emulator tests. Low: clears when Firebase updates its dependency.
- minimatch (2 moderate) via expo > @expo/fingerprint: build-time tool, not in the app bundle. Low.
- glob (3 moderate): dev-only (jest). Low.
Result: pass (nothing exploitable ships).

## Security (auditor, whole app)
Critical/High: none. Passed: no secrets; links through the https/mailto/tel allowlist; HTML rendered as a block tree;
PDFs https only; logs carry codes only; rules deny by default; only runs/scans/baptisms written.
Medium (owner, Q21; rules/backend belong to mbconnect-dashboard):
- M1 Baptism totals can be inflated by a script making anonymous accounts (cooldown is per uid): App Check + Auth limits.
- M2 Workers/admins can list every attendee's name and email in `runs` (rules comment says accepted).
- M3 Booth codes are checked on the device against public hashes; short codes can be guessed offline: long random codes.
- M4 Passport name/email kept on the device with no way to clear them: "Forget my details" in the app (app-side; ticket on yes).
Low (noted): production config throws until hosting is chosen (Q10), then restrict the API key and enable App Check;
no bundle identifier / Android package yet (owner's build); confirm cleartext traffic off in release.
Could not judge: rules tests, App Check, key restrictions, rate limits, privacy text (no backend here).

## Accessibility (auditor, whole app)
High:
- A1 Filled buttons in dark mode: white on #5fa0f0 is 2.7:1 (needs 4.5:1). Fix: dark text on filled buttons in dark mode.
Medium:
- A2 Carousel autoplays with a screen reader on (WCAG 2.2.2). Owner decided "pauses only with Reduce Motion": Q21.
- A3 Filter chips don't announce which is selected. Fix: selected state and label.
- A4 Text-field borders 1.2-1.8:1 (needs 3:1). Fix: an input-border token >= 3:1.
Low: tab labels fixed at 12 px; screen title capped at 1.5x and one line (truncates at 200%).
Passed: other colour pairs >= 4.5:1; touch targets >= 48; roles/labels/states; headings, live regions, dialog;
status never colour alone; Reduce Motion handled.
Could not judge: real VoiceOver/TalkBack order, Hermes at large text (Q4 device list).

## Performance (auditor, whole app; web export measured)
Critical/High: none. Main JS 1.1 MB; route chunks 0.4-47 KB; assets 44 MB.
Medium:
- P1 Three big PDFs (38.5 MB) ship in the app: owner decided they stay bundled; remote is Q12 (on hold). No action.
- P2 Calendar and media screens render every item in a ScrollView (calendar reads every active event from 90 days
  back; media the whole collection). Fine at today's counts; switch to a virtualised list. Ticket.
Low: app icon 784 KB (shrink); sponsor/people images not WebP (~2.6 MB); church list (1,690 reads) cached for 24 h.
Passed: timers and listeners cleaned up; listeners paused in background; news queries limited; code-split routes;
fonts load locally.
Could not judge: startup on Hermes, memory on device, production collection sizes, Firestore indexes.

## Launch (auditor, whole app)
Critical:
- L1 A release build throws at launch (no production config; emulators connected always). Code fix: release-fixes 01.
  The values are Q10's (hosting/backend).
High:
- L2 Version 1.0.0 (plan 27.0.0) and update code hard-coded separately: release-fixes 02.
- L3 No error screen and no crash reporting: error boundary in release-fixes 01; a crash reporter is a new service: Q24.
- L4 No bundle id / package / build numbers: release-fixes 02 with the recorded ids.
Medium: no rollback note (docs/RELEASE.md, written); cleartext not explicit (02); splash and icon are Expo template art (02, using mbc-app's art).
Low: debug logs gitignored; console calls carry codes only; dev tab hidden in release.
Rollback: stores can't roll back. Keep `flags/current` below 270000 until 27.0.0 is fine in both stores; if 27.0.0 is
bad, ship a fixed 27.0.x (the old 26.x stays usable meanwhile because the flag isn't raised).

## Result
Packages pass. Security: no critical/high; 4 medium (Q21, Q22). Accessibility: 1 high (fixing), 3 medium (2 fixing, 1 Q23).
Performance: no critical/high; 1 medium fixing, 1 owner-decided. Launch: 1 critical, 3 high (fixing; crash reporter Q24).
Fix branch: `feature/release-fixes`.
