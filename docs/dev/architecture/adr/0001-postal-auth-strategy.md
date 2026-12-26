# ADR 0001 - Postal Authentication Strategy

Date: 2026-05-23
Status: Superseded by [ADR 0002](./0002-postal-hill-and-issue-intake.md)

## Context
QUARREL Postal mode needs to act on GitHub resources while keeping user trust high and infrastructure low. We need:
- user identity
- permissioned access to user forks/branches/PRs
- safe handling of ranked workflow triggers and result retrieval

## Decision
Use GitHub OAuth (web flow, with PKCE where applicable) as the primary authentication path for MVP Postal mode.

Support PAT as an optional advanced fallback for power users and local/CLI tooling.

## Rationale
- OAuth gives standard login UX and inherits GitHub MFA/passkeys naturally.
- OAuth is easier to ship for a frontend-first MVP than a full GitHub App installation lifecycle.
- PAT-only UX is too sharp-edged for mainstream use and increases user error/risk.
- We can migrate to or add GitHub App integration later for tighter org-level controls.

## Security Notes
- QUARREL never collects GitHub passwords.
- Request minimum scopes necessary for Postal operations.
- Token storage should be minimal-lifetime and least privilege.
- All ranked results remain authoritative only when produced by canonical workflows.

## Consequences
- MVP can move quickly with low operational overhead.
- Org-managed deployment controls from GitHub App are deferred.
- We must document scope usage transparently in user-facing docs.
