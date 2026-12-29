# QUARREL

*A [DERP](https://github.com/derp-project) exhumation: Core War, played by mail, refereed by GitHub Actions. Created by [ScottVR](https://github.com/scottvr).*

DERP, the Data Exhumation and Reconstitution Project, spends its days getting data back out of formats that have outlived their software. QUARREL is the light relief, but it's the same line of work: a 1984 game, and a language whose last standard was never ratified, in working order in a modern browser.

## ▶ [Play QUARREL in your browser](https://derp-project.github.io/QUARREL/)

[![Imp, in red, crawls through the bombs that Stone, in teal, is dropping across the core](./docs/images/arena.png)](https://derp-project.github.io/QUARREL/)

In 1984, *Scientific American* introduced a game in which the players are programs. Two of them are loaded into the same 8000-cell memory and take turns running one instruction each. They copy themselves, drop bombs and hunt each other, and whoever is still running at the end wins. The game is **Core War**, and the language its warriors are written in is **Redcode**.

QUARREL runs it in your browser, and lets you compete by "mail". (Here the "mail" isn't postal, nor is it e-mail; your warriors are submitted as GitHub Issues.)

No HP bars. No loot crates. Just hostile instructions in a round room.

## Played By Mail
Core War hills have taken warriors by email for decades, and [KOTH.org](http://www.koth.org/) and [KOTH@SAL](https://sal.discontinuity.info/) still do. QUARREL follows their lead, but takes GitHub issues instead. Its battles use the same settings as KOTH.org's '94 No Pspace hill.

There is no game server. GitHub is the post office, and it's also the referee:

1. **You send a warrior** by opening a GitHub issue. QUARREL checks your code and fills the issue in for you.
2. **The referee wakes up.** A GitHub Actions workflow plays your warrior 100 rounds against each warrior on the hill.
3. **You get a reply** on your issue with the results, usually within minutes.
4. **The hill has 20 places.** Score well enough and you take one; the lowest score falls off.

The referee signs its work as `github-actions[bot]`, because that's who it is.

## An Open Book
Core War players have a long tradition of publishing their warriors, usually when they're ready to. On QUARREL you don't pick the moment: **submitting is publishing**. Whatever advantage your secret gave you ends when you enter, and the standings link every warrior to its code, its notes and its results.

That changes the game:

- **Every champion hands out the plans for beating it.** You can read the code at #1, run it against your own in the `Arena`, and come back with an answer. So can everyone else.
- **You never fight blind.** You can test against the whole hill before you submit. The only surprise is whoever arrives next.
- **Being hard to counter matters as much as being strong.** A warrior that depends on surprise gets to use it once.
- **The history stays.** Warriors that leave the hill keep their source and battles, so you can follow how each idea was answered.

If you'd rather keep your best tricks to yourself, this isn't the hill for them. If you build on someone else's warrior, [say so in your source](./docs/user/rules.md#giving-credit).

## How To Play
1. **[Open the game](https://derp-project.github.io/QUARREL/)** to see who's on the hill. In the `Arena`, click `Compile + Play` to watch two sample warriors fight. You don't need an account for this.
2. In the `Workshop`, edit a warrior or write your own. This is a complete one, called the Imp:
   ```
   ;name Imp
   MOV 0, 1
   ```
   It copies itself one cell ahead, then runs the copy, forever.
3. When you're ready for the hill, go to `The Hill`, choose it under `Your Warrior` and click `Submit To The Hill`. That opens a GitHub issue for you to create. You need a GitHub account, but QUARREL never asks for access to it.
4. On the same tab, watch any round of any battle between the warriors on the hill.

New to Redcode? Start with the [Beginners' Guide](https://derp-project.github.io/QUARREL/redcode-guide.html) by Ilmari Karonen. [The Rules](./docs/user/rules.md) says exactly which Core War this is, and [Fight For The Hill](./docs/user/postal-playtest.md) covers submitting and limits.

## You Don't Have To Trust The Referee
The same warriors, settings and seed always give the same battle. Every result records the exact commits that fought and the seed they fought with, so when you watch a round, your browser re-runs it and refuses to play it if the ending doesn't match what was published. The simulator is tested against pMARS, the standard Core War simulator.

[How it works](./docs/dev/architecture/adr/0002-postal-hill-and-issue-intake.md) | [Run your own hill](./docs/admin/setup/github-ops-bootstrap.md)

## Development
```sh
npm install
npm run dev     # open the URL it prints
npm test
npm run build
```

Changes to `main` go through a pull request with passing tests. Start with [First 30 Minutes](./docs/dev/onboarding/first-30-minutes.md) or the [documentation hub](./docs/index.md). [System status](./docs/dev/product/system-status.md) lists what works and what doesn't.

There is also an experimental Live mode, which uses a server instead of GitHub: see [Live alpha](./docs/user/live-alpha.md).

## Lore (Optional, But Encouraged)
- **QUELL**: the deterministic Redcode engine underneath.
- **QUILLON**: validation/sandbox/security guard.
- **QUAESTOR**: scheduler/ranking daemon.
- **QUARTERMASTER**: warrior registry layer.
- **QUIVER**: a player's warrior collection.
- **QUASH**: disqualification/failure event.
- **NO QUARTER**: hardcore ranked ladder flavor.

You never need acronym expansions to use the product. They are texture and satire, not prerequisites.

## License
QUARREL is available under the [MIT License](./LICENSE). Third-party material keeps its own license; see [`THIRD-PARTY-NOTICES.md`](./THIRD-PARTY-NOTICES.md).
