# 02: Version, store ids, splash and icon
Status: done
Blocked by: none
Spec: ../spec.md
## What to build
Behaviours 3 and 4.
## Acceptance criteria
- [x] Test: app.json version 27.0.0, ids, build numbers, cleartext off; APP_VERSION_CODE derived from the version
- [x] Splash and icon from mbc-app's resources; icon file under 300 KB; web favicon matches
## Test seam
Jest reading app.json; image sizes.
## Notes
- 2bb0f8f. Verifier green (793), expo config shows the ids and numbers. Splash viewed on navy (coordinator). Cleartext: no app.json field in SDK 58; Android disallows cleartext by default since API 28 and iOS ATS is on by default, so nothing to set (no new plugin).
