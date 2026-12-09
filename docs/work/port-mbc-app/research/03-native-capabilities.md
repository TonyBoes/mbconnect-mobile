# 03: Native capabilities on Expo SDK 58

Researched 2026-12-09. Primary sources: Expo docs (`docs.expo.dev/versions/latest/...`, whose pages carry
`sourceCodeUrl .../tree/sdk-58/...`, so "latest" = SDK 58), `expo@58.1.2` `bundledNativeModules.json` from the npm
registry, and npm package contents. Facts are cited; anything marked **(guess)** or **(unverified)** is not.

## Read this first: what forces a development build

"Store Expo Go" = the App Store / Play Store Expo Go, which runs only SDK 58.

1. **Nothing in the approved stack (expo-* modules, React Native, TypeScript, Expo Router, pnpm) is documented as
   unavailable in Expo Go for these capabilities.** The Expo SDK pages for camera, video, audio, network, web-browser,
   file-system, sharing, status-bar, image and sqlite are tagged "Included in Expo Go".
2. **Background audio/video is the one approved-stack capability that cannot be fully proven in Expo Go.** It is turned
   on by config plugins (`expo-audio` `enableBackgroundPlayback`, `expo-video` `supportsBackgroundPlayback`) that edit
   native files (iOS `UIBackgroundModes: audio`; Android foreground service). Expo's FAQ says Expo Go's native
   configuration is fixed once installed. Expo documents no Expo Go exception. So the *API* runs in Expo Go, but
   whether audio survives backgrounding or lock needs a development build **(inference from the cited docs, not a
   statement in them)**.
   Sources: audio https://docs.expo.dev/versions/latest/sdk/audio.md (section "Playing audio in the background");
   video https://docs.expo.dev/versions/latest/sdk/video.md (config plugin table);
   FAQ https://docs.expo.dev/develop/development-builds/faq.md.
