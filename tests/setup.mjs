// Preloaded by `npm test`. Points the Live datastore at a temp directory so tests never touch live-data/.
// The runner process sets the variable first; its per-file child processes inherit it.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

if (!String(process.env.QUARREL_LIVE_DATA_DIR || '').trim()) {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'quarrel-live-test-'));
  process.env.QUARREL_LIVE_DATA_DIR = tempDir;
  process.on('exit', () => fs.rmSync(tempDir, { recursive: true, force: true }));
}
