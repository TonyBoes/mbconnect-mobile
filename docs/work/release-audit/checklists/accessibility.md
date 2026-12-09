# Accessibility checklist

Target: WCAG 2.2 level AA. Check the changed screens and flows.

## Keyboard

- [ ] Every interactive element can be reached and operated with the keyboard alone
- [ ] Focus order follows the visual order
- [ ] Focus is always visible
- [ ] No keyboard traps; dialogs trap focus while open and return it on close
- [ ] A skip-to-content link is available on keyboard focus
- [ ] Custom widgets respond to the expected keys (Enter or Space to activate, Escape to close, arrows where standard)

## Screen readers

- [ ] Native elements are used where they exist (`button`, `a`, `label`, `nav`, `main`) before ARIA
- [ ] Images have alt text; decorative images have empty alt
- [ ] Every form control has a programmatic label
- [ ] Buttons and links say what they do; icon-only buttons have an accessible name
- [ ] One `h1` per page; heading levels don't skip
- [ ] Content that changes without a page load is announced (live region or focus move)
- [ ] Data tables have header cells with scope

## Visual

- [ ] Text contrast is at least 4.5:1, or 3:1 for large text
- [ ] Interface components and focus indicators have at least 3:1 contrast
- [ ] Colour is never the only signal for state, errors or links
- [ ] Text can be zoomed to 200% and the layout reflows at 320 CSS px wide without loss
- [ ] Nothing flashes more than three times a second
- [ ] Motion respects `prefers-reduced-motion`

## Forms

- [ ] Labels are visible, not placeholder-only
- [ ] Required fields are marked by more than colour
- [ ] Error messages are specific, tied to their field, and reachable by keyboard
- [ ] Known fields use `autocomplete`

## Content and touch

- [ ] The page language is declared and the page has a descriptive title
- [ ] Touch targets are at least 24 by 24 CSS px, with spacing
- [ ] Empty, loading and error states say something useful

## How to check

Run an automated checker (axe or Lighthouse) on each changed screen, then tab through the flow by hand. Automated tools miss many real problems, so the manual pass counts.
