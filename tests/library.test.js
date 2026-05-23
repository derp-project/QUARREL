import test from 'node:test';
import assert from 'node:assert/strict';
import {
  exportWarrior,
  loadLibrary,
  parseImportedRedFile,
  saveLibrary,
  seedLibraryIfMissing,
  upsertWarrior
} from '../src/quarrel-ui/warriorLibrary.js';

function makeStorage() {
  const map = new Map();
  return {
    getItem(key) {
      return map.has(key) ? map.get(key) : null;
    },
    setItem(key, value) {
      map.set(key, String(value));
    }
  };
}

test('library seeds defaults and persists updates', () => {
  const storage = makeStorage();
  const seeded = seedLibraryIfMissing(storage);
  assert.ok(seeded.warriors.length >= 3);

  const created = upsertWarrior(seeded, { name: 'Tester', source: 'MOV 0, 1', description: '' });
  assert.equal(created.ok, true);
  saveLibrary(storage, created.library);

  const loaded = loadLibrary(storage);
  assert.ok(loaded.warriors.some((warrior) => warrior.name === 'Tester'));
});

test('import and export .red flow validates and preserves source', () => {
  const imported = parseImportedRedFile('my-warrior.red', 'MOV 0, 1');
  assert.equal(imported.ok, true);
  assert.equal(imported.draft.name, 'my-warrior');
  assert.equal(imported.draft.source, 'MOV 0, 1');

  const exported = exportWarrior({ name: imported.draft.name, source: imported.draft.source });
  assert.equal(exported.filename, 'my-warrior.red');
  assert.equal(exported.content, 'MOV 0, 1');
});

test('invalid import is rejected', () => {
  const imported = parseImportedRedFile('empty.red', '');
  assert.equal(imported.ok, false);
  assert.ok(imported.errors.length > 0);
});
