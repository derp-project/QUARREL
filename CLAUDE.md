# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

QUARREL is a browser-based Redcode (Core War) arena built on a deterministic simulator: the same warriors, settings and seed must always give the same result. It is plain ES-module JavaScript with JSDoc types. Vite is the only dependency, and there is no linter or type checker.

## Commands

Run everything from the repo root; the live scripts resolve paths from the current directory.

```sh
npm install
npm run dev        # Vite dev server
npm run build      # static output in dist/

npm test           # Node 22+

# Single file / single test
npm test -- tests/marsVmOpcodes.test.js
npm test -- --test-name-pattern='94nop' tests/instructionProfiles.test.js

# Rewrite golden traces after an intended simulator change
UPDATE_GOLDEN=1 npm test -- tests/goldenTraces.test.js
```

`npm test` preloads `tests/setup.mjs`, which points `QUARREL_LIVE_DATA_DIR` at a temp directory. A direct `node --test` skips it, and the Live tests then write to the tracked `live-data/db.json`.

`npm run train -- <warrior.red>` plays a warrior against the live hill with the referee's code (`scripts/train/`, `docs/user/training.md`). It submits nothing.

`npm run live:init`, `live:server` and `live:worker` write to the tracked `live-data/` unless `QUARREL_LIVE_DATA_DIR` is set.

Environment variables, localStorage keys and policy limits are listed in `docs/dev/product/config-reference.md`.

## Architecture

### Simulator core

`src/mars-vm/trace.js` has the two entry points. Both parse (`src/redcode-parser/parser.js`), assemble (`assembler.js`) and run the stepper `createMatch` (`src/mars-vm/vm.js`):
- `startMatch` returns a match to advance with `step()`, holding only the current state. The app uses this: `src/mars-vm/player.js` for playback, `playPairing` in `src/ranked/hill.js` for the hill, and `src/live/recordMatch.js` for Live.
- `runMatch` records every frame. Memory grows with `coreSize * maxCycles`, so it is for tests and small matches only.

Keep this path free of I/O, wall-clock time and unseeded randomness.

- `src/simulator/` defines the rules: instruction sets (`cwg-84`, `icws-94`), profiles (such as `94nop`), modifiers, defaults and shared types. `src/mars-vm/` executes them.
- Opcode semantics live in the `OPCODE_HANDLERS` table in `opcodeHandlers.js`. Handlers modify the core and return an outcome (`nextPc`, `spawnTarget`, `died`, `writes`). They don't touch process queues: `applyProcessOutcome` in `scheduler.js` does that and enforces `processLimit`.
- The two instruction sets differ in semantics as well as opcodes (for example, `CMP` skips on inequality in `cwg-84` and on equality in `icws-94`), so handlers branch on the instruction set.
- pMARS is the reference for `icws-94` behavior. `tests/pmarsConformance.test.js` replays random battles recorded from pMARS 0.9.5; if it fails, the simulator is wrong, not the fixture. pMARS counts a cycle per pair of turns, while `maxCycles` here counts single turns.
- Cells and instructions in core are shared between addresses, turns and events, so handlers replace them (`withValues`) and never change one in place.
- Fields are stored as `0..coreSize-1`. Labels resolve to offsets from the instruction using them, except in `ORG`, `END` and `PIN`.
- `RANKED_RULESET` in `src/simulator/rulesets.js` is the only source of ranked match rules. It copies pMARS's `config/94nop.opt`, where `94nop` means "no p-space", not "no `NOP`". The hill, Live service and UI defaults all read it. `DEFAULT_SETTINGS` only fills in fields missing from old specs and share links, so changing it changes those matches.
- Bump `SIMULATOR_VERSION` in `src/simulator/types.js` when a change can alter an existing match's outcome or trace.
- Adding an instruction set, profile or start policy means updating `src/simulator/`, the hardcoded enums in `src/contracts/v1/validators.js`, and `getSettings()` in `src/main.js`.

### Modes

