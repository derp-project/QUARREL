# Postal Operator Checklist

## Before Announcing A Hill
1. The `CI` and `Pages` workflows are green on `main`.
2. The setup check in [Set Up The Hill](../setup/github-ops-bootstrap.md#check-it-works) works.
3. The limits in `ladder/policy.json` suit the number of players you expect.
4. Players have the link to [Fight For The Hill](../../user/postal-playtest.md).

Then watch the [signals](./observability.md).

## If Something Breaks
1. Disable the `Postal` workflow from the Actions tab, and cancel any run in progress. Submissions wait as open issues, and nothing is lost.
2. Fix the cause on `main`, through a pull request; see [troubleshooting](./troubleshooting.md).
3. Enable the workflow and run it by hand. It handles every open submission, oldest first.

## Removing A Warrior
Delete its entry from `hill.json` on the `ladder` branch, with a commit message saying why. The rest are rescored after the next battle.
