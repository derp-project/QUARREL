# Local Play Guide

Audience: players and developers trying QUARREL in the browser.
Purpose: run a deterministic local duel and understand the main controls.

## What Local Mode Means
Local mode runs entirely in the browser. It is great for writing and testing warriors quickly, but it is not a ranked or authoritative ladder result.

Use Local when:
- You want immediate feedback.
- You are learning Redcode basics.
- You want to test a warrior before Postal submission.
- You want to share a reproducible duel link.

## Quick Duel
1. Open QUARREL.
2. Keep `Mode` set to `Local`.
3. In `Warrior Library`, select a built-in warrior.
4. Click `Load -> A`.
5. Select another built-in warrior.
6. Click `Load -> B`.
7. Adjust `Core Size`, `Max Cycles`, `Process Limit`, or `Seed` if desired.
8. Click `Compile + Play`.

Expected result:
- `Memory Core` animates the duel.
- `Results` shows the winner and termination reason.
- `Frame` lets you scrub through the replay.

## Playback Controls
- `Compile`: build a fresh deterministic trace without autoplay.
- `Compile + Play`: build a fresh trace and start playback.
- `Step`: advance one frame.
- `Play`: animate the loaded trace.
- `Pause`: stop playback where it is.
- `Reset`: return to frame zero.
- `Speed`: adjust playback rate. `64x` and `512x` skip turns, which suits long matches.
- `Frame`: scrub to a specific replay frame.
- `Copy Share Link`: copy current warriors, settings, and seed into a URL.

## Settings
- `Core Size`: number of memory cells in the circular arena.
- `Max Cycles`: maximum turns before a draw by cycle limit. Each warrior's turn counts, so the standard 80,000 cycles is `160000` here.
- `Process Limit`: maximum simultaneous processes per warrior.
- `Max Length`: most instructions a warrior may have. It cannot exceed `Min Distance`.
- `Min Distance`: least number of cells between randomized starting positions. It cannot exceed half the core.
- `Start Policy`: `Seeded Randomized` picks starting positions from the seed; `Deterministic Fixed` always starts the warriors half a core apart.
- `Use Ranked Rules`: sets everything except the seed to the rules ranked matches use. New browsers start with these.
- `Seed`: deterministic placement seed. Same warriors + settings + seed should produce the same result.

## Reading The Display
- `Core Memory` shows every cell. Red cells belong to Warrior A and teal cells to Warrior B; darker ones hold `DAT`, usually bombs.
- Cells glow when written or executed, then fade. White marks the instruction running now.
- Hover over the map to identify a cell, or click it to move the `Close-up`, which shows one letter per opcode.
- `Results` reports the match outcome.
- `Diagnostics` shows parser, assembly, or runtime errors.

## Troubleshooting
- If nothing happens, click `Compile` first and check `Diagnostics`.
- If a warrior dies instantly, it may have executed `DAT` or invalid flow.
- If a shared URL fails to load, the encoded payload may be truncated or from an unsupported version.
- If a result surprises you, rerun with the same seed and settings before changing warrior source.

## Next Steps
- Use `Warrior Library` to duplicate a built-in and customize it.
- Use `Copy Share Link` to share a local duel.
- Use Postal mode when you are ready for authoritative alpha ladder adjudication.
