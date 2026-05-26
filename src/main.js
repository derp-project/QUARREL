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
import { loadUiState, normalizeUiState, saveUiState } from './quarrel-ui/sessionState.js';

const app = document.querySelector('#app');

// Core density knobs:
// - Cell dimensions are CSS-first: tune --cell-w-px / --cell-h-px / --cell-font-px in style.css.
// - These constants only control page balancing behavior.
const CORE_LAYOUT_TUNING = Object.freeze({
  targetCellsPerPage: 600,
  gridAspectRatio: 6.0,
  minCols: 8
});

const ARENA_LOG_LIMIT = Object.freeze({
  warrior: 9,
  system: 12
});

app.innerHTML = `
  <main class="shell">
    <header class="hero">
      <div>
        <p class="eyebrow">QUARREL MVP</p>
        <h1>Redcode Arena</h1>
<!-- //        <p class="lede">Deterministic duel playback with a compact, old-school arena debugger.</p> // -->
      </div>
      <div class="hero-nav">
        <nav class="top-tabs" aria-label="Primary views">
          <button id="tab-arena-btn" class="tab-btn is-active" data-tab-target="arena">Arena</button>
          <button id="tab-config-btn" class="tab-btn" data-tab-target="configuration">Configuration</button>
        </nav>
        <nav id="config-subtabs" class="config-subtabs" aria-label="Configuration sections" hidden>
          <button id="config-warrior-btn" class="tab-btn is-active" data-config-pane="warrior">Warrior</button>
          <button id="config-postal-btn" class="tab-btn" data-config-pane="postal">Postal</button>
        </nav>
      </div>
    </header>

    <section id="tab-arena" class="tab-page is-active" data-tab-page="arena">
      <div class="arena-layout">
        <section class="panel arena-core">
          <div class="arena-core-layout">
            <div class="arena-core-main">
              <div class="core-header">
                <h2>Core Memory</h2>
                <button id="core-overlay-open" title="Open full core overlay map">Overview</button>
              </div>
              <div class="core-pager">
                <button id="core-page-prev">Prev Page</button>
                <p id="core-page-label" class="hint">Page 1/1</p>
                <button id="core-page-next">Next Page</button>
              </div>
              <div id="memory-grid" class="memory-grid"></div>
              <p class="hint">Glyphs are condensed opcodes (hover for full mnemonic). Tint = owner. Border = pointer. Glow = write. Pulse = currently executing cell.</p>
              <p id="status-line">No match loaded yet.</p>
            </div>

            <aside class="arena-hud">
              <h2>Arena HUD</h2>
              <p id="hud-mode" class="hint">Mode: Local</p>
              <p id="hud-runtime" class="hint">Set: icws-94 | Core: 128 | Cycles: 600 | Seed: 0 | Start: deterministic-fixed</p>
              <p class="hint">Compile generates a fresh trace. Play animates the loaded trace.</p>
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
                  <input id="frame-slider" class="range-colorizer" type="range" min="0" max="0" value="0" />
                </label>
              </div>
            </aside>
          </div>
        </section>

        <section class="arena-debugger">
          <article class="panel event-card results-card">
            <h2>Results</h2>
            <div id="results">Run a match to see winner and termination reason.</div>
          </article>
          <article class="panel event-card warrior-card warrior-a-card">
            <h2>Warrior A</h2>
            <p id="warrior-a-meta" class="hint">No execution yet.</p>
            <div id="warrior-a-log" class="event-log event-log-a">...</div>
          </article>
          <article class="panel event-card warrior-card warrior-b-card">
            <h2>Warrior B</h2>
            <p id="warrior-b-meta" class="hint">No execution yet.</p>
            <div id="warrior-b-log" class="event-log event-log-b">...</div>
          </article>
          <article class="panel event-card system-card">
            <h2>System Feed</h2>
            <pre id="system-log" class="event-log event-log-system">Ready. Compile to generate trace.</pre>
          </article>
        </section>
      </div>
    </section>

    <section id="tab-configuration" class="tab-page" data-tab-page="configuration">
      <section class="panel controls">
        <div class="field">
          <label for="core-size">Core Size</label>
          <input id="core-size" type="number" min="32" max="8196" value="128" />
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
          <input id="seed" type="number" min="-1" max="9999999" value="0" title="-1 means random seed per compile. Seed changes outcomes when start policy is seeded-randomized." />
        </div>
        <div class="field">
          <label for="start-policy">Start Policy</label>
          <select id="start-policy" title="Choose seeded-randomized if you want seed to change start offsets.">
            <option value="deterministic-fixed">Deterministic Fixed</option>
            <option value="seeded-randomized">Seeded Randomized</option>
          </select>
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
        <p class="hint span-all">Flow: set options, tune warriors, then switch to Arena for compile/playback.</p>
      </section>

      <section id="config-pane-warrior" class="config-pane is-active" data-config-pane="warrior">
        <section class="editors">
          <article class="panel editor-card editor-a">
            <h2>Warrior A</h2>
            <input id="name-a" value="Alpha" />
            <textarea id="src-a" spellcheck="false"></textarea>
          </article>
          <article class="panel editor-card editor-b">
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
      </section>

      <section id="config-pane-postal" class="config-pane" data-config-pane="postal">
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
      </section>
    </section>

    <section id="core-overlay" class="core-overlay" hidden>
      <div class="core-overlay-panel" role="dialog" aria-modal="false" aria-label="Full core memory overlay">
        <div id="core-overlay-header" class="core-overlay-header">
          <h2>Core Overview</h2>
          <button id="core-overlay-close" class="core-overlay-close" aria-label="Close core overlay">X</button>
        </div>
        <p id="core-overlay-meta" class="hint">Core map unavailable until a match is loaded.</p>
        <label class="core-overlay-range">
          <span>Frame</span>
          <input id="core-overlay-slider" class="range-colorizer" type="range" min="0" max="0" value="0" />
        </label>
        <div class="core-overlay-canvas-wrap">
          <canvas id="core-overlay-canvas" aria-label="Core memory overview"></canvas>
        </div>
        <p class="hint">Color-only full-core map. White = executing, amber = write, red/teal = owned cells.</p>
      </div>
    </section>
  </main>
`;

