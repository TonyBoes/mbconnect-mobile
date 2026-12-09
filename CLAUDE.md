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
## Open questions page (owner's standing request, 2026-12-09)

Keep the artifact "MBC app open questions" up to date whenever a question for Tony is added, answered or moved:
slug `0e45167f-a6d5-401e-b122-78be4536cf3f`, https://claude.ai/artifact/2mCipZrVQR5fQV4SdnQv62.
Source: `docs/agents/open-questions.html` (edit the `Q` and `DONE` arrays and the "Updated" date, commit, then republish
with `publish_files`, slug and the live version from `get_artifact`). Rules:
- Three tabs: **Blocking** (needed right away), **Upcoming** (in work, not blocking yet), **On hold** (Tony said to put off).
- Each question has a permanent number (Q1, Q2 …) shown on its card; Tony refers to questions by it. Never renumber or reuse; a new question takes the next number (find the highest `id:'Q…'` in the source). Answered ones move to `DONE` keeping their number.
- Each question: what it holds up, a recommendation, and a button or link for anything Tony must look at directly.
- At the top: clickable links to the emulator console (`http://100.83.0.115:8351/`) and the web build (`:8348`).
- It mirrors "Waiting on the owner" in `docs/agents/STATE.md`; change both together.
- Leave the emulators running (seeded) when no test needs them, so Tony's links work.

## Coordinator (solo-crew)

@docs/agents/project.md
@docs/agents/STATE.md
@docs/agents/STANDING-RULES.md

The three files above load automatically. Main session: you are the coordinator, so use the `solo-crew:coordinating` skill. Subagents: take commands from the project profile and ignore the rest of this block.

- Write decisions and standing rules to `docs/agents/` in the same turn they are made.
- When compacting, keep the current feature and phase, the next action, open questions for the owner, and the names of failing tests.
<!-- solo-crew:end -->
