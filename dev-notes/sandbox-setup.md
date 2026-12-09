# Sandbox setup (Docker Sandboxes / sbx microVM)

Toolchain for the Expo / React Native port of mbc-app, in an sbx microVM. Run the steps in order as `agent`.
First run 2026-12-08: Debian 13 (Docker Hardened Images base), amd64, clone mode, Balanced network policy.

## 1. Ports

Every service binds `0.0.0.0`. Tony publishes these 1:1 on the host (`sbx port publish <sandbox> 8348:8348`, and so on).
On the phone (Tailscale) the app reaches each one at `100.83.0.115:<port>`.

| Port | Service |
|---|---|
| 8348 | Metro (Expo dev server) and the web build |
| 8349 | Firestore emulator |
| 8350 | Auth emulator |
| 8351 | Emulator UI |
| 8352 | Emulator hub |
| 8353 | Logging emulator (websocket) |
| 8354 | Firestore websocket (UI live data) |
| 8355 | Storage emulator |
| 8356–8357 | spare |

## 2. Network

Balanced policy. Hosts this setup touches:

| Host | Status | For |
|---|---|---|
| `deb.debian.org`, `dhi.io` | allowed by default | apt (Node, npm, OpenJDK, Chromium) |
| `registry.npmjs.org` | allowed by default | npm/pnpm installs, `create-expo-app` templates |
| `storage.googleapis.com` | allowed by default | `firebase setup:emulators:*` jar downloads (install only) |
| `docs.expo.dev` | allowed for this sandbox | Expo docs (SDK / Expo Go version checks) |
| `api.expo.dev` | allowed for this sandbox | Expo CLI API: SDK and package version data for `expo start` / `expo install` |
| `expo.fyi` | allowed for this sandbox | Expo's short-link guides (e.g. Firebase JS SDK auth persistence) |
| `rnfirebase.io` | allowed for this sandbox | React Native Firebase docs (research) |
| `firebase.google.com` | allowed for this sandbox | Firebase docs (research: Firestore, Auth, billing) |
| `firebase-public.firebaseio.com` | **blocked, leave it** | firebase-tools MOTD / remote config fetch |
| `cdp.expo.dev` | **blocked on purpose** | likely Expo CLI telemetry; `EXPO_NO_TELEMETRY=1` is set (3.3) |
| `reactnative.directory` | **blocked on purpose** | likely `expo-doctor`'s package check, which may not work here |
| Playwright browser CDN | not used | Debian `chromium` instead |
| `exp.host` | not allowed | not needed so far; if anything asks for it, stop and report |

`cdp.expo.dev` and `reactnative.directory` were blocked silently during setup, without stopping anything. Keep all three
blocked hosts blocked (owner, 2026-12-08).

`firebase-public.firebaseio.com` being blocked makes every `firebase` command print
`⚠ Unable to fetch the CLI MOTD and remote config...`. Harmless: the command still completes.
If a `firebase` command actually fails or hangs, that is a different problem.

A 403 whose body says `Approval required for <host>` is a policy block: stop and report the host.

**Gotcha: curl to the VM's own eth0 address goes through the proxy** (only loopback is in `NO_PROXY`) and creates a
bogus pending approval on the host. Use `curl --noproxy '*'` with the `*` **quoted**: unquoted, the shell expands it
to filenames, which curl then requests as hostnames.

## 3. Install

### 3.1 Base check

```bash
id -un; . /etc/os-release && echo "$VERSION_ID"; dpkg --print-architecture
```

Expected: `agent`, `13`, `amd64`.

### 3.2 Node 22, npm, OpenJDK 21

`nodejs-22` and `npm` come from the image's preconfigured DHI Debian repo (`dhi.io`). Add no other repo. Debian's own
`npm` (9.2.0) depends on Debian's Node 20, so let apt pick the DHI `npm`.

```bash
sudo apt-get update && sudo apt-get install -y --no-install-recommends nodejs-22 npm openjdk-21-jdk-headless
node --version; npm --version; java -version 2>&1 | grep 'openjdk version'
```

Expected: `v22.x` (22.13 or later; the first run got 22.23.5), npm `11.x`, `openjdk version "21...`.
Java prints a `Picked up JAVA_TOOL_OPTIONS` line (the sandbox proxy) first, so grep for the version line.
Every Node command prints `[UNDICI-EHPA] Warning: EnvHttpProxyAgent is experimental` because the sandbox sets
`NODE_USE_ENV_PROXY=1`. Harmless noise.

