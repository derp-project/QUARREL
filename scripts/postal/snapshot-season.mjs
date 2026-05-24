import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const CURRENT_LADDER_PATH = path.join(ROOT, 'ladder', 'current.json');
const SEASONS_DIR = path.join(ROOT, 'ladder', 'seasons');
const SEASONS_INDEX_PATH = path.join(SEASONS_DIR, 'index.json');

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function readJson(file, fallback) {
  if (!fs.existsSync(file)) return fallback;
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function seasonFromDate(now = new Date()) {
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth();
  const quarter = Math.floor(month / 3) + 1;
  return `${year}-S${quarter}`;
}

function main() {
  ensureDir(SEASONS_DIR);
  const ladder = readJson(CURRENT_LADDER_PATH, null);
  if (!ladder || !Array.isArray(ladder.entries)) {
    console.log('[postal:snapshot-season] No valid ladder/current.json found. Skipping.');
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

  fs.writeFileSync(snapshotPath, JSON.stringify(snapshot, null, 2));

  const index = readJson(SEASONS_INDEX_PATH, { items: [] });
  index.items = Array.isArray(index.items) ? index.items : [];
  index.items.unshift({
    snapshotId,
    season,
    snapshotAt: timestamp,
    entryCount: ladder.entries.length,
    uri: `ladder/seasons/${snapshotId}.json`
  });
  fs.writeFileSync(SEASONS_INDEX_PATH, JSON.stringify(index, null, 2));

  console.log(`[postal:snapshot-season] Wrote ${path.relative(ROOT, snapshotPath)}.`);
}

main();
