# 01: Scaffold the app and its checks
Status: in-progress
Blocked by: none
Spec: ../spec.md
## What to build
An Expo Router app (TypeScript, pnpm, SDK 58) at the repo root with three tabs, Alerts, Home and Menu, each showing a placeholder. The web build runs on port 8348 and Expo Go can load it over LAN. Targeted test, full test run, typecheck and lint each have one command.
## Acceptance criteria
- [ ] `pnpm test` runs Jest (jest-expo preset) with React Native Testing Library and passes one test that renders the tab layout and finds the three tab labels
- [ ] `pnpm typecheck` and `pnpm lint` pass with no errors
- [ ] `BROWSER=none pnpm expo start --web --port 8348` serves the app; a Playwright screenshot at 390x844 shows the three tabs
- [ ] The project profile's Commands section lists build/test/verify/lint commands that work
- [ ] Only Expo's own template packages plus jest-expo, @testing-library/react-native and playwright-core (dev) are added; the lockfile is committed
## Test seam
Jest render test of the tab layout; web screenshot.
## Notes