The UI talks to one of three adapters in `src/modes/adapters/`. They share an interface (`compileAndRunFromEditor` and `getReplay`, which return a `player`, plus `submitWarrior`, `requestMatch`, `getMatchStatus`, `getLeaderboard`) and report failures as `{ ok: false, errors: [...] }` rather than throwing.

- **Local** runs the simulator in the browser and is unranked.
- **Postal** is the primary ranked mode: a 20-warrior hill with GitHub as its backend (`docs/dev/architecture/adr/0002-postal-hill-and-issue-intake.md`). Players submit through an issue form. `postal.yml` runs `scripts/postal/process-submissions.mjs`, which handles every open submission: it commits the warrior and seed to the `ladder` branch, plays it against the hill in worker threads, pushes the results, then replies. The browser only reads that branch and re-runs battles to verify them; it never has a token.
  - `src/ranked/` holds the rules shared by the referee and the page. A submission's issue number identifies that version of a warrior, and battles are `<challenger>.<opponent>.<round>`.
  - Records on `ladder` are immutable and standings are derived from them. A run can die at any point and the next must finish the job, so push before replying, and don't generate anything after admission that isn't derived from committed data.
  - Issue text is untrusted. Identity comes only from the issue's `user`, and issue fields must never appear in a workflow `run` step.
- **Live** is an alpha: `src/live/server.js` (HTTP API) and `scripts/live/worker.mjs` both use `src/live/service.js` over a JSON-file datastore. It is off in `MODE_FLAGS` and enabled per browser with localStorage `quarrel.live.alpha=1`.

Ranked results come only from the Postal workflow or the Live service, never from the client. Live payloads are checked by `src/contracts/v1/validators.js` and documented in `docs/dev/architecture/contracts-v1.md`.

A Live replay is a recipe, not a recording: the spec, both warrior sources and a transcript hash. `openReplay` in `src/replay/replay.js` re-runs the match and refuses it if the hash or published result differs, so changing `transcribeMatch` invalidates every published replay. `src/simulator/limits.js` caps match settings, including replays from older rulesets.

### UI

`src/main.js` holds the whole vanilla-JS UI: markup, state, playback, the core grid and mode controls. `src/quarrel-ui/` holds the separately tested parts (warrior library, share links, saved UI state).

### Golden traces

`tests/goldenTraces.test.js` compares a SHA-256 of the full trace with `tests/fixtures/golden-traces/*.json`. Any change to VM behavior or to the frame/event shape in `src/mars-vm/recording.js` breaks it. Unlike the pMARS fixture, these only record what the simulator did, not what is correct.

## Project conventions

From `CONTRIBUTING.md`:
- Prefer lookup tables, handler registries or small strategy modules to large `switch` or `if/else` dispatchers. Core loops coordinate state; opcode- or protocol-specific behavior goes in named handlers.
- Discuss any new framework or library with the user before writing code that uses it.

Don't add third-party text, warriors or images without a license that allows it; link from `docs/reference/index.md` instead, and record anything included in `THIRD-PARTY-NOTICES.md`. Warriors for tests go in `tests/fixtures/warriors/` and are our own.

From `docs/dev/docs-program/maintenance-sop.md`: when user-visible behavior, config keys, workflows, scripts or security assumptions change, update `docs/dev/product/feature-coverage-matrix.md`, the affected pages under `docs/`, and `docs/dev/docs-program/changelog.md` in the same change.

### Epic and sprint work

Planned work is tracked in `docs/dev/epic-<name>.md`, with checklists in `docs/dev/sprint<n>-<name>.md`. When asked to work on an epic:
1. If it has no sprint files in `docs/dev/` or the archive, create them from the epic's sprint breakdown.
2. Work through the first open sprint, marking finished tasks `[X]`.
3. Move the completed sprint file to `docs/dev/archive/epics/sprints/<epic>/`, sanity-check the changes, and put any discrepancies or handoff notes near the top of the next sprint file.
4. After the last sprint, move the epic to `docs/dev/archive/epics/`, resolve the remaining findings, and return to the user to plan the next epic.

`docs/dev/epic-icws94-ext.md` (p-space and other pMARS extensions) relies on `docs/reference/pmars/`, which is gitignored and may be missing from a fresh clone.
