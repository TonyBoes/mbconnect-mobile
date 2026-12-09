# 15: PDF opening and media playback on Expo SDK 58

Researched 2026-12-09. Marks: **[F]** fact (cited or read from a file), **[I]** inference, **[U]** unverified.
Docs fetched from docs.expo.dev `versions/latest` (= SDK 58, see note 03). Snapshot paths are under
`/var/home/tony/sbx-refs/mbc-app-935e971/`. Nothing was run on a device.
Blocked host: `vimeo.com` (proxy: "Approval required for vimeo.com:443"), so the Vimeo thumbnail API was not called.

## 1. PDFs

### What mbc-app does (all [F])
- `src/app/services/pdf.service.ts`: native copies a bundled PDF to `Directory.Cache` under `bundled/<hash(app version+build)>/`;
  a remote PDF is downloaded to `Cache/<hash(url|revision)>/<name from URL>.pdf`; then opened with Capawesome file opener.
  Cached copy reused if the download fails; offline and not cached fails at once (`PdfDownloadError`). Errors: inline notice, 5 s.
- Filename comes from the URL because iOS shows it in the share sheet (comment in `pdf.service.ts`). Old versions' bundled copies are swept.
- Bundled: `src/assets/docs` = 10 PDFs, about 39 MB (2026-bor 18.3 MB, 2025-bor 14.4 MB, bhhm 6.7 MB, rest under 0.4 MB);
  maps `2026-upper/lower.pdf` are 65 and 67 KB.

### Options compared
| Option | Expo Go | Offline | iOS UX | Android UX | Size / deps |
|---|---|---|---|---|---|
| A. `expo-file-system` download + `File.preview()` | Yes [F] ("Included in Expo Go", filesystem.md) | Yes: file is local, cache by URL+revision as today [F: same API as `Paths.cache`, `File.downloadFileAsync`] | Quick Look: in-app viewer with page thumbnails, share button, Done [F: filesystem.md "On iOS ... Quick Look"] | `ACTION_VIEW` intent: opens an installed PDF app; none installed makes `canPreview` false [F] | None; in the approved stack |
| A2. `expo-sharing` `shareAsync` | Yes [F: sharing.md "Included in Expo Go"] | Yes (local file) | Share sheet first, Quick Look not directly | Share chooser | In stack. Fallback only: filesystem.md itself shows `preview()` with sharing as the fallback |
| B. `expo-intent-launcher` (Android) + Quick Look (iOS) | Android only [F: intent-launcher.md "Android, Included in Expo Go"] | Yes | Needs another path on iOS | Same intent that `File.preview()` already starts [F] | Redundant: `File.preview()` is exactly this pair in one call [F] |
| C. `expo-web-browser` | Yes [F] | **No**: remote URL only, system browser caches at its discretion [I] | SFSafariViewController renders PDFs inline [F for the class, I for PDF rendering] | Chrome Custom Tab usually hands a PDF to a download or viewer app [I] | In stack. Cannot open bundled files. Fails the "open offline from cache" rule |
| D. `react-native-webview` | Yes [F: webview.md "Included in Expo Go"] | Possible with a `file://` source [U] | iOS WKWebView renders PDFs; needs `allowFileAccess` style props [U] | **Android WebView does not render PDFs** [I, widely known, not in the Expo page] | Third-party package, **needs approval**. Android is the deal-breaker |
| E. `react-native-pdf` | **No**, needs native code [I: not in the Expo SDK or Expo Go list, see third-party-overview.md] | Yes | In-app viewer | In-app viewer | Third-party, **needs approval**, forces a development build, adds native size |

Notes:
- **[F]** `File.preview()`/`File.canPreview()` are documented in `docs.expo.dev/versions/latest/sdk/filesystem.md`
  ("Previewing files"). This answers the gap left open in note 03 §"PDF open" (it listed only sharing, intent launcher, browser).
  Rules from the page: keep the file until the viewer closes; pass `mimeType: 'application/pdf'` on Android if the extension is not enough;
  `canPreview` resolves false if no app can handle it; the promise resolves when the viewer is presented or handed off.
- **[F]** The new `File` API replaces `FileSystem.cacheDirectory` string paths: `new File(Paths.cache, 'x.pdf')`, `new Directory(Paths.cache, hash)`,
  `File.downloadFileAsync(url, dest)`. The cache-key scheme (hash of url+revision as a folder, readable file name inside) ports as is. [I]
- **[I]** Android's PDF opening depends on the phone having a PDF app. Most phones do (Google Drive viewer or the vendor's). Capawesome's
  plugin used the same mechanism, so behaviour matches the current app. [I]
