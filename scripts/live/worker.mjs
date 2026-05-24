import { initLiveDatastore, processLiveJobsUntilIdle } from '../../src/live/service.js';

const MAX_JOBS = Number.parseInt(process.env.LIVE_WORKER_MAX_JOBS || '20', 10);

function main() {
  initLiveDatastore();
  const out = processLiveJobsUntilIdle(MAX_JOBS);
  // eslint-disable-next-line no-console
  console.log('[live-worker] done', JSON.stringify(out, null, 2));
}

main();
