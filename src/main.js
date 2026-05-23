import './style.css';
import { runMatch } from './mars-vm/trace.js';
import { clampInt } from './simulator/types.js';
import {
  deleteWarrior,
  duplicateWarrior,
  exportWarrior,
  parseImportedRedFile,
  saveLibrary,
  seedLibraryIfMissing,
  upsertWarrior
} from './quarrel-ui/warriorLibrary.js';
import {
  decodeSharePayload,
  encodeSharePayload,
  makeSharePayload,
  validateSharePayload
} from './quarrel-ui/share.js';

const app = document.querySelector('#app');

app.innerHTML = `
  <main class="shell">
    <header class="hero">
      <p class="eyebrow">QUARREL MVP</p>
      <h1>Redcode Arena</h1>
      <p class="lede">Paste two warriors, run a deterministic duel, and scrub through the memory carnage.</p>
    </header>

    <section class="panel controls">
      <div class="field">
        <label for="core-size">Core Size</label>
        <input id="core-size" type="number" min="32" max="1024" value="128" />
      </div>
      <div class="field">
        <label for="max-cycles">Max Cycles</label>
        <input id="max-cycles" type="number" min="50" max="10000" value="600" />
      </div>
      <div class="field">
        <label for="process-limit">Process Limit</label>
        <input id="process-limit" type="number" min="1" max="256" value="32" />
      </div>
      <div class="field">
        <label for="seed">Seed</label>
        <input id="seed" type="number" min="0" max="9999999" value="0" />
      </div>
      <div class="field actions">
        <button id="compile-run" class="primary">Compile + Run</button>
        <button id="copy-share">Copy Share Link</button>
      </div>
    </section>

    <section class="editors">
      <article class="panel">
        <h2>Warrior A</h2>
        <input id="name-a" value="Alpha" />
        <textarea id="src-a" spellcheck="false"></textarea>
      </article>
      <article class="panel">
        <h2>Warrior B</h2>
        <input id="name-b" value="Bravo" />
        <textarea id="src-b" spellcheck="false"></textarea>
      </article>
    </section>

    <section class="panel library">
      <h2>Warrior Library</h2>
      <p class="hint">Built-ins are read-only. Duplicate one to customize your own variant.</p>
      <select id="library-list" size="7"></select>
      <div class="library-actions">
        <button id="load-a">Load -> A</button>
        <button id="load-b">Load -> B</button>
        <button id="save-a">Save A</button>
        <button id="save-b">Save B</button>
        <button id="new-warrior">New</button>
        <button id="rename-warrior">Rename</button>
        <button id="duplicate-warrior">Duplicate</button>
        <button id="delete-warrior">Delete</button>
        <button id="export-warrior">Export .red</button>
        <button id="import-warrior">Import .red</button>
      </div>
      <input id="import-input" type="file" accept=".red,.txt,text/plain" hidden />
      <p id="library-message" class="hint"></p>
    </section>

    <section class="panel playback">
      <div class="playback-row">
        <button id="step-btn">Step</button>
        <button id="run-btn">Run</button>
        <button id="pause-btn">Pause</button>
        <button id="reset-btn">Reset</button>
        <label>
          <span>Speed</span>
          <select id="speed-select">
            <option value="1">1x</option>
            <option value="2">2x</option>
            <option value="4">4x</option>
            <option value="8">8x</option>
          </select>
        </label>
        <label class="range-wrap">
          <span>Frame</span>
          <input id="frame-slider" type="range" min="0" max="0" value="0" />
        </label>
      </div>
      <p id="status-line">No match loaded yet.</p>
    </section>

    <section class="panel">
      <h2>Memory Core</h2>
      <div id="memory-grid" class="memory-grid"></div>
      <p class="hint">Cell tint shows current owner. Bright pulse marks current instruction pointer. Outline marks recent writes.</p>
    </section>

    <section class="panel">
      <h2>Results</h2>
      <div id="results">Run a match to see winner and termination reason.</div>
      <pre id="diagnostics" class="diagnostics"></pre>
    </section>
  </main>
`;

