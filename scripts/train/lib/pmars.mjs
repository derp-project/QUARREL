import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { RANKED_RULESET } from '../../../src/simulator/rulesets.js';

const run = promisify(execFile);

function rulesAsOptions(rounds) {
  const { coreSize, maxCycles, processLimit, maxLength, minDistance } = RANKED_RULESET.settings;
  // pMARS counts a cycle once both warriors have moved; maxCycles counts single turns.
  const options = { r: rounds, s: coreSize, c: maxCycles / 2, p: processLimit, l: maxLength, d: minDistance };
  return ['-b', ...Object.entries(options).flatMap(([name, value]) => [`-${name}`, String(value)])];
}

/** Plays the pairings in pMARS, a separate program that the player has installed. Returns what `playPairings` does, without turns. */
export async function playInPmars(command, challenger, opponents, rounds, { workers, onPlayed }) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'quarrel-train-'));
  const save = (name, source) => {
    const file = path.join(dir, `${name}.red`);
    fs.writeFileSync(file, source);
    return file;
  };
  const outcomes = new Array(opponents.length);
  let next = 0;

  async function work(mine) {
    while (next < opponents.length) {
      const index = next;
      next += 1;
      const theirs = save(`opponent-${index}`, opponents[index].source);
      const { stdout } = await run(command, [...rulesAsOptions(rounds), mine, theirs]);
      const [, ...counts] = /^Results: (\d+) (\d+) (\d+)/m.exec(stdout) ?? [];
      if (counts.length === 0) throw new Error(`pMARS gave no result against ${opponents[index].name}:\n${stdout.trim()}`);
      outcomes[index] = { results: ['W', 'L', 'D'].map((letter, place) => letter.repeat(Number(counts[place]))).join('') };
      onPlayed?.(index);
    }
  }

  try {
    const mine = save('challenger', challenger.source);
    await Promise.all(Array.from({ length: Math.min(workers, opponents.length) }, () => work(mine)));
    return outcomes;
  } catch (error) {
    if (error.code === 'ENOENT') throw new Error(`There is no pMARS at "${command}".`);
    throw error;
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}