const els = {
  tabArenaBtn: document.querySelector('#tab-arena-btn'),
  tabConfigBtn: document.querySelector('#tab-config-btn'),
  configSubtabs: document.querySelector('#config-subtabs'),
  configWarriorBtn: document.querySelector('#config-warrior-btn'),
  configPostalBtn: document.querySelector('#config-postal-btn'),
  tabArena: document.querySelector('#tab-arena'),
  tabConfiguration: document.querySelector('#tab-configuration'),
  configPaneWarrior: document.querySelector('#config-pane-warrior'),
  configPanePostal: document.querySelector('#config-pane-postal'),
  srcA: document.querySelector('#src-a'),
  srcB: document.querySelector('#src-b'),
  nameA: document.querySelector('#name-a'),
  nameB: document.querySelector('#name-b'),
  coreSize: document.querySelector('#core-size'),
  maxCycles: document.querySelector('#max-cycles'),
  processLimit: document.querySelector('#process-limit'),
  seed: document.querySelector('#seed'),
  startPolicy: document.querySelector('#start-policy'),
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
  hudMode: document.querySelector('#hud-mode'),
  hudRuntime: document.querySelector('#hud-runtime'),
  corePagePrev: document.querySelector('#core-page-prev'),
  corePageNext: document.querySelector('#core-page-next'),
  coreOverlayOpen: document.querySelector('#core-overlay-open'),
  coreOverlay: document.querySelector('#core-overlay'),
  coreOverlayPanel: document.querySelector('.core-overlay-panel'),
  coreOverlayHeader: document.querySelector('#core-overlay-header'),
  coreOverlayClose: document.querySelector('#core-overlay-close'),
  coreOverlayMeta: document.querySelector('#core-overlay-meta'),
  coreOverlaySlider: document.querySelector('#core-overlay-slider'),
  coreOverlayCanvas: document.querySelector('#core-overlay-canvas'),
  corePageLabel: document.querySelector('#core-page-label'),
  grid: document.querySelector('#memory-grid'),
  results: document.querySelector('#results'),
  warriorAMeta: document.querySelector('#warrior-a-meta'),
  warriorBMeta: document.querySelector('#warrior-b-meta'),
  warriorALog: document.querySelector('#warrior-a-log'),
  warriorBLog: document.querySelector('#warrior-b-log'),
  systemLog: document.querySelector('#system-log')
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
  activeTab: 'arena',
  activeConfigPane: 'warrior',
  library: seedLibraryIfMissing(window.localStorage),
  selectedWarriorId: null,
  settingsOverrides: {
    instructionProfile: 'default',
    startPolicy: 'deterministic-fixed'
  },
  refreshModeSelector: () => {},
  uiState: normalizeUiState(),
  postalStage: 'config',
  pagination: {
    totalCells: 0,
    pageIndex: 0,
    pageCount: 1,
    cellsPerPage: 0,
    pageStart: 0,
    pageEnd: 0,
    cols: 60
  },
  match: null,
  traceDirty: true,
  coreOverlayOpen: false,
  executionLogs: {
    a: [],
    b: [],
    system: ['Ready. Compile to generate trace.'],
    lastFrame: -1
  },
  coreOverlayPosition: { x: 0, y: 0 },
  coreOverlayDrag: {
    active: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    startOffsetX: 0,
    startOffsetY: 0
  },
  frame: 0,
  timer: null,
  cells: []
};

function activeAdapter() {
  return state.adapters[state.activeMode];
}

function padInt(value, width) {
  return String(Math.max(0, Number(value) || 0)).padStart(width, '0');
}

function pushBoundedLine(lines, nextLine, limit) {
  lines.push(nextLine);
  if (lines.length > limit) {
    lines.splice(0, lines.length - limit);
  }
}

function pushSystemLog(message, { isError = false } = {}) {
  const prefix = isError ? 'ERR' : 'LOG';
  pushBoundedLine(state.executionLogs.system, `[${prefix}] ${message}`, ARENA_LOG_LIMIT.system);
  els.systemLog.textContent = state.executionLogs.system.join('\n');
  els.systemLog.classList.toggle('is-error', isError);
}

function formatExecutionRow(event, frameIndex) {
  const cycle = padInt(event.cycle, 5);
  const pc = padInt(event.pc, 7);
  const frame = padInt(frameIndex, 4);
  const opcode = String(event.opcode || 'DAT').toUpperCase().padEnd(4, ' ');
  const processWidth = String(state.match?.trace?.settings?.processLimit || getSettings().processLimit).length;
  const processId = padInt(event.processId || 1, processWidth);
  return `P${processId} | F${frame} | C${cycle} | [${pc}] | ${opcode}`;
}

function resetExecutionFeeds() {
  state.executionLogs.a = [];
  state.executionLogs.b = [];
  state.executionLogs.lastFrame = -1;
}

function syncWarriorMeta() {
  const nameA = els.nameA.value.trim() || 'Warrior A';
  const nameB = els.nameB.value.trim() || 'Warrior B';
  els.warriorAMeta.textContent = `${nameA} | rows ${state.executionLogs.a.length}/${ARENA_LOG_LIMIT.warrior}`;
  els.warriorBMeta.textContent = `${nameB} | rows ${state.executionLogs.b.length}/${ARENA_LOG_LIMIT.warrior}`;
}

