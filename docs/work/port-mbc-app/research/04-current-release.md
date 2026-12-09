# 04: How mbc-app ships today (research)

Source: `/var/home/tony/sbx-refs/mbc-app-935e971` (snapshot of 2026-12-08, `SNAPSHOT-SOURCE.txt:1`). Paths below are relative
to it. `MBR` = `dev-notes/mac-build-and-release.md`, `ASS` = `dev-notes/app-store-submission.md`.

**The snapshot has no `ios/` or `android/` folder.** By design: both are gitignored wholesale and were never tracked
(`.gitignore:2-3`; `MBR:20-22`, `MBR:42-45`). The snapshot's SNAPSHOT-SOURCE.txt says "Signing keystore removed" (line 1), but
no keystore file is present anywhere in the snapshot, and no note records where it was (see Signing). Every native number
therefore comes from the notes, not from `build.gradle`/`project.pbxproj`, which I could not check.

## 1. Identifiers: three different ids

| Where | Value | Source |
|---|---|---|
| `capacitor.config.ts` `appId` | `org.mobaptist.mbc2017` | `capacitor.config.ts:173`, `MBR:330` |
| iOS bundle ID (the one in the App Store) | `org.mobaptist.2017mbc` | `MBR:158`, `MBR:331` |
| Android `applicationId` (the one on Play) | `org.mobaptist.mbc` | `MBR:180`, `MBR:332` |
| Display name | "MBC 2026" (iOS `CFBundleDisplayName`/`CFBundleName`, Android `app_name`) | `MBR:124`, `MBR:210`, `capacitor.config.ts:174` |

- **Correction to the map's Notes:** the map says the app id is `org.mobaptist.mbc2017`. That is only the Capacitor
  config value; neither store uses it (`MBR:334`). The store ids are `org.mobaptist.2017mbc` (iOS) and `org.mobaptist.mbc`
  (Android).
- Stale places that still say `mbc2017` as the bundle id: `dev-notes/README.md:50`, `SETUP_NOTES.md:220,241`,
  `worklog.md:1660`. The release note overrides them: on 2026-10-07 Xcode offered to register a new app because the
  project still had `mbc2017` (`MBR:158-159`).
- `cap sync` changes neither native id; `cap add` would reset both to `appId` (`MBR:334-335`).
- The display name changes each year ("MBC 2025" earlier, `worklog.md:545-550`), so the name is not an identity item.

## 2. Version and build numbering

**Store numbers (human version / build):**
- iOS: Version (`MARKETING_VERSION`) 26.0.0, was 1.0; build number was 1 (`MBR:148-150`). Build must be unique per version
  and increase per upload (`MBR:149-150`).
- Android: `versionCode` + `versionName` in `android/app/build.gradle`; `versionCode` must exceed every upload including
  test tracks (`MBR:180-181`, `MBR:354`).
- Release history table (`MBR:282-287`), "update with every store upload":

| Version | iOS build | Android versionCode | init-flags | Notes |
|---|---|---|---|---|
| 26.0.0 | 1 | 9 | 260000 | Android 9 stopgap to keep Play account active |
| 26.0.1 | 1 | 10 | 260100 | Book of Reports, offline PDF fixes |
| 26.1.0 | 1 | 11 | 261000 | MB Baptisms, schedule/sponsor updates |
| 26.2.0 | 1 | 12 | 262000 | Church info popup, native forms, hunt page, `runs.churchOrgId` |

- **Latest numbers recorded: 26.2.0, iOS build 1, Android versionCode 12** (`MBR:287`). The compiled-in flags match:
  `src/app/data/init-flags.ts:7-8` = `'262000'`. The table has no status column, so whether 26.0.1, 26.1.0, 26.2.0 were
  approved or are live is not recorded there (see section 7).
- Android 26.0.0 / versionCode 9 was "not the same content as iOS 26.0.0" (`MBR:220-221`).
- **In-app update gate** (second numbering, `init-flags` = `versionIOS`/`versionAndroid`): flat integer strings compared
  with `parseFloat` against Firestore `flags/current`; a higher Firestore value shows a dismissible "Update Available"
  prompt (`MBR:299-308`, code at `src/app/pages/tabs/tabs.page.ts:48,52` as cited there; dismissible `:62-68`, `ASS:130-137`).
  Missing or non-numeric value means the prompt never fires (`MBR:310-314`).
