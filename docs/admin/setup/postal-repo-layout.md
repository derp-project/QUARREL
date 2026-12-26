# Postal Repository Layout

Code and results live on separate branches.

- `main` holds the app, the referee (`scripts/postal/`), the workflows, and the hill's limits (`ladder/policy.json`).
- `ladder` holds only results, and only the referee writes to it. Its files are described in [ADR 0002](../../dev/architecture/adr/0002-postal-hill-and-issue-intake.md#data-on-the-ladder-branch).
