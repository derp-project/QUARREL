import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const LIVE_DATA_DIR = path.join(ROOT, 'live-data');
const LIVE_DB_PATH = path.join(LIVE_DATA_DIR, 'db.json');
const LIVE_SCHEMA_PATH = path.join(LIVE_DATA_DIR, 'schema.json');

export const LIVE_SCHEMA_VERSION = 'v1';

export const DEFAULT_LIVE_DB = Object.freeze({
  schemaVersion: LIVE_SCHEMA_VERSION,
  createdAt: null,
  updatedAt: null,
  warriors: [],
  matches: [],
  jobs: [],
  replays: [],
  ratings: []
});

function cloneDefault() {
  return JSON.parse(JSON.stringify(DEFAULT_LIVE_DB));
}

function nowIso() {
  return new Date().toISOString();
}

export function ensureLiveDataStore() {
  fs.mkdirSync(LIVE_DATA_DIR, { recursive: true });
  if (!fs.existsSync(LIVE_SCHEMA_PATH)) {
    fs.writeFileSync(
      LIVE_SCHEMA_PATH,
      JSON.stringify(
        {
          schemaVersion: LIVE_SCHEMA_VERSION,
          entities: {
            warriors: ['warriorId', 'ownerLogin', 'sourceSha256'],
            matches: ['matchId', 'status', 'idempotencyKey'],
            jobs: ['jobId', 'matchId', 'status', 'attempts', 'nextAttemptAt'],
            replays: ['matchId', 'traceSha256'],
            ratings: ['ownerLogin', 'warriorId', 'rating']
          }
        },
        null,
        2
      )
    );
  }

  if (!fs.existsSync(LIVE_DB_PATH)) {
    const fresh = cloneDefault();
    fresh.createdAt = nowIso();
    fresh.updatedAt = fresh.createdAt;
    fs.writeFileSync(LIVE_DB_PATH, JSON.stringify(fresh, null, 2));
  }
}

export function loadLiveDb() {
  ensureLiveDataStore();
  const parsed = JSON.parse(fs.readFileSync(LIVE_DB_PATH, 'utf8'));
  return {
    ...cloneDefault(),
    ...parsed,
    warriors: Array.isArray(parsed.warriors) ? parsed.warriors : [],
    matches: Array.isArray(parsed.matches) ? parsed.matches : [],
    jobs: Array.isArray(parsed.jobs) ? parsed.jobs : [],
    replays: Array.isArray(parsed.replays) ? parsed.replays : [],
    ratings: Array.isArray(parsed.ratings) ? parsed.ratings : []
  };
}

export function saveLiveDb(db) {
  const safe = {
    ...cloneDefault(),
    ...db,
    updatedAt: nowIso()
  };
  fs.writeFileSync(LIVE_DB_PATH, JSON.stringify(safe, null, 2));
}

export function liveDataPaths() {
  return {
    LIVE_DATA_DIR,
    LIVE_DB_PATH,
    LIVE_SCHEMA_PATH
  };
}
