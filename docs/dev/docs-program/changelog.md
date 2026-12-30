# Documentation Changelog

Audience: documentation maintainers.
Purpose: track documentation revisions that affect onboarding, operations, or canonical guidance.

## 2026-05-23 - DOCS Sprint 1
- Added newcomer walkthrough, gap register, audience map, style baseline, and feature documentation inventory.
- Added acronym/lore guardrails.
- Archived completed `SPRINT1_DOCS.md`.

## 2026-05-23 - DOCS Sprint 2
- Added developer first-30-minutes onboarding.
- Added current system status and known limits.
- Added unified config reference for Postal and Live alpha.
- Expanded Postal playtest guidance with token safety and troubleshooting.
- Added user guides for Local play, warrior library/share, and Live alpha.
- Added admin playtest checklist and troubleshooting decision trees.
- Updated user/admin/developer indexes and player README routing.

## 2026-05-24 - DOCS Sprint 3
- Added wiki/equivalent mirror structure under `docs/wiki/` with audience landing pages.
- Added canonical repo-to-wiki link map.
- Curated historical references with context and relevance tags in `docs/reference/index.md`.
- Finalized feature coverage matrix and recorded remaining documentation gaps.
- Added Sprint 3 newcomer QA findings and docs maintenance SOP.
- Added explicit Postal/Live limitations and future-work tracker.
- Archived completed `SPRINT3_DOCS.md` and `EPIC_DOCS.md`.

## 2026-05-24 - Docs IA Refactor
- Reorganized docs by audience and function (`user`, `admin`, `dev`, `reference`).
- Renamed files to lowercase kebab-case for consistency.
- Split admin docs into `setup`, `security`, `operations`, and `governance`.
- Split dev docs into `onboarding`, `product`, `docs-program`, `architecture`, and `archive`.
- Split reference artifacts into `historical` and `warriors`.
- Added `docs/index.md` as a canonical entry point and `docs/wiki-publishing-map.md` for wiki mirroring guidance.
- Added temporary compatibility stubs at legacy paths to reduce link breakage during migration.

## 2026-12-24 - Simulator And Postal Corrections
- Documented pMARS conformance, `maxTraceCells`, failed match results, ID rules and the CI workflow.
- Described the Postal retry behavior, once-per-version pairings and change-only season snapshots.
- Corrected archive links and removed the completed Spec Compliance epic from the active list.

## 2026-12-25 - Re-runnable Replays
- Replaced frame-by-frame replays with the `quarrel-replay-v1` format and documented how it is verified.
- Replaced `maxTraceCells` with `maxCoreSize`, `maxTurns` and `maxProcesses`; standard settings are now allowed.
- Documented the new playback speeds and replay errors.

## Maintenance Rule
Add an entry whenever docs change setup, operation, security/trust guidance, supported mode status, or user-facing workflows.

## 2026-12-26 - Ranked Ruleset
- Documented the `koth-94nop` ranked rules, the `maxLength` and `minDistance` settings, and `Use Ranked Rules`.
- Removed `maxCoreSize`, `maxTurns` and `maxProcesses` from the Postal policy; the ruleset fixes them.
- Corrected the meaning of the `94nop` profile.

## 2026-12-26 - Licensing
- Added the MIT License and `THIRD-PARTY-NOTICES.md`.
- Replaced reference copies that had no license with links, and the borrowed test warriors with our own.

## 2026-12-26 - Whole-Core Arena
- Described the core map and close-up, which replace the paged grid and Overview window.

## 2026-12-26 - The Hill
- Replaced the token, match queue and ratings docs with issue submissions and a 20-warrior hill (ADR 0002, superseding ADR 0001).
- Documented the `ladder` branch, the `Postal` and `Pages` workflows, and the new limits.

## 2026-12-26 - Launch
- Rewrote the README for players: what Core War is, how playing by mail works, and a link to the game.
- Added issue forms for problems and ideas, a `Report a problem` link on the page, and notes on sorting issues.
- The page now reads the hill from GitHub's API, so new results show up within about a minute.