- **[U]** `File.preview()` on a file in `Paths.cache` on a real Android device (content URI / FileProvider handling) and the Quick Look
  result in Expo Go need a one-hour device check. The docs show exactly this example (cache path, `downloadFileAsync`, then `preview`).

### Bundled or remote?
- **[F]** Bundled files are 39 MB of 43 MB assets; 33 MB is three Book of Reports style files that change yearly.
- Assets in Metro: `pdf` is, I believe, in Metro's default `assetExts` [U: the Expo page names `resolver.assetExts` and how to add an
  extension, https://docs.expo.dev/guides/customizing-metro.md, but I did not see a default list]; `require('./x.pdf')` then
  `Asset.fromModule(...).downloadAsync()` gives a `localUri` in the cache [F: asset.md, "downloadAsync ... file:// URI"].
  asset.md warns the cache file may be cleared by the OS, so copy to your own cache folder and re-copy if missing. [F+I]
- **[I]** Keep the **two maps (130 KB)** and any file under ~0.5 MB bundled: needed at the venue on bad wifi, trivial size.
  The two big Book of Reports files (and the 2025 archive) are the candidates to move to remote: the Documents page already has the
  `bulletins` Firestore collection with `link` + `revision`, so they could be added as bulletins and cached on first open.
  Trade-off: a first open on poor venue wifi fails (current app also needs a download of any bulletin). Mitigation: a "download for offline"
  prefetch on the Documents screen over wifi. This is a product decision, because the Firestore shape is owned by mbconnect-dashboard and
  uploading PDFs needs hosting (open decision). **Do not decide now: bundle everything first (same as mbc-app), revisit with hosting.**
- **[I]** Store builds embed assets in the app binary, so bundled 39 MB counts toward install size and Expo Go downloads them from Metro
  on first open. Neither is a blocker.

## 2. Media

### What mbc-app does (all [F])
- Source: `media` Firestore collection, fields `videoLink`, `audioLink`, `thumb` (`src/app/models/media.model.ts`, `dev-notes/admin-tool-firestore-contract.md:93-94`).
  In the seed data (`src/app/data/media.ts`) all 15 video links are `https://player.vimeo.com/external/<id>.m3u8?s=<signature>&logging=false`,
  i.e. **signed HLS URLs on Vimeo's CDN, not Vimeo page links**. The one audio link is `https://mobap-media.s3.us-west-2.amazonaws.com/public/audio/.../x.mp3`.
- Playback (`media.service.ts`): iOS/Android hand the URL to `cordova-plugin-streaming-media` (full-screen native player, `controls: true`,
  auto close). Audio goes through the plugin's *video* entry point. Web opens `https://vimeo.com/<id>` (id taken with `/external\/(\d+)\./`) or the raw audio URL.
  Failures show an alert. Background audio does not work today (`dev-notes/background-audio-playback.md`).
- Thumbnails: if `thumb` is empty, GET `https://vimeo.com/api/v2/video/<id>.json` (unauthenticated) and use `thumbnail_large`; the
  call is unhandled on error and repeated every launch (`data.service.ts:468-476`, `firestore-budget.md:135`). Backlog item: have the admin tool write `thumb`.
- Livestream: `flags/current.livestream` + `livestreamLink`, played in the same native player (`home-base.ts:199-200`). The link's format is **not in the snapshot [U]**;
  the Capacitor `allowNavigation` list names vimeo, boxcast, streammonkey, bitmovin and akamaihd (`capacitor.config.ts:38+`), so those are likely candidates [I].
- Hosts the app calls (code, [F]): `player.vimeo.com` (HLS), `vimeo.com` (thumbnail API), `mobap-media.s3.us-west-2.amazonaws.com` (audio).
  Thumbnail images come from Vimeo's CDN (`*.vimeocdn.com`, [I] from the allow list). Livestream host [U].

### Expo equivalents
| Need | Module | Expo Go | Dev/release build | Notes |
|---|---|---|---|---|
| Video, HLS stream, native full-screen controls | `expo-video` `useVideoPlayer(url)` + `VideoView nativeControls fullscreenOptions` | Yes [F: video.md "Included in Expo Go"] | Same | HLS plays natively (AVPlayer, ExoPlayer) [I]; the docs' only HLS caveat: no iOS caching of HLS (video.md "cache cannot be used with HLS on iOS"). Errors via `statusChange` event, `error` field [F] |
| Audio file (mp3) | `expo-audio` `useAudioPlayer(url)` | Yes [F: audio.md] | Same | No built-in UI: needs a small play/pause/scrub screen or reuse `expo-video` (plays audio files too, [I]) with native controls to avoid building one |
| Background / locked-screen audio | `expo-audio` plugin `enableBackgroundPlayback` (default true), `setAudioModeAsync({ shouldPlayInBackground: true })`, `player.setActiveForLockScreen(true, meta)` [F: audio.md "Playing audio in the background"] | API runs; real background behaviour **not provable in Expo Go** [I, note 03] | Works after a build | Android also needs lock-screen controls on for sustained playback [F]. For video: `expo-video` plugin `supportsBackgroundPlayback` [F: video.md] |
| Open in browser instead | `expo-web-browser` | Yes | Same | HLS `.m3u8` URLs are not web pages: a browser will download or play inconsistently [I]. Needs a `vimeo.com/<id>` page URL, which is unsigned and may be private [U] |

