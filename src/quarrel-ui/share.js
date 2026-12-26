const PAYLOAD_VERSION = 1;

function encodeBase64Url(raw) {
  const utf8 = encodeURIComponent(raw).replace(/%([0-9A-F]{2})/g, (_, hex) =>
    String.fromCharCode(Number.parseInt(hex, 16))
  );
  let b64 = '';
  if (typeof btoa === 'function') {
    b64 = btoa(utf8);
  } else {
    b64 = Buffer.from(utf8, 'binary').toString('base64');
  }
  return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function decodeBase64Url(value) {
  const padded = String(value).replace(/-/g, '+').replace(/_/g, '/');
  const fixed = padded + '='.repeat((4 - (padded.length % 4)) % 4);
  let utf8 = '';
  if (typeof atob === 'function') {
    utf8 = atob(fixed);
  } else {
    utf8 = Buffer.from(fixed, 'base64').toString('binary');
  }
  const encoded = utf8
    .split('')
    .map((char) => `%${char.charCodeAt(0).toString(16).padStart(2, '0')}`)
    .join('');
  return decodeURIComponent(encoded);
}

export function encodeSharePayload(payload) {
  const wrapped = {
    v: PAYLOAD_VERSION,
    data: payload
  };
  return encodeBase64Url(JSON.stringify(wrapped));
}

export function decodeSharePayload(token) {
  const raw = decodeBase64Url(token);
  const parsed = JSON.parse(raw);
  if (!parsed || typeof parsed !== 'object' || typeof parsed.v !== 'number') {
    throw new Error('Invalid share payload.');
  }
  if (parsed.v !== PAYLOAD_VERSION) {
    throw new Error(`Unsupported payload version: ${parsed.v}.`);
  }
  return parsed.data;
}

export function makeSharePayload({ warriorA, warriorB, settings, seed }) {
  const encodedSettings = {
    coreSize: settings.coreSize,
    maxCycles: settings.maxCycles,
    processLimit: settings.processLimit
  };
  if (settings.maxLength != null) {
    encodedSettings.maxLength = settings.maxLength;
  }
  if (settings.minDistance != null) {
    encodedSettings.minDistance = settings.minDistance;
  }
  if (settings.instructionSet != null) {
    encodedSettings.instructionSet = settings.instructionSet;
  }
  if (settings.instructionProfile != null) {
    encodedSettings.instructionProfile = settings.instructionProfile;
  }
  if (settings.startPolicy != null) {
    encodedSettings.startPolicy = settings.startPolicy;
  }

  return {
    warriorA: {
      name: warriorA.name,
      source: warriorA.source
    },
    warriorB: {
      name: warriorB.name,
      source: warriorB.source
    },
    settings: encodedSettings,
    seed
  };
}

export function validateSharePayload(payload) {
  if (!payload || typeof payload !== 'object') return { ok: false, errors: ['Payload missing.'] };
  const errors = [];
  const hasWarrior = (w) => w && typeof w.name === 'string' && typeof w.source === 'string';
  if (!hasWarrior(payload.warriorA)) errors.push('Invalid warriorA payload.');
  if (!hasWarrior(payload.warriorB)) errors.push('Invalid warriorB payload.');
  if (!payload.settings || typeof payload.settings !== 'object') {
    errors.push('Invalid settings payload.');
  } else {
    ['coreSize', 'maxCycles', 'processLimit'].forEach((field) => {
      if (!Number.isFinite(Number(payload.settings[field]))) {
        errors.push(`Invalid settings.${field}`);
      }
    });
    ['maxLength', 'minDistance'].forEach((field) => {
      if (payload.settings[field] != null && !Number.isFinite(Number(payload.settings[field]))) {
        errors.push(`Invalid settings.${field}`);
      }
    });
    if (
      payload.settings.instructionSet != null &&
      !['cwg-84', 'icws-94'].includes(String(payload.settings.instructionSet))
    ) {
      errors.push('Invalid settings.instructionSet');
    }
    if (
      payload.settings.instructionProfile != null &&
      !['default', '94nop'].includes(String(payload.settings.instructionProfile))
    ) {
      errors.push('Invalid settings.instructionProfile');
    }
    if (
      payload.settings.startPolicy != null &&
      !['deterministic-fixed', 'seeded-randomized'].includes(String(payload.settings.startPolicy))
    ) {
      errors.push('Invalid settings.startPolicy');
    }
  }
  if (!Number.isFinite(Number(payload.seed))) {
    errors.push('Invalid seed.');
  }
  return { ok: errors.length === 0, errors };
}
