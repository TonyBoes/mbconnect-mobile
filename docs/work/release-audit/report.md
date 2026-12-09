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