- **[I]** Because the stored links are direct signed HLS/MP3 URLs, `expo-video`/`expo-audio` are a near drop-in for the Cordova plugin.
  The browser option only suits the web build, as today.
- **[I]** Livestream: if `livestreamLink` is an `.m3u8` it plays in `expo-video`; if it is a web page (BoxCast, Facebook, etc.) open with `expo-web-browser`.
  Branch on the URL ending (`.m3u8`/`.mp4`) rather than adding a flag. Needs one real link to confirm. **[U]**
- **[I]** iOS silent switch: expo-video/audio on iOS follow the audio mode; set `playsInSilentMode` (video prop) / `setAudioModeAsync({ playsInSilentMode: true })` to match today's behaviour
  (plugin uses `.playback`, `background-audio-playback.md`). Names should be checked against video.md/audio.md when building. **[U]**
- **[I]** Thumbnails: prefer the admin tool filling `thumb` (already a backlog item). Fallback to the Vimeo API only if `thumb` is empty;
  the signed `external/<id>` link does not give a `vimeo.com/<id>` page that the oEmbed/API accepts for private videos **[U]**. Wrap in a try/catch and show a placeholder
  (mbc-app has no error handling here). Requires `vimeo.com` and `*.vimeocdn.com` in the network allow list for the sandbox.

## 3. Recommendation (smallest path)

PDF
1. One `openPdf(source, revision?)` helper: bundled PDF -> copy via `expo-asset` `downloadAsync` to `Paths.cache/<appVersion>/name.pdf`;
   remote PDF -> `File.downloadFileAsync` to `Paths.cache/<hash(url|revision)>/<name>.pdf` (skip if present; use cache if the download fails;
   offline and uncached fails fast with the existing two messages). Then `File.canPreview` -> `File.preview({ title, mimeType: 'application/pdf' })`,
   falling back to `expo-sharing` `shareAsync` if preview is unavailable. All in the approved stack, works in Expo Go and release.
2. Keep all current PDFs bundled for now; revisit moving the two big Book of Reports files (and the 2025 set) to remote once hosting is decided.
3. Skip `expo-web-browser` for PDFs (breaks offline), WebView (third party, Android cannot render), `react-native-pdf` (dev build, third party).
   Revisit `react-native-pdf` only if the owner wants in-app reading with page controls, which means a dev build and approval.

Media
1. `expo-video` for videos and the livestream (HLS) with native controls and full screen; `expo-audio` for mp3 (or `expo-video` with native controls if a custom audio screen is too much).
   Errors: show the same two alert messages as mbc-app.
2. Background audio: enable `enableBackgroundPlayback` / `setActiveForLockScreen` in code now, verify only in the first development build on the Mac. It is a 2027 backlog item, not parity.
3. Thumbnails: use `thumb` from Firestore; Vimeo API as a guarded fallback; ask the dashboard to populate `thumb` (a question for the owner, no shape change here).

### Needs owner approval
- Nothing in the recommended path: `expo-file-system`, `expo-asset`, `expo-sharing`, `expo-video`, `expo-audio`, `expo-web-browser` are all `expo-*` (note 03).
- Needs approval if chosen: `react-native-webview`, `react-native-pdf`.
- Network allow list for the sandbox (not the owner's runtime choice): `player.vimeo.com`, `vimeo.com`, `i.vimeocdn.com`/`*.vimeocdn.com`,
  `mobap-media.s3.us-west-2.amazonaws.com`, plus the livestream host once known. Currently blocked: `vimeo.com`.
- Product questions: move large PDFs to remote? have the dashboard write `thumb`? what format is `livestreamLink`?

## 4. Open checks (device, one session)
- `File.preview()` with a cache file on Android 13+ and iOS Quick Look in Expo Go; `canPreview` false path with no PDF app.
- 18 MB PDF: time to copy bundled asset to cache in Expo Go and in a release build.
- An HLS Vimeo link plays in `expo-video` in Expo Go on both platforms; silent switch; Android lock-screen behaviour in a dev build.
