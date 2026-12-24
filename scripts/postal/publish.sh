#!/usr/bin/env bash
# Runs the Postal ladder and pushes the results. For CI only: it discards local changes on retry.
#
# Players enqueue by committing to the same branch, so a push can lose the race. Matches are
# deterministic, so the simplest safe recovery is to start again from the new branch tip.
set -euo pipefail

if [[ "${GITHUB_ACTIONS:-}" != "true" ]]; then
  echo "publish.sh only runs in GitHub Actions. Locally, use the npm run postal:* scripts." >&2
  exit 1
fi

git config user.name "github-actions[bot]"
git config user.email "41898282+github-actions[bot]@users.noreply.github.com"

for attempt in 1 2 3 4 5; do
  node scripts/postal/schedule-matches.mjs
  node scripts/postal/run-matches.mjs
  node scripts/postal/snapshot-season.mjs

  git add results ladder replays
  if git diff --cached --quiet; then
    echo "No result changes to commit."
    exit 0
  fi
  git commit --quiet -m "chore(postal): publish queued match results"
  if git push origin "HEAD:${GITHUB_REF_NAME}"; then
    exit 0
  fi

  echo "Push attempt ${attempt} lost a race; retrying from the latest ${GITHUB_REF_NAME}."
  git fetch --quiet origin "${GITHUB_REF_NAME}"
  git reset --quiet --hard FETCH_HEAD
done

echo "Could not publish results after 5 attempts." >&2
exit 1