function renderExecutionFeeds() {
  const renderRows = (container, rows) => {
    container.innerHTML = '';
    if (rows.length === 0) {
      container.textContent = '...';
      return;
    }
    const frag = document.createDocumentFragment();
    rows.forEach((row) => {
      const line = document.createElement('div');
      line.className = 'event-log-row';
      line.textContent = row.text;
      line.title = row.hover;
      frag.appendChild(line);
    });
    container.appendChild(frag);
  };

  renderRows(els.warriorALog, state.executionLogs.a);
  renderRows(els.warriorBLog, state.executionLogs.b);
  syncWarriorMeta();
}

function appendExecutionEvent(event, frameIndex, processId) {
  const effectiveProcessId = event.processId || processId || 1;
  const enrichedEvent = { ...event, processId: effectiveProcessId };
  const text = formatExecutionRow(enrichedEvent, frameIndex);
  const nextPc = event.nextPc == null ? 'none' : String(event.nextPc);
  const writes = event.writes?.length ? event.writes.join(', ') : 'none';
  const renderedInstruction = event.instruction?.rendered || `${String(event.opcode || 'DAT').toUpperCase()} (operands unavailable)`;
  const hover = `Proc ${effectiveProcessId} | PC ${event.pc} | ${renderedInstruction} | Next ${nextPc} | Writes ${writes}`;
  const row = { text, hover };
  if (event.warriorId === 0) {
    pushBoundedLine(state.executionLogs.a, row, ARENA_LOG_LIMIT.warrior);
  } else if (event.warriorId === 1) {
    pushBoundedLine(state.executionLogs.b, row, ARENA_LOG_LIMIT.warrior);
  }
}

function seededProcessQueues(frame0) {
  const queues = new Map();
  if (!frame0) return queues;
  frame0.processes.forEach((process) => {
    const queueIds = process.queue.map((_, idx) => idx + 1);
    queues.set(process.warriorId, { queueIds, nextId: queueIds.length + 1 });
  });
  return queues;
}

function normalizeQueueState(queueState, desiredLength) {
  while (queueState.queueIds.length > desiredLength) {
    queueState.queueIds.pop();
  }
  while (queueState.queueIds.length < desiredLength) {
    queueState.queueIds.push(queueState.nextId);
    queueState.nextId += 1;
  }
}

function syncExecutionFeeds(frameIndex) {
  if (!state.match) {
    resetExecutionFeeds();
    renderExecutionFeeds();
    return;
  }

  const events = state.match.trace.events;
  const frames = state.match.trace.frames;
  const clampedFrame = Math.max(0, Math.min(frameIndex, events.length));
  if (clampedFrame === state.executionLogs.lastFrame) {
    return;
  }

  resetExecutionFeeds();
  const processQueues = seededProcessQueues(frames[0]);
  for (let idx = 0; idx < clampedFrame; idx += 1) {
    const event = events[idx];
    const before = frames[idx];
    const after = frames[idx + 1];

    before.processes.forEach((snapshot) => {
      const current = processQueues.get(snapshot.warriorId) || { queueIds: [], nextId: 1 };
      normalizeQueueState(current, snapshot.queue.length);
      processQueues.set(snapshot.warriorId, current);
    });

    const active = processQueues.get(event.warriorId) || { queueIds: [], nextId: 1 };
    normalizeQueueState(active, before.processes.find((p) => p.warriorId === event.warriorId)?.queue.length || 0);
    let processId = active.queueIds.shift();
    if (processId == null) {
      processId = active.nextId;
      active.nextId += 1;
    }
    if (event.spawned != null) {
      active.queueIds.push(active.nextId);
      active.nextId += 1;
    }
    if (!event.died) {
      active.queueIds.push(processId);
    }
    processQueues.set(event.warriorId, active);

    after.processes.forEach((snapshot) => {
      const current = processQueues.get(snapshot.warriorId) || { queueIds: [], nextId: 1 };
      normalizeQueueState(current, snapshot.queue.length);
      processQueues.set(snapshot.warriorId, current);
    });

    appendExecutionEvent(event, idx + 1, processId);
  }
  state.executionLogs.lastFrame = clampedFrame;
  renderExecutionFeeds();
}

function setActiveTab(tabId) {
  const nextTab = tabId === 'configuration' ? 'configuration' : 'arena';
  state.activeTab = nextTab;
  const showConfigSubtabs = nextTab === 'configuration';
  els.configSubtabs.hidden = !showConfigSubtabs;
  els.configSubtabs.classList.toggle('is-visible', showConfigSubtabs);
  els.tabArena.classList.toggle('is-active', nextTab === 'arena');
  els.tabConfiguration.classList.toggle('is-active', nextTab === 'configuration');
  els.tabArenaBtn.classList.toggle('is-active', nextTab === 'arena');
  els.tabConfigBtn.classList.toggle('is-active', nextTab === 'configuration');
}

function setActiveConfigPane(paneId) {
  const nextPane = paneId === 'postal' ? 'postal' : 'warrior';
  state.activeConfigPane = nextPane;
  els.configPaneWarrior.classList.toggle('is-active', nextPane === 'warrior');
  els.configPanePostal.classList.toggle('is-active', nextPane === 'postal');
  els.configWarriorBtn.classList.toggle('is-active', nextPane === 'warrior');
  els.configPostalBtn.classList.toggle('is-active', nextPane === 'postal');
}

