import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const LIVE_DATA_ENV_VAR = 'QUARREL_LIVE_DATA_DIR';
let managedLiveDataDir = null;

export async function globalSetup() {
  const existing = String(process.env[LIVE_DATA_ENV_VAR] || '').trim();
  if (existing) {
    return;
  }

  managedLiveDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'quarrel-live-test-'));
  process.env[LIVE_DATA_ENV_VAR] = managedLiveDataDir;
}

export async function globalTeardown() {
  if (!managedLiveDataDir) {
    return;
  }

  fs.rmSync(managedLiveDataDir, { recursive: true, force: true });
  delete process.env[LIVE_DATA_ENV_VAR];
  managedLiveDataDir = null;
}
