# Docs Style Baseline

Audience: anyone writing QUARREL documentation.
Purpose: keep docs clear, maintainable, and playful without making lore a prerequisite.

## Voice
- Lead with plain-language task help before lore or jokes.
- Prefer direct, concrete instructions over broad conceptual prose.
- Keep the QUARREL voice sharp and playful, but do not hide required meaning inside acronyms.
- Assume readers are smart and busy, not already familiar with the repo.
- Name coding agents and LLMs generically, not by brand, except for real file and product names.

## Structure
Task-oriented docs should cover what applies:
- Audience: who should read it.
- Purpose: what the doc helps them accomplish.
- Prerequisites: accounts, commands, files, services, or permissions needed.
- Steps: ordered commands/actions with expected results.
- Troubleshooting: common failures and what to try next.
- Maintenance notes: what changes should trigger a doc update.

Reference-oriented docs should cover what applies:
- Status: draft, active, accepted, frozen, deprecated, or archived.
- Scope: what is covered and what is intentionally out of scope.
- Source of truth: code, config, contract, workflow, or policy file.
- Related docs: links to nearby pages.

## Minimum Quality Bar
- Commands must be copy/pasteable from repo root unless stated otherwise.
- UI labels should match visible text in `src/main.js` or explicitly call out that they are conceptual.
- Config docs must name the exact file, localStorage key, environment variable, or workflow setting.
- Safety-sensitive guidance must explain the trust boundary in normal language.
- Docs should prefer small pages over giant all-purpose pages, and links over repeating another page.

## Update Cadence
- Update docs in the same pass as behavior, workflow, or config changes.
- Check links before finishing a documentation change.
- Revisit user/admin walkthroughs after UI control labels change.
- Revisit architecture docs when contracts, adapters, storage, or trust boundaries change.

## Acronym And Lore Guardrails
- Lore is reward texture, not required comprehension.
- Put the normal label first, then optional lore: `Validation guard (QUILLON)` is better than only `QUILLON`.
- Avoid acronym-only headings for operational instructions.
- Backronyms can appear in hover/help/flavor panels, but not as the only explanation of a feature.
- Product-facing docs should avoid terms that can be read as slurs or hostile labels, even if they are framed as satire. If preserved as legacy lore, mark them deprecated/redacted and keep them out of onboarding paths.
- When in doubt, ask whether a new reader could complete the task if every joke disappeared. If not, rewrite.
