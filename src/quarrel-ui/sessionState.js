import { MATCH_LIMITS } from '../simulator/limits.js';
import { RANKED_RULESET } from '../simulator/rulesets.js';
import { clampInt } from '../simulator/types.js';

export const UI_STATE_STORAGE_KEY = 'quarrel.uiState.v1';

const VERSION = 1;
const ALLOWED_MODES = new Set(['local', 'postal', 'live']);
const ALLOWED_TABS = new Set(['arena', 'configuration']);
const ALLOWED_CONFIG_PANES = new Set(['warrior', 'postal']);
const ALLOWED_SPEEDS = new Set([1, 2, 4, 8, 64, 512]);

/** Local play starts on the ranked rules, so what works here works on the ladder. */
export function makeDefaultUiState() {
  const { coreSize, maxCycles, processLimit, maxLength, minDistance, instructionSet, startPolicy } =
    RANKED_RULESET.settings;
  return {
    version: VERSION,
    activeTab: 'arena',
    activeConfigPane: 'warrior',
    activeMode: 'local',
    coreSize,
    maxCycles,
    processLimit,
    maxLength,
    minDistance,
    seed: 0,
    instructionSet,
    startPolicy,
    speed: 64
  };
}

function normalizeSpeed(value, fallback = 1) {
  const parsed = clampInt(value, fallback, 1, 512);
  if (ALLOWED_SPEEDS.has(parsed)) return parsed;
  if (parsed <= 1) return 1;
  if (parsed <= 2) return 2;
  if (parsed <= 4) return 4;
  if (parsed <= 8) return 8;
  return parsed <= 64 ? 64 : 512;
}

export function normalizeUiState(raw = {}, fallback = makeDefaultUiState()) {
  const source = raw && typeof raw === 'object' ? raw : {};
  const activeTab = String(source.activeTab || fallback.activeTab);
  const activeConfigPane = String(source.activeConfigPane || fallback.activeConfigPane);
  const activeMode = String(source.activeMode || fallback.activeMode);
  const instructionSet = String(source.instructionSet || fallback.instructionSet);
  const startPolicy = String(source.startPolicy || fallback.startPolicy);
  const coreSize = clampInt(source.coreSize, fallback.coreSize, 32, MATCH_LIMITS.maxCoreSize);
  // Both warriors must fit, so these shrink with the core.
  const minDistance = clampInt(source.minDistance, Math.min(fallback.minDistance, coreSize >> 1), 1, coreSize >> 1);
  const maxLength = clampInt(source.maxLength, Math.min(fallback.maxLength, minDistance), 1, minDistance);

  return {
    version: VERSION,
    activeTab: ALLOWED_TABS.has(activeTab) ? activeTab : fallback.activeTab,
    activeConfigPane: ALLOWED_CONFIG_PANES.has(activeConfigPane) ? activeConfigPane : fallback.activeConfigPane,
    activeMode: ALLOWED_MODES.has(activeMode) ? activeMode : fallback.activeMode,
    coreSize,
    maxCycles: clampInt(source.maxCycles, fallback.maxCycles, 50, MATCH_LIMITS.maxTurns),
    processLimit: clampInt(source.processLimit, fallback.processLimit, 1, MATCH_LIMITS.maxProcesses),
    maxLength,
    minDistance,
    seed: clampInt(source.seed, fallback.seed, -1, 9_999_999),
    instructionSet: instructionSet === 'cwg-84' ? 'cwg-84' : 'icws-94',
    startPolicy: startPolicy === 'seeded-randomized' ? 'seeded-randomized' : 'deterministic-fixed',
    speed: normalizeSpeed(source.speed, fallback.speed)
  };
}

export function loadUiState(storage) {
  const fallback = makeDefaultUiState();
  try {
    const raw = storage.getItem(UI_STATE_STORAGE_KEY);
    if (!raw) {
      return { state: fallback, repaired: false };
    }
    const parsed = JSON.parse(raw);
    const normalized = normalizeUiState(parsed, fallback);
    const repaired = JSON.stringify(parsed) !== JSON.stringify(normalized);
    return { state: normalized, repaired };
  } catch {
    return { state: fallback, repaired: true };
  }
}

export function saveUiState(storage, uiState) {
  const normalized = normalizeUiState(uiState);
  storage.setItem(UI_STATE_STORAGE_KEY, JSON.stringify(normalized));
  return normalized;
}
