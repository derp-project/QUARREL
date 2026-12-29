# Contributing To QUARREL

Bug reports, ideas and pull requests are welcome. To send a *warrior*, you don't need any of this: [submit it to the hill](./docs/user/postal-playtest.md).

## Report A Problem
[Fill in the problem form](https://github.com/derp-project/QUARREL/issues/new?template=bug.yml). A share link or a battle ID helps most, because it lets us replay exactly what you saw.

## Make A Change
```sh
npm install
npm run dev     # open the URL it prints
npm test        # Node 22 or newer
npm run build
```

1. Read [First 30 Minutes](./docs/dev/onboarding/first-30-minutes.md) for a tour of the code.
2. For anything large, open an issue first so we can agree on the approach.
3. Open a pull request against `main`. It needs passing tests and a passing build, and merging it deploys the site.

If you change something players or hill owners can see, update its page under `docs/` in the same pull request. The [maintenance guide](./docs/dev/docs-program/maintenance-sop.md) says which.

## What We Look For
- **Same inputs, same battle.** The simulator must always give the same result for the same warriors, settings and seed, because every published battle is re-run from them. See [Changing The Simulator](./docs/dev/architecture/changing-the-simulator.md).
- **Speed, with the same results.** A faster simulator helps everyone who [trains warriors](./docs/user/training.md) with it, and `npm run train` reports battles per second.
- **Small, separate pieces.** Prefer lookup tables, handler registries and small strategy modules to long `switch` or `if/else` chains. Core loops coordinate; behavior specific to an opcode, command or protocol lives in a named handler.
- **Few dependencies.** Vite is the only one. Please discuss a new library before writing code that needs it.
- **Tests** for behavior you add or fix.
- **Nothing we can't license.** QUARREL is MIT. Don't copy code from pMARS, which is GPL, or add warriors, text or images without a license that allows it. Running pMARS to compare results is fine.

## Using A Coding Agent
AI-assisted changes are welcome, on the same terms as any others: you've read them, you've run them, and you can explain them. [`CLAUDE.md`](./CLAUDE.md) has the project's instructions for agents.
