# 11: Native builds and store releases
Type: decision
Status: blocked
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
