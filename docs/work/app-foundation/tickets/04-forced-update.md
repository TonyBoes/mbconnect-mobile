# 04: Forced-update prompt
Status: done
Blocked by: 03
Spec: ../spec.md
## What to build
When `flags.versionIOS` / `versionAndroid` for the running platform is higher than the app's compiled-in version code (`270000` for 27.0.0), the user sees "Update Available" with No / Yes; Yes opens the store link. Shown once per process; empty or non-numeric versions never prompt.
## Acceptance criteria
- [x] Tests: higher version prompts once; equal, lower, empty and non-numeric do not; Yes opens `linkIOS`/`linkAndroid`
- [x] The compiled-in version code lives in one place
## Test seam
Jest tests on the prompt logic and screen.
## Notes
- ba79c0f, 892a046. Version code `270000` in one module; accepts digit strings and integers (mbc-app used parseFloat). Web uses window.confirm. Bundled fallback flags now 270000.