### 3.3 Environment

The image already sets `NPM_CONFIG_PREFIX=/usr/local/share/npm-global` (agent-owned) and puts its `bin` on `PATH`, so
global npm installs need no sudo and no extra prefix. Add the rest to `/etc/sandbox-persistent.sh` (sourced before
every shell):

```bash
cat > /etc/sandbox-persistent.sh <<'EOF'
export NO_UPDATE_NOTIFIER=1
export JAVA_HOME=/usr/lib/jvm/java-21-openjdk-amd64
export REACT_NATIVE_PACKAGER_HOSTNAME=100.83.0.115
export EXPO_NO_TELEMETRY=1
EOF
```

Check from a new shell:

```bash
bash -c 'echo "$NO_UPDATE_NOTIFIER|$JAVA_HOME|$REACT_NATIVE_PACKAGER_HOSTNAME|$EXPO_NO_TELEMETRY"; command -v pnpm firebase'
```

Expected: `1|/usr/lib/jvm/java-21-openjdk-amd64|100.83.0.115|1`, then `/usr/local/share/npm-global/bin/pnpm` and
`.../firebase`. The image sets the npm prefix and its `PATH` entry in the container's process environment, not in a
profile file, so every session inherits them, but `env -i bash -l` strips them. Don't check with `env -i`.

`REACT_NATIVE_PACKAGER_HOSTNAME` is what makes Metro advertise the Tailscale address instead of the VM's eth0 address.

### 3.4 pnpm and firebase-tools

firebase-tools is pinned to 15.30.2 (the version mbc-app uses). It's installed globally, never as a project dependency.

```bash
npm install -g pnpm firebase-tools@15.30.2
pnpm --version; firebase --version
```

Expected: a pnpm version (12.28.0 on the first run), then `15.30.2`.

### 3.5 Emulator jars (as agent, never sudo)

The jars must land in `/home/agent/.cache/firebase/emulators`. Under sudo they go to root's home and the emulator
later tries to re-download them.

```bash
firebase setup:emulators:firestore && firebase setup:emulators:storage && firebase setup:emulators:ui
ls ~/.cache/firebase/emulators
```

Expected: `cloud-firestore-emulator-v1.22.0.jar`, `cloud-storage-rules-runtime-v1.1.3.jar`, `ui-v1.15.0/`,
`ui-v1.15.0.zip` (each command also prints the harmless MOTD warning). Auth is pure Node: no jar.

### 3.6 inotify (Metro's file watcher)

```bash
cat /proc/sys/fs/inotify/max_user_watches /proc/sys/fs/inotify/max_user_instances
```

The first run found `129994` and `128`, which is enough for Metro, so nothing was changed. If watches are below
~100000, raise them:

```bash
echo 'fs.inotify.max_user_watches=524288' | sudo tee /etc/sysctl.d/90-inotify.conf && sudo sysctl --system
```

### 3.7 Git identity

Set this in git config only. Never write the address into a file.

```bash
git config user.name "Tony Boes"
git config user.email "<Tony's address>"
git config --get-regexp '^user\.'
```

## 4. Expo SDK

Expo's docs (`docs.expo.dev/troubleshooting/expo-go-version-mismatch`) say: "Expo Go on the Apple App Store and
Google Play Store supports the latest Expo SDK version." Each Expo Go build supports exactly one SDK.
As of 2026-12-08 the latest is **SDK 58** (`expo` 58.1.2, React Native 0.88, React 19.3.0, minimum Node 22.13).
The project must stay on whatever SDK the store Expo Go supports. Re-check that docs page before an SDK upgrade, and
pin the template when creating an app, e.g. `--template blank@sdk-58`.

No Expo account, no EAS, no tunnel.

### Start Metro for the phone

```bash
npx expo start --go --lan --port 8348
```

Phone URL: `exp://100.83.0.115:8348`. Open it in Expo Go, or type it in under "Enter URL manually".
Without a TTY (background run), Expo prints no QR code or URL. Check what it advertises:

```bash
curl -s -H 'expo-platform: ios' -H 'Accept: application/expo+json,application/json' http://127.0.0.1:8348/ | grep -oE '"(hostUri|sdkVersion)":"[^"]*"'
```