const els = {
  srcA: document.querySelector('#src-a'),
  srcB: document.querySelector('#src-b'),
  nameA: document.querySelector('#name-a'),
  nameB: document.querySelector('#name-b'),
  coreSize: document.querySelector('#core-size'),
  maxCycles: document.querySelector('#max-cycles'),
  processLimit: document.querySelector('#process-limit'),
  seed: document.querySelector('#seed'),
  compileRun: document.querySelector('#compile-run'),
  copyShare: document.querySelector('#copy-share'),
  step: document.querySelector('#step-btn'),
  run: document.querySelector('#run-btn'),
  pause: document.querySelector('#pause-btn'),
  reset: document.querySelector('#reset-btn'),
  speed: document.querySelector('#speed-select'),
  slider: document.querySelector('#frame-slider'),
  status: document.querySelector('#status-line'),
  grid: document.querySelector('#memory-grid'),
  results: document.querySelector('#results'),
  diagnostics: document.querySelector('#diagnostics')
};

const libraryEls = {
  list: document.querySelector('#library-list'),
  loadA: document.querySelector('#load-a'),
  loadB: document.querySelector('#load-b'),
  saveA: document.querySelector('#save-a'),
  saveB: document.querySelector('#save-b'),
  newWarrior: document.querySelector('#new-warrior'),
  renameWarrior: document.querySelector('#rename-warrior'),
  duplicateWarrior: document.querySelector('#duplicate-warrior'),
  deleteWarrior: document.querySelector('#delete-warrior'),
  exportWarrior: document.querySelector('#export-warrior'),
  importWarrior: document.querySelector('#import-warrior'),
  importInput: document.querySelector('#import-input'),
  message: document.querySelector('#library-message')
};

const state = {
  library: seedLibraryIfMissing(window.localStorage),
  selectedWarriorId: null,
  match: null,
  frame: 0,
  timer: null,
  cells: []
};

function getSeed() {
  return clampInt(els.seed.value, 0, 0, 9_999_999);
}

function getPlaybackIntervalMs() {
  const speed = clampInt(els.speed.value, 1, 1, 8);
  return Math.max(20, Math.floor(85 / speed));
}

function currentShareUrl() {
  const settings = getSettings();
  const payload = makeSharePayload({
    warriorA: { name: els.nameA.value.trim() || 'Warrior A', source: els.srcA.value },
    warriorB: { name: els.nameB.value.trim() || 'Warrior B', source: els.srcB.value },
    settings,
    seed: getSeed()
  });
  const encoded = encodeSharePayload(payload);
  const url = new URL(window.location.href);
  url.searchParams.set('q', encoded);
  return url.toString();
}

function applySharePayload(payload) {
  const validity = validateSharePayload(payload);
  if (!validity.ok) {
    els.diagnostics.textContent = validity.errors.join('\n');
    return;
  }
  els.nameA.value = payload.warriorA.name;
  els.srcA.value = payload.warriorA.source;
  els.nameB.value = payload.warriorB.name;
  els.srcB.value = payload.warriorB.source;
  els.coreSize.value = String(payload.settings.coreSize);
  els.maxCycles.value = String(payload.settings.maxCycles);
  els.processLimit.value = String(payload.settings.processLimit);
  els.seed.value = String(payload.seed);
}

function hydrateFromUrl() {
  const token = new URL(window.location.href).searchParams.get('q');
  if (!token) return;
  try {
    const payload = decodeSharePayload(token);
    applySharePayload(payload);
    setLibraryMessage('Loaded warriors/settings from shared URL.');
  } catch (error) {
    els.diagnostics.textContent = `Could not decode shared URL payload: ${error.message}`;
  }
}

function librarySelection() {
  return state.library.warriors.find((warrior) => warrior.id === state.selectedWarriorId) || null;
}

function setLibraryMessage(message, isError = false) {
  libraryEls.message.textContent = message;
  libraryEls.message.classList.toggle('error', isError);
}

function persistLibrary() {
  saveLibrary(window.localStorage, state.library);
}