function persistUiState() {
  state.uiState = saveUiState(window.localStorage, {
    ...state.uiState,
    activeTab: state.activeTab,
    activeConfigPane: state.activeConfigPane,
    activeMode: state.activeMode,
    coreSize: els.coreSize.value,
    maxCycles: els.maxCycles.value,
    processLimit: els.processLimit.value,
    seed: els.seed.value,
    startPolicy: els.startPolicy.value,
    instructionSet: els.instructionSet.value,
    speed: els.speed.value
  });
}

function markTraceDirty(reason = 'Configuration changed') {
  state.traceDirty = true;
  if (state.match) {
    els.status.textContent = `${reason}. Compile to apply.`;
  }
}

function syncRuntimeInputs({ persist = true } = {}) {
  state.uiState = normalizeUiState({
    ...state.uiState,
    activeTab: state.activeTab,
    activeConfigPane: state.activeConfigPane,
    activeMode: state.activeMode,
    coreSize: els.coreSize.value,
    maxCycles: els.maxCycles.value,
    processLimit: els.processLimit.value,
    seed: els.seed.value,
    startPolicy: els.startPolicy.value,
    instructionSet: els.instructionSet.value,
    speed: els.speed.value
  });

  els.coreSize.value = String(state.uiState.coreSize);
  els.maxCycles.value = String(state.uiState.maxCycles);
  els.processLimit.value = String(state.uiState.processLimit);
  els.seed.value = String(state.uiState.seed);
  els.startPolicy.value = state.uiState.startPolicy;
  els.instructionSet.value = state.uiState.instructionSet;
  els.speed.value = String(state.uiState.speed);
  state.settingsOverrides.startPolicy = state.uiState.startPolicy;

  if (persist) persistUiState();
  renderRuntimeHud();
  if (state.coreOverlayOpen && !state.match) {
    drawCoreOverlay(null);
  }
  markTraceDirty('Runtime settings changed');
}

function getSeedInput() {
  return clampInt(els.seed.value, 0, -1, 9_999_999);
}

function randomSeed() {
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const values = new Uint32Array(1);
    crypto.getRandomValues(values);
    return values[0] % 10_000_000;
  }
  return Math.floor(Math.random() * 10_000_000);
}

function resolveSeedForRun(inputSeed) {
  return inputSeed === -1 ? randomSeed() : inputSeed;
}

function renderRuntimeHud() {
  const settings = getSettings();
  const seed = getSeedInput();
  const seedText = seed === -1 ? 'random(-1)' : String(seed);
  const modeName = activeAdapter()?.name || state.activeMode;
  els.hudMode.textContent = `Mode: ${modeName}`;
  els.hudRuntime.textContent = `Set: ${settings.instructionSet} | Core: ${settings.coreSize} | Cycles: ${settings.maxCycles} | Seed: ${seedText} | Start: ${settings.startPolicy}`;
}

function initModeSelector() {
  function effectiveFlags() {
    const liveAlpha = window.localStorage.getItem('quarrel.live.alpha') === '1';
    return {
      ...MODE_FLAGS,
      live: {
        ...MODE_FLAGS.live,
        enabled: Boolean(MODE_FLAGS.live.enabled || liveAlpha)
      }
    };
  }

  function applyMode(mode, announce = false) {
    const flags = effectiveFlags();
    const canUse = Boolean(flags[mode]?.enabled);
    if (!canUse || !state.adapters[mode]) {
      state.activeMode = 'local';
      els.modeSelect.value = 'local';
      if (announce) setLibraryMessage('Selected mode is currently disabled. Switched to Local.', true);
    } else {
      state.activeMode = mode;
      els.modeSelect.value = mode;
      if (announce) setLibraryMessage(`Switched to ${activeAdapter().name} mode.`);
    }
    persistUiState();
    renderRuntimeHud();
  }

  function renderModeOptions() {
    const flags = effectiveFlags();
    els.modeSelect.innerHTML = '';
    Object.entries(state.adapters).forEach(([mode, adapter]) => {
      const modeFlags = flags[mode] || { enabled: false, visible: false };
      if (!modeFlags.visible) return;
      const option = document.createElement('option');
      option.value = mode;
      option.textContent = modeFlags.enabled ? adapter.name : `${adapter.name} (coming soon)`;
      option.disabled = !modeFlags.enabled;
      if (mode === state.activeMode) option.selected = true;
      els.modeSelect.append(option);
    });
    applyMode(state.activeMode, false);
  }

  els.modeSelect.addEventListener('change', () => {
    applyMode(els.modeSelect.value, true);
    markTraceDirty('Mode changed');
  });

  state.refreshModeSelector = renderModeOptions;
  renderModeOptions();
}

function getPlaybackIntervalMs() {
  const speed = state.uiState.speed;
  return Math.max(20, Math.floor(85 / speed));
}

function currentShareUrl() {
  const settings = getSettings();
  const payload = makeSharePayload({
    warriorA: { name: els.nameA.value.trim() || 'Warrior A', source: els.srcA.value },
    warriorB: { name: els.nameB.value.trim() || 'Warrior B', source: els.srcB.value },
    settings,
    seed: getSeedInput()
  });
  const encoded = encodeSharePayload(payload);
  const url = new URL(window.location.href);
  url.searchParams.set('q', encoded);
  return url.toString();
}

