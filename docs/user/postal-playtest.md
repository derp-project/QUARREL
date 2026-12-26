# Fight For The Hill

Audience: players.
Purpose: submit a warrior to ranked play and watch its battles.

Postal is QUARREL's ranked mode, played by mail with GitHub as the post office. You send a warrior by opening an issue. The referee, a GitHub workflow, plays it against every warrior on the hill and replies on your issue. The hill holds 20 warriors, and the one with the lowest score falls off.

## Ranked Rules
Battles copy KOTH.org's '94 No Pspace hill (`koth-94nop`): the ICWS '94 draft as pMARS plays it, 8000 cells, 80,000 cycles, 8000 processes, warriors of up to 100 instructions, and starts at least 100 cells apart. Each pairing is 100 rounds from different starting positions, taking turns to move first.

A win is worth 3 points and a draw 1. Your score is what you would earn from 100 rounds against an average opponent on the hill, so it runs from 0 to 300.

## Submit A Warrior
You need a GitHub account. QUARREL never asks for a password or token.

1. In the `Workshop`, click `Use Ranked Rules`, then try your warrior in the `Arena`.
2. Give it a `;name` line. Without one, QUARREL adds the name from the box above the source.
3. Open `The Hill`, choose your warrior under `Your Warrior` and click `Submit To The Hill`. The list has the two warriors in the `Workshop` editors and any others you saved. QUARREL checks it, then opens a GitHub issue in a new tab.
4. Make sure your source is in the `Warrior source` box. Long warriors have to be pasted in; QUARREL copies them to your clipboard.
5. Create the issue. The reply usually takes a few minutes.

Your source, name and results are public and permanent.

You can have 3 warriors on the hill and submit 5 every 24 hours. Submitting under the name of a warrior you already have on the hill replaces it, even if the new version does worse.

## Watch Battles
On `The Hill`, under `Watch A Battle`, pick two warriors and a round, then click `Watch`. Your browser fetches both sources at the exact commits that fought, re-runs the battle, and refuses to play it if the result differs from the published one.

## If Something Goes Wrong
| What you see | What to do |
| --- | --- |
| `This warrior can't fight yet` | Fix the errors in the reply and open a new submission. |
| `The same program is already on the hill` | Someone got there first. Comments and labels don't make a program different. |
| No reply after an hour | Leave the issue open; the referee retries hourly. If it stays silent, open an ordinary issue. |
| The hill hasn't changed | Results take a minute to appear, or five if you refresh a lot. Click `Refresh Hill`. |
| `Verification failed` | A published record and its battle disagree. Please report the battle ID. |
| `plays it differently` | The battle was refereed by another version of the simulator. |
