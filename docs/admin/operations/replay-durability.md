# Battle Records

There are no replay files. `challenges/<thousands>/<issue>.json` on the `ladder` branch records the seed, both warriors' commits and hashes, and the result and length of every round. That is enough to re-run any round, and takes about 1 KB per pairing.

Records are never rewritten, and depend only on this repository. Don't rewrite the history of `ladder`: records refer to its commits.

A record made by an older `simulatorVersion` can be re-run only if the current simulator still plays that battle the same way. Otherwise, check out the version of `main` that refereed it.

Live mode still stores a replay per match; see [contracts](../../dev/architecture/contracts-v1.md).
