# Canonical Link Map (Repo <-> Wiki Mirror)

Purpose: keep one canonical source of truth in-repo while allowing stable wiki-style entry pages.

| Audience | Wiki mirror page | Canonical repo index | Notes |
| --- | --- | --- | --- |
| Player | `docs/wiki/user.md` | `docs/user/index.md` | Player workflows and troubleshooting live under `docs/user/`. |
| Admin | `docs/wiki/admin.md` | `docs/admin/index.md` | Operator workflows and runbooks live under `docs/admin/`. |
| Developer | `docs/wiki/dev.md` | `docs/dev/index.md` | Sprint/epic history and internal docs live under `docs/dev/`. |
| Architecture | linked from `docs/wiki/dev.md` | `docs/dev/arch/index.md` | ADRs and contracts are versioned in repo. |
| Reference | linked from `docs/wiki/dev.md` | `docs/reference/index.md` | Historical materials are curated with relevance tags. |

## Sync Procedure
1. Update canonical repo page first.
2. Update the matching wiki mirror page and this table only if routing changed.
3. Record behavior-changing doc updates in `docs/dev/DOCS_CHANGELOG.md`.
