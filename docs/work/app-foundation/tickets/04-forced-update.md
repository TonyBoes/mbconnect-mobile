# 04: Forced-update prompt
Status: in-progress
Blocked by: 03
Spec: ../spec.md
## What to build
When `flags.versionIOS` / `versionAndroid` for the running platform is higher than the app's compiled-in version code (`270000` for 27.0.0), the user sees "Update Available" with No / Yes; Yes opens the store link. Shown once per process; empty or non-numeric versions never prompt.
## Acceptance criteria
- [ ] Tests: higher version prompts once; equal, lower, empty and non-numeric do not; Yes opens `linkIOS`/`linkAndroid`
- [ ] The compiled-in version code lives in one place
## Test seam
Jest tests on the prompt logic and screen.
## Notes
