# Documentation Maintenance SOP

Audience: maintainers and reviewers.
Purpose: keep docs trustworthy as QUARREL evolves.

## Ownership Model
- Feature owner updates affected docs in the same PR as code changes.
- Reviewer verifies doc updates before merge when behavior, setup, security, or operations changed.
- Maintainer on duty updates `docs/dev/docs-program/changelog.md` for notable guidance changes.

## Review Cadence
- Per PR: doc impact check is mandatory.
- Weekly (or per sprint): run doc drift scan against UI labels, adapter config keys, and workflow names.
- Per release/playtest season: verify user/admin runbooks and current-status pages.

## Required PR Checklist (Docs Impact)
- Did any user-visible behavior change?
- Did any config key/env var/localStorage key change?
- Did any workflow, script, or operational step change?
- Did any trust/security assumption change?
- If yes to any above, update:
  - `docs/dev/product/feature-coverage-matrix.md`
  - Relevant audience page(s): `docs/user/*`, `docs/admin/*`, `docs/dev/*`
  - `docs/dev/docs-program/changelog.md`

## Acceptance Criteria For Doc Changes
- Audience is explicit (`user`, `admin`, `developer`, or mixed).
- Steps are deterministic and testable.
- Limitations/fallbacks are stated where applicable.
- Links resolve locally.
- Lore/acronyms remain optional flavor, never required for comprehension.

## Drift Hotspots
- `src/main.js` UI labels and button names.
- `src/modes/adapters/*.js` request/response behavior.
- `.github/workflows/*.yml` names, triggers, and required secrets.
- `ladder/policy.json` constraints.
- Live env vars and adapter config in `docs/dev/product/config-reference.md`.

## Escalation Path
1. Open docs bug with broken flow and audience impact.
2. Add temporary warning note to affected page if risk is high.
3. Ship fix and record in `docs/dev/docs-program/changelog.md`.