Expected: `"sdkVersion":"58.0.0"` and `"hostUri":"100.83.0.115:8348"`. `ss -ltn | grep :8348` shows `*:8348`.

### Phone path (Tony's iPhone, 2026-12-08)

Expo Go on the iPhone reached `exp://100.83.0.115:8348` over Tailscale and got the SDK 58 manifest, then refused to open
the project: "You need to be signed in to Expo Go and Expo CLI". On a **physical iOS device**, Expo Go requires Expo CLI
and Expo Go to be signed in to the same Expo account (docs: `troubleshooting/expo-go-sign-in-required`). Expo CLI logs
nothing about it; the error only shows on the device. Android devices, the Android Emulator and the iOS Simulator are
exempt. This project uses no Expo account, so on-device testing (iPhone sign-in, or the iOS Simulator on the Mac) is
**deferred** by Tony. Revisit when native testing is needed.

## 5. Agent test toolchain (no device)

The sandbox has no `/dev/kvm` and no `vmx`/`svm` CPU flags, so there's no Android emulator, and the iOS Simulator
needs macOS. The agent tests without a device:

| Layer | Tools | Proven 2026-12-08 (throwaway app, SDK 58) |
|---|---|---|
| Unit / component | `jest` + `jest-expo` preset + `@testing-library/react-native` | pass |
| Web build in a browser | Metro web on 8348 + `playwright-core` driving Debian `chromium` | pass, light and dark screenshots, no page errors |
| Firebase | `firebase` JS SDK + `@firebase/rules-unit-testing` against the emulators | pass: rules allow/deny, Auth sign-up, Storage upload |

Native-only behaviour (keyboard, safe areas, gestures, fonts, deep links, push, camera, offline) still needs a device.

### System packages

```bash
sudo apt-get install -y --no-install-recommends chromium fonts-noto-core fonts-roboto
chromium --headless --version
```

Expected: `Chromium 158...` or later. Use Debian's Chromium rather than Playwright's browser download (its host was never tried or allowed).
Use `playwright-core` (it ships no browser) with `executablePath: '/usr/bin/chromium'` and `args: ['--no-sandbox']`:
Chromium's sandbox needs user namespaces the VM doesn't grant, and the VM is already the boundary.

### Project packages (when the app exists; devDependencies)

```bash
npx expo install react-dom react-native-web @expo/metro-runtime
npx expo install jest-expo jest @testing-library/react-native -- -D
pnpm add -D playwright-core firebase @firebase/rules-unit-testing
```

Jest config: `"jest": { "preset": "jest-expo" }` in `package.json`. `expo install` picks SDK-matched versions via
`api.expo.dev`. npm warned that `@parcel/watcher` has an install script not covered by `allowScripts`. Nothing failed.

### Web build for the browser

```bash
BROWSER=none npx expo start --web --port 8348
```

Then point Playwright at `http://127.0.0.1:8348/`, using `colorScheme: 'light'` / `'dark'` and a phone-sized viewport
(390x844). From Tony's browser it's `http://100.83.0.115:8348/`.

### Firebase tests

Start the emulators (section 6), then connect clients on loopback: Firestore `127.0.0.1:8349`, Auth
`http://127.0.0.1:8350`, Storage `127.0.0.1:8355`, project id `demo-mbc`. `initializeTestEnvironment({ projectId:
'demo-mbc', firestore: { host: '127.0.0.1', port: 8349, rules } })` loads rules for rules tests.

**One heavy job at a time**: stop Metro before starting the emulators for a test run, and the reverse.

## 6. Firebase emulators

`firebase.json` holds the emulator block. Every emulator has `host: "0.0.0.0"`, and the key is `websocketPort`
(lowercase s; `webSocketPort` is silently ignored).

Always use a `demo-` project id: no credentials, and nothing contacts a real backend. A real id doesn't error; it
hangs. Unset the proxy variables when starting: firebase-tools sends its own calls through `HTTPS_PROXY`, and a
`demo-` project needs no network.

```bash
setsid nohup env -u HTTPS_PROXY -u https_proxy -u HTTP_PROXY -u http_proxy firebase emulators:start --only firestore,auth,storage --project demo-mbc >/tmp/emulators.log 2>&1 </dev/null & echo $! >/tmp/emulators.pid
sleep 15; grep -c 'All emulators ready' /tmp/emulators.log; ss -ltn | grep -E ':(8349|835[0-5])\b'
```

