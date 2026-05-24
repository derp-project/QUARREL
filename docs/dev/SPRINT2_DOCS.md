# SPRINT 2 - DOCS

Goal: fill priority gaps for user and admin workflows.

## Sprint 1 Sanity Check Notes
- No broken local Markdown links were found in `README.md`, `PLAYER-README.md`, `DEVELOPER-README.md`, or `docs/**`.
- Highest-impact confusion points are Postal token/repo setup, missing first-30-minutes developer path, scattered admin playtest procedure, and no single current-status/known-limits page.
- `docs/dev/index.md` was updated to include the active DOCS epic/sprints plus Sprint 1 audit outputs.
- Preserve the epic's branding guidance: use QU* lore as optional texture, but keep plain-language labels first.

## Prioritized Sprint 2 Backlog Inputs
1. Expand Postal playtest prerequisites with token safety, test repo/fork setup, and troubleshooting branches (`DOC-H2`).
2. Add first-30-minutes developer onboarding from clone -> run -> test -> docs map (`DOC-H1`).
3. Add admin playtest checklist and incident decision tree across GitHub workflow/manual fallback/replay recovery (`DOC-H3`).
4. Add current system status and known limits for Local, Postal, and Live alpha (`DOC-H4`).
5. Add config reference for `ladder/policy.json`, Postal localStorage keys, Live localStorage keys, and Live env vars (`DOC-M3`).
6. Rewrite or route `PLAYER-README.md` into task-based user docs (`DOC-M1`).
7. Add docs update log/changelog entry point (`DOC-M4`).

## Tasks
- [ ] Resolve all high-severity items from `DOCS_GAP_REGISTER.md`
- [ ] Add/expand user walkthroughs for Postal mode including troubleshooting branches
- [ ] Add/expand admin runbooks for GitHub setup, manual fallback, and incident handling
- [ ] Add a “first 30 minutes” developer onboarding path from clone -> run -> test -> docs map
- [ ] Add config reference docs for policy files and feature flags (`postal` and `live alpha`)
- [ ] Add a concise “current system status” page covering supported modes and known limits
- [ ] Add troubleshooting decision trees for common failures (auth, queue, replay, workflow)
- [ ] Perform doc drift check against current UI text/actions and update mismatches
- [ ] Add a changelog section or update log to track documentation revisions
