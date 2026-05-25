import './style.css';
import { clampInt } from './simulator/types.js';
import { createModeAdapters, MODE_FLAGS } from './modes/adapters/index.js';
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
        <input id="process-limit" type="number" min="1" max="256" value="32" title="Maximum simultaneous processes per warrior." />
      </div>
      <div class="field">
        <label for="seed">Seed</label>
        <input id="seed" type="number" min="0" max="9999999" value="0" title="Use the same seed + settings to replay deterministic outcomes." />
      </div>
      <div class="field">
        <label for="instruction-set">Instruction Set</label>
        <select id="instruction-set">
          <option value="icws-94">ICWS '94 (extended)</option>
          <option value="cwg-84">CWG 1984 (original 8)</option>
        </select>
      </div>
      <div class="field">
        <label for="mode-select">Mode</label>
        <select id="mode-select"></select>
      </div>
      <p class="hint span-all">Quick Start: 1) Edit/load warriors. 2) Click <strong>Compile + Play</strong>. 3) Step, pause, and scrub frames below.</p>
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

    <section id="postal-panel" class="panel postal">
      <h2>Postal Controls</h2>
      <p class="hint">Used in Postal mode to configure GitHub repo/token and submit ranked operations.</p>
      <ol id="postal-timeline" class="postal-timeline">
        <li data-stage="config">Configured</li>
        <li data-stage="submit">Warriors Submitted</li>
        <li data-stage="queue">Match Queued</li>
        <li data-stage="running">Adjudicating</li>
        <li data-stage="complete">Completed</li>
      </ol>
      <p id="postal-guide" class="hint"></p>
      <div class="postal-grid">
        <div class="field">
          <label for="postal-token">GitHub Token</label>
          <input id="postal-token" type="password" placeholder="ghp_..." />
        </div>
        <div class="field">
          <label for="postal-owner">Repo Owner</label>
          <input id="postal-owner" placeholder="owner" />
        </div>
        <div class="field">
          <label for="postal-repo">Repo Name</label>
          <input id="postal-repo" placeholder="repo" />
        </div>
        <div class="field">
          <label for="postal-branch">Branch</label>
          <input id="postal-branch" value="main" />
        </div>
      </div>
      <div class="postal-grid">
        <div class="field">
          <label for="live-base-url">Live Base URL</label>
          <input id="live-base-url" value="http://127.0.0.1:8787" />
        </div>
        <div class="field">
          <label for="live-alpha-enabled">Live Alpha Enabled</label>
          <select id="live-alpha-enabled">
            <option value="0">Disabled</option>
            <option value="1">Enabled</option>
          </select>
        </div>
      </div>
      <div class="postal-grid">
        <div class="field">
          <label for="postal-author">Submit Author Login</label>
          <input id="postal-author" placeholder="github login" />
        </div>
        <div class="field">
          <label for="postal-owner-a">Warrior A Owner</label>
          <input id="postal-owner-a" placeholder="owner for A warrior ref" />
        </div>
        <div class="field">
          <label for="postal-owner-b">Warrior B Owner</label>
          <input id="postal-owner-b" placeholder="owner for B warrior ref" />
        </div>
        <div class="field">
          <label for="postal-match-id">Match ID</label>
          <input id="postal-match-id" placeholder="last queued match id" />
        </div>
      </div>
      <div class="library-actions">
        <button id="postal-save-config">Save Postal Config</button>
        <button id="live-save-config">Save Live Config</button>
        <button id="postal-submit-a">Submit A</button>
        <button id="postal-submit-b">Submit B</button>
        <button id="postal-queue-match">Queue A vs B</button>
        <button id="postal-status">Check Status</button>
        <button id="postal-leaderboard">Load Leaderboard</button>
        <button id="postal-replay">Load Replay</button>
      </div>
      <pre id="postal-diagnostics" class="diagnostics"></pre>
      <pre id="postal-output" class="diagnostics"></pre>
    </section>

    <section class="panel playback">
      <p class="hint">Compile generates a fresh deterministic trace. Play animates the currently loaded trace.</p>
      <div class="playback-row">
        <button id="compile-btn" title="Compile and load a fresh trace without auto-play.">Compile</button>
        <button id="compile-run" class="primary" title="Compile a fresh trace and start playback immediately.">Compile + Play</button>
        <button id="step-btn">Step</button>
        <button id="run-btn">Play</button>
        <button id="pause-btn">Pause</button>
        <button id="reset-btn">Reset</button>
        <button id="copy-share">Copy Share Link</button>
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
  instructionSet: document.querySelector('#instruction-set'),
  modeSelect: document.querySelector('#mode-select'),
  compile: document.querySelector('#compile-btn'),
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

