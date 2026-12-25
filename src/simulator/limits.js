import { DEFAULT_SETTINGS } from './types.js';

/**
 * Largest match the app will play. This covers standard settings: 8000 cells, 8000 processes and
 * 80,000 cycles, which is 160,000 turns here.
 */
export const MATCH_LIMITS = Object.freeze({
  maxCoreSize: 8192,
  maxTurns: 160_000,
  maxProcesses: 8192
});

const LIMITED_SETTINGS = Object.freeze({
  coreSize: 'maxCoreSize',
  maxCycles: 'maxTurns',
  processLimit: 'maxProcesses'
});

/**
 * Returns an error message when settings exceed the limits, otherwise null. A policy can lower
 * the app's limits but not raise them, so every ranked replay can be opened in the browser.
 */
export function settingsLimitError(settings = {}, policy = {}) {
  const requested = { ...DEFAULT_SETTINGS, ...settings };
  const problems = Object.entries(LIMITED_SETTINGS).flatMap(([field, key]) => {
    // Ignore malformed policy values; comparing against NaN would let everything through.
    const limit = Number.isFinite(policy[key]) ? Math.min(MATCH_LIMITS[key], policy[key]) : MATCH_LIMITS[key];
    return requested[field] > limit ? [`${field} ${requested[field]} (limit ${limit})`] : [];
  });
  return problems.length > 0 ? `Match settings are too large: ${problems.join(', ')}.` : null;
}
