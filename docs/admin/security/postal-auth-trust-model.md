# Postal Trust Model

## Core Rule
A ranked result counts only if the referee workflow in this repository produced it. Nothing a player's browser says is trusted.

## Who Can Do What
| Party | Can | Can't |
| --- | --- | --- |
| Player | Open an issue | Write to the repository, choose a seed, or submit as someone else |
| Referee (`github-actions[bot]`) | Push to `ladder`, reply to and close issues | Be steered by issue text, which it only ever parses as Redcode |
| Repository owner | Change anything | Do it unnoticed, as long as people watch the history |

Players authenticate to GitHub, not to QUARREL. The page stores no credentials.

## Handling Submissions
- The author is the issue's `user` field. Ownership uses the numeric account ID, because logins can change hands.
- Issue text never appears in a workflow `run` step, where it could run as a command.
- Warriors are data for the simulator. Source size, program length, assembler work and battle length are all bounded.
- Replies quote errors only inside a code block, and refer to warriors by a restricted form of their name.

## Checking The Referee
Every record names both warriors' commits and hashes, the seed and the simulator version. Anyone can re-run any round, and the page does so before playing one. The seed is chosen after the warrior is submitted, and both are pushed before the battles begin.

This proves the battles were played as recorded. It doesn't prove the seed was random, or stop someone with write access from rewriting the branch; the public history is the safeguard there.

## Known Weak Spots
- One person with several accounts can hold more places than the per-owner limit, or lose on purpose to help a friend.
- The workflow's token can write to `main` unless branch protection stops it. This repository's `main` is protected; a fork has to [set that up](../setup/github-ops-bootstrap.md#first-time-setup).
