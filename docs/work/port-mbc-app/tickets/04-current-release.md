# 04: How mbc-app ships today
Type: research
Status: done
Blocked by: none
Spec: ../map.md
## What to build
How is mbc-app built, signed, submitted and updated today? Record:
- bundle and app ids, version and build numbering
- who builds where (the Mac), the signing setup (without secrets)
- store review history and rejection risks noted
- privacy disclosures
- what the snapshot says about the version currently live
All from the snapshot's release and store notes. Also: what must stay the same for the new app to ship as an update to
the same store listings rather than a new app.
## Acceptance criteria
- [ ] `../research/04-current-release.md` covers ids, versioning, build machine and steps, signing (no secrets), review notes, privacy disclosures, live version, citing file:line
- [ ] A short list of "must stay the same to update in place" items, each with its source
## Test seam
The cited note.
## Notes
- 2026-12-08 done: `../research/04-current-release.md`. Citations spot-checked (ids, version table, upload-key signing), and no Team ID or secret copied.
- Store ids differ per platform: iOS `org.mobaptist.2017mbc`, Android `org.mobaptist.mbc`. `org.mobaptist.mbc2017` is only Capacitor's config value. Changing a store id makes a new listing and orphans installs.
- Latest recorded: 26.2.0 (iOS build 1, Android versionCode 12, update-gate `262000`). Only iOS 26.0.0 is recorded as live; whether 26.1.0/26.2.0 reached the stores is unknown (owner to confirm).
- Builds on Tony's Mac; native projects aren't in the snapshot. Android uses Play App Signing (local keystore is the upload key). Keystore location and iOS cert custody are not recorded.
- Review risks: an active hunt and a reviewer booth code during review, the privacy policy rewrite still a draft, no background-audio mode without real background playback, and the update prompt must stay dismissible.
- 2026-12-09 owner: 26.1.0 and 26.2.0 both reached the stores. Next update is 27.0.0, the one this port ships.
