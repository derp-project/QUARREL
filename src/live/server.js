import http from 'node:http';
import { URL } from 'node:url';
import {
  enqueueMatch,
  getLeaderboard,
  getMatchStatus,
  getReplay,
  initLiveDatastore,
  liveStats,
  processNextLiveJob,
  submitWarrior
} from './service.js';

const PORT = Number.parseInt(process.env.LIVE_PORT || '8787', 10);
const BODY_LIMIT_BYTES = Number.parseInt(process.env.LIVE_BODY_LIMIT_BYTES || '65536', 10);
const RATE_LIMIT_WINDOW_MS = Number.parseInt(process.env.LIVE_RATE_WINDOW_MS || '60000', 10);
const RATE_LIMIT_MAX_REQ = Number.parseInt(process.env.LIVE_RATE_LIMIT_MAX_REQ || '120', 10);
const ENABLE_PROCESS_ENDPOINT = process.env.LIVE_ENABLE_PROCESS_ENDPOINT === '1';

const rateState = new Map();

function json(res, code, payload) {
  res.writeHead(code, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*'
  });
  res.end(JSON.stringify(payload));
}

function notFound(res) {
  json(res, 404, { ok: false, errors: ['not found'] });
}

function badRequest(res, message) {
  json(res, 400, { ok: false, errors: [message] });
}

function tooMany(res) {
  json(res, 429, { ok: false, errors: ['rate limit exceeded'] });
}

function checkRate(req) {
  const ip = req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const current = rateState.get(ip) || { count: 0, resetAt: now + RATE_LIMIT_WINDOW_MS };
  if (now > current.resetAt) {
    current.count = 0;
    current.resetAt = now + RATE_LIMIT_WINDOW_MS;
  }
  current.count += 1;
  rateState.set(ip, current);
  return current.count <= RATE_LIMIT_MAX_REQ;
}

function parseBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > BODY_LIMIT_BYTES) {
        reject(new Error(`payload too large (${size} > ${BODY_LIMIT_BYTES})`));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const text = Buffer.concat(chunks).toString('utf8');
        resolve(text ? JSON.parse(text) : {});
      } catch (error) {
        reject(error);
      }
    });
    req.on('error', reject);
  });
}

function pathMatch(pathname, prefix) {
  return pathname.startsWith(prefix) ? pathname.slice(prefix.length) : null;
}

export function startLiveServer() {
  initLiveDatastore();

  const server = http.createServer(async (req, res) => {
    if (req.method === 'OPTIONS') {
      res.writeHead(204, {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type,Idempotency-Key'
      });
      res.end();
      return;
    }

    if (!checkRate(req)) {
      tooMany(res);
      return;
    }

    const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    const { pathname } = url;

    try {
      if (req.method === 'GET' && pathname === '/api/live/health') {
        json(res, 200, { ok: true, status: 'healthy', stats: liveStats() });
        return;
      }

      if (req.method === 'POST' && pathname === '/api/live/warriors') {
        const body = await parseBody(req);
        const out = submitWarrior(body);
        json(res, out.ok ? 200 : 400, out);
        return;
      }

      if (req.method === 'POST' && pathname === '/api/live/matches') {
        const body = await parseBody(req);
        if (!body || typeof body !== 'object') {
          badRequest(res, 'expected JSON object with match spec');
          return;
        }
        const out = enqueueMatch(body.spec || body, {
          idempotencyKey: req.headers['idempotency-key'] || body.idempotencyKey || undefined
        });
        json(res, out.ok ? 200 : 400, out);
        return;
      }

      if (req.method === 'GET' && pathname === '/api/live/leaderboard') {
        const out = getLeaderboard();
        json(res, out.ok ? 200 : 400, out);
        return;
      }

      const matchId = pathMatch(pathname, '/api/live/matches/');
      if (req.method === 'GET' && matchId != null) {
        const out = getMatchStatus(matchId);
        json(res, out.ok ? 200 : 404, out);
        return;
      }

      const replayId = pathMatch(pathname, '/api/live/replays/');
      if (req.method === 'GET' && replayId != null) {
        const out = getReplay(replayId);
        json(res, out.ok ? 200 : 404, out);
        return;
      }

      if (req.method === 'POST' && pathname === '/api/live/jobs/process-one') {
        if (!ENABLE_PROCESS_ENDPOINT) {
          json(res, 403, { ok: false, errors: ['process endpoint disabled'] });
          return;
        }
        const out = processNextLiveJob();
        json(res, out.ok ? 200 : 500, out);
        return;
      }

      notFound(res);
    } catch (error) {
      json(res, 500, { ok: false, errors: [String(error.message || error)] });
    }
  });

  // There is no authentication, so stay unreachable from other machines.
  server.listen(PORT, '127.0.0.1', () => {
    // eslint-disable-next-line no-console
    console.log(`[live-server] listening on http://127.0.0.1:${PORT}`);
  });
  return server;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  startLiveServer();
}
