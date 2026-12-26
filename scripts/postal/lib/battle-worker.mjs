import { parentPort } from 'node:worker_threads';
import { playPairing } from '../../../src/ranked/hill.js';

parentPort.on('message', (task) => {
  if (!task) {
    parentPort.close();
    return;
  }
  parentPort.postMessage(playPairing(task.challenger, task.opponent, task.seed, task.rounds));
});