Expected: `1`, then seven listeners: 8349–8355. Node services show `0.0.0.0:`; the Java Firestore (8349) and
its websocket (8354) show `*:` (all interfaces, equivalent).

Expected warnings, all harmless:
- the MOTD warning (section 2)
- Firestore: no rules file, so it defaults to allow-all (fine until the port adds `firestore.rules`)
- Storage: `Unexpected rules runtime error: Picked up JAVA_TOOL_OPTIONS...`. That's the JVM's proxy notice on stderr.
  Storage works anyway (upload and download checked).

Check that each port answers on the network interface:

```bash
cd /tmp; ip=$(ip -4 -o addr show eth0 | awk '{print $4}' | cut -d/ -f1)
for p in 8349 8350 8351 8352 8353 8355; do printf '%s ' $p; curl --noproxy '*' -s -o /dev/null -m 5 -w '%{http_code}\n' "http://$ip:$p/"; done
timeout 3 bash -c "echo > /dev/tcp/$ip/8354" && echo 8354 open
```

Expected: 8349 `200`, 8350 `200`, 8351 `200`, 8352 `200`, 8353 `426` (websocket only), 8355 `501` (no route at `/`),
then `8354 open`. On the first run a Firestore REST write, an Auth `accounts:signUp` and a Storage upload and download
all succeeded.

Stop them. Never use `pkill -f`: it matches its own shell.

```bash
kill -- -"$(cat /tmp/emulators.pid)"; sleep 3; for p in 8349 8350 8351 8352 8353 8354 8355; do pid="$(ss -ltnp "sport = :$p" | grep -o 'pid=[0-9]*' | head -1 | cut -d= -f2)"; test -n "$pid" && kill "$pid"; done; sleep 2; ss -ltn | grep -cE ':(8349|835[0-5])\b'
```

Expected: `0`. Delete `firestore-debug.log` or leave it (gitignored).

### 6.1 Rules, seed data and the app's emulator host

`firebase.json` points the Firestore emulator at `firestore.rules` and `firestore.indexes.json`, copied verbatim from
the mbc-app snapshot (owned by mbconnect-dashboard; never edit them here). With them loaded, an unauthenticated list of
`news` is refused unless it carries `publishAt <= now`, as in production.

Seed the running emulator (the script refuses to run without `FIRESTORE_EMULATOR_HOST`). It writes `flags/current`,
`alerts`, `menuButtons`, `newsCategories`, `news` and `calendarEvents` over the emulator's REST API with the
`Authorization: Bearer owner` header (no admin SDK). Fixed ids, so a rerun overwrites; dates are relative to now.

```bash
export FIRESTORE_EMULATOR_HOST=127.0.0.1:8349
node scripts/seed/seed.mjs                       # write everything
node scripts/seed/seed.mjs --set-mode meeting    # same, with flags.appMode = meeting (or yearRound, auto)
node scripts/seed/seed.mjs --dry-run             # list what it would write
```

Emulator data is lost when the emulators stop; seed again after each start. The app picks its emulator host in
`src/data/firebaseConfig.ts`: web uses `127.0.0.1`; Expo Go uses the dev server's host (`hostUri`), else `127.0.0.1`;
port 8349. Outside development it throws (no production config yet). The web build's cache is `localStorage`.

## 7. Results of the first run (2026-12-08)

| Check | Result |
|---|---|
| Node / npm / Java / pnpm / firebase | 22.23.5 / 11.21.3 / 21.0.13.1 / 12.28.0 / 15.30.2 |
| Emulator jars in agent's cache | pass |
| inotify watches | 129994, not raised |
| Emulators on 8349–8355, `0.0.0.0`, demo id | pass |
| Expo SDK for store Expo Go | 58 |
| Metro on `*:8348` advertising `100.83.0.115:8348`, iOS and Android bundles build | pass |
| Throwaway app in Expo Go on Tony's iPhone | reached Metro; blocked by Expo Go's iOS sign-in requirement; deferred |
| Jest + RN Testing Library | pass |
| Web build in headless Chromium (Playwright) | pass |
| Firebase SDK + rules tests against emulators | pass |
