# 12: Background, resume and read costs
Status: in-progress
Blocked by: 05, 07, 09
Spec: ../spec.md
## What to build
Prove ticket 08's plan on the web build against the emulators: listeners that must stay live (flags, alerts) close when the app backgrounds and reopen on resume; rarely changing content (menu buttons, categories, calendar) is re-fetched only past its max age; a cold offline start shows cached content with the stale notice. Measure reads per cold start and per resume.
## Acceptance criteria
- [ ] A test or scripted check shows listeners detached on background and re-attached on resume
- [ ] A cold start with the emulator stopped shows cached alerts, news and calendar with the stale/unavailable notice
- [ ] Reads per cold start and per resume recorded in Notes
## Test seam
Scripted check against the emulators; Jest for the lifecycle.
## Notes
