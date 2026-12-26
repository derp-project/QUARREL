# QUARREL Historical Reference Guide

Audience: developers and curious players.
Purpose: explain why each historical Core War artifact in this folder matters to QUARREL.

## How To Use These References
- Treat these as context and strategy inspiration, not as binding product requirements.
- For implementation contracts and current behavior, use `docs/dev/architecture/*`, `docs/dev/product/config-reference.md`, and `docs/dev/product/system-status.md`.
- When a reference conflicts with current QUARREL behavior, QUARREL docs and tests win.

## Included Here

| Material | License | Why it matters |
| --- | --- | --- |
| [The Beginners' Guide to Redcode, v1.23](./historical/The%20beginners%27%20guide%20to%20Redcode%2C%20v1.23.html) by Ilmari Karonen | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/), unmodified copy | The best place to learn Redcode. |

Credits for all third-party material are in [`THIRD-PARTY-NOTICES.md`](../../THIRD-PARTY-NOTICES.md).

## Elsewhere On The Web
QUARREL draws on these, but we found no license that lets us include copies.

| Material | Why it matters |
| --- | --- |
| [Core War Guidelines](https://corewar.co.uk/standards/cwg.txt), D. G. Jones and A. K. Dewdney, 1984 | The original rules. Our `cwg-84` instruction set follows them. |
| [Annotated Draft of the Proposed 1994 Core War Standard](https://beej.us/pizza/koth/icws94.html), Mark Durham and others | Defines opcode modifiers and the reference simulator. Our `icws-94` instruction set follows it where pMARS does. |
| [Computer Recreations, March 1985](https://www.scientificamerican.com/article/computer-recreations-1985-03/), A. K. Dewdney, *Scientific American* | Early Core War history and strategy. The first column was [May 1984](https://www.scientificamerican.com/article/computer-recreations-1984-05/). |
| [Core War Strategy Guide](https://corewar.co.uk/strategy.htm) | The paper, scissors and stone archetypes. |
| [Anatomy of the Scanner](https://corewar.co.uk/metcalf/scanner.htm), John Metcalf | How scanners work, in depth. |
| [An Evolutionary Approach Generates Human Competitive Corewar Programs](https://gpbib.cs.ucl.ac.uk/gp-html/vowk_2004_ALwks.html), B. Vowk, A. Wait and C. Schmidt, 2004 | Evolving warriors automatically. The link is the bibliography entry. |
| [Core War FAQ](https://corewar.co.uk/faq/corewar-faq.htm) | Terms, hills and history. |
| [KOTH@SAL help](https://sal.discontinuity.info/help) | How a long-running hill accepts warriors. |
| [pMARS](https://corewar.co.uk/pmars.htm) | The reference simulator. Our conformance tests replay battles recorded from version 0.9.5. |

Developers can unpack the pMARS source into `docs/reference/pmars/`, which git ignores.

## Reader Paths
- New player: start with `docs/user/local-play.md`, then the Beginners' Guide.
- Developer implementing VM behavior: read the 1984 guidelines and the 1994 draft, then run `npm test`. When they disagree with pMARS on `icws-94`, follow pMARS.
- Admin/operator: this folder is optional; operational source of truth remains `docs/admin/*`.
