# Local Play Guide

Audience: players and developers.
Purpose: run a battle in your browser and understand the controls.

Local mode runs entirely in your browser. It is the place to learn Redcode and test warriors before you [submit one to the hill](./postal-playtest.md). Nothing you do here is ranked.

QUARREL has four tabs: `The Hill`, which shows the ranked standings and is where you submit warriors; `Arena`, where you watch battles; `Workshop`, where you choose warriors and rules; and `How It Works`, a short introduction.

## Quick Duel
1. [Open QUARREL](https://derp-project.github.io/QUARREL/). Two sample warriors, Imp and Stone, are already loaded.
2. On the `Arena` tab, click `Compile + Play`.

`Core Memory` animates the battle, and `Results` shows who won and why. Battles you start in the `Arena` are practice, and it says so; only [the hill](./postal-playtest.md) is ranked.

To choose the warriors yourself:
1. Open the `Workshop` tab.
2. In `Warrior Library`, select a warrior and click `Load -> A`. Select another and click `Load -> B`. You can also edit the source of either one.
3. Go back to `Arena` and click `Compile + Play`.

The editors reset when you reload the page, so [save warriors you want to keep](./warrior-library-sharing.md).

## Playback Controls
- `Compile`: load the battle without playing it.
- `Compile + Play`: load the battle and play it from the start.
- `Step`: advance one turn.
- `Play`: continue playing. If you changed a warrior or setting, it compiles first.
- `Pause`: stop where it is.
- `Reset`: return to the start.
- `Speed`: starts at `64x`. From `8x` up, playback skips turns, which suits long battles.
- `Frame`: drag to any turn. Frames count from 0, so a battle of 100 cycles ends on frame 99.
- `Copy Share Link`: copy a link to this battle. See [Share Links](./warrior-library-sharing.md#share-links).

## Settings
These are on the `Workshop` tab. New browsers start with the ranked rules.

- `Core Size`: number of memory cells in the circular arena.
- `Max Cycles`: maximum turns before a draw. Each warrior's turn counts, so the standard 80,000 cycles is `160000` here.
- `Process Limit`: maximum simultaneous processes per warrior.
- `Max Length`: most instructions a warrior may have. It cannot exceed `Min Distance`.
- `Min Distance`: least number of cells between randomized starting positions. It cannot exceed half the core.
- `Seed`: picks the starting positions. The same warriors, settings and seed always give the same battle. `-1` picks a new seed each time you compile; `Results` shows which.
- `Start Policy`: `Seeded Randomized` uses the seed; `Deterministic Fixed` ignores it and starts the warriors half a core apart.
- `Instruction Set`: `ICWS '94` is the modern language and the ranked one. `CWG 1984` is the original.
- `Use Ranked Rules`: sets everything except `Seed` to the ranked rules. To play a ranked battle, use `The Hill`.

## Reading The Display
- `Core Memory` shows every cell. Red cells belong to Warrior A and teal cells to Warrior B; darker ones hold `DAT`, usually bombs.
- Cells glow when written or executed, then fade. White marks the instruction running now.
- When a warrior is eliminated its cells go dark, and the line under the close-up says who won, in the winner's color.
- Hover over the map to identify a cell, or click it to move the `Close-up`, which shows one letter per opcode.
- The `Warrior A` and `Warrior B` panels list each warrior's latest instructions.
- `System Feed` shows messages and errors.

## Troubleshooting
- If a battle won't load, read `System Feed`. It lists errors in your warriors' source.
- If a warrior dies at once, it probably ran a `DAT`. Dividing by zero also kills a process.
- If a shared link loads the sample warriors instead, it was probably cut short. Ask for it again.