3. **Splash screen look**: Expo Go shows the app icon on a solid colour, not the real splash, and cannot test
   `SplashScreen.setOptions` (same FAQ; https://docs.expo.dev/versions/latest/sdk/splash-screen.md). Needs a build to
   verify.
4. **React Native Firebase (`@react-native-firebase/*`) forces a development build** (native code, not in Expo Go).
   The Firebase JS SDK does not. See the Firebase section.
5. **Android camera in Expo Go is "device only"** (no emulator camera):
   https://docs.expo.dev/versions/latest/sdk/camera.md.
6. **Anything outside the approved stack that has native code and is not bundled in Expo Go** (for example
   `react-native-keyboard-controller` is stated as not in Expo Go in the keyboard guide, although its SDK page tags it
   Expo Go) would also force a build. None is needed by the recommendations below.

## Table

Approved stack = Expo's own `expo-*` SDK modules, React Native core, TypeScript, Expo Router, pnpm. Anything else:
"not in approved stack" (needs owner approval).

| Capability | How mbc-app does it today | SDK 58 module / package | Works in store Expo Go | In approved stack | Source URL |
|---|---|---|---|---|---|
| QR scanning | `@capacitor-mlkit/barcode-scanning` 8.2.1: permission check, `startScan`, `barcodesScanned` listener, camera behind the WebView; web falls back to manual code entry (`dev-notes/architecture.md`, `passport-scan`) | `expo-camera` (`CameraView` with `barcodeScannerSettings={{ barcodeTypes: ['qr'] }}` and `onBarcodeScanned`; also `launchScanner`, which uses the Google code scanner on Android and `DataScannerViewController` (iOS 16+) on iOS). Config plugin needs a camera permission string. Recommended `~58.0.14` | Yes ("Included in Expo Go"); Android camera device-only | Yes | https://docs.expo.dev/versions/latest/sdk/camera.md |
| QR generation (passport completion QR) | `qrcode` 1.5.4, `QRCode.toDataURL` | No Expo module found in the SDK index (https://docs.expo.dev/llms.txt). Needs a JS QR package (for example `qrcode` or `react-native-qrcode-svg`) **(guess: either would be pure JS plus an SVG renderer; not checked)** | Not applicable (no package chosen) | **Not in approved stack** | https://docs.expo.dev/llms.txt |
| PDF download | `@capacitor/filesystem` 8.1.2: download/write to `Directory.Cache`, stat, readdir, rmdir for a cache (`pdf.service.ts`, `pdf-plugins.ts`) | `expo-file-system` (new API: `File.downloadFileAsync(url, destination)`, `Paths.cache`, `Directory`) `~58.0.17` | Yes | Yes | https://docs.expo.dev/versions/latest/sdk/filesystem.md |
| PDF open | `@capawesome-team/capacitor-file-opener` 8.0.1, `openFile({ path, mimeType: 'application/pdf' })` | No in-app PDF viewer in Expo SDK. Options in the SDK: `expo-sharing` `shareAsync(uri, { mimeType: 'application/pdf' })` (share sheet / "open in"), `expo-intent-launcher` `startActivityAsync` (Android only, can issue a view intent **(guess: needs a content URI; not verified)**), or `expo-web-browser` on a remote URL. Behaviour of "open directly in the default PDF app" on iOS is **unverified**; no like-for-like of the Capawesome plugin | `expo-sharing`: yes; `expo-intent-launcher`: yes (Android only); `expo-web-browser`: yes | Yes (all three are `expo-*`) | https://docs.expo.dev/versions/latest/sdk/sharing.md , https://docs.expo.dev/versions/latest/sdk/intent-launcher.md , https://docs.expo.dev/versions/latest/sdk/webbrowser.md |
| Video streaming | `cordova-plugin-streaming-media` 2.3.0 via `@awesome-cordova-plugins/streaming-media`; native full-screen player; web opens Vimeo in a new tab (`media.service.ts`) | `expo-video` `~58.0.14` (`useVideoPlayer`, `VideoView`) | Yes ("Included in Expo Go") | Yes | https://docs.expo.dev/versions/latest/sdk/video.md |
| Audio streaming | same plugin, audio entry point | `expo-audio` `~58.0.12` (`useAudioPlayer`) | Yes | Yes | https://docs.expo.dev/versions/latest/sdk/audio.md |
| Background audio (screen locked) | Not working today. Deferred note `dev-notes/background-audio-playback.md`: needs `UIBackgroundModes: audio` plus an edit to vendored plugin code | `expo-audio` config plugin `enableBackgroundPlayback` (default `true`: iOS `audio` background mode; Android media-playback foreground service) plus `setAudioModeAsync({ shouldPlayInBackground: true })` and `player.setActiveForLockScreen(true, metadata)`. For video: `expo-video` plugin `supportsBackgroundPlayback`, player `staysActiveInBackground`, `showNowPlayingNotification` | API yes; real background behaviour needs a development build (inference, see top) | Yes | https://docs.expo.dev/versions/latest/sdk/audio.md , https://docs.expo.dev/versions/latest/sdk/video.md |
| Haptics | `@capacitor/haptics` 8.0.2 | `expo-haptics` `~58.0.8` | Docs page carries no "Included in Expo Go" tag; the package is listed in `bundledNativeModules.json` for SDK 58 (`expo@58.1.2`), so probably yes **(guess)** | Yes | https://docs.expo.dev/versions/latest/sdk/haptics.md |
| External links, `tel:` / `mailto:` | `@capacitor/app-launcher` for `tel:`/`mailto:` and maps (`browser.service.ts`, `maps.page.ts`) | `expo-linking` `Linking.openURL(url)` (doc example: `tel:5555555`) `~58.0.17` | Yes | Yes | https://docs.expo.dev/versions/latest/sdk/linking.md |
| In-app browser | `@capacitor/browser` 8.0.3 | `expo-web-browser` `openBrowserAsync` (SFSafariViewController on iOS, Chrome Custom Tabs on Android) `~58.1.0` | Yes | Yes | https://docs.expo.dev/versions/latest/sdk/webbrowser.md |
| Network status | `@capacitor/network` 8.0.1: `getStatus()` plus `networkStatusChange` listener (`network.service.ts`) | `expo-network` `~58.0.6`: `useNetworkState()`, `getNetworkStateAsync()`, `addNetworkStateListener()` | Yes | Yes | https://docs.expo.dev/versions/latest/sdk/network.md |
| Local key-value storage (passport state, outbox, sync store) | `@capacitor/preferences` 8.0.1 (one JSON blob, key `passport.state.v1`) | Option A: `expo-sqlite/kv-store` (drop-in async-storage replacement, async plus sync APIs) `~58.0.18`. Option B: `@react-native-async-storage/async-storage` (documented in the SDK reference, SDK 58 pins `2.2.0`, but it is a third-party package). Also `expo-secure-store` for secrets (not needed for this data) | A: yes. B: yes | A: **Yes**. B: **Not in approved stack** (appears in Expo's SDK reference but is not `expo-*`) | https://docs.expo.dev/versions/latest/sdk/sqlite.md (kv-store section), https://docs.expo.dev/versions/latest/sdk/async-storage.md |
| Splash screen | `@capacitor/splash-screen` 8.0.1, `launchAutoHide: false`, hidden in home `ngAfterViewInit` (`capacitor.config.ts`, `home-base.ts`) | `expo-splash-screen` `~58.0.15` (`preventAutoHideAsync` / `hideAsync`, config plugin for image and colour) | API yes; real splash is not shown in Expo Go (icon on solid colour) | Yes | https://docs.expo.dev/versions/latest/sdk/splash-screen.md |
| Status bar | `@capacitor/status-bar` 8.0.2 | `expo-status-bar` `~58.0.6` | Yes | Yes | https://docs.expo.dev/versions/latest/sdk/status-bar.md |
| Keyboard | `@capacitor/keyboard` 8.0.5 | React Native core `Keyboard` and `KeyboardAvoidingView` (Expo's keyboard guide documents `KeyboardAvoidingView behavior="padding"`). `react-native-keyboard-controller` is offered for complex forms | Core: yes. `react-native-keyboard-controller`: the guide says "not included in Expo Go", while its SDK page tags it "Included in Expo Go" (the two pages disagree) | Core: **Yes**. Controller: **Not in approved stack** | https://docs.expo.dev/guides/keyboard-handling.md , https://docs.expo.dev/versions/latest/sdk/keyboard-controller.md |
| Image carousel (sponsors) | `swiper` 12.0.2 web component (`swiper/element/bundle`) on Home | No carousel in the Expo SDK. Build with React Native core `FlatList` / `ScrollView` with `pagingEnabled` **(guess: sufficient for a sponsor strip; not prototyped)**. `react-native-pager-view` 9.0.7 is bundled by Expo Go but is not `expo-*`. Images: `expo-image` `~58.0.19` | Core and `expo-image`: yes | Core and `expo-image`: **Yes**. `react-native-pager-view`: **Not in approved stack** | https://docs.expo.dev/versions/latest/sdk/image.md , https://docs.expo.dev/versions/latest/sdk/third-party-overview.md |
| Firestore + Auth client | `@angular/fire` 20.0.1 over `firebase` 11.10; Auth uses `indexedDBLocalPersistence` on native; Firestore uses `persistentLocalCache` with `persistentSingleTabManager`; emulators on 8308/8309 (`src/main.ts`) | See Firebase section | JS SDK: yes. RN Firebase: no | `firebase` and `@react-native-firebase/*`: **both not in approved stack** (Firebase is a given, the client choice needs approval) | https://docs.expo.dev/guides/using-firebase.md |

SDK 58 pins come from `bundledNativeModules.json` in `expo@58.1.2` (npm registry, tarball
`https://registry.npmjs.org/expo/-/expo-58.1.2.tgz`), which also pins `react-native` 0.88.2.

## Firebase section

### Options

| | Firebase JS SDK (`firebase`) | React Native Firebase (`@react-native-firebase/*`) |
|---|---|---|
| Version on npm 2026-12-09 | `firebase` 13.4.0 (`@firebase/auth` 1.13.11, `@firebase/firestore` 4.20.0). Expo's guide says SDK needs `firebase@12.0.0` or above | `@react-native-firebase/app` 27.2.0 (peers: `expo >=47`, `react-native >=0.60`); firestore and auth 27.2.0 pinned to the same `app` version |
| Expo Go or development build | Works in Expo Go. Expo's guide: no extra plugins or configuration; "develop your app with Expo Go" | Development build required: "requires custom native code and cannot be used with Expo Go"; install `expo-dev-client`, add `@react-native-firebase/app` config plugin, supply Firebase config files. FAQ: JS loads in Expo Go and errors on the missing native module |
| Approved stack | No | No |

Sources: https://docs.expo.dev/guides/using-firebase.md ; https://docs.expo.dev/develop/development-builds/faq.md ;
`npm view firebase version`, `npm view @react-native-firebase/app version peerDependencies`.

### Firestore offline persistence

- **JS SDK in React Native: no persistent cache. Treat offline cache as memory-only.** The persistent cache is IndexedDB
  based. In `@firebase/firestore@4.20.0`, the React Native entry (`dist/index.rn.js`) still exports
  `persistentLocalCache`, `persistentSingleTabManager`, `persistentMultipleTabManager` and `memoryLocalCache`, but the
  doc comment says "persistent cache backed by IndexedDb". The IndexedDB check (`SimpleDb.isAvailable`, `static cn()`
  in `dist/common-CbpHHvoX.rn.js`) tests for an `indexedDB` global, and the single-tab persistence constructor throws
  `FirestoreError UNIMPLEMENTED: "This platform is either missing IndexedDB or is known to have an incomplete
  implementation. Offline persistence has been disabled."` React Native's JS runtime has no `indexedDB` global
  **(guess from general RN knowledge; not verified against Expo docs, and I did not run it on a device)**. So the
  mbc-app setup (`persistentLocalCache` + `persistentSingleTabManager`) would be expected to fail at initialisation,
  not silently persist. Exactly how the error surfaces (thrown at `initializeFirestore`, or on first query) is
  **unverified**.
- Consequence for the port: with the JS SDK, "open with no signal and still see last week's bulletins"
  (`dev-notes/offline-cache-and-year-plumbing.md`, Slice 1) would need an app-level cache (for example documents
  written to `expo-sqlite/kv-store`) rather than the SDK's cache.
- **React Native Firebase: native persistence.** It wraps the native iOS and Android Firestore SDKs. The package's
  settings carry a `persistence: boolean` flag, and its Android code reads
  `firebaseFirestore.getFirestoreSettings().isPersistenceEnabled()` as the default
  (`UniversalFirebaseFirestoreCommon.java`), i.e. it keeps the native SDK's default. That the native default is
  "enabled" is general Firebase knowledge **(not verified from a fetched primary source: firebase.google.com and
  rnfirebase.io are blocked)**. `clearPersistence()` exists. Treat as "persistent on-disk cache, likely on by default".

Sources: npm tarballs `@firebase/firestore@4.20.0` (`dist/index.rn.js`, `dist/common-CbpHHvoX.rn.js`) and
`@react-native-firebase/firestore@27.2.0` (`dist/typescript/lib/FirestoreModule.d.ts`,
`android/.../UniversalFirebaseFirestoreCommon.java`), from the npm registry.

### Auth persistence across app restarts

- **JS SDK:** React Native entry of `@firebase/auth@1.13.11` (`dist/rn/index.js`). If `initializeAuth` is called
  without `persistence`, or `getAuth()` is called first, it logs a warning: "Auth state will default to memory
  persistence and will not persist between sessions." To persist, call
  `initializeAuth(app, { persistence: getReactNativePersistence(storage) })`. `getReactNativePersistence` wraps an
  AsyncStorage-shaped object: v3 `createAsyncStorage('app')` or v2 default export of
  `@react-native-async-storage/async-storage`. `@firebase/auth`'s peer dependency is
  `@react-native-async-storage/async-storage ^2.2.0 || ^3.0.0` (optional). `getReactNativePersistence` takes a
  `ReactNativeAsyncStorage` type; it is **unverified whether `expo-sqlite/kv-store` (same API shape per Expo docs) can
  be passed**, but it is the in-stack candidate and could be tried. If not, the async-storage package needs owner
  approval. Anonymous auth survives restart only if persistence is set this way.
  Also: Expo's guide points to https://expo.fyi/firebase-js-auth-setup for persistence setup; **that host is blocked
  (see below), so not read**.
- **React Native Firebase:** native Auth SDK persists the signed-in user itself; no storage dependency to add
  **(guess from general knowledge; rnfirebase.io blocked, not verified)**.

Sources: `@firebase/auth@1.13.11` tarball (`dist/rn/index.js`, `dist/rn/src/platform_react_native/persistence/react_native.d.ts`,
`package.json`); https://docs.expo.dev/versions/latest/sdk/sqlite.md (kv-store); https://docs.expo.dev/versions/latest/sdk/async-storage.md.

### Connecting to the emulators from a phone over LAN

Targets: host `100.83.0.115`, Firestore 8349, Auth 8350, Storage 8355.

- **JS SDK:** `connectFirestoreEmulator(db, host, port, options?)` and `connectAuthEmulator(auth, url, options?)`
  (`http://100.83.0.115:8350`) are in the shipped type files; Storage has `connectStorageEmulator(storage, host, port)`
  **(function name from general knowledge; not grepped in the tarball)**. Use the LAN address, never `localhost`, on a
  phone. mbc-app today uses `window.location.hostname` as host, which has no equivalent in RN.
- **React Native Firebase:** `useEmulator(host, port)` exists on the Firestore module (`FirestoreModule.d.ts`). Auth
  and Storage equivalents **unverified**.
- **Cleartext HTTP:** the emulators speak plain `http`. Expo documents `usesCleartextTraffic` (Android 9+ default
  `false`) in `expo-build-properties`
  (https://docs.expo.dev/versions/latest/sdk/build-properties.md), which matters for a development build. Whether
  store Expo Go permits cleartext to a LAN IP, and what iOS App Transport Security does for an IP address, is
  **unverified**. Test this on a device early. Also the host's firewall (sbx `port publish`) must expose
  8349, 8350 and 8355 on `100.83.0.115`, and the emulators must bind `0.0.0.0` (project configuration, not an SDK fact).
- Not verifiable here: the emulator suite docs (firebase.google.com blocked).

### Summary of the Firebase answer

| | JS SDK | RN Firebase |
|---|---|---|
| Expo Go | Yes | No, development build |
| Firestore offline cache | No persistent SDK cache (IndexedDB missing); memory only; persistent-cache init expected to throw `UNIMPLEMENTED` | Native on-disk persistence (likely on by default, see caveat) |
| Auth across restarts | Only if you pass `getReactNativePersistence(<AsyncStorage-shaped store>)`; else memory only | Native, persists by default (guess) |
| Emulator on LAN | `connect*Emulator(host, port)` | `useEmulator(host, port)` (Firestore verified) |
| Approved stack | No | No |

## Unknowns and guesses

1. Whether Hermes/React Native 0.88 exposes any `indexedDB`: not checked. The `UNIMPLEMENTED` path is from the
   SDK source; how it surfaces to app code was not run.
2. Whether `expo-sqlite/kv-store` satisfies `getReactNativePersistence`'s storage type and behaves correctly.
3. Native Firestore persistence default and RN Firebase Auth persistence: not read from rnfirebase.io or
   firebase.google.com (blocked).
4. PDF opening on iOS and Android with a locally downloaded file: no Expo SDK API is a like-for-like of the
   Capawesome file opener. Needs a prototype (`expo-sharing` is the nearest in-stack option).
5. Background playback on a real device (iOS and Android) and lock-screen controls: needs a development build.
6. Cleartext HTTP / ATS behaviour to the LAN emulators from store Expo Go.
7. QR generation, carousel, and AsyncStorage-vs-SQLite KV: owner decisions on any non-`expo-*` package.
8. Haptics Expo Go status: docs page lacks the tag; inferred from `bundledNativeModules.json` only.
9. Dev-note says plugin versions at snapshot time; `package.json` shows Capacitor 8.5.x for core while the note says
   8.4.0 (irrelevant to the port; noted only).

## Hosts blocked during this research (not worked around)

- `expo.fyi` (https://expo.fyi/firebase-js-auth-setup): 403 "Approval required for expo.fyi:443".
- `rnfirebase.io` (https://rnfirebase.io/firestore/usage): 403 "Approval required for rnfirebase.io:443".
- `firebase.google.com` (https://firebase.google.com/docs/emulator-suite/connect_firestore): 403 "Approval required for
  firebase.google.com:443".

`docs.expo.dev` and `registry.npmjs.org` were reachable.
