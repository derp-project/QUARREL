# Set Up The Hill On GitHub

Audience: whoever runs the repository, or a fork with its own hill.

## If You Are Forking
- Copy only the `main` branch. If `ladder` came along, delete it before anyone submits: its records are filed by issue number, and yours start again from 1.
- Turn on **Settings > General > Features > Issues**. Forks start without them.
- Open the **Actions** tab and enable workflows. Enable `Postal` separately if it is still marked as disabled; GitHub turns off scheduled workflows in forks.

## First-Time Setup
1. Make the repository public. Players read results from it without logging in, and Actions minutes are free.
2. If it isn't the repository in `POSTAL_HOME` (`src/modes/adapters/postalAdapter.js`), change that. Update the play links in `README.md` too.
3. **Settings > Actions > General**: allow Actions. Under "Workflow permissions", read-only is enough, because each workflow asks for what it needs.
4. **Settings > Pages**: set the source to "GitHub Actions", then run the `Pages` workflow from the Actions tab. Changing the setting doesn't publish anything by itself.
5. Create labels called `warrior`, `bug` and `idea`. They are only for [sorting issues](../operations/observability.md#sorting-issues); the referee recognizes submissions by their form. Point the link in `.github/ISSUE_TEMPLATE/config.yml` at your repository.
6. Protect `main`: require pull requests, and the checks `check (test)` and `check (build)`. If GitHub doesn't offer those checks, let the `CI` workflow run once first. The referee never writes to `main`.
7. Don't put rules on `ladder` that block `github-actions[bot]` from pushing. Blocking force pushes and deletion is fine.

The first submission creates the `ladder` branch.

## Check It Works
Submit a warrior yourself, then confirm that:
- the issue form opened with the source filled in
- the `Postal` workflow ran, replied and closed the issue
- the warrior appears on the `The Hill` tab after a minute or so

## Everyday Operation
There is usually nothing to do. The workflow runs when a submission is opened, and hourly to catch anything left behind.

GitHub disables scheduled workflows in public repositories after 60 days without activity. If replies stop after a quiet spell, enable `Postal` on the Actions tab and run it by hand.

Limits are in `ladder/policy.json` on `main`; see the [config reference](../../dev/product/config-reference.md#hill-limits).
