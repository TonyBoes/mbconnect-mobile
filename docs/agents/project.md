# Project profile
Kind: mobile app (Expo Go on device; web build for agent testing).
Stack: React Native, Expo SDK 58, TypeScript, Expo Router, pnpm; Firebase JS SDK; @react-navigation/drawer; own design tokens; Firebase emulators
Work folder: docs/work/
## Commands
- Build: none yet (web export: `pnpm expo export --platform web`; native builds are a stop gate)
- Targeted test: `pnpm test <path or -t "name">` (Jest + jest-expo + React Native Testing Library)
- Full verify: `pnpm typecheck && pnpm lint && pnpm test`, plus the emulator suites when a change touches data or Firebase: `FIRESTORE_EMULATOR_HOST=127.0.0.1:8349 FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:8350 pnpm jest src/__tests__/*emulator*` (emulators already running; plain `pnpm test` skips them)
- Lint / typecheck: `pnpm lint` (expo lint); `pnpm typecheck` (tsc --noEmit)
- Run locally: `pnpm expo start --go --lan --port 8348`; web `BROWSER=none pnpm expo start --web --port 8348`; emulators per `dev-notes/sandbox-setup.md` §6
- Web screenshots (390x844, light and dark, to gitignored `screenshots/`): with the web build up, `pnpm screenshot [url] [name]`

## Roles
| Role | Agent | Model |
|---|---|---|
| implementer | solo-crew:implementer | sonnet |
| verifier | solo-crew:verifier | haiku |
| reviewer | solo-crew:reviewer | sonnet |
| auditor | solo-crew:auditor | sonnet |
| scout | Explore (built in) | default |

Escalation: run the implementer on opus when a ticket has failed twice or a bug resists diagnosis.

## Limits
- Parallel implementers: 1. Heavy jobs (Metro, emulators, Jest, browser runs): one at a time; kill Metro afterwards
- Attempts per ticket before escalating: 2. Merge to main: ask

## Stop gates (always the owner's decision)
- Deploying, publishing, pushing; native builds, store releases; Expo account, EAS or build credentials
- Deleting or migrating real data; anything that costs money or adds a paid service
- Changing auth, permissions or who can see what; any stored Firestore shape or security rule (owned by mbconnect-dashboard)
- Rewriting git history; a dependency outside the approved stack; choosing hosting/backend or a non-`demo-` Firebase project
- A blocked network host: stop and report it, never work around it

## Release checks and standards
- Checklists: security, accessibility, performance, launch. Project-specific: on-device check in Expo Go (deferred, setup doc §4)
- Standards: none documented yet. Review-only rules are in `REVIEW.md`.

## Conflicts to resolve
- Built-in code review reads `REVIEW.md` from `origin`'s default branch, but this sandbox never pushes: it applies once Tony pushes.