function renderLibrary() {
  const selected = state.selectedWarriorId;
  libraryEls.list.innerHTML = '';
  state.library.warriors.forEach((warrior) => {
    const option = document.createElement('option');
    const tags = [warrior.builtIn ? 'built-in' : 'custom', warrior.tutorial ? 'tutorial' : null]
      .filter(Boolean)
      .join(', ');
    option.value = warrior.id;
    option.textContent = `${warrior.name} (${tags})`;
    if (selected === warrior.id) {
      option.selected = true;
    }
    libraryEls.list.appendChild(option);
  });

  if (!state.selectedWarriorId && state.library.warriors.length > 0) {
    state.selectedWarriorId = state.library.warriors[0].id;
    libraryEls.list.value = state.selectedWarriorId;
  }
}

function putWarriorInSlot(warrior, slot) {
  if (!warrior) return;
  if (slot === 'A') {
    els.nameA.value = warrior.name;
    els.srcA.value = warrior.source;
  } else {
    els.nameB.value = warrior.name;
    els.srcB.value = warrior.source;
  }
}

function addWarriorFromSlot(slot) {
  const draft =
    slot === 'A'
      ? { name: els.nameA.value, source: els.srcA.value, description: 'Saved from Warrior A editor' }
      : { name: els.nameB.value, source: els.srcB.value, description: 'Saved from Warrior B editor' };
  const result = upsertWarrior(state.library, draft);
  if (!result.ok) {
    setLibraryMessage(result.errors.join(' '), true);
    return;
  }
  state.library = result.library;
  state.selectedWarriorId = result.warrior.id;
  persistLibrary();
  renderLibrary();
  setLibraryMessage(`Saved "${result.warrior.name}" to library.`);
}

function downloadText(filename, content) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const href = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = href;
  anchor.download = filename;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(href);
}

function initLibraryHandlers() {
  renderLibrary();
  const defaults = state.library.warriors;
  if (defaults.length >= 2) {
    putWarriorInSlot(defaults[0], 'A');
    putWarriorInSlot(defaults[1], 'B');
  } else if (defaults.length === 1) {
    putWarriorInSlot(defaults[0], 'A');
  }

  libraryEls.list.addEventListener('change', () => {
    state.selectedWarriorId = libraryEls.list.value || null;
    const selected = librarySelection();
    if (selected) {
      setLibraryMessage(selected.description || `Selected "${selected.name}".`);
    }
  });

  libraryEls.loadA.addEventListener('click', () => {
    const selected = librarySelection();
    if (!selected) {
      setLibraryMessage('Select a warrior first.', true);
      return;
    }
    putWarriorInSlot(selected, 'A');
    setLibraryMessage(`Loaded "${selected.name}" into Warrior A.`);
  });

  libraryEls.loadB.addEventListener('click', () => {
    const selected = librarySelection();
    if (!selected) {
      setLibraryMessage('Select a warrior first.', true);
      return;
    }
    putWarriorInSlot(selected, 'B');
    setLibraryMessage(`Loaded "${selected.name}" into Warrior B.`);
  });

  libraryEls.saveA.addEventListener('click', () => addWarriorFromSlot('A'));
  libraryEls.saveB.addEventListener('click', () => addWarriorFromSlot('B'));

  libraryEls.newWarrior.addEventListener('click', () => {
    const name = window.prompt('Name for new warrior?', 'New Warrior');
    if (name == null) return;
    const draft = { name, source: 'DAT #0, #0', description: 'New warrior' };
    const result = upsertWarrior(state.library, draft);
    if (!result.ok) {
      setLibraryMessage(result.errors.join(' '), true);
      return;
    }
    state.library = result.library;
    state.selectedWarriorId = result.warrior.id;
    persistLibrary();
    renderLibrary();
    putWarriorInSlot(result.warrior, 'A');
    setLibraryMessage(`Created "${result.warrior.name}".`);
  });

  libraryEls.renameWarrior.addEventListener('click', () => {
    const selected = librarySelection();
    if (!selected) {
      setLibraryMessage('Select a warrior first.', true);
      return;
    }
    const updatedName = window.prompt('Rename warrior', selected.name);
    if (updatedName == null) return;
    const result = upsertWarrior(
      state.library,
      {
        name: updatedName,
        source: selected.source,
        description: selected.description
      },
      { id: selected.id }
    );
    if (!result.ok) {
      setLibraryMessage(result.errors.join(' '), true);
      return;
    }
    state.library = result.library;
    persistLibrary();
    renderLibrary();
    setLibraryMessage(`Renamed warrior to "${result.warrior.name}".`);
  });

  libraryEls.duplicateWarrior.addEventListener('click', () => {
    const selected = librarySelection();
    if (!selected) {
      setLibraryMessage('Select a warrior first.', true);
      return;
    }
    const result = duplicateWarrior(state.library, selected.id);
    if (!result.ok) {
      setLibraryMessage(result.errors.join(' '), true);
      return;
    }
    state.library = result.library;
    state.selectedWarriorId = result.warrior.id;
    persistLibrary();
    renderLibrary();
    setLibraryMessage(`Duplicated to "${result.warrior.name}".`);
  });

  libraryEls.deleteWarrior.addEventListener('click', () => {
    const selected = librarySelection();
    if (!selected) {
      setLibraryMessage('Select a warrior first.', true);
      return;
    }
    const result = deleteWarrior(state.library, selected.id);
    if (!result.ok) {
      setLibraryMessage(result.errors.join(' '), true);
      return;
    }
    state.library = result.library;
    state.selectedWarriorId = state.library.warriors[0]?.id || null;
    persistLibrary();
    renderLibrary();
    setLibraryMessage(`Deleted "${selected.name}".`);
  });

  libraryEls.exportWarrior.addEventListener('click', () => {
    const selected = librarySelection();
    if (!selected) {
      setLibraryMessage('Select a warrior first.', true);
      return;
    }
    const file = exportWarrior(selected);
    downloadText(file.filename, file.content);
    setLibraryMessage(`Exported ${file.filename}.`);
  });

  libraryEls.importWarrior.addEventListener('click', () => {
    libraryEls.importInput.click();
  });

  libraryEls.importInput.addEventListener('change', async () => {
    const file = libraryEls.importInput.files?.[0];
    libraryEls.importInput.value = '';
    if (!file) return;
    const text = await file.text();
    const imported = parseImportedRedFile(file.name, text);
    if (!imported.ok) {
      setLibraryMessage(imported.errors.join(' '), true);
      return;
    }
    const result = upsertWarrior(state.library, imported.draft);
    if (!result.ok) {
      setLibraryMessage(result.errors.join(' '), true);
      return;
    }
    state.library = result.library;
    state.selectedWarriorId = result.warrior.id;
    persistLibrary();
    renderLibrary();
    setLibraryMessage(`Imported "${result.warrior.name}".`);
  });
}

