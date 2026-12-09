# mbconnect-mobile

React Native + Expo port of mbc-app (MBC annual meeting app; Angular + Ionic + Firebase).

## Rules

- Commit as you go. Never push: Tony fetches commits from the sandbox.

## References (read-only)

- `/var/home/tony/sbx-refs/mbc-app-935e971`: snapshot of mbc-app, for behaviour, data shapes, rules and the current look
  (the new app should look close to it, with suggested improvements).
  Start with its `SNAPSHOT-SOURCE.txt` and `CLAUDE.md`.
- `/var/home/tony/plugins/solo-crew`: the solo-crew plugin (installed).

## Setup

Toolchain, ports, network and checks: `dev-notes/sandbox-setup.md`.

<!-- solo-crew:start -->
## Coordinator (solo-crew)

@docs/agents/project.md
@docs/agents/STATE.md
@docs/agents/STANDING-RULES.md

The three files above load automatically. Main session: you are the coordinator, so use the `solo-crew:coordinating` skill. Subagents: take commands from the project profile and ignore the rest of this block.

- Write decisions and standing rules to `docs/agents/` in the same turn they are made.
- When compacting, keep the current feature and phase, the next action, open questions for the owner, and the names of failing tests.
<!-- solo-crew:end -->
