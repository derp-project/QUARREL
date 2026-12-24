# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

QUARREL is a browser-based Redcode (Core War) arena built on a deterministic simulator: the same warriors, settings and seed must always give the same result. It is plain ES-module JavaScript with JSDoc types. Vite is the only dependency, and there is no linter or type checker.

## Commands

Run everything from the repo root; the postal and live scripts resolve paths from the current directory.

```sh
npm install
npm run dev        # Vite dev server
npm run build      # static output in dist/

npm test           # needs a Node version that supports --test-global-setup

# Equivalent on Node 22, which rejects that flag
QUARREL_LIVE_DATA_DIR="$(mktemp -d)" node --test

# Single file / single test
node --test tests/marsVmOpcodes.test.js
node --test --test-name-pattern='94nop' tests/instructionProfiles.test.js
```

`tests/global.setup.mjs` points `QUARREL_LIVE_DATA_DIR` at a temp directory. A direct `node --test` skips it, so set the variable yourself when running `tests/liveService.test.js` or the full suite; otherwise the tests write to the tracked `live-data/db.json`.

These scripts change tracked files:
- `npm run postal:schedule-matches`, `postal:run-matches` and `postal:snapshot-season` write to `ladder/`, `results/` and `replays/`. `postal:validate-warriors` only checks.
- `npm run live:init`, `live:server` and `live:worker` use `live-data/` unless `QUARREL_LIVE_DATA_DIR` is set.

Environment variables, localStorage keys and policy limits are listed in `docs/dev/product/config-reference.md`.

## Architecture

### Simulator core

`runMatch` in `src/mars-vm/trace.js` is the single entry point: parse (`src/redcode-parser/parser.js`), assemble (`assembler.js`), then `executeMatch` (`src/mars-vm/vm.js`). The Local adapter, the Postal runner, the Live service and the tests all call it. Keep this path free of I/O, wall-clock time and unseeded randomness.

- `src/simulator/` defines the rules: instruction sets (`cwg-84`, `icws-94`), profiles (such as `94nop`), modifiers, defaults and shared types. `src/mars-vm/` executes them.
- Opcode semantics live in the `OPCODE_HANDLERS` table in `opcodeHandlers.js`. Handlers modify the core and return an outcome (`nextPc`, `spawnTarget`, `died`, `writes`). They don't touch process queues: `applyProcessOutcome` in `scheduler.js` does that and enforces `processLimit`.
- The two instruction sets differ in semantics as well as opcodes (for example, `CMP` skips on inequality in `cwg-84` and on equality in `icws-94`), so handlers branch on the instruction set.
- Adding an instruction set, profile or start policy means updating `src/simulator/`, the hardcoded enums in `src/contracts/v1/validators.js`, and `getSettings()` in `src/main.js`.

### Modes

The UI talks to one of three adapters in `src/modes/adapters/`. They share an interface (`compileAndRunFromEditor`, `submitWarrior`, `requestMatch`, `getMatchStatus`, `getReplay`, `getLeaderboard`) and report failures as `{ ok: false, errors: [...] }` rather than throwing.

- **Local** runs the simulator in the browser and is unranked.
- **Postal** is the primary ranked mode, with GitHub as its backend. The browser commits warriors and appends to `ladder/match-queue.json` through the GitHub Contents API, then dispatches `postal-run-matches.yml`. That workflow runs `scripts/postal/*` and commits the results, replays and ladder, which the adapter reads back.
- **Live** is an alpha: `src/live/server.js` (HTTP API) and `scripts/live/worker.mjs` both use `src/live/service.js` over a JSON-file datastore. It is off in `MODE_FLAGS` and enabled per browser with localStorage `quarrel.live.alpha=1`.

Ranked results come only from the Postal workflow or the Live service, never from the client. Payloads crossing these boundaries are checked by `src/contracts/v1/validators.js` and documented in `docs/dev/architecture/contracts-v1.md`. Postal and Live also share replay hashing: `src/live/service.js` imports `scripts/postal/lib/replay-integrity.mjs`.

The VM labels traces `quarrel-trace-v2`, but replay refs from Postal and Live are labelled `quarrel-trace-v1`, the only value `validateReplayRef` accepts. A change to the trace format needs both sides considered.

### UI

`src/main.js` holds the whole vanilla-JS UI: markup, state, playback, the core grid and mode controls. `src/quarrel-ui/` holds the separately tested parts (warrior library, share links, saved UI state).

### Golden traces

`tests/goldenTraces.test.js` compares a SHA-256 of the full trace with `tests/fixtures/golden-traces/*.json`. Any change to VM behavior or to the frame/event shape in `src/mars-vm/recording.js` breaks it. There is no regeneration script; update the fixtures only when the trace change is intended.

## Project conventions

From `DEVELOPER-README.md`:
- Prefer lookup tables, handler registries or small strategy modules to large `switch` or `if/else` dispatchers. Core loops coordinate state; opcode- or protocol-specific behavior goes in named handlers.
- Discuss any new framework or library with the user before writing code that uses it.

From `docs/dev/docs-program/maintenance-sop.md`: when user-visible behavior, config keys, workflows, scripts or security assumptions change, update `docs/dev/product/feature-coverage-matrix.md`, the affected pages under `docs/`, and `docs/dev/docs-program/changelog.md` in the same change.

### Epic and sprint work

Planned work is tracked in `docs/dev/epic-<name>.md`, with checklists in `docs/dev/sprint<n>-<name>.md`. When asked to work on an epic:
1. If it has no sprint files in `docs/dev/` or the archive, create them from the epic's sprint breakdown.
2. Work through the first open sprint, marking finished tasks `[X]`.
3. Move the completed sprint file to `docs/dev/archive/epics/sprints/<epic>/`, sanity-check the changes, and put any discrepancies or handoff notes near the top of the next sprint file.
4. After the last sprint, move the epic to `docs/dev/archive/epics/`, resolve the remaining findings, and return to the user to plan the next epic.

`docs/dev/epic-icws94-ext.md` (p-space and other pMARS extensions) relies on `docs/reference/pmars/`, which is gitignored and may be missing from a fresh clone.