- 2026 mapping is the "wrong" one (26.0.1 -> `260100`, 26.1.0 -> `261000`, 26.2.0 -> `262000`, next 26.2.1 -> `262100`);
  intended `MMmmpp` mapping starts at 27.0.0 -> `270000` (`MBR:316-324`, `dev-notes/backlog.md:209-211`,
  `dev-notes/dashboard-baseline-answers.md:208-222`). Order of operations: ship, confirm live, then raise the Firestore
  flag (`MBR:305-308`, `MBR:355-356`).
- Three places change on a version bump: `init-flags.ts`, native version/build, `capacitor.config.ts` `appName`
  (`MBR:289-297`).
- Stale: `dev-notes/README.md:50` and `CLAUDE.md` still say 26.0.0 / 260000. The table and `init-flags.ts` are newer.
- `package.json` version is `0.0.1`, unrelated.

## 3. Build machine and steps

- **A Mac (Tony's), not the Linux dev container.** Native projects were generated there with `npx cap add ios|android`
  and reused (`MBR:20-26`). `CLAUDE.md` describes the Linux container, not the Mac (`MBR:8-16`). Mac model, macOS and Xcode
  versions: unknown (notes mention only "Xcode 27" requiring UIScene, `MBR:239-246`, and Android Studio, Gradle 8.14.3, AGP
  8.13.0, JDK 21, SDK 36, `MBR:183-189`).
- **Native edits live only on that Mac** (Info.plist, PrivacyInfo.xcprivacy, signing config, manifest, gradle). Folders
  are not backed up in git; the note calls this the biggest footgun (`MBR:42-45`). Manual backups to `~/mbc-ios-backup-*`
  (`MBR:24-37`). Carve-outs `.gitignore:12-13` do not work (`MBR:47-70`).
- **Web build + sync** (`MBR:76-83`): `npm ci`; `npm run test:ci`; `ng build --configuration production`
  (output `www/browser`, must equal `webDir`, `MBR:108-111`); `npx cap sync ios`; `npx cap sync android`; `npx cap open ios`.
  Do not run `npx cap migrate` (`MBR:97-99`).
- **iOS pre-archive checks** (`MBR:156-162`): bundle id `org.mobaptist.2017mbc`; MLKit in `Podfile.lock`; deployment target
  only 16.0 (Xcode 27 once wrote `26.6` overrides, `MBR:352-353`). Never archive after an `MBC_SIM=1` sync (`MBR:255-276`).
- **iOS archive/upload** (`MBR:164-173`): open `ios/App/App.xcworkspace`, signing team, Any iOS Device (arm64), Product >
  Archive, Organizer: Generate Privacy Report, Validate App, Distribute App > App Store Connect > Upload; build appears in
  TestFlight. Heading says "confirmed 2026-10-07; 26.0.0 approved and live" but line 166 still says "Expected steps, not yet
  confirmed"; footer says confirmed (`MBR:370-371`). Treat as confirmed once (26.0.0).
- **Android** (`MBR:175-237`): hand-maintained to Capacitor 8.5.3 template; minSdk 24, compile/target 36
  (`MBR:194-199`). Android Studio > Build > Generate Signed App Bundle > release; upload to Internal testing, then Promote
  to Production (`MBR:229-234`).
- Native minimums: iOS 16.0 (`MBR:117-119`), Android minSdk 24, raised from 23, Play warned "No longer supports 1,191
  devices" (`MBR:194-195`, `MBR:231-232`). iPad is supported (`TARGETED_DEVICE_FAMILY = "1,2"`), so iPad screenshots are
  required (`MBR:263-265`).
- Icons/splash: `npx capacitor-assets generate --ios|--android` from `assets/` (`MBR:152-153`, `MBR:213-214`). Present in
  snapshot: `assets/` (icon-only, icon-foreground, icon-background, splash, splash-dark) and `resources/` (icon.png, splash,
  splash-dark), identical splash files (sizes: 1024 icons, 2732 splash per `worklog.md:540-543`).
- Other native settings: `NSCameraUsageDescription` set (`MBR:122-123`); `ITSAppUsesNonExemptEncryption` false (`MBR:126`);
  `UIBackgroundModes` deliberately absent (`MBR:127-128`); Android `CAMERA` permission, `camera` feature not required, ML Kit
  `barcode_ui` meta-data (`MBR:201-207`).

## 4. Signing (no secrets recorded here)

- **Android:** app is in **Play App Signing**; the local keystore is only the **upload key** (`MBR:223-227`). Verify by
  comparing its SHA-1 with "Upload key certificate" (not "App signing key certificate") on Play Console > App signing;
  check a bundle with `keytool -printcert -jarfile app-release.aab`. A lost upload key is recoverable via "Request upload
  key reset" on that page (`MBR:223-227`). Where the keystore file is stored and who holds its passwords: **unknown**. I
  checked the snapshot (grep for keystore/jks/storePassword/keyAlias/p12/p8 across all text files): the only hit is
  `SNAPSHOT-SOURCE.txt:1` saying a keystore was removed. No secret values were found or copied.
- **iOS:** the notes record "select the signing team" in Xcode (`MBR:164-165`) and Xcode Signing & Capabilities (`MBR:158`).
  `SETUP_NOTES.md:216-241` (older dev-device troubleshooting) shows automatic signing, an "Apple Development" identity,
  and an Apple Developer Team ID value (at `SETUP_NOTES.md:219,239`; an identifier, not a credential; not reproduced here,
  and it is labelled "e.g." so unverified as MBC's). Distribution certificate, provisioning profile, App Store Connect API
  keys, and which Apple ID owns the account: **unknown / not recorded**. Checked: MBR, ASS, SETUP_NOTES, CLAUDE.md, worklog.
- **Apple/Play developer account owner:** unknown. Notes only say Tony uploads, and Play account needed an upload to "stay
  active" (`MBR:220-221`).
- Consequence for the port: the Android upload key (or a Play upload-key reset) and the Apple team access are what a new
  build needs; the app-signing key stays with Google.

## 5. Review history and rejection risks

History actually recorded:
- iOS 26.0.0 "approved and live" (`MBR:164`). That is the only recorded review outcome.
- No rejection is recorded anywhere (grep for rejected/rejection/guideline across worklog, backlog, README, CLAUDE.md found
  nothing beyond the risk notes below). `backlog.md:212-213` says iPad layout "has always passed" review.
- Later uploads (26.0.1, 26.1.0, 26.2.0) appear in the table without review outcome: unknown.
- `app-modes-plan.md:3` "built 2026-12-07, awaiting review": this reads as owner/plan review for "the 2027 build", not a
  store review. It has not shipped; no 2027 number is recorded.
- `CLAUDE.md:19-20` standing rule: "get the app published, avoid rejection."

Rejection risks noted in the repo:
1. **Active hunt in Firestore for the whole review window** plus a way for the reviewer to test Booth Passport (supply the
   raw booth code as text; manual entry always reachable). Called "the most likely cause of an actual rejection"
   (`ASS:101-128`). Labels claim name/email/church collection and sharing, which only this feature does (`ASS:114-120`).
2. **Review note:** joining a booths-sharing hunt requires ticking the sharing box (`ASS:103-105`).
3. **Privacy policy vs declared labels mismatch.** Live policy (https://mobaptist.org/app-privacy-policy/) is effective
   2020-10-01 and predates Booth Passport: no church data, no passport/camera, no retention, no email follow-up, and its
   Service Provider wording conflicts with sponsor sharing (`ASS:17-49`). A rewrite exists as a draft with `[MBC TO DECIDE]`
   retention and `[EFFECTIVE DATE]` placeholders, "Not yet approved for posting"
   (`dev-notes/privacy-policy-2026-draft.md:1,263,289`). Whether it was posted: unknown (last-recorded state is the draft).
4. **`UIBackgroundModes` audio must stay absent** unless real background playback exists, else Guideline 2.5.4 risk
   (`MBR:127-128`, `backlog.md:214-219`).
5. **Update prompt must stay dismissible**; a blocking wall gets rejected (`ASS:134-137`).
6. **Privacy manifest** must match App Privacy answers (ML Kit is statically linked, so its manifests are copied by hand)
   (`MBR:131-146`, `ASS:63-73`). Re-check after ML Kit upgrades.
7. **Xcode 27 / iOS 27 SDK requires UIScene** (done 2026-10-07, `MBR:239-253`); watch for target-level deployment overrides
   (`MBR:352-353`).
8. Export compliance: re-answer each submission; hash and HTTPS are expected exemptions (`ASS:96-99`, `ASS:172`).
9. Data deletion: no in-app deletion; indefinite retention; account-deletion rule probably not triggered, owner decision
   open (`ASS:142-151`).
10. Sign in with Apple not required (anonymous Firebase auth only); no IAP, no UGC shown to others (`ASS:138-140`).
11. Play: removal of 1,191 devices at minSdk 24 was confirmed as expected; "Automatic protection" left off
    (`MBR:231-234`).
12. Simulator-only `MBC_SIM=1` sync ships without the scanner if archived by mistake (`MBR:351`).

## 6. Privacy disclosures

Data collected (all optional features; browsing is anonymous):
- Booth Passport: name, email, church name and city, scanned booths and times, anonymous Firebase auth UID
  (`privacy-policy-2026-draft.md:204-212`; `ASS:7-13`). Email may be used by MBC for follow-up (`ASS:78-79`).
- Sharing: opt-in checkbox "Share my email with the booths I visit" (`src/app/pages/passport/passport.page.html:92-98`,
  `ASS:90-94`); from 2026-10-07 required to join a sharing hunt (`ASS:103`). Name, email, church go to sponsors/ministries.
- MB Baptisms: submitter name, church, count, anonymous id (`privacy-policy-2026-draft.md:228-232`).
- Camera: QR scan on device via ML Kit, nothing stored or sent; ML Kit may send anonymous diagnostics
  (`privacy-policy-2026-draft.md:234-238`).
- Local storage: PDFs cached in `Directory.Cache` deliberately (`ASS:132-135`).

**Apple App Privacy answers** (`ASS:75-99`; same list in `PrivacyInfo.xcprivacy`, `MBR:131-140`):
- Name: linked, App Functionality.
- Email: linked, App Functionality and Developer's Advertising or Marketing.
- Other Data Types: linked, App Functionality and Analytics (church data plus ML Kit).
- User ID (anonymous Firebase UID): linked, App Functionality (decided 2026-10-07).
- From ML Kit, not linked: Device ID, Other User Content, Product Interaction, Performance Data (each Analytics + App
  Functionality); Other Diagnostic Data (Analytics).
- Tracking: No (`NSPrivacyTracking` false). Shared with third parties: Yes (`ASS:90-94`).
- Required-reason APIs: FileTimestamp C617.1, UserDefaults CA92.1 + C56D.1, DiskSpace E174.1, SystemBootTime 35F9.1
  (`MBR:133-134`).
- Privacy Report from the archive matched these on 2026-10-07 (`ASS:85-86`, `MBR:170-172`).

**Google Play Data safety** (`ASS:153-163`; same policy URL):
- Name, email, church: collected and shared (hunts pass all three to sponsors).
- User ID: collected. ML Kit device ID, diagnostics and usage: collected.
- No ads, no tracking. MBC uses email for its own follow-up.
- The form itself and its submitted state are not in the snapshot; only these notes.

Policy URL: https://mobaptist.org/app-privacy-policy/ (`ASS:19`); linked in-app from the passport form (`ASS:48-49`).
Contact `webmaster@mobaptist.org` (`ASS:32-33`). Per-year recurrence: privacy questionnaire, review notes, export
compliance (`ASS:165-172`).

## 7. What is live in each store, per the notes

- **iOS: 26.0.0 (build 1) is "approved and live"** (`MBR:164`), as of the 2026-10-07 session. Anything later: unknown.
- **Android:** "Release: versionCode 10, versionName 26.0.1" (`MBR:221`), written 2026-10-08, after 26.0.0 (code 9) stopgap.
  Whether it reached Production: not stated. Later: unknown.
- **Newest build recorded as uploaded:** 26.2.0, iOS build 1 / versionCode 12 (`MBR:287`), matching `init-flags.ts:7-8`
  = `262000`. The doc footer is dated 2026-10-08 (`MBR:370`) yet lists 26.1.0 and 26.2.0 rows, so the table was extended later
  without a "live" marker; I could not establish that 26.1.0 or 26.2.0 are approved. `CLAUDE.md` mentions test counts
  dated 2026-10-24 and `MBR:324` a 2026-10-24 decision, so work continued past 26.0.1; `dashboard-baseline-answers.md:208`
  calls 26.2.0 "the app's own build" and lists the mapping "in use" for 2026.
- **Source main vs stores:** main (snapshot 2026-12-08) also contains meeting/year-round mode, news, calendar and Menu tab,
  built 2026-12-07 for "the 2027 build" (`app-modes-plan.md:3`); no 2027 version or build number is assigned. Next-build
  rule: must exceed iOS build/version and versionCode 12 (`MBR:280`); first 27.x uses `270000` (`MBR:322-324`,
  `backlog.md:209`).
- Firestore `flags/current.versionIOS/versionAndroid` actual live values: unknown (not in the snapshot).

## 8. Must stay the same to ship as an update to the same listings

1. **iOS bundle ID `org.mobaptist.2017mbc`.** Changing it creates a brand-new listing and orphans installs
   (`MBR:326-337`, `MBR:158-159`).
2. **Android `applicationId` `org.mobaptist.mbc`** (`MBR:332-337`, `MBR:180`).
3. **Apple team / developer account** that owns the listing (App Store Connect app record). Team ID value at
   `SETUP_NOTES.md:219,239`; ownership otherwise unknown (section 4).
4. **Android upload key** must match Play's registered "Upload key certificate", or use Play's upload-key reset
   (`MBR:223-227`). Play App Signing key stays with Google.
5. **Increasing version/build numbers:** iOS version at least 26.2.0 (and a build unique within that version); Android
   `versionCode` greater than 12, and above any test-track uploads (`MBR:280-287`, `MBR:354`). 
   Which numbers are actually in the stores is
   unknown beyond the table.
6. **Update gate contract** if the old app version stays installed alongside: Firestore `flags/current.versionIOS` /
   `versionAndroid` flat-integer strings, `parseFloat`-compared; 2026 mapping until 27.0.0 -> `270000` (`MBR:310-324`).
7. **Platform floor decisions that affect eligible devices:** iOS 16.0 minimum, Android minSdk 24 (Play warns on dropped
   devices), iPad support, so iPad screenshots (`MBR:117-119`, `MBR:194-195`, `MBR:263-265`). Raising these drops users.
8. **Privacy paperwork continuity:** App Privacy and Data safety answers cover the data in section 6; the privacy policy
   URL on file is https://mobaptist.org/app-privacy-policy/ (`ASS:19`). The new build must declare the same or a truthful
   superset; native manifest and App Privacy must agree (`ASS:63-73`).
9. **Camera permission string and Android CAMERA permission** for QR scanning (`MBR:122-123`, `MBR:203-205`); these live only
   on the Mac, so a managed rebuild must recreate them (`MBR:42-45`).
10. **Encryption flag** `ITSAppUsesNonExemptEncryption = false`, consistent with earlier export answer (`MBR:126`, `ASS:96-99`).
11. **Do not declare `UIBackgroundModes: audio`** without real background playback (`MBR:127-128`).
12. **Store listing display name and assets** are not identity items; they were renamed yearly "MBC 2025" to "MBC 2026"
    (`worklog.md:545-550`).

## 9. Unknowns, with what was checked

- Native project files (`ios/`, `android/`): absent; checked directory listing and `.gitignore`.
- Keystore location/custody, iOS distribution cert/profile, account holder: not recorded (grep across all text files).
- Which of 26.0.1, 26.1.0, 26.2.0 are live on each store, and review outcomes: not recorded beyond 26.0.0 approved (iOS).
- Whether the 2026 privacy policy rewrite was published: unknown (only the draft is present).
- Store-console state (Data safety form, App Privacy form, listing text, screenshots, categories, age rating, SKU,
  Apple ID): not in the snapshot.
- Mac, macOS, Xcode exact versions: unknown.
- No network was used; no blocked hosts.