const postalEls = {
  panel: document.querySelector('#postal-panel'),
  token: document.querySelector('#postal-token'),
  owner: document.querySelector('#postal-owner'),
  repo: document.querySelector('#postal-repo'),
  branch: document.querySelector('#postal-branch'),
  liveBaseUrl: document.querySelector('#live-base-url'),
  liveAlphaEnabled: document.querySelector('#live-alpha-enabled'),
  authorLogin: document.querySelector('#postal-author'),
  ownerA: document.querySelector('#postal-owner-a'),
  ownerB: document.querySelector('#postal-owner-b'),
  matchId: document.querySelector('#postal-match-id'),
  saveConfig: document.querySelector('#postal-save-config'),
  saveLiveConfig: document.querySelector('#live-save-config'),
  submitA: document.querySelector('#postal-submit-a'),
  submitB: document.querySelector('#postal-submit-b'),
  queueMatch: document.querySelector('#postal-queue-match'),
  checkStatus: document.querySelector('#postal-status'),
  leaderboard: document.querySelector('#postal-leaderboard'),
  replay: document.querySelector('#postal-replay'),
  timeline: document.querySelector('#postal-timeline'),
  guide: document.querySelector('#postal-guide'),
  diagnostics: document.querySelector('#postal-diagnostics'),
  output: document.querySelector('#postal-output')
};

const state = {
  adapters: createModeAdapters(),
  activeMode: 'local',
  library: seedLibraryIfMissing(window.localStorage),
  selectedWarriorId: null,
  settingsOverrides: {
    instructionProfile: 'default',
    startPolicy: 'deterministic-fixed'
  },
  postalStage: 'config',
  match: null,
  frame: 0,
  timer: null,
  cells: []
};

function activeAdapter() {
  return state.adapters[state.activeMode];
}

function getSeed() {
  return clampInt(els.seed.value, 0, 0, 9_999_999);
}