function applySharePayload(payload) {
  const validity = validateSharePayload(payload);
  if (!validity.ok) {
    pushSystemLog(`Share payload invalid: ${validity.errors.join(' | ')}`, { isError: true });
    return;
  }
  els.nameA.value = payload.warriorA.name;
  els.srcA.value = payload.warriorA.source;
  els.nameB.value = payload.warriorB.name;
  els.srcB.value = payload.warriorB.source;
  els.coreSize.value = String(payload.settings.coreSize);
  els.maxCycles.value = String(payload.settings.maxCycles);
  els.processLimit.value = String(payload.settings.processLimit);
  els.startPolicy.value =
    payload.settings.startPolicy === 'seeded-randomized' ? 'seeded-randomized' : 'deterministic-fixed';
  if (payload.settings.instructionSet === 'cwg-84' || payload.settings.instructionSet === 'icws-94') {
    els.instructionSet.value = payload.settings.instructionSet;
  }
  state.settingsOverrides.instructionProfile =
    payload.settings.instructionProfile === '94nop' && payload.settings.instructionSet === 'icws-94' ? '94nop' : 'default';
  state.settingsOverrides.startPolicy =
    payload.settings.startPolicy === 'seeded-randomized' ? 'seeded-randomized' : 'deterministic-fixed';
  els.seed.value = String(payload.seed);
  syncRuntimeInputs({ persist: true });
  syncWarriorMeta();
}

function hydrateFromUrl() {
  const token = new URL(window.location.href).searchParams.get('q');
  if (!token) return;
  try {
    const payload = decodeSharePayload(token);
    applySharePayload(payload);
    setLibraryMessage('Loaded warriors/settings from shared URL.');
    pushSystemLog('Loaded warriors/settings from shared URL.');
  } catch (error) {
    pushSystemLog(`Could not decode shared URL payload: ${error.message}`, { isError: true });
  }
}

function initTabs() {
  els.tabArenaBtn.addEventListener('click', () => {
    setActiveTab('arena');
    persistUiState();
  });
  els.tabConfigBtn.addEventListener('click', () => {
    setActiveTab('configuration');
    persistUiState();
  });
  els.configWarriorBtn.addEventListener('click', () => {
    setActiveConfigPane('warrior');
    persistUiState();
  });
  els.configPostalBtn.addEventListener('click', () => {
    setActiveConfigPane('postal');
    persistUiState();
  });
  setActiveTab(state.activeTab);
  setActiveConfigPane(state.activeConfigPane);
}

function initUiState() {
  const loaded = loadUiState(window.localStorage);
  state.uiState = loaded.state;
  state.activeMode = loaded.state.activeMode;
  state.activeTab = loaded.state.activeTab;
  state.activeConfigPane = loaded.state.activeConfigPane;
  els.coreSize.value = String(loaded.state.coreSize);
  els.maxCycles.value = String(loaded.state.maxCycles);
  els.processLimit.value = String(loaded.state.processLimit);
  els.seed.value = String(loaded.state.seed);
  els.startPolicy.value = loaded.state.startPolicy;
  els.instructionSet.value = loaded.state.instructionSet;
  els.speed.value = String(loaded.state.speed);
  state.settingsOverrides.startPolicy = loaded.state.startPolicy;
  if (loaded.repaired) {
    saveUiState(window.localStorage, loaded.state);
  }
}

function initRuntimeInputPersistence() {
  const controls = [els.coreSize, els.maxCycles, els.processLimit, els.seed, els.startPolicy, els.instructionSet, els.speed];
  controls.forEach((control) => {
    control.addEventListener('change', () => syncRuntimeInputs({ persist: true }));
    control.addEventListener('blur', () => syncRuntimeInputs({ persist: true }));
  });
  syncRuntimeInputs({ persist: false });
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
  syncWarriorMeta();
  markTraceDirty('Warrior source changed');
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
    seed: resolveSeedForRun(getSeedInput()),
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
    state.refreshModeSelector();
    setPostalDiagnostics('[save-live-config] ok\nLive alpha config persisted and mode flags refreshed.');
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
  const startPolicy = els.startPolicy.value === 'seeded-randomized' ? 'seeded-randomized' : 'deterministic-fixed';
  return {
    coreSize: clampInt(els.coreSize.value, 128, 32, 8196),
    maxCycles: clampInt(els.maxCycles.value, 600, 50, 10000),
    processLimit: clampInt(els.processLimit.value, 32, 1, 256),
    instructionSet,
    instructionProfile:
      instructionSet === 'icws-94' && state.settingsOverrides.instructionProfile === '94nop' ? '94nop' : 'default',
    startPolicy
  };
}

function pausePlayback() {
  if (state.timer) {
    window.clearInterval(state.timer);
    state.timer = null;
  }
}

