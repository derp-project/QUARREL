# First 30 Minutes For Developers

Audience: new contributors and future Codex sessions.
Purpose: get from a fresh checkout to a useful mental model of QUARREL without spelunking the whole repo.

## Prerequisites
- Node.js compatible with the current Vite/test setup.
- `npm` available on the command line.
- Repo root as the working directory.

## 0-5 Minutes: Install And Prove The Baseline
1. Install dependencies:
   ```sh
   npm install
   ```
2. Run tests:
   ```sh
   npm test
   ```
3. Start the local app:
   ```sh
   npm run dev
   ```
4. Open the Vite URL printed by the dev server.

Expected result:
- Tests pass.
- The browser shows `QUARREL MVP` and the `Redcode Arena` interface.

## 5-10 Minutes: Use The App Once
1. Keep mode set to `Local`.
2. Use the built-in warriors loaded into `Warrior A` and `Warrior B`.
3. Click `Compile + Play`.
4. Try `Pause`, `Step`, `Reset`, the `Speed` selector, and the `Frame` slider.
5. Click `Copy Share Link` and paste it into a scratch buffer to see that warrior source/settings are encoded into the URL.

Expected result:
- A deterministic trace appears in `Memory Core`.
- `Results` shows winner and termination reason.

## 10-15 Minutes: Find The Main Boundaries
Start with these files:
- `src/main.js`: UI composition and event wiring.
- `src/modes/adapters/index.js`: available modes and feature flags.
- `src/modes/adapters/localAdapter.js`: browser-local deterministic execution.
- `src/modes/adapters/postalAdapter.js`: GitHub-backed Postal integration.
- `src/modes/adapters/liveAdapter.js`: Live alpha client adapter.
- `src/mars-vm/trace.js` and `src/mars-vm/vm.js`: deterministic match execution.
- `src/contracts/v1/validators.js`: payload validation and contract guardrails.

The important idea: mode adapters orchestrate transport and storage; the simulator core stays deterministic and transport-agnostic.

Opcode/ruleset path (high-signal for simulator work):
- `src/simulator/instructionSets.js`: supported instruction-set IDs and opcode membership.
- `src/redcode-parser/parser.js`: line parsing, opcode/directive recognition, addressing-mode token handling.
- `src/redcode-parser/assembler.js`: label/constant resolution and instruction object assembly.
- `src/mars-vm/opcodeHandlers.js`: runtime opcode semantics.
- `tests/instructionSets.test.js` and `tests/marsVmOpcodes.test.js`: instruction-set and opcode behavior coverage.
- `tests/specComplianceBuckets.test.js`: tagged coverage by ruleset and feature category.
- `tests/goldenTraces.test.js`: strategy-archetype golden baselines.
- `tests/parity.test.js`: Local/Postal/Live contract parity checks under both instruction sets.

## 15-20 Minutes: Understand Operations
Postal mode:
- Browser writes warrior files and queue entries through GitHub Contents API.
- `.github/workflows/postal-run-matches.yml` schedules, runs, snapshots, uploads, and commits authoritative results.
- `ladder/policy.json` controls throughput and abuse limits.

Live alpha:
- `npm run live:init` initializes `live-data/`.
- `npm run live:server` starts the API.
- `npm run live:worker` processes queued jobs.
- Live is disabled by default in the mode selector until `quarrel.live.alpha` is set to `1` through the UI's `Live Alpha Enabled` control or browser localStorage.

## 20-25 Minutes: Read The Docs Map
- Product overview: `README.md`
- Player docs: `docs/user/index.md`
- Admin/operator docs: `docs/admin/index.md`
- Developer docs: `docs/dev/index.md`
- Architecture docs: `docs/dev/architecture/index.md`
- Conformance matrix: `docs/dev/architecture/spec-compliance-matrix.md`
- Deferred items: `docs/dev/architecture/spec-compliance-deferred-items.md`
- Documentation process archive: `docs/dev/archive/`
- Gap register: `docs/dev/docs-program/quality/gap-register.md`
- Feature inventory: `docs/dev/product/feature-coverage-matrix.md`

## 25-30 Minutes: Make A Safe First Change
Good first-change categories:
- Docs fixes with link-check verification.
- Tests for a small adapter, parser, or contract behavior.
- UI copy updates that keep labels synced with docs.

Before handing off:
1. Run `npm test`.
2. If you touched docs, run a local Markdown link check or manually inspect changed links.
3. Check `git status --short`.
4. If a test must target a specific datastore path, set `QUARREL_LIVE_DATA_DIR` explicitly before running it.

## Common First-Hour Snags
- If Postal returns `Postal mode not configured`, save token/repo settings in `Postal Controls` first.
- If Live appears as `Live (coming soon)`, enable `Live Alpha Enabled` and save Live config, then refresh if needed.
- Tests default to a temporary live-data directory via `tests/global.setup.mjs`, so committed `live-data/` files should remain unchanged.
- If a docs page uses a QU* acronym, look for the plain-language label nearby. Acronyms are flavor, not required protocol knowledge.