function initModeSelector() {
  const liveAlpha = window.localStorage.getItem('quarrel.live.alpha') === '1';
  const effectiveFlags = {
    ...MODE_FLAGS,
    live: {
      ...MODE_FLAGS.live,
      enabled: Boolean(MODE_FLAGS.live.enabled || liveAlpha)
    }
  };

  els.modeSelect.innerHTML = '';
  Object.entries(state.adapters).forEach(([mode, adapter]) => {
    const flags = effectiveFlags[mode] || { enabled: false, visible: false };
    if (!flags.visible) return;
    const option = document.createElement('option');
    option.value = mode;
    option.textContent = flags.enabled ? adapter.name : `${adapter.name} (coming soon)`;
    option.disabled = !flags.enabled;
    if (mode === state.activeMode) option.selected = true;
    els.modeSelect.append(option);
  });

  els.modeSelect.addEventListener('change', () => {
    const selected = els.modeSelect.value;
    if (!state.adapters[selected] || effectiveFlags[selected]?.enabled === false) {
      setLibraryMessage('Selected mode is currently disabled.', true);
      return;
    }
    state.activeMode = selected;
    const adapter = activeAdapter();
    const showPostalPanel = selected === 'postal' || selected === 'live';
    postalEls.panel.hidden = !showPostalPanel;
    setLibraryMessage(`Switched to ${adapter.name} mode.`);
  });

  const showPostalPanel = state.activeMode === 'postal' || state.activeMode === 'live';
  postalEls.panel.hidden = !showPostalPanel;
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
  if (payload.settings.instructionSet === 'cwg-84' || payload.settings.instructionSet === 'icws-94') {
    els.instructionSet.value = payload.settings.instructionSet;
  }
  state.settingsOverrides.instructionProfile =
    payload.settings.instructionProfile === '94nop' && payload.settings.instructionSet === 'icws-94' ? '94nop' : 'default';
  state.settingsOverrides.startPolicy =
    payload.settings.startPolicy === 'seeded-randomized' ? 'seeded-randomized' : 'deterministic-fixed';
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

function setPostalOutput(text, isError = false) {
  postalEls.output.textContent = text;
  postalEls.output.classList.toggle('error', isError);
}

function setPostalDiagnostics(text, isError = false) {
  postalEls.diagnostics.textContent = text;
  postalEls.diagnostics.classList.toggle('error', isError);
}

function setPostalStage(stage) {
  const order = ['config', 'submit', 'queue', 'running', 'complete'];
  const target = order.indexOf(stage);
  if (target < 0) return;
  state.postalStage = stage;

  postalEls.timeline.querySelectorAll('li').forEach((item) => {
    const idx = order.indexOf(item.dataset.stage || '');
    item.classList.remove('done', 'active');
    if (idx < target) item.classList.add('done');
    if (idx === target) item.classList.add('active');
  });

  const guideByStage = {
    config: 'Step 1: Save Postal config, then submit Warrior A and Warrior B.',
    submit: 'Step 2: Queue a match after both warriors are submitted.',
    queue: 'Step 3: Poll status using the Match ID until adjudication finishes.',
    running: 'Step 4: Continue checking status, then load replay when complete.',
    complete: 'Step 5: Load replay and leaderboard; queue another match to iterate.'
  };
  postalEls.guide.textContent = guideByStage[stage] || '';
}

function reportPostalResponse(action, response) {
  const ok = Boolean(response?.ok);
  const status = ok ? 'ok' : 'error';
  const details = response?.errors?.join(' | ') || (ok ? 'success' : 'unknown error');
  setPostalDiagnostics(`[${action}] ${status}\n${details}`, !ok);
  setPostalOutput(JSON.stringify(response, null, 2), !ok);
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

function slugify(value) {
  return String(value || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
}

async function sha256Hex(text) {
  const data = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

function loadPostalConfigIntoInputs() {
  postalEls.token.value = window.localStorage.getItem('quarrel.postal.token') || '';
  postalEls.owner.value = window.localStorage.getItem('quarrel.postal.repoOwner') || '';
  postalEls.repo.value = window.localStorage.getItem('quarrel.postal.repoName') || '';
  postalEls.branch.value = window.localStorage.getItem('quarrel.postal.branch') || 'main';
  postalEls.liveBaseUrl.value = window.localStorage.getItem('quarrel.live.baseUrl') || 'http://127.0.0.1:8787';
  postalEls.liveAlphaEnabled.value = window.localStorage.getItem('quarrel.live.alpha') === '1' ? '1' : '0';
  postalEls.authorLogin.value = postalEls.owner.value;
  postalEls.ownerA.value = postalEls.owner.value;
  postalEls.ownerB.value = postalEls.owner.value;
}

function savePostalConfigFromInputs() {
  window.localStorage.setItem('quarrel.postal.token', postalEls.token.value.trim());
  window.localStorage.setItem('quarrel.postal.repoOwner', postalEls.owner.value.trim());
  window.localStorage.setItem('quarrel.postal.repoName', postalEls.repo.value.trim());
  window.localStorage.setItem('quarrel.postal.branch', postalEls.branch.value.trim() || 'main');
}

function saveLiveConfigFromInputs() {
  window.localStorage.setItem('quarrel.live.baseUrl', postalEls.liveBaseUrl.value.trim() || 'http://127.0.0.1:8787');
  window.localStorage.setItem('quarrel.live.alpha', postalEls.liveAlphaEnabled.value === '1' ? '1' : '0');
}

async function makeSubmissionFromSlot(slot) {
  const name = slot === 'A' ? els.nameA.value.trim() : els.nameB.value.trim();
  const source = slot === 'A' ? els.srcA.value : els.srcB.value;
  const warriorId = slugify(name) || `warrior-${slot.toLowerCase()}`;
  const owner = postalEls.authorLogin.value.trim() || postalEls.owner.value.trim();
  const repoOwner = postalEls.owner.value.trim();
  const repoName = postalEls.repo.value.trim();
  const branch = postalEls.branch.value.trim() || 'main';

  return {
    contractVersion: 'v1',
    submissionId: `sub_${warriorId}_${Date.now().toString(36)}`,
    createdAt: new Date().toISOString(),
    author: {
      provider: 'github',
      login: owner || 'unknown',
      id: 0
    },
    warrior: {
      warriorId,
      name: name || warriorId,
      source,
      sourceSha256: await sha256Hex(source),
      rulesetVersion: 'mvp-1'
    },
    provenance: {
      repository: `${repoOwner}/${repoName}`,
      ref: `refs/heads/${branch}`,
      commitSha: '0'.repeat(40)
    }
  };
}

function makeQueuedMatchSpec() {
  const warriorAId = slugify(els.nameA.value.trim()) || 'warrior-a';
  const warriorBId = slugify(els.nameB.value.trim()) || 'warrior-b';
  const ownerA = postalEls.ownerA.value.trim() || postalEls.owner.value.trim();
  const ownerB = postalEls.ownerB.value.trim() || postalEls.owner.value.trim();
  const matchId = `match_${Date.now().toString(36)}`;
  return {
    contractVersion: 'v1',
    matchId,
    mode: 'postal',
    requestedBy: postalEls.authorLogin.value.trim() || ownerA || 'unknown',
    requestedAt: new Date().toISOString(),
    rulesetVersion: 'mvp-1',
    seed: getSeed(),
    settings: getSettings(),
    warriorARef: {
      warriorId: warriorAId,
      ownerLogin: ownerA || 'unknown',
      sourceSha256: '0'.repeat(64)
    },
    warriorBRef: {
      warriorId: warriorBId,
      ownerLogin: ownerB || 'unknown',
      sourceSha256: '0'.repeat(64)
    }
  };
}

function initPostalControls() {
  loadPostalConfigIntoInputs();
  setPostalStage('config');
  setPostalDiagnostics('Postal guided flow initialized. Start with Save Postal Config.');

  postalEls.saveConfig.addEventListener('click', () => {
    savePostalConfigFromInputs();
    setPostalStage('config');
    setPostalDiagnostics('[save-config] ok\nConfiguration persisted in localStorage.');
    setPostalOutput('Postal configuration saved to localStorage.');
  });

  postalEls.saveLiveConfig.addEventListener('click', () => {
    saveLiveConfigFromInputs();
    setPostalDiagnostics('[save-live-config] ok\nLive alpha config persisted. Re-open mode selector to refresh flags.');
    setPostalOutput(
      JSON.stringify(
        {
          liveBaseUrl: window.localStorage.getItem('quarrel.live.baseUrl'),
          liveAlpha: window.localStorage.getItem('quarrel.live.alpha')
        },
        null,
        2
      )
    );
  });

  postalEls.submitA.addEventListener('click', async () => {
    savePostalConfigFromInputs();
    const submission = await makeSubmissionFromSlot('A');
    const response = await state.adapters.postal.submitWarrior(submission);
    if (response.ok) setPostalStage('submit');
    reportPostalResponse('submit-a', response);
  });

  postalEls.submitB.addEventListener('click', async () => {
    savePostalConfigFromInputs();
    const submission = await makeSubmissionFromSlot('B');
    const response = await state.adapters.postal.submitWarrior(submission);
    if (response.ok) setPostalStage('submit');
    reportPostalResponse('submit-b', response);
  });

  postalEls.queueMatch.addEventListener('click', async () => {
    savePostalConfigFromInputs();
    const spec = makeQueuedMatchSpec();
    const response = await state.adapters.postal.requestMatch(spec);
    if (response.ok) {
      postalEls.matchId.value = response.matchId;
      setPostalStage('queue');
    }
    reportPostalResponse('queue-match', response);
  });

  postalEls.checkStatus.addEventListener('click', async () => {
    savePostalConfigFromInputs();
    const matchId = postalEls.matchId.value.trim();
    if (!matchId) {
      setPostalDiagnostics('[check-status] error\nEnter a match ID first.', true);
      setPostalOutput('Enter a match ID first.', true);
      return;
    }
    const response = await state.adapters.postal.getMatchStatus(matchId);
    if (response.ok && response.status === 'queued') setPostalStage('queue');
    if (response.ok && response.status === 'completed') setPostalStage('complete');
    if (response.ok && response.status === 'unknown') setPostalStage('running');
    reportPostalResponse('check-status', response);
  });

  postalEls.leaderboard.addEventListener('click', async () => {
    savePostalConfigFromInputs();
    const response = await state.adapters.postal.getLeaderboard();
    reportPostalResponse('load-leaderboard', response);
  });

  postalEls.replay.addEventListener('click', async () => {
    savePostalConfigFromInputs();
    const matchId = postalEls.matchId.value.trim();
    if (!matchId) {
      setPostalDiagnostics('[load-replay] error\nEnter a match ID first.', true);
      setPostalOutput('Enter a match ID first.', true);
      return;
    }
    const response = await state.adapters.postal.getReplay(matchId);
    if (response.ok && response.replay?.trace) {
      setPostalStage('complete');
      loadMatch({
        ok: true,
        matchId,
        seed: 0,
        trace: response.replay.trace
      });
    }
    reportPostalResponse('load-replay', response);
  });
}

function getSettings() {
  const instructionSet = els.instructionSet.value === 'cwg-84' ? 'cwg-84' : 'icws-94';
  return {
    coreSize: clampInt(els.coreSize.value, 128, 32, 1024),
    maxCycles: clampInt(els.maxCycles.value, 600, 50, 10000),
    processLimit: clampInt(els.processLimit.value, 32, 1, 256),
    instructionSet,
    instructionProfile:
      instructionSet === 'icws-94' && state.settingsOverrides.instructionProfile === '94nop' ? '94nop' : 'default',
    startPolicy: state.settingsOverrides.startPolicy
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
    <p><strong>Settings:</strong> core ${settings.coreSize}, max cycles ${settings.maxCycles}, process limit ${settings.processLimit}, set ${settings.instructionSet}, profile ${settings.instructionProfile || 'default'}, start ${settings.startPolicy || 'deterministic-fixed'}</p>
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

async function compileMatch({ autoPlay = false } = {}) {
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

  const execution = await activeAdapter().compileAndRunFromEditor({
    warriorA,
    warriorB,
    settings,
    seed
  });

  if (!execution.ok) {
    state.match = null;
    els.diagnostics.textContent = execution.errors.join('\n');
    els.status.textContent = `Execution unavailable in ${activeAdapter().name} mode.`;
    els.results.textContent = 'Switch to Local mode for immediate simulation or wait for ranked queue integration.';
    return;
  }

  els.diagnostics.textContent = '';
  loadMatch(execution);
  if (autoPlay) {
    runPlayback();
  }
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

els.compile.addEventListener('click', () => {
  void compileMatch({ autoPlay: false });
});
els.compileRun.addEventListener('click', () => {
  void compileMatch({ autoPlay: true });
});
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
initModeSelector();
initPostalControls();
hydrateFromUrl();
void compileMatch({ autoPlay: false });
