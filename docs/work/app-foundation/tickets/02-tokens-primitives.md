# 02: Design tokens and shared primitives
Status: in-progress
Blocked by: 01
Spec: ../spec.md
## What to build
The round-2 tokens (colours light/dark, spacing, type scale, radii, touch target, scrim, drawer width) and the primitives (Text, Icon, Card, ListRow, Chip, Banner, Tile/Grid, Screen, Photo, tab bar styling) exist in the app, with the round-2 text-size rules: tab bar labels fixed, header titles and segment tabs capped at 1.5x, icons beside text scale, titles unclamped above 1.3x, stacked rows above 1.3x. Port from branch `prototype/design-options` (read it with `git show`), test-first.
## Acceptance criteria
- [ ] A test fails if any source file outside the theme uses a raw hex colour or a numeric font size, margin, padding or radius not taken from the theme
- [ ] Tests show Text respects a cap (max multiplier) and Chip/Banner render their icon at a size that follows font scale
- [ ] Status chips meet 4.5:1 (the contrast script or a test over the token pairs passes)
- [ ] A screenshot page (dev-only route) shows each primitive in light and dark
## Test seam
Jest tests on primitives and the raw-value check; web screenshot of the dev page.
## Notes
