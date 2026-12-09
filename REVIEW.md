# Review rules

<!-- solo-crew review rules -->

Rules for reviewers only. Coding conventions belong in `CLAUDE.md`.

## Always a finding

- A test deleted, skipped, loosened or given a wider tolerance, unless the ticket explains why
- A new suppression comment, a threshold or budget moved down, a check removed, or an empty catch
- A stub or TODO standing where the implementation should be
- Behaviour nobody asked for
- A change to a stored Firestore shape or a security rule (owned by mbconnect-dashboard; must be a question to the owner)
- A visible departure from mbc-app's current look that the owner hasn't approved as an improvement
- A dependency outside the approved stack (Expo SDK 58, TypeScript, Expo Router, pnpm, what their setup installs, and the approved `firebase` JS SDK) without the owner's approval
- A colour, spacing, font size or radius written outside the design tokens
- A non-`demo-` Firebase project id, or an Expo account, EAS or build credential

## Look for

- A new condition that no test would catch if it were inverted
- Unhandled empty, null and boundary cases; error paths; state that can go inconsistent
- A new dependency without a reason the existing stack can't meet, or an upgrade of several packages at once
- Abstractions, parameters or hooks the change doesn't need
- Changes to input handling, auth, permissions, secrets or personal data: flag them for a release audit even when they look right

## Skip

- Anything the linter, formatter or type checker already enforces
