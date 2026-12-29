# Train A Warrior

Audience: players who are comfortable with a terminal.
Purpose: try a warrior against the whole hill before submitting it.

`npm run train` plays your warrior against everyone on the hill, on your own computer, and predicts the referee's verdict. Nothing is submitted, and only the hill's public files are downloaded. You need Git and [Node](https://nodejs.org/) 22 or newer.

```sh
git clone https://github.com/derp-project/QUARREL.git
cd QUARREL
npm run train -- path/to/warrior.red
```

It prints how you did against each opponent, then something like this:

```text
It would take #8, with a score of 164.6.
An official challenge is 100 rounds each, so luck matters: 8 times in 10 it would score 162 to 168 and finish between #7 and #8.
```

It uses the referee's own code, so the same warriors and seed give the same battles. The referee picks its seed only after you submit, which is why this is a forecast and not a promise. The standings can also be a few minutes behind, and a newcomer can change them.

## Options

| Option | What it does |
| --- | --- |
| `--rounds 20` | A quicker, rougher answer. The default is 100, like the referee; more rounds make the forecast surer. |
| `--against "agony 2.4b,54"` | Fights only these opponents, by name or submission number. |
| `--as your-login` | Counts your `;kill` lines, by leaving out the warriors they would retire. |
| `--seed 7` | Repeats the battles of an earlier run. Use one seed to compare two versions of a warrior, then a new one to check the winner. |
| `--workers 2` | Plays fewer battles at once. By default two processor cores are left free. |
| `--pmars path/to/pmars` | Plays in [pMARS](https://corewar.co.uk/pmars.htm), which you install yourself. It is many times faster. Its starting positions differ, so expect similar scores, not identical ones. |
| `--repo owner/name` | Trains against the hill of a fork. |
| `--json` | Prints the results for a script to read. |

The hill is saved in `.train/`, so later runs download only what is new, and it works offline with the last copy.

The forecast doesn't check the limits on submissions or on warriors per player: see [Fight For The Hill](./postal-playtest.md).

## Letting A Program Do The Training
An evolver or a coding agent can run the command with `--json` and read `score`, `rank` and `opponents`. The more versions you try on one seed, the more likely the best one was just lucky, so test it again with another seed and more rounds before you submit it.

## Make It Faster
QUARREL's simulator is much slower than pMARS, and a pull request that speeds it up is very welcome. The results have to stay exactly the same: see [Changing The Simulator](../dev/architecture/changing-the-simulator.md). The last line the trainer prints is its speed, so run it before and after with the same `--seed`.
