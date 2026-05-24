import crypto from 'node:crypto';

export function buildReplayPayload(matchId, trace) {
  return {
    matchId,
    trace
  };
}

export function serializeReplayPayload(payload) {
  return JSON.stringify(payload);
}

export function sha256Hex(text) {
  return crypto.createHash('sha256').update(text).digest('hex');
}

export function replayPayloadHash(payload) {
  return sha256Hex(serializeReplayPayload(payload));
}
