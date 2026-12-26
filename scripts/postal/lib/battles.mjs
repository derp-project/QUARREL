import os from 'node:os';
import { Worker } from 'node:worker_threads';

const MAX_WORKERS = 4;

/** Plays a challenger against each opponent, sharing the pairings between worker threads. */
export async function playPairings(challenger, opponents, seed, rounds) {
  const outcomes = new Array(opponents.length);
  let next = 0;

  function runWorker() {
    return new Promise((resolve, reject) => {
      const worker = new Worker(new URL('./battle-worker.mjs', import.meta.url));
      let current = -1;
      const assign = () => {
        if (next >= opponents.length) {
          worker.postMessage(null);
          return;
        }
        current = next;
        next += 1;
        worker.postMessage({ challenger, opponent: opponents[current], seed, rounds });
      };
      worker.on('message', (outcome) => {
        outcomes[current] = outcome;
        assign();
      });
      worker.on('error', reject);
      worker.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`A battle worker exited with ${code}.`))));
      assign();
    });
  }

  const count = Math.min(MAX_WORKERS, os.availableParallelism(), opponents.length);
  await Promise.all(Array.from({ length: count }, runWorker));
  return outcomes;
}
