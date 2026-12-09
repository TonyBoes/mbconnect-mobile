# 02: Version, store ids, splash and icon
Status: in-progress
Blocked by: none
Spec: ../spec.md
## What to build
Behaviours 3 and 4.
## Acceptance criteria
- [ ] Test: app.json version 27.0.0, ids, build numbers, cleartext off; APP_VERSION_CODE derived from the version
- [ ] Splash and icon from mbc-app's resources; icon file under 300 KB; web favicon matches
## Test seam
Jest reading app.json; image sizes.
## Notes
