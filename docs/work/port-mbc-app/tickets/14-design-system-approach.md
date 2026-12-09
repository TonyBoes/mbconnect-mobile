# 14: Design system approach
Type: decision
Status: done
Blocked by: none
Spec: ../map.md
## What to build
How the one unified design system is built. The system covers:
- design tokens: colour light and dark, a spacing scale, a type scale, radii
- a small set of shared components every screen uses
- how the rules are kept, so screens can't drift
The owner is open to a framework but wants a short dependency list and simple maintenance.
## Acceptance criteria
- [ ] Owner's choice recorded in Notes and `docs/agents/DECISIONS.md`, with any new dependency explicitly approved
- [ ] How consistency is enforced (types, review rule, test) recorded
## Test seam
Owner's recorded answer.
## Notes
- 2026-12-08 decided (owner, taking the coordinator's recommendation): **own tokens and primitives, no library**.
  - A typed theme: colours light and dark, a spacing scale, a type scale, radii.
  - A small set of shared components; every screen uses them.
  - Consistency enforced by a review rule plus an automated test that fails when a raw colour or size appears outside the theme.
  - No new dependency.
Options checked 2026-12-08 (`npm view` for versions and dependency lists):
- **Own tokens and primitives, no library.** Zero dependencies: React Native's `StyleSheet` and `useColorScheme`. A typed theme plus a few primitives (Screen, Text with named variants, Button, Card, Chip, ListRow). Consistency is enforced by a review rule and a check that no raw colour or size appears outside the theme.
- **`@shopify/restyle` 2.4.5.** One package, no dependencies of its own (peers: react, react-native). Typed theme where spacing, colour and text props accept only theme keys, so the type checker enforces the scale.
- **`react-native-paper` 5.15.5.** Three dependencies plus `react-native-safe-area-context`. A full Material Design 3 component set; Material look on iOS too, which pulls away from today's look.
- **`nativewind` 4.2.7.** Tailwind classes; brings `react-native-css-interop` and `tailwindcss`, plus Babel and Metro configuration.
- **`tamagui` 3.3.3.** About 70 `@tamagui/*` packages and a compiler. Too heavy.
- **`react-native-unistyles` 3.9.1.** Peers include `react-native-nitro-modules`, `react-native-reanimated` and `react-native-edge-to-edge` (native code). Too heavy.