## 2026-12-26 - Accuracy Pass
- The docs now describe the public repository, the running hill, and Live as experimental code with no server.
- The Live server now listens on `127.0.0.1` only. Before, it accepted connections from the whole network.
- The page header says what the game is.
- The `Mode` menu is hidden unless Live is enabled. Hill battles start from the hill's own tab, so `Postal` is no longer listed in it.
- Replaced AI product names with neutral wording, and marked the May 2026 reviews as dated records.
- Removed `Duplicate` from the Warrior Library. Loading a warrior and saving it does the same.
- `Save A` and `Save B` update your warrior of the same name instead of adding a copy.
- The README credits the email hills that QUARREL follows, KOTH.org and KOTH@SAL.

## 2026-12-26 - Hill First
- The page opens on the standings. `The Hill`, `Arena` and `Workshop` are now the only tabs; the hill used to be the `Postal` tab inside `Configuration`, and `Workshop` is the rest of `Configuration`.
- Each tab has its own address (`#hill`, `#arena`, `#workshop`). Share links open the `Arena`.

## 2026-12-26 - Published Warriors
- Compared the assembler with pMARS on 567 published warriors and fixed the 21 that differed: several labels on a line, `label:opcode` and `jmp-2` without spaces, `CURLINE` and comparisons in `FOR`, multi-line `EQU`, and `EQU` values with an addressing mode.
- Files with old Mac line endings now load.
- `SIMULATOR_VERSION` is `quarrel-sim-v4`, because `jmp-2` used to be dropped as a label.
- Text on the page can be selected and copied.
- `Your Warrior` on `The Hill` lists saved warriors as well as the two in the editors, and replaces the `Submit Warrior A` and `Submit Warrior B` buttons.
- The `Arena` says whether a battle is practice or a ranked battle from the hill.
- The page has its own icon. The Vite template's images, and their notice, are gone.

## 2026-12-26 - Retiring Warriors
- `;kill <name>` retires one of the player's own warriors before the new one fights, as on KOTH.org and SAL. Reusing a name no longer replaces a warrior silently.
- The standings show `Age`, the number of successful challenges a warrior has survived.
- Players can have 5 warriors on the hill instead of 3.

## 2026-12-26 - Watch Links
- The referee's reply links to a round against each opponent. `?battle=<id>` opens the page on that battle, checks it and plays it.
- `Copy Share Link` copies the same kind of link while a ranked battle is loaded.
- The `Submission` numbers in the standings link to the issues, which have each warrior's source.

## 2026-12-26 - Beta Submission Limit
- Players can submit 20 warriors every 24 hours instead of 5, while the hill is in beta.

## 2026-12-29 - Open Book
- The README and player guide explain that submitting a warrior publishes its source, and how that shapes the game.
- [The Rules](../../user/rules.md) gathers the ranked rules, where they come from, what the assembler accepts, and the conventions for comment lines and credit, including `;model`.
- `CONTRIBUTING.md` replaces `DEVELOPER-README.md`, whose notes for coding agents are covered by `CLAUDE.md`. `PLAYER-README.md`, the lore list, the retired wiki pages and the May 2026 reviews moved to `docs/dev/archive/`.

## 2026-12-29 - How It Works
- The site has a `How It Works` tab for people who arrive without seeing the README, and links to QUARREL show a title, description and picture.
- Battle links open with a line explaining what is happening.

## 2026-12-29 - Trainer
- `npm run train` plays a warrior against the whole hill locally and predicts the referee's verdict: see [Train A Warrior](../../user/training.md).
- The referee no longer reuses idle connections to GitHub, which could fail after a long battle and leave a submission waiting for the next run.

## 2026-12-29 - Rank Numbers
- When a warrior dropped off a full hill, neighbours that swapped places kept each other's rank number. Scores and order were right. The next challenge corrects the published standings.

## 2026-12-29 - Eliminations
- On the last frame, an eliminated warrior's cells go dark and the status line gives the result in the winner's color. Before, its last moves kept glowing as if it were alive.
- Frame numbers now match cycles, counting from 0. The `C` column in the warrior logs repeated the frame, so it is gone.

## 2026-12-30 - Link Preview
- The picture shown with shared links now matches the SoftICE look. It has a new filename, `public/preview-2.jpg`, because chat apps cache pictures by address.
