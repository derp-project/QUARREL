# QUARREL Historical Reference Guide

Audience: developers and curious players.
Purpose: explain why each historical Core War artifact in this folder matters to QUARREL.

## How To Use These References
- Treat these as context and strategy inspiration, not as binding product requirements.
- For implementation contracts and current behavior, use `docs/dev/arch/*`, `docs/dev/CONFIG_REFERENCE.md`, and `docs/dev/CURRENT_SYSTEM_STATUS.md`.
- When a reference conflicts with current QUARREL behavior, QUARREL docs and tests win.

## Curated Materials

| File | Type | Relevance tags | Why it matters |
| --- | --- | --- | --- |
| `cwg.txt` | Historical spec notes (1984) | `origins`, `rules`, `mars-loop`, `addressing` | Ground truth for classic gameplay concepts: alternating execution, draw limits, and relative/indirect addressing model. |
| `Computer Recreations_ March 1985.html` | Magazine article | `origins`, `culture`, `dwarf` | Captures the original Core War framing and examples; useful for onboarding lore and motivation. |
| `ICWS 94.html` | Draft standard | `standardization`, `modifiers`, `terminology` | Clarifies modernized opcode modifiers and simulator semantics that influence compatibility expectations. |
| `cwsg.html` | Strategy guide | `metagame`, `paper-scissors-stone`, `hybrids` | Useful for explaining player strategy archetypes and future educational UI hints. |
| `Anatomy of the Scanner.html` | Strategy deep dive | `scanner`, `offense`, `analysis` | Informs advanced strategy explanations and potential replay annotations for scanner behavior. |
| `alife9ac.pdf` | Academic/life-art context | `history`, `theory`, `culture` | Adds deeper context for emergent behavior and self-modifying program competition. |
| `phoenix.red` | Warrior source sample | `warrior-example`, `redcode`, `advanced` | Concrete warrior implementation for testing parser/runtime parity and strategy education. |
| `silkwarrior13.red` | Warrior source sample | `warrior-example`, `replicator`, `advanced` | Additional real-world warrior for strategy corpus and regression scenarios. |
| `timescape.red` | Warrior source sample | `warrior-example`, `hybrid`, `advanced` | Representative hybrid warrior; useful for stress-testing and tutorial examples. |

## Reader Paths
- New player: start with `docs/user/LOCAL_PLAY_GUIDE.md`, then skim `cwsg.html` for strategy language.
- Developer implementing VM behavior: read `cwg.txt`, then `ICWS 94.html`, then run `npm test` parity suites.
- Admin/operator: this folder is optional; operational source of truth remains `docs/admin/*`.
