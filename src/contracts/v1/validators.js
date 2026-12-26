export const CONTRACT_VERSION = 'v1';

const HEX_64_RE = /^[a-f0-9]{64}$/i;
const ID_RE = /^[a-z0-9][a-z0-9._-]{0,127}$/i;
const HEX_40_RE = /^[a-f0-9]{40}$/i;

function isObject(value) {
  return value != null && typeof value === 'object' && !Array.isArray(value);
}

function isIsoDateString(value) {
  if (typeof value !== 'string' || value.length < 10) return false;
  const time = Date.parse(value);
  return Number.isFinite(time);
}

function isIntegerAtLeast(value, min) {
  return Number.isInteger(value) && value >= min;
}

function pushError(errors, path, message) {
  errors.push(`${path}: ${message}`);
}

function requireString(value, path, errors) {
  if (typeof value !== 'string' || value.trim() === '') {
    pushError(errors, path, 'expected non-empty string');
    return false;
  }
  return true;
}

/** IDs become file names and URL segments in every mode, so they must be a single safe path segment. */
function requireId(value, path, errors) {
  if (typeof value !== 'string' || !ID_RE.test(value)) {
    pushError(errors, path, 'expected 1-128 letters, digits, ".", "_" or "-", starting with a letter or digit');
    return false;
  }
  return true;
}

function requireEnum(value, options, path, errors) {
  if (!options.includes(value)) {
    pushError(errors, path, `expected one of ${options.join(', ')}`);
    return false;
  }
  return true;
}

function requireHex(value, regex, path, errors) {
  if (typeof value !== 'string' || !regex.test(value)) {
    pushError(errors, path, 'expected hex string with required length');
    return false;
  }
  return true;
}

function requireObject(value, path, errors) {
  if (!isObject(value)) {
    pushError(errors, path, 'expected object');
    return false;
  }
  return true;
}

function requireContractVersion(payload, errors) {
  if (!isObject(payload)) {
    pushError(errors, '$', 'expected object');
    return false;
  }
  if (payload.contractVersion !== CONTRACT_VERSION) {
    pushError(errors, 'contractVersion', `expected "${CONTRACT_VERSION}"`);
    return false;
  }
  return true;
}

export function validateWarriorSubmission(payload) {
  const errors = [];
  if (!requireContractVersion(payload, errors)) return { ok: false, errors };

  requireString(payload.submissionId, 'submissionId', errors);
  if (!isIsoDateString(payload.createdAt)) pushError(errors, 'createdAt', 'expected ISO date-time string');

  if (requireObject(payload.author, 'author', errors)) {
    requireEnum(payload.author.provider, ['github'], 'author.provider', errors);
    requireId(payload.author.login, 'author.login', errors);
    if (!Number.isFinite(payload.author.id)) pushError(errors, 'author.id', 'expected number');
  }

  if (requireObject(payload.warrior, 'warrior', errors)) {
    requireId(payload.warrior.warriorId, 'warrior.warriorId', errors);
    requireString(payload.warrior.name, 'warrior.name', errors);
    requireString(payload.warrior.source, 'warrior.source', errors);
    requireHex(payload.warrior.sourceSha256, HEX_64_RE, 'warrior.sourceSha256', errors);
    requireString(payload.warrior.rulesetVersion, 'warrior.rulesetVersion', errors);
  }

  if (requireObject(payload.provenance, 'provenance', errors)) {
    requireString(payload.provenance.repository, 'provenance.repository', errors);
    requireString(payload.provenance.ref, 'provenance.ref', errors);
    requireHex(payload.provenance.commitSha, HEX_40_RE, 'provenance.commitSha', errors);
  }

  return { ok: errors.length === 0, errors };
}

function validateWarriorRef(ref, path, errors) {
  if (!requireObject(ref, path, errors)) return;
  requireId(ref.warriorId, `${path}.warriorId`, errors);
  requireId(ref.ownerLogin, `${path}.ownerLogin`, errors);
  requireHex(ref.sourceSha256, HEX_64_RE, `${path}.sourceSha256`, errors);
}

