import path from 'node:path';
import { readJson, writeJson } from './lib/files.mjs';

const ROOT = process.cwd();
const CURRENT_LADDER_PATH = path.join(ROOT, 'ladder', 'current.json');
const SEASONS_DIR = path.join(ROOT, 'ladder', 'seasons');
const SEASONS_INDEX_PATH = path.join(SEASONS_DIR, 'index.json');

function seasonFromDate(now = new Date()) {
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth();
  const quarter = Math.floor(month / 3) + 1;
  return `${year}-S${quarter}`;
}

function main() {
  const ladder = readJson(CURRENT_LADDER_PATH, null);
  if (!ladder || !Array.isArray(ladder.entries)) {
    console.log('[postal:snapshot-season] No valid ladder/current.json found. Skipping.');
    return;
  }

  const index = readJson(SEASONS_INDEX_PATH, { items: [] });
  index.items = Array.isArray(index.items) ? index.items : [];
  const latest = index.items[0] && readJson(path.join(ROOT, index.items[0].uri), null);
  const unchanged = JSON.stringify(latest?.entries ?? []) === JSON.stringify(ladder.entries);
  if (unchanged) {
    console.log('[postal:snapshot-season] Standings unchanged since the last snapshot. Skipping.');
    return;
  }

  const season = ladder.season || seasonFromDate();
  const timestamp = new Date().toISOString();
  const snapshotId = `${season}_${timestamp.replace(/[:.]/g, '-')}`;
  const snapshotPath = path.join(SEASONS_DIR, `${snapshotId}.json`);

  const snapshot = {
    ladderId: ladder.ladderId || 'postal-main',
    season,
    snapshotId,
    snapshotAt: timestamp,
    entryCount: ladder.entries.length,
    entries: ladder.entries
  };

  writeJson(snapshotPath, snapshot);
  index.items.unshift({
    snapshotId,
    season,
    snapshotAt: timestamp,
    entryCount: ladder.entries.length,
    uri: `ladder/seasons/${snapshotId}.json`
  });
  writeJson(SEASONS_INDEX_PATH, index);

  console.log(`[postal:snapshot-season] Wrote ${path.relative(ROOT, snapshotPath)}.`);
}

main();
