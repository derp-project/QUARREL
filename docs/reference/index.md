# QUARREL Historical Reference Guide

Audience: developers and curious players.
Purpose: explain why each historical Core War artifact in this folder matters to QUARREL.

## How To Use These References
- Treat these as context and strategy inspiration, not as binding product requirements.
- For implementation contracts and current behavior, use `docs/dev/architecture/*`, `docs/dev/product/config-reference.md`, and `docs/dev/product/system-status.md`.
- When a reference conflicts with current QUARREL behavior, QUARREL docs and tests win.

## Curated Materials

| File | Type | Relevance tags | Why it matters |
| --- | --- | --- | --- |
| `historical/specs/cwg-84.txt` | Historical spec notes (1984) | `origins`, `rules`, `mars-loop`, `addressing` | Ground truth for classic gameplay concepts: alternating execution, draw limits, and relative/indirect addressing model. |
| `historical/computer-recreations-march-1985.html` | Magazine article | `origins`, `culture`, `dwarf` | Captures the original Core War framing and examples; useful for onboarding lore and motivation. |
| `historical/specs/icws-94.html` | Draft standard | `standardization`, `modifiers`, `terminology` | Clarifies modernized opcode modifiers and simulator semantics that influence compatibility expectations. |
| `historical/cwsg.html` | Strategy guide | `metagame`, `paper-scissors-stone`, `hybrids` | Useful for explaining player strategy archetypes and future educational UI hints. |
| `historical/anatomy-of-the-scanner.html` | Strategy deep dive | `scanner`, `offense`, `analysis` | Informs advanced strategy explanations and potential replay annotations for scanner behavior. |
| `historical/alife9ac.pdf` | Academic/life-art context | `history`, `theory`, `culture` | Adds deeper context for emergent behavior and self-modifying program competition. |
| `pmars/src/*` and `pmars/doc/*` | Local pMARS source and docs mirror | `reference-implementation`, `sanity-check`, `spec-behavior` | Useful for local grepping when verifying behavior questions without external network access. |
| `warriors/phoenix.red` | Warrior source sample | `warrior-example`, `redcode`, `advanced` | Concrete warrior implementation for testing parser/runtime parity and strategy education. |
| `warriors/silkwarrior13.red` | Warrior source sample | `warrior-example`, `replicator`, `advanced` | Additional real-world warrior for strategy corpus and regression scenarios. |
| `warriors/timescape.red` | Warrior source sample | `warrior-example`, `hybrid`, `advanced` | Representative hybrid warrior; useful for stress-testing and tutorial examples. |

## Reader Paths
- New player: start with `docs/user/local-play.md`, then skim `historical/cwsg.html` for strategy language.
- Developer implementing VM behavior: read `historical/specs/cwg-84.txt`, then `historical/specs/icws-94.html`, then run `npm test` parity suites.
- Admin/operator: this folder is optional; operational source of truth remains `docs/admin/*`.