function getSettings() {
  return {
    coreSize: clampInt(els.coreSize.value, 128, 32, 1024),
    maxCycles: clampInt(els.maxCycles.value, 600, 50, 10000),
    processLimit: clampInt(els.processLimit.value, 32, 1, 256)
  };
}

function pausePlayback() {
  if (state.timer) {
    window.clearInterval(state.timer);
    state.timer = null;
  }
}

function ensureGrid(size) {
  if (state.cells.length === size) return;
  state.cells = [];
  els.grid.innerHTML = '';
  const cols = Math.ceil(Math.sqrt(size));
  els.grid.style.setProperty('--cols', String(cols));

  for (let i = 0; i < size; i += 1) {
    const cell = document.createElement('div');
    cell.className = 'cell';
    cell.textContent = 'DAT';
    cell.title = `Cell ${i}`;
    state.cells.push(cell);
    els.grid.appendChild(cell);
  }
}

function renderResults(trace, seed) {
  const { result, settings } = trace;
  const winner =
    result.winnerId == null
      ? 'Draw'
      : result.winnerId === 0
        ? els.nameA.value.trim() || 'Warrior A'
        : els.nameB.value.trim() || 'Warrior B';
  const reasonMap = {
    elimination: 'by elimination',
    mutual_destruction: 'mutual destruction',
    cycle_limit: 'cycle limit reached'
  };
  els.results.innerHTML = `
    <p><strong>Winner:</strong> ${winner}</p>
    <p><strong>Reason:</strong> ${reasonMap[result.reason] ?? result.reason}</p>
    <p><strong>Cycles:</strong> ${result.cycles}</p>
    <p><strong>Seed:</strong> ${seed}</p>
    <p><strong>Settings:</strong> core ${settings.coreSize}, max cycles ${settings.maxCycles}, process limit ${settings.processLimit}</p>
  `;
}

