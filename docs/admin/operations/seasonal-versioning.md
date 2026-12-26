# Hill History

There are no seasons. `hill.json` on the `ladder` branch is always the current hill, and each commit to it is a snapshot:

```sh
git fetch origin ladder
git log --oneline origin/ladder -- hill.json
git show <commit>:hill.json
```

To start a new hill, for example after changing the ranked rules or `SIMULATOR_VERSION`, rename the branch to keep the old one (`ladder-2026`). The next submission starts a fresh `ladder`. Warriors from the old hill have to be submitted again, and the page shows only the new one.
