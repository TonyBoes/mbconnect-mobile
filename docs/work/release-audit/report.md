# Release audit (first release, whole app, main)

## Packages (pnpm audit, 2026-12-09)
- `expo install --check`: all versions match SDK 58.
- @grpc/grpc-js < 1.13.6 (1 high, 1 low), via firebase > @firebase/firestore: not shipped. Firestore's react-native
  (`dist/index.rn.js`) and browser (`dist/index.esm.js`) builds don't import grpc; only its Node build does, used by
  the Jest emulator tests. Low: clears when Firebase updates its dependency.
- minimatch (2 moderate) via expo > @expo/fingerprint: build-time tool, not in the app bundle. Low.
- glob (3 moderate): dev-only (jest). Low.
Result: pass (nothing exploitable ships).
