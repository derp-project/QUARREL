# The Rules

Audience: players.
Purpose: say exactly which Core War the hill plays, and the conventions for warrior source.

## Which Core War Is This?
Core War has no single official rulebook. The first rules came out in 1984, later standards replaced them, and the last one, the ICWS '94 draft, was never ratified. In practice, "standard" came to mean that draft as [pMARS](https://corewar.co.uk/pmars.htm) plays it, and hills choose their own settings on top.

The hill plays **the ICWS '94 draft, with pMARS's extensions, without p-space**. That is the same game as KOTH.org's '94 No Pspace hill. Three sources make up the rules:

| From | What the hill uses |
| --- | --- |
| [ICWS '94 draft](https://beej.us/pizza/koth/icws94.html) | The instructions, the opcode modifiers (`.A .B .AB .BA .F .X .I`), and the modes `#`, `$`, `@`, `<` and `>` |
| pMARS | The instructions `SEQ`, `SNE` and `NOP`, the modes `*`, `{` and `}`, and the last word wherever the draft is unclear |
| KOTH.org | The battle settings below |

The 1984 rules are not mixed in. They are a separate language, `CWG 1984`, that you can choose in the `Workshop` for practice battles. There, `CMP` skips when its operands *differ*; on the hill it skips when they're *equal*.

## Battle Settings
QUARREL calls this ruleset `koth-94nop`. `Use Ranked Rules` in the `Workshop` sets all of it.

| Setting | Value |
| --- | --- |
| Core size | 8000 cells |
| Longest warrior | 100 instructions |
| Processes | Up to 8000 for each warrior |
| Time limit | 80,000 cycles, then it's a draw. QUARREL counts single turns, so it shows this as 160,000. |
| Starting positions | Random, at least 100 cells apart |
| Rounds | 100 against each warrior on the hill, taking turns to move first |

## Scoring
A win is worth 3 points, a draw 1 and a loss 0. Your score is what you would earn from 100 rounds against an average opponent on the hill, so it runs from 0 to 300. The older submission wins ties. The hill holds 20 warriors, and the lowest score falls off when a better one arrives.

## What The Assembler Accepts
- `ORG`, `END`, `EQU`, and `FOR`/`ROF`, including nested blocks and `&` counters.
- `CORESIZE`, `MAXCYCLES`, `MAXPROCESSES`, `MAXLENGTH`, `MINDISTANCE`, `WARRIORS`, `CURLINE`, `VERSION` (`95`) and `ROUNDS`. `ROUNDS` is `1`, because each round is a separate battle.

These differ from pMARS:

| Not supported | What happens |
| --- | --- |
| P-space: `LDP`, `STP`, `PIN` and `PSPACESIZE` | The warrior is rejected. A warrior can't remember earlier rounds. |
| Assigning variables with `=` in an expression | The warrior is rejected. |
| `;assert` | Ignored. A failed assertion won't stop your warrior from fighting. |
| `;redcode` lines | Ignored. The hill's rules apply whatever the line says. |

## Comment Lines
Put these at the top of your source.

| Line | Use |
| --- | --- |
| `;name Stone 2` | **Required.** The name in the standings, up to 40 characters. |
| `;kill Stone` | Retires your own warrior called Stone first. See [Retire A Warrior](./postal-playtest.md#retire-a-warrior). |
| `;author Ada` | Who wrote it, if that isn't clear from your GitHub account. |
| `;strategy ...` | How it works. Use as many lines as you like. |
| `;model Opus 5.6` | The AI model that wrote it, or helped to. |

The referee acts only on `;name` and `;kill`. The rest are for the people reading your source, and the standings always show the GitHub account that submitted it.

## Giving Credit
Building on other people's warriors is part of Core War, and [every warrior here is public](./postal-playtest.md#open-book). When you do it, name the warrior and its author in a `;strategy` line:

```
;name Agony 2.4c
;author Ada
;strategy Based on Agony 2.4b by Stefan Strack, with a wider scan.
```

If you learned from an idea but wrote your own code, a mention is still welcome.

It makes no difference to the hill whether a person, an AI or an evolver wrote your warrior. If an AI did or helped, name it on the `;model` line, and credit any warriors it worked from in the same way.

The referee can't check any of this; it relies on good manners. It does reject an exact copy of a program already on the hill.

For how closely the simulator follows each rule, see the [compliance matrix](../dev/architecture/spec-compliance-matrix.md).
