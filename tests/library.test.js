import test from 'node:test';
import assert from 'node:assert/strict';
import {
  exportWarrior,
  findSavedWarrior,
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

test('saving finds your warrior of the same name, and never a built-in', () => {
  const builtIns = seedLibraryIfMissing(makeStorage());
  assert.equal(findSavedWarrior(builtIns, 'Imp'), null);

  const first = upsertWarrior(builtIns, { name: 'Imp', source: 'MOV 0, 1' });
  const second = upsertWarrior(first.library, { name: 'Imp', source: 'MOV 0, 2' });
  assert.equal(findSavedWarrior(second.library, ' Imp ').id, second.warrior.id);
  assert.equal(findSavedWarrior(second.library, 'Imp', first.warrior.id).id, first.warrior.id);
  assert.equal(findSavedWarrior(second.library, 'Other', first.warrior.id), null);

  const edited = { name: 'Imp', source: 'MOV 0, 3' };
  const updated = upsertWarrior(second.library, edited, { id: second.warrior.id });
  assert.equal(updated.library.warriors.length, second.library.warriors.length);
  assert.equal(findSavedWarrior(updated.library, 'Imp').source, 'MOV 0, 3');
});
