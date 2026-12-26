# First 30 Minutes For Developers

Audience: new contributors and coding agents starting a session.
Purpose: get from a fresh checkout to a useful mental model of QUARREL without spelunking the whole repo.

## Prerequisites
- Node.js 22.12 or newer, with `npm`.
- Repo root as the working directory.

## 0-5 Minutes: Install And Prove The Baseline
```sh
npm install
npm test
npm run dev
```

Open the URL that `npm run dev` prints.

Expected result:
- Tests pass.
- The browser shows the `Redcode Arena` interface.

## 5-10 Minutes: Use The App Once
1. Two built-in warriors are already loaded, and `Mode` (under `Configuration`) is `Local`.
2. On the `Arena` tab, click `Compile + Play`.
3. Try `Pause`, `Step`, `Reset`, the `Speed` selector, and the `Frame` slider.
4. Click `Copy Share Link` and paste it into a scratch buffer to see that the link contains both warriors and the settings.

Expected result:
- The battle plays out in `Core Memory`.
- `Results` shows the winner and why the match ended.

## 10-15 Minutes: Find The Main Boundaries
Start with these files:
- `src/main.js`: the whole UI, including markup and event wiring.
- `src/modes/adapters/`: one adapter per mode, plus the feature flags in `index.js`.
- `src/ranked/`: hill and submission rules, shared by the referee and the page.
- `src/mars-vm/trace.js` and `src/mars-vm/vm.js`: deterministic match execution.
- `src/simulator/rulesets.js`: the ranked rules.

The important idea: mode adapters handle transport and storage; the simulator core stays deterministic and knows nothing about them. See [Mode Architecture](../architecture/dual-mode-architecture.md).

For simulator work:
- `src/simulator/instructionSets.js`: instruction sets, their opcodes and profiles.
- `src/redcode-parser/`: `preprocess.js` expands `FOR` blocks, `parser.js` reads lines, `assembler.js` resolves labels and constants.
- `src/mars-vm/opcodeHandlers.js`: what each opcode does.
- `tests/marsVmOpcodes.test.js` and `tests/instructionSets.test.js`: opcode and instruction-set behavior.
- `tests/pmarsConformance.test.js`: battles recorded from pMARS. If this fails, the simulator is wrong.
- `tests/goldenTraces.test.js`: catches any change in what the simulator does, intended or not.

## 15-20 Minutes: Understand Operations
Postal:
- Players submit warriors as GitHub issues; the browser only reads results.
- `.github/workflows/postal.yml` runs `scripts/postal/process-submissions.mjs`, which plays each one against the hill, pushes the results to the `ladder` branch and replies.
- `ladder/policy.json` holds the hill's limits.
- `tests/postalPipeline.test.js` runs the referee from issue to reply without touching GitHub.

Live is experimental, and nobody runs a server for it. To try it on your own machine, see the [Live alpha guide](../../user/live-alpha.md).

## 20-25 Minutes: Read The Docs Map
- [Developer docs](../index.md), including [system status](../product/system-status.md) and the [feature coverage matrix](../product/feature-coverage-matrix.md)
- [Player docs](../../user/index.md)
- [Admin docs](../../admin/index.md)
- [Spec compliance matrix](../architecture/spec-compliance-matrix.md) and [deferred items](../architecture/spec-compliance-deferred-items.md)

## 25-30 Minutes: Make A Safe First Change
Good first changes:
- Docs fixes.
- Tests for a small adapter, parser, or contract behavior.
- UI copy updates that keep labels synced with docs.

Before handing off:
1. Run `npm test` and `npm run build`.
2. If you touched docs, check the links you changed.
3. Check `git status --short` for files you didn't mean to change.
4. Open a pull request. `main` is protected, and needs `check (test)` and `check (build)` to pass.

## Common First-Hour Snags
- `Live (experimental)` in the mode selector is normal. Live is off by default.
- Use `npm test`, not `node --test`. It keeps test data out of the tracked `live-data/` folder.
- If a docs page uses a QU* acronym, look for the plain-language label nearby. Acronyms are flavor, not required knowledge.