function cssPxVar(name, fallback) {
  const raw = getComputedStyle(els.grid).getPropertyValue(name);
  const parsed = Number.parseFloat(String(raw).trim());
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function computePaginationLayout(totalCells) {
  const targetCellsPerPage = CORE_LAYOUT_TUNING.targetCellsPerPage;
  const gapPx = 1;
  const aspect = CORE_LAYOUT_TUNING.gridAspectRatio;
  const availableWidth = Math.max(220, els.grid.clientWidth || els.grid.parentElement?.clientWidth || 1024);
  const cellWidthPx = cssPxVar('--cell-w-px', 8);

  let pageCount = Math.max(1, Math.ceil(totalCells / targetCellsPerPage));
  let cellsPerPage = Math.ceil(totalCells / pageCount);
  let cols = 1;
  let rows = 1;

  while (true) {
    rows = Math.max(1, Math.round(Math.sqrt(cellsPerPage / aspect)));
    cols = Math.max(1, Math.ceil(cellsPerPage / rows));
    const requiredWidth = cols * cellWidthPx + gapPx * (cols - 1);
    if (requiredWidth <= availableWidth || pageCount >= totalCells) {
      break;
    }
    pageCount += 1;
    cellsPerPage = Math.ceil(totalCells / pageCount);
  }

  cols = Math.max(CORE_LAYOUT_TUNING.minCols, cols);
  return { pageCount, cellsPerPage, cols };
}

function updatePageControls() {
  const { totalCells, pageCount, pageIndex, pageStart, pageEnd } = state.pagination;
  if (totalCells <= 0) {
    els.corePagePrev.disabled = true;
    els.corePageNext.disabled = true;
    els.corePageLabel.textContent = 'Page 1/1';
    return;
  }
  els.corePagePrev.disabled = pageIndex <= 0;
  els.corePageNext.disabled = pageIndex >= pageCount - 1;
  els.corePageLabel.textContent = `Page ${pageIndex + 1}/${pageCount} | Cells ${pageStart}-${Math.max(pageStart, pageEnd - 1)}`;
}

function ensureGrid(visibleCount) {
  if (state.cells.length === visibleCount) return;
  state.cells = [];
  els.grid.innerHTML = '';
  if (visibleCount <= 0) return;

  for (let i = 0; i < visibleCount; i += 1) {
    const cell = document.createElement('div');
    cell.className = 'cell';
    cell.textContent = 'D';
    cell.title = 'DAT';
    state.cells.push(cell);
    els.grid.appendChild(cell);
  }
}

function syncPagination(totalCells, { resetPage = false } = {}) {
  const { pageCount, cellsPerPage, cols } = computePaginationLayout(totalCells);
  const pageIndex = resetPage ? 0 : Math.min(state.pagination.pageIndex, pageCount - 1);
  const pageStart = pageIndex * cellsPerPage;
  const pageEnd = Math.min(totalCells, pageStart + cellsPerPage);
  const visibleCount = Math.max(0, pageEnd - pageStart);

  state.pagination = {
    totalCells,
    pageIndex,
    pageCount,
    cellsPerPage,
    pageStart,
    pageEnd,
    cols
  };

  els.grid.style.setProperty('--cols', String(cols));
  ensureGrid(visibleCount);
  updatePageControls();
}

function setPage(pageIndex) {
  if (!state.match) return;
  const clamped = Math.max(0, Math.min(state.pagination.pageCount - 1, pageIndex));
  if (clamped === state.pagination.pageIndex) return;
  state.pagination.pageIndex = clamped;
  const pageStart = clamped * state.pagination.cellsPerPage;
  const pageEnd = Math.min(state.pagination.totalCells, pageStart + state.pagination.cellsPerPage);
  state.pagination.pageStart = pageStart;
  state.pagination.pageEnd = pageEnd;
  ensureGrid(Math.max(0, pageEnd - pageStart));
  updatePageControls();
  renderFrame(state.frame);
}

function applyCoreOverlayPosition() {
  const { x, y } = state.coreOverlayPosition;
  els.coreOverlayPanel.style.transform = `translate(calc(-50% + ${x}px), calc(-50% + ${y}px))`;
}

function startCoreOverlayDrag(event) {
  if (event.target.closest('#core-overlay-close')) return;
  state.coreOverlayDrag.active = true;
  state.coreOverlayDrag.pointerId = event.pointerId;
  state.coreOverlayDrag.startX = event.clientX;
  state.coreOverlayDrag.startY = event.clientY;
  state.coreOverlayDrag.startOffsetX = state.coreOverlayPosition.x;
  state.coreOverlayDrag.startOffsetY = state.coreOverlayPosition.y;
  els.coreOverlayHeader.setPointerCapture(event.pointerId);
}

function moveCoreOverlayDrag(event) {
  if (!state.coreOverlayDrag.active || event.pointerId !== state.coreOverlayDrag.pointerId) return;
  const dx = event.clientX - state.coreOverlayDrag.startX;
  const dy = event.clientY - state.coreOverlayDrag.startY;
  state.coreOverlayPosition.x = state.coreOverlayDrag.startOffsetX + dx;
  state.coreOverlayPosition.y = state.coreOverlayDrag.startOffsetY + dy;
  applyCoreOverlayPosition();
}

function stopCoreOverlayDrag(event) {
  if (!state.coreOverlayDrag.active || event.pointerId !== state.coreOverlayDrag.pointerId) return;
  state.coreOverlayDrag.active = false;
  els.coreOverlayHeader.releasePointerCapture(event.pointerId);
  state.coreOverlayDrag.pointerId = null;
}

function shouldIgnoreGlobalHotkey(event) {
  const target = event.target;
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  return ['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON'].includes(target.tagName);
}

function togglePlaybackHotkey() {
  if (state.timer) {
    pausePlayback();
    return;
  }

  if ((!state.match || state.traceDirty) && state.activeMode === 'local') {
    void compileMatch({ autoPlay: true });
    return;
  }

  if (state.match) {
    runPlayback();
  }
}

function overlayGrid(totalCells) {
  const aspect = 3 / 4;
  const cols = Math.max(1, Math.ceil(Math.sqrt(Math.max(1, totalCells) * aspect)));
  const rows = Math.max(1, Math.ceil(totalCells / cols));
  return { cols, rows };
}

function overlayCanvasSize() {
  const dpr = window.devicePixelRatio || 1;
  const rect = els.coreOverlayCanvas.getBoundingClientRect();
  const width = Math.max(1, Math.floor(rect.width * dpr));
  const height = Math.max(1, Math.floor(rect.height * dpr));
  if (els.coreOverlayCanvas.width !== width || els.coreOverlayCanvas.height !== height) {
    els.coreOverlayCanvas.width = width;
    els.coreOverlayCanvas.height = height;
  }
  return { width, height };
}

function drawCoreOverlay(frame = null) {
  if (!state.coreOverlayOpen) return;
  const ctx = els.coreOverlayCanvas.getContext('2d', { alpha: false, desynchronized: true });
  if (!ctx) return;

  const totalCells = state.match?.trace?.settings?.coreSize || getSettings().coreSize;
  const { cols, rows } = overlayGrid(totalCells);
  const { width, height } = overlayCanvasSize();
  const cellW = Math.max(1, Math.floor(width / cols));
  const cellH = Math.max(1, Math.floor(height / rows));
  const drawW = cellW * cols;
  const drawH = cellH * rows;
  const offsetX = Math.floor((width - drawW) / 2);
  const offsetY = Math.floor((height - drawH) / 2);
  const hasFrame = Boolean(frame);

  ctx.fillStyle = '#020303';
  ctx.fillRect(0, 0, width, height);

  let pointerOwners = null;
  let written = null;
  if (hasFrame) {
    pointerOwners = new Map();
    frame.processes.forEach((process) => {
      process.queue.forEach((pc) => {
        pointerOwners.set(pc, process.warriorId);
      });
    });
    written = new Set(frame.writes);
  }

  for (let idx = 0; idx < totalCells; idx += 1) {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const x = offsetX + col * cellW;
    const y = offsetY + row * cellH;

    let fill = '#040606';
    if (hasFrame) {
      const owner = frame.owners[idx];
      if (owner === 0) fill = '#4c2424';
      if (owner === 1) fill = '#1b4e43';
      if (pointerOwners.has(idx)) {
        fill = pointerOwners.get(idx) === 0 ? '#d46461' : '#4bc6ad';
      }
      if (written.has(idx)) {
        fill = '#c9aa3f';
      }
      if (frame.pc === idx) {
        fill = '#f0f2f3';
      }
    }
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, cellW, cellH);
  }

  const frameText = state.match ? `${state.frame}/${state.match.trace.frames.length - 1}` : 'n/a';
  els.coreOverlayMeta.textContent = `Core ${totalCells} cells | Grid ${cols} x ${rows} | Frame ${frameText}`;
}