/** Warriors must fit within their minimum distance, and two such distances within the core. */
function validateSpacing({ coreSize, maxLength, minDistance }, errors) {
  if (maxLength !== undefined && !isIntegerAtLeast(maxLength, 1)) {
    pushError(errors, 'settings.maxLength', 'expected integer >= 1');
  }
  if (minDistance === undefined) return;
  if (!isIntegerAtLeast(minDistance, 1) || minDistance * 2 > coreSize) {
    pushError(errors, 'settings.minDistance', 'expected integer from 1 to half of coreSize');
  } else if (maxLength === undefined || maxLength > minDistance) {
    pushError(errors, 'settings.minDistance', 'must be at least settings.maxLength, which is required with it');
  }
}

export function validateMatchSpec(payload) {
  const errors = [];
  if (!requireContractVersion(payload, errors)) return { ok: false, errors };

  requireId(payload.matchId, 'matchId', errors);
  requireEnum(payload.mode, ['local', 'postal', 'live'], 'mode', errors);
  requireString(payload.requestedBy, 'requestedBy', errors);
  if (!isIsoDateString(payload.requestedAt)) pushError(errors, 'requestedAt', 'expected ISO date-time string');
  requireString(payload.rulesetVersion, 'rulesetVersion', errors);
  if (!isIntegerAtLeast(payload.seed, 0)) pushError(errors, 'seed', 'expected integer >= 0');

  if (requireObject(payload.settings, 'settings', errors)) {
    if (!isIntegerAtLeast(payload.settings.coreSize, 1)) pushError(errors, 'settings.coreSize', 'expected integer >= 1');
    if (!isIntegerAtLeast(payload.settings.maxCycles, 1)) pushError(errors, 'settings.maxCycles', 'expected integer >= 1');
    if (!isIntegerAtLeast(payload.settings.processLimit, 1)) {
      pushError(errors, 'settings.processLimit', 'expected integer >= 1');
    }
    validateSpacing(payload.settings, errors);
    if (
      payload.settings.instructionSet != null &&
      !['cwg-84', 'icws-94'].includes(payload.settings.instructionSet)
    ) {
      pushError(errors, 'settings.instructionSet', 'expected one of cwg-84, icws-94');
    }
    if (
      payload.settings.instructionProfile != null &&
      !['default', '94nop'].includes(payload.settings.instructionProfile)
    ) {
      pushError(errors, 'settings.instructionProfile', 'expected one of default, 94nop');
    }
    if (payload.settings.instructionSet === 'cwg-84' && payload.settings.instructionProfile === '94nop') {
      pushError(errors, 'settings.instructionProfile', '94nop profile is only valid with icws-94');
    }
    if (
      payload.settings.startPolicy != null &&
      !['deterministic-fixed', 'seeded-randomized'].includes(payload.settings.startPolicy)
    ) {
      pushError(errors, 'settings.startPolicy', 'expected one of deterministic-fixed, seeded-randomized');
    }
  }

  validateWarriorRef(payload.warriorARef, 'warriorARef', errors);
  validateWarriorRef(payload.warriorBRef, 'warriorBRef', errors);

  return { ok: errors.length === 0, errors };
}

export function validateReplayRef(payload) {
  const errors = [];
  if (!requireContractVersion(payload, errors)) return { ok: false, errors };

  requireString(payload.replayId, 'replayId', errors);
  requireString(payload.matchId, 'matchId', errors);
  requireEnum(payload.traceFormat, ['quarrel-replay-v1', 'quarrel-trace-v1', 'quarrel-trace-v2'], 'traceFormat', errors);
  requireHex(payload.traceSha256, HEX_64_RE, 'traceSha256', errors);
  if (!isIntegerAtLeast(payload.frameCount, 0)) pushError(errors, 'frameCount', 'expected integer >= 0');
  if (!isIntegerAtLeast(payload.eventCount, 0)) pushError(errors, 'eventCount', 'expected integer >= 0');

  if (requireObject(payload.storage, 'storage', errors)) {
    requireEnum(payload.storage.provider, ['github-artifact', 'github-pages', 'http'], 'storage.provider', errors);
    requireString(payload.storage.uri, 'storage.uri', errors);
    if (!(payload.storage.expiresAt === null || isIsoDateString(payload.storage.expiresAt))) {
      pushError(errors, 'storage.expiresAt', 'expected ISO date-time string or null');
    }
  }

  return { ok: errors.length === 0, errors };
}

