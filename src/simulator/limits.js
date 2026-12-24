import { DEFAULT_SETTINGS } from './types.js';

/** Default ceiling for ranked matches: roughly 10 MB of replay JSON. */
export const DEFAULT_MAX_TRACE_CELLS = 1_000_000;

/**
 * Upper bound on the values recorded in a trace. Every frame stores all core cells plus
 * both process queues, so this tracks memory use and replay size.
 */
export function estimateTraceCells(settings = {}) {
  const { coreSize, maxCycles, processLimit } = { ...DEFAULT_SETTINGS, ...settings };
  return maxCycles * (coreSize + 2 * Math.min(processLimit, maxCycles));
}

/** Returns an error message when a match would record too much, otherwise null. */
export function traceLimitError(settings, maxTraceCells = DEFAULT_MAX_TRACE_CELLS) {
  const cells = estimateTraceCells(settings);
  if (cells <= maxTraceCells) return null;
  return `Match settings are too large to replay (${cells} trace cells; the limit is ${maxTraceCells}). Lower coreSize, maxCycles or processLimit.`;
}
