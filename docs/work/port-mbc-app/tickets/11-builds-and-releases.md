# 11: Native builds and store releases
Type: decision
Status: done
Blocked by: 04, 10
Spec: ../map.md
## What to build
How release builds of the new app are made and submitted, outside this sandbox. Options:
- local builds on the Mac (`expo prebuild` + Xcode / Android Studio)
- EAS Build / Submit
- signing keys and credentials, and where they live
- versioning continuing from mbc-app
- who runs each step
This sandbox only prepares the source.
## Acceptance criteria
- [ ] Owner's choice recorded: build machine, tools, credential custody, versioning rule, who runs each step
- [ ] Every step that needs credentials sits outside this sandbox
## Test seam
Owner's recorded answer.
## Notes
- 2026-12-09 owner decision: all builds on the owner's Mac. At release time the owner clones the repo locally and builds and submits manually where the credentials live. Agents work between releases and never build, sign or submit. Next version 27.0.0 (Android versionCode above 12; update-gate value per ticket 04's mapping). Same store ids.
