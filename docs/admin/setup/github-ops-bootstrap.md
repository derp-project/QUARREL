# Set Up The Hill On GitHub

Audience: whoever runs the repository.

## First-Time Setup
1. Make the repository public. Players read results from it without logging in, and Actions minutes are free.
2. If it isn't the repository in `POSTAL_HOME` (`src/modes/adapters/postalAdapter.js`), change that.
3. **Settings > Actions > General**: allow Actions. Under "Workflow permissions", read-only is enough, because each workflow asks for what it needs.
4. **Settings > Pages**: set the source to "GitHub Actions".
5. Create a label called `warrior`. It is only for your filters; the referee recognizes submissions by their form.
6. Protect `main`: require pull requests and the `CI` checks. The referee never writes there.
7. Don't put rules on `ladder` that block `github-actions[bot]` from pushing. Blocking force pushes and deletion is fine.

The first submission creates the `ladder` branch.

## Check It Works
Submit a warrior yourself, then confirm that:
- the issue form opened with the source filled in
- the `Postal` workflow ran, replied and closed the issue
- the warrior appears on the `Postal` tab after about five minutes

## Everyday Operation
There is nothing to do. The workflow runs when a submission is opened, and hourly to catch anything left behind. GitHub turns off scheduled runs after 60 days without repository activity; submissions still trigger runs, and you can turn the schedule back on from the Actions tab.

Limits are in `ladder/policy.json` on `main`; see the [config reference](../../dev/product/config-reference.md).
