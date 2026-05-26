import test from 'node:test';
import assert from 'node:assert/strict';
import {
  UI_STATE_STORAGE_KEY,
  loadUiState,
  normalizeUiState,
  saveUiState
} from '../src/quarrel-ui/sessionState.js';

function makeStorage(seed = undefined) {
  const map = new Map();
  if (seed != null) {
    map.set(UI_STATE_STORAGE_KEY, seed);
  }
  return {
    getItem(key) {
      return map.has(key) ? map.get(key) : null;
    },
    setItem(key, value) {
      map.set(key, String(value));
    }
  };
}

test('normalizeUiState clamps and sanitizes values', () => {
  const normalized = normalizeUiState({
    activeTab: 'elsewhere',
    activeMode: 'mystery',
    coreSize: '99999',
    maxCycles: '-1',
    processLimit: '0',
    seed: 'not-a-number',
    startPolicy: 'weird',
    instructionSet: 'invalid',
    speed: 7
  });

  assert.equal(normalized.activeTab, 'arena');
  assert.equal(normalized.activeMode, 'local');
  assert.equal(normalized.coreSize, 1024);
  assert.equal(normalized.maxCycles, 50);
  assert.equal(normalized.processLimit, 1);
  assert.equal(normalized.seed, 0);
  assert.equal(normalized.startPolicy, 'deterministic-fixed');
  assert.equal(normalized.instructionSet, 'icws-94');
  assert.equal(normalized.speed, 8);
});

test('normalizeUiState keeps -1 seed sentinel and seeded-randomized policy', () => {
  const normalized = normalizeUiState({
    seed: -1,
    startPolicy: 'seeded-randomized'
  });
  assert.equal(normalized.seed, -1);
  assert.equal(normalized.startPolicy, 'seeded-randomized');
});

test('loadUiState falls back and marks repaired for invalid payloads', () => {
  const storage = makeStorage('{bad json');
  const loaded = loadUiState(storage);
  assert.equal(loaded.state.activeMode, 'local');
  assert.equal(loaded.state.maxCycles, 600);
  assert.equal(loaded.repaired, true);
});

test('saveUiState persists normalized payload', () => {
  const storage = makeStorage();
  const saved = saveUiState(storage, {
    activeTab: 'configuration',
    activeMode: 'postal',
    coreSize: 256,
    maxCycles: 900,
    processLimit: 48,
    seed: 123,
    startPolicy: 'seeded-randomized',
    instructionSet: 'cwg-84',
    speed: 2
  });

  assert.equal(saved.activeTab, 'configuration');
  assert.equal(saved.activeMode, 'postal');

  const loaded = loadUiState(storage);
  assert.equal(loaded.repaired, false);
  assert.deepEqual(loaded.state, saved);
});
