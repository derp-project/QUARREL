# Documentation Maintenance SOP

Audience: maintainers and reviewers.
Purpose: keep docs trustworthy as QUARREL evolves.

## Ownership Model
- Feature owner updates affected docs in the same PR as code changes.
- Reviewer verifies doc updates before merge when behavior, setup, security, or operations changed.
- Notable guidance changes get an entry in `docs/dev/docs-program/changelog.md`, in the same PR.

## Review Cadence
- Per PR: doc impact check is mandatory.
- Per sprint: run the [drift check](./quality/drift-check.md).
- After any change to submissions, refereeing or deployment: verify the user/admin runbooks and `docs/dev/product/system-status.md`.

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
- `.github/workflows/*.yml` names, triggers, and permissions.
- `.github/ISSUE_TEMPLATE/warrior.yml`, whose `Warrior source` heading the workflow looks for.
- `ladder/policy.json` constraints.
- Env vars and localStorage keys in `docs/dev/product/config-reference.md`.

## Escalation Path
1. Open a GitHub issue with the broken flow and audience impact.
2. Add temporary warning note to affected page if risk is high.
3. Ship fix and record in `docs/dev/docs-program/changelog.md`.
