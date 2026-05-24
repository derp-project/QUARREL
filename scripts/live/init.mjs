import { initLiveDatastore, liveStats } from '../../src/live/service.js';

function main() {
  const init = initLiveDatastore();
  // eslint-disable-next-line no-console
  console.log('[live-init]', JSON.stringify({ init, stats: liveStats() }, null, 2));
}

main();