function renderFrame(index) {
  if (!state.match) return;
  const trace = state.match.trace;
  const frame = trace.frames[index];
  if (!frame) return;

  state.frame = index;
  els.slider.value = String(index);

  const pointers = new Map();
  frame.processes.forEach((process) => {
    process.queue.forEach((pc) => {
      pointers.set(pc, process.warriorId);
    });
  });

  for (let i = 0; i < state.cells.length; i += 1) {
    const cell = state.cells[i];
    const owner = frame.owners[i];
    const opcode = frame.opcodes[i] || 'DAT';
    cell.textContent = opcode;
    cell.className = 'cell';
    if (owner === 0) cell.classList.add('owner-a');
    if (owner === 1) cell.classList.add('owner-b');
    if (pointers.has(i)) {
      cell.classList.add(pointers.get(i) === 0 ? 'ptr-a' : 'ptr-b');
    }
    if (frame.writes.includes(i)) {
      cell.classList.add('written');
    }
    if (frame.pc === i) {
      cell.classList.add('active');
    }
  }

  const event = trace.events[index - 1];
  if (!event) {
    els.status.textContent = `Frame ${index}/${trace.frames.length - 1} | initial load`;
    return;
  }
  const warriorName = event.warriorId === 0 ? els.nameA.value || 'Warrior A' : els.nameB.value || 'Warrior B';
  els.status.textContent = `Frame ${index}/${trace.frames.length - 1} | cycle ${event.cycle} | ${warriorName} executed ${event.opcode} at ${event.pc}`;
}

function loadMatch(match) {
  pausePlayback();
  state.match = match;
  state.frame = 0;

  const frameCount = match.trace.frames.length;
  ensureGrid(match.trace.settings.coreSize);
  els.slider.max = String(Math.max(0, frameCount - 1));
  renderResults(match.trace, match.seed);
  renderFrame(0);
}

function compileAndRun() {
  pausePlayback();
  const settings = getSettings();
  const seed = getSeed();
  const warriorA = {
    name: els.nameA.value.trim() || 'Warrior A',
    source: els.srcA.value
  };
  const warriorB = {
    name: els.nameB.value.trim() || 'Warrior B',
    source: els.srcB.value
  };

  const match = runMatch(warriorA, warriorB, settings, seed);
  if (!match.ok) {
    state.match = null;
    els.diagnostics.textContent = match.errors.join('\n');
    els.status.textContent = 'Compilation failed.';
    els.results.textContent = 'Fix parser/assembler diagnostics and run again.';
    return;
  }

  els.diagnostics.textContent = '';
  loadMatch(match);
}

function stepFrame() {
  if (!state.match) return;
  const maxFrame = state.match.trace.frames.length - 1;
  renderFrame(Math.min(maxFrame, state.frame + 1));
}

function runPlayback() {
  if (!state.match || state.timer) return;
  const intervalMs = getPlaybackIntervalMs();
  state.timer = window.setInterval(() => {
    const maxFrame = state.match.trace.frames.length - 1;
    if (state.frame >= maxFrame) {
      pausePlayback();
      return;
    }
    renderFrame(state.frame + 1);
  }, intervalMs);
}

els.compileRun.addEventListener('click', compileAndRun);
els.copyShare.addEventListener('click', async () => {
  const link = currentShareUrl();
  try {
    await navigator.clipboard.writeText(link);
    setLibraryMessage('Share link copied to clipboard.');
  } catch {
    setLibraryMessage(`Copy failed. Manual link: ${link}`, true);
  }
});
els.step.addEventListener('click', stepFrame);
els.run.addEventListener('click', runPlayback);
els.pause.addEventListener('click', pausePlayback);
els.reset.addEventListener('click', () => {
  pausePlayback();
  renderFrame(0);
});
els.slider.addEventListener('input', (event) => {
  pausePlayback();
  renderFrame(Number(event.target.value));
});

initLibraryHandlers();
hydrateFromUrl();
compileAndRun();
