# 07: First-release scope
Type: decision
Status: done
Blocked by: 01, 03
Spec: ../map.md
## What to build
Which feature set does the first release carry? Three questions:
- Is the baseline the version in the stores now, or the snapshot's main including the unreleased 2027 work (modes, news, the calendar, the Menu tab)?
- Should any feature be dropped?
- Does any feature need a development build, which would bear on the real-device testing ticket?
## Acceptance criteria
- [ ] Owner's answer recorded: baseline, the list of features in, and each feature dropped with its reason
- [ ] Recorded in `docs/agents/DECISIONS.md`
## Test seam
Owner's recorded answer.
## Notes
- 2026-12-08 decided (owner): the baseline is the snapshot's main, including the unreleased 2027 work (meeting and year-round modes, the Menu tab, news and categories, the calendar). This app will be the first 2027 version to ship; the Angular 2027 build won't ship first. Nothing is dropped.
- 2026-12-08 decided (owner): Passport isn't needed in year-round mode. It stays meeting-only, as in the snapshot, with no year-round entry point for unsynced progress.
- Still to verify in a development build only: background audio and the real splash screen (see the builds and releases ticket).
- From the feature inventory: if the 2027 modes are in, the Passport has no entry point in year-round mode, which strands unsynced passport progress. The owner should decide whether that is intended.
