const STORAGE_KEY = 'quarrel.warriorLibrary.v1';
const VERSION = 1;

function nowIso() {
  return new Date().toISOString();
}

function slugify(value) {
  return String(value || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
}

function makeId(prefix, seed = '') {
  const salt = Math.random().toString(36).slice(2, 7);
  return `${prefix}-${slugify(seed) || 'warrior'}-${Date.now().toString(36)}-${salt}`;
}

export function validateWarriorDraft(draft) {
  const errors = [];
  const name = String(draft?.name || '').trim();
  const source = String(draft?.source || '');
  if (!name) errors.push('Name is required.');
  if (name.length > 64) errors.push('Name must be 64 characters or fewer.');
  if (!source.trim()) errors.push('Source is required.');
  if (source.length > 50_000) errors.push('Source is too large.');
  return errors;
}

export function makeWarriorRecord(draft, options = {}) {
  const timestamp = nowIso();
  return {
    id: options.id || makeId('w', draft.name),
    name: String(draft.name || '').trim(),
    source: String(draft.source || ''),
    description: String(draft.description || ''),
    tutorial: Boolean(options.tutorial),
    builtIn: Boolean(options.builtIn),
    createdAt: options.createdAt || timestamp,
    updatedAt: options.updatedAt || timestamp
  };
}

export function defaultWarriors() {
  return [
    makeWarriorRecord(
      {
        name: 'Imp',
        source: 'MOV 0, 1',
        description: 'The classic one-liner copier. Great baseline opponent.'
      },
      { id: 'builtin-imp', builtIn: true, tutorial: true }
    ),
    makeWarriorRecord(
      {
        name: 'Stone',
        source: ['ADD #4, 3', 'MOV 2, @2', 'JMP -2', 'DAT #0, #0'].join('\n'),
        description: 'The classic Dwarf: drops a DAT bomb on every fourth cell.'
      },
      { id: 'builtin-stone', builtIn: true, tutorial: true }
    ),
    makeWarriorRecord(
      {
        name: 'Gatekeeper',
        source: ['JMZ 2, 2', 'DAT #0, #0', 'JMP -2'].join('\n'),
        description: 'Small loop that demonstrates conditional flow.'
      },
      { id: 'builtin-gatekeeper', builtIn: true, tutorial: true }
    )
  ];
}

export function makeLibraryState(records = []) {
  return {
    version: VERSION,
    warriors: [...records]
  };
}

export function parseLibraryPayload(raw) {
  const parsed = JSON.parse(raw);
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Invalid library payload.');
  }
  if (!Array.isArray(parsed.warriors)) {
    throw new Error('Invalid library payload: missing warriors array.');
  }
  const warriors = parsed.warriors.map((w) => ({
    id: String(w.id || ''),
    name: String(w.name || ''),
    source: String(w.source || ''),
    description: String(w.description || ''),
    tutorial: Boolean(w.tutorial),
    builtIn: Boolean(w.builtIn),
    createdAt: String(w.createdAt || nowIso()),
    updatedAt: String(w.updatedAt || nowIso())
  }));
  return makeLibraryState(warriors);
}

export function loadLibrary(storage) {
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) {
      return makeLibraryState(defaultWarriors());
    }
    return parseLibraryPayload(raw);
  } catch {
    return makeLibraryState(defaultWarriors());
  }
}

export function saveLibrary(storage, library) {
  storage.setItem(STORAGE_KEY, JSON.stringify(library));
}

export function upsertWarrior(library, draft, options = {}) {
  const errors = validateWarriorDraft(draft);
  if (errors.length > 0) {
    return { ok: false, errors, library };
  }

  const existingIndex = library.warriors.findIndex((warrior) => warrior.id === options.id);
  if (existingIndex >= 0) {
    const existing = library.warriors[existingIndex];
    if (existing.builtIn && options.allowBuiltInEdit !== true) {
      return { ok: false, errors: ['Built-in warriors are read-only. Duplicate to edit.'], library };
    }
    const updated = {
      ...existing,
      name: draft.name.trim(),
      source: draft.source,
      description: String(draft.description || existing.description || ''),
      updatedAt: nowIso()
    };
    const warriors = [...library.warriors];
    warriors.splice(existingIndex, 1, updated);
    return { ok: true, errors: [], library: { ...library, warriors }, warrior: updated };
  }

  const fresh = makeWarriorRecord(draft, options);
  return {
    ok: true,
    errors: [],
    warrior: fresh,
    library: { ...library, warriors: [...library.warriors, fresh] }
  };
}

export function duplicateWarrior(library, warriorId) {
  const target = library.warriors.find((warrior) => warrior.id === warriorId);
  if (!target) return { ok: false, errors: ['Warrior not found.'], library };
  const copy = makeWarriorRecord(
    {
      name: `${target.name} Copy`,
      source: target.source,
      description: target.description
    },
    { builtIn: false, tutorial: false }
  );
  return {
    ok: true,
    errors: [],
    warrior: copy,
    library: { ...library, warriors: [...library.warriors, copy] }
  };
}

export function deleteWarrior(library, warriorId) {
  const target = library.warriors.find((warrior) => warrior.id === warriorId);
  if (!target) return { ok: false, errors: ['Warrior not found.'], library };
  if (target.builtIn) {
    return { ok: false, errors: ['Built-in warriors cannot be deleted.'], library };
  }
  return {
    ok: true,
    errors: [],
    library: {
      ...library,
      warriors: library.warriors.filter((warrior) => warrior.id !== warriorId)
    }
  };
}

export function exportWarrior(warrior) {
  return {
    filename: `${slugify(warrior.name) || 'warrior'}.red`,
    content: warrior.source
  };
}

export function parseImportedRedFile(filename, content) {
  const safeName = String(filename || 'Imported Warrior').replace(/\.red$/i, '').trim();
  const normalizedName = safeName || 'Imported Warrior';
  const normalizedSource = String(content || '');
  const errors = validateWarriorDraft({ name: normalizedName, source: normalizedSource });
  return {
    ok: errors.length === 0,
    errors,
    draft: {
      name: normalizedName,
      source: normalizedSource,
      description: 'Imported from .red file'
    }
  };
}

export function seedLibraryIfMissing(storage) {
  const raw = storage.getItem(STORAGE_KEY);
  if (raw) return loadLibrary(storage);
  const seeded = makeLibraryState(defaultWarriors());
  saveLibrary(storage, seeded);
  return seeded;
}

export { STORAGE_KEY };