export function validateMatchResult(payload) {
  const errors = [];
  if (!requireContractVersion(payload, errors)) return { ok: false, errors };

  requireString(payload.matchId, 'matchId', errors);
  requireHex(payload.specSha256, HEX_64_RE, 'specSha256', errors);
  requireEnum(payload.status, ['completed', 'failed'], 'status', errors);
  requireString(payload.simulatorVersion, 'simulatorVersion', errors);
  if (!isIsoDateString(payload.generatedAt)) pushError(errors, 'generatedAt', 'expected ISO date-time string');

  if (requireObject(payload.generatedBy, 'generatedBy', errors)) {
    requireEnum(payload.generatedBy.system, ['github-actions', 'live-worker', 'local'], 'generatedBy.system', errors);
    requireString(payload.generatedBy.runId, 'generatedBy.runId', errors);
    requireHex(payload.generatedBy.commitSha, HEX_40_RE, 'generatedBy.commitSha', errors);
  }

  // A failed match was never played, so it has errors instead of a winner and replay.
  if (payload.status === 'failed') {
    requireEnum(payload.reason, ['error'], 'reason', errors);
    if (!Array.isArray(payload.errors) || payload.errors.length === 0) {
      pushError(errors, 'errors', 'expected non-empty array');
    }
    return { ok: errors.length === 0, errors };
  }

  requireEnum(payload.winner, ['A', 'B', 'draw'], 'winner', errors);
  requireEnum(payload.reason, ['elimination', 'cycle_limit', 'mutual_destruction'], 'reason', errors);
  if (!isIntegerAtLeast(payload.cycles, 0)) pushError(errors, 'cycles', 'expected integer >= 0');
  if (payload.replayRef != null) {
    const replayValidation = validateReplayRef(payload.replayRef);
    replayValidation.errors.forEach((entry) => {
      errors.push(`replayRef.${entry}`);
    });
  } else {
    pushError(errors, 'replayRef', 'expected object');
  }

  return { ok: errors.length === 0, errors };
}

export function validateLeaderboardEntry(payload) {
  const errors = [];
  if (!requireContractVersion(payload, errors)) return { ok: false, errors };

  requireString(payload.ladderId, 'ladderId', errors);
  requireString(payload.season, 'season', errors);
  if (!isIntegerAtLeast(payload.rank, 1)) pushError(errors, 'rank', 'expected integer >= 1');
  requireString(payload.warriorId, 'warriorId', errors);
  requireString(payload.ownerLogin, 'ownerLogin', errors);
  if (!Number.isFinite(payload.rating)) pushError(errors, 'rating', 'expected number');
  if (!isIntegerAtLeast(payload.wins, 0)) pushError(errors, 'wins', 'expected integer >= 0');
  if (!isIntegerAtLeast(payload.losses, 0)) pushError(errors, 'losses', 'expected integer >= 0');
  if (!isIntegerAtLeast(payload.draws, 0)) pushError(errors, 'draws', 'expected integer >= 0');
  if (!isIntegerAtLeast(payload.matchesPlayed, 0)) {
    pushError(errors, 'matchesPlayed', 'expected integer >= 0');
  }
  if (payload.matchesPlayed !== payload.wins + payload.losses + payload.draws) {
    pushError(errors, 'matchesPlayed', 'must equal wins + losses + draws');
  }
  if (!isIsoDateString(payload.updatedAt)) pushError(errors, 'updatedAt', 'expected ISO date-time string');

  return { ok: errors.length === 0, errors };
}

const VALIDATORS = Object.freeze({
  WarriorSubmission: validateWarriorSubmission,
  MatchSpec: validateMatchSpec,
  MatchResult: validateMatchResult,
  ReplayRef: validateReplayRef,
  LeaderboardEntry: validateLeaderboardEntry
});

export function validateContract(contractName, payload) {
  const validator = VALIDATORS[contractName];
  if (!validator) {
    return { ok: false, errors: [`unknown contract: ${contractName}`] };
  }
  return validator(payload);
}

export const CONTRACT_VALIDATORS = VALIDATORS;