function setCoreOverlayOpen(open) {
  const nextOpen = Boolean(open);
  state.coreOverlayOpen = nextOpen;
  els.coreOverlay.hidden = !nextOpen;
  if (nextOpen) {
    const frame = state.match?.trace?.frames?.[state.frame] || null;
    applyCoreOverlayPosition();
    drawCoreOverlay(frame);
    els.coreOverlayClose.focus();
  }
}

const OPCODE_GLYPH = Object.freeze({
  DAT: 'D',
  MOV: 'M',
  ADD: 'A',
  SUB: 'S',
  JMP: 'J',
  JMZ: 'Z',
  DJZ: 'K',
  DJN: 'K',
  CMP: 'C',
  SEQ: 'Q',
  SNE: 'N',
  JMN: 'Y',
  SLT: 'T',
  MUL: 'U',
  DIV: 'V',
  MOD: 'O',
  SPL: 'P',
  NOP: '.'
});

function opcodeGlyph(opcode) {
  const normalized = String(opcode || 'DAT').toUpperCase();
  if (OPCODE_GLYPH[normalized]) return OPCODE_GLYPH[normalized];
  return normalized.slice(0, 1) || '?';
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
    <p><strong>Cycles:</strong> ${result.cycles} / max ${settings.maxCycles}</p>
    <p><strong>Seed:</strong> ${seed}</p>
  `;
}

function renderRunMeta({ mode, settings, seed }) {
  const seedNote =
    settings.startPolicy === 'seeded-randomized'
      ? 'seed affects randomized load offsets.'
      : 'seed is informational in deterministic-fixed start policy.';
  [
    `mode=${mode} | set=${settings.instructionSet}`,
    `core=${settings.coreSize} | cycles=${settings.maxCycles} | proc=${settings.processLimit}`,
    `seed=${seed} | ${seedNote}`
  ].forEach((line) => pushSystemLog(line));
}

function renderFrame(index) {
  if (!state.match) return;
  const trace = state.match.trace;
  const frame = trace.frames[index];
  if (!frame) return;

  state.frame = index;
  syncExecutionFeeds(index);
  els.slider.value = String(index);
  els.coreOverlaySlider.value = String(index);
  const rangePercent = `${(index / Math.max(1, trace.frames.length - 1)) * 100}%`;
  els.slider.style.setProperty('--range-percent', rangePercent);
  els.coreOverlaySlider.style.setProperty('--range-percent', rangePercent);

  const pointers = new Map();
  frame.processes.forEach((process) => {
    process.queue.forEach((pc) => {
      pointers.set(pc, process.warriorId);
    });
  });

  for (let i = 0; i < state.cells.length; i += 1) {
    const cell = state.cells[i];
    const globalIdx = state.pagination.pageStart + i;
    const owner = frame.owners[globalIdx];
    const opcode = frame.opcodes[globalIdx] || 'DAT';
    cell.textContent = opcodeGlyph(opcode);
    cell.title = `Cell ${globalIdx} | ${opcode}`;
    cell.className = 'cell';
    if (owner === 0) cell.classList.add('owner-a');
    if (owner === 1) cell.classList.add('owner-b');
    if (pointers.has(globalIdx)) {
      cell.classList.add(pointers.get(globalIdx) === 0 ? 'ptr-a' : 'ptr-b');
    }
    if (frame.writes.includes(globalIdx)) {
      cell.classList.add('written');
    }
    if (frame.pc === globalIdx) {
      cell.classList.add('active');
    }
  }

  if (state.coreOverlayOpen) {
    drawCoreOverlay(frame);
  }

  const event = trace.events[index - 1];
  if (!event) {
    els.status.textContent = `Frame ${index}/${trace.frames.length - 1} | initial load (runtime feed below)`;
    return;
  }
  const warriorName = event.warriorId === 0 ? els.nameA.value || 'Warrior A' : els.nameB.value || 'Warrior B';
  els.status.textContent = `Frame ${index}/${trace.frames.length - 1} | cycle ${event.cycle} | ${warriorName} @ ${event.pc} (${event.opcode})`;
}

function loadMatch(match) {
  pausePlayback();
  state.match = match;
  state.frame = 0;
  resetExecutionFeeds();
  syncWarriorMeta();

  const frameCount = match.trace.frames.length;
  syncPagination(match.trace.settings.coreSize, { resetPage: true });
  els.slider.max = String(Math.max(0, frameCount - 1));
  els.coreOverlaySlider.max = String(Math.max(0, frameCount - 1));
  els.coreOverlaySlider.value = '0';
  els.coreOverlaySlider.style.setProperty('--range-percent', '0%');
  renderResults(match.trace, match.seed);
  pushSystemLog(`Trace loaded: ${frameCount} frames.`);
  renderFrame(0);
}

async function compileMatch({ autoPlay = false } = {}) {
  pausePlayback();
  syncRuntimeInputs({ persist: true });
  const settings = getSettings();
  const seed = resolveSeedForRun(getSeedInput());
  const mode = state.activeMode;
  const adapter = activeAdapter();
  const warriorA = {
    name: els.nameA.value.trim() || 'Warrior A',
    source: els.srcA.value
  };
  const warriorB = {
    name: els.nameB.value.trim() || 'Warrior B',
    source: els.srcB.value
  };

  renderRunMeta({ mode, settings, seed });

  const execution = await adapter.compileAndRunFromEditor({
    warriorA,
    warriorB,
    settings,
    seed
  });

  if (!execution.ok) {
    state.match = null;
    state.traceDirty = true;
    resetExecutionFeeds();
    renderExecutionFeeds();
    els.coreOverlaySlider.max = '0';
    els.coreOverlaySlider.value = '0';
    els.coreOverlaySlider.style.setProperty('--range-percent', '0%');
    pushSystemLog(`Compile failed in ${adapter.name} mode: ${execution.errors.join(' | ')}`, { isError: true });
    els.status.textContent = `Execution unavailable in ${adapter.name} mode.`;
    els.results.textContent = `Compile request failed in ${adapter.name} mode. Review System Feed for details.`;
    if (state.coreOverlayOpen) drawCoreOverlay(null);
    return;
  }

  loadMatch(execution);
  state.traceDirty = false;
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
    pushSystemLog('Share link copied to clipboard.');
  } catch {
    setLibraryMessage(`Copy failed. Manual link: ${link}`, true);
    pushSystemLog(`Share copy failed. Manual link: ${link}`, { isError: true });
  }
});
els.step.addEventListener('click', () => {
  if ((!state.match || state.traceDirty) && state.activeMode === 'local') {
    void compileMatch({ autoPlay: false }).then(() => stepFrame());
    return;
  }
  stepFrame();
});
els.run.addEventListener('click', () => {
  if ((!state.match || state.traceDirty) && state.activeMode === 'local') {
    void compileMatch({ autoPlay: true });
    return;
  }
  runPlayback();
});
els.pause.addEventListener('click', pausePlayback);
els.reset.addEventListener('click', () => {
  pausePlayback();
  renderFrame(0);
});
els.corePagePrev.addEventListener('click', () => setPage(state.pagination.pageIndex - 1));
els.corePageNext.addEventListener('click', () => setPage(state.pagination.pageIndex + 1));
els.coreOverlayOpen.addEventListener('click', () => setCoreOverlayOpen(true));
els.coreOverlayClose.addEventListener('click', () => setCoreOverlayOpen(false));
els.coreOverlayHeader.addEventListener('pointerdown', startCoreOverlayDrag);
els.coreOverlayHeader.addEventListener('pointermove', moveCoreOverlayDrag);
els.coreOverlayHeader.addEventListener('pointerup', stopCoreOverlayDrag);
els.coreOverlayHeader.addEventListener('pointercancel', stopCoreOverlayDrag);
window.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && state.coreOverlayOpen) {
    event.preventDefault();
    setCoreOverlayOpen(false);
    return;
  }
  if (event.code === 'Space' && !shouldIgnoreGlobalHotkey(event)) {
    event.preventDefault();
    togglePlaybackHotkey();
  }
});
els.slider.addEventListener('input', (event) => {
  pausePlayback();
  renderFrame(Number(event.target.value));

});
els.coreOverlaySlider.addEventListener('input', (event) => {
  pausePlayback();
  renderFrame(Number(event.target.value));
});

initUiState();
initLibraryHandlers();
initModeSelector();
initTabs();
initRuntimeInputPersistence();
initPostalControls();
hydrateFromUrl();
syncRuntimeInputs({ persist: true });
renderExecutionFeeds();
updatePageControls();
['input', 'change'].forEach((eventName) => {
  els.srcA.addEventListener(eventName, () => markTraceDirty('Warrior source changed'));
  els.srcB.addEventListener(eventName, () => markTraceDirty('Warrior source changed'));
  els.nameA.addEventListener(eventName, () => {
    markTraceDirty('Warrior metadata changed');
    syncWarriorMeta();
  });
  els.nameB.addEventListener(eventName, () => {
    markTraceDirty('Warrior metadata changed');
    syncWarriorMeta();
  });
});
window.addEventListener('resize', () => {
  if (state.match) {
    syncPagination(state.match.trace.settings.coreSize);
    renderFrame(state.frame);
    return;
  }
  if (state.coreOverlayOpen) drawCoreOverlay(null);
});
void compileMatch({ autoPlay: false });
