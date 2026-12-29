import './style.css';
import { MATCH_LIMITS } from './simulator/limits.js';
import { RANKED_RULESET } from './simulator/rulesets.js';
import { clampInt } from './simulator/types.js';
import { cellAtPoint, drawCoreMap, layoutCoreMap } from './quarrel-ui/coreMap.js';
import { createModeAdapters, MODE_FLAGS } from './modes/adapters/index.js';
import { POSTAL_HOME, submissionUrl } from './modes/adapters/postalAdapter.js';
import {
  deleteWarrior,
  exportWarrior,
  findSavedWarrior,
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
const CLOSE_UP_ROWS = 3;
const CORE_MAP_HEIGHT = Object.freeze({ min: 260, max: 460, viewportShare: 0.45 });
// Activity on the map fades over this many turns, or this many ticks at high speeds.
const MAP_FADE = Object.freeze({ turns: 400, ticks: 40 });

const MIN_PLAYBACK_INTERVAL_MS = 20;

const ARENA_LOG_LIMIT = Object.freeze({
  warrior: 9,
  system: 12
});

const DOCS_URL = `https://github.com/${POSTAL_HOME.owner}/${POSTAL_HOME.repo}/blob/main/docs`;

app.innerHTML = `
  <main class="shell">
    <header class="hero">
      <div>
        <p class="eyebrow">QUARREL: Core War, played by mail<sup>*</sup></p>
        <h1>Redcode Arena</h1>
      </div>
      <nav class="top-tabs" aria-label="Primary views">
        <a class="tab-btn" href="#hill">The Hill</a>
        <a class="tab-btn" href="#arena">Arena</a>
        <a class="tab-btn" href="#workshop">Workshop</a>
        <a class="tab-btn" href="#how">How It Works</a>
      </nav>
    </header>

    <section class="tab-page" data-tab-page="hill">
      <section id="postal-panel" class="panel postal">
        <h2>The Hill</h2>
        <p class="hint">Core War is a game between programs: two share one memory, and the last one still running wins. These are the best warriors players have sent in. New here? <a href="#how">See how it works</a>, or <a href="#arena">watch two sample warriors fight</a>.</p>
        <p id="postal-hill-meta" class="hint">Loading the hill...</p>
        <div class="hill-scroll">
          <table class="hill-table">
            <thead><tr><th>#</th><th>Warrior</th><th>Player</th><th>Score</th><th title="Successful challenges survived. A new version starts at 0.">Age</th><th>Won</th><th>Lost</th><th>Drawn</th><th>Submission</th></tr></thead>
            <tbody id="postal-hill"></tbody>
          </table>
        </div>
        <div class="library-actions">
          <button id="postal-refresh">Refresh Hill</button>
        </div>
        <h2>Watch A Battle</h2>
        <div class="postal-grid">
          <div class="field">
            <label for="postal-first">Warrior</label>
            <select id="postal-first"></select>
          </div>
          <div class="field">
            <label for="postal-second">Opponent</label>
            <select id="postal-second"></select>
          </div>
          <div class="field">
            <label for="postal-round">Round</label>
            <input id="postal-round" type="number" min="1" value="1" />
          </div>
          <button id="postal-watch">Watch</button>
        </div>
        <p id="postal-pairing" class="hint"></p>
        <h2>Send A Warrior</h2>
        <p class="hint">Submitting opens a GitHub issue for you to post; the referee then plays your warrior against everyone on the hill and replies there. You need a GitHub account, but QUARREL never asks for access to it.</p>
        <p class="hint">Write, edit and save warriors in the <a href="#workshop">Workshop</a>.</p>
        <div class="postal-grid">
          <div class="field">
            <label for="postal-choice">Your Warrior</label>
            <select id="postal-choice"></select>
          </div>
          <button id="postal-submit" class="primary">Submit To The Hill</button>
        </div>
        <pre id="postal-diagnostics" class="diagnostics"></pre>
        <details class="postal-advanced">
          <summary>Advanced</summary>
          <p class="hint">Leave the repository empty to use the main hill, or name a fork that runs its own.</p>
          <div class="postal-grid">
            <div class="field">
              <label for="postal-owner">Repo Owner</label>
              <input id="postal-owner" placeholder="${POSTAL_HOME.owner}" />
            </div>
            <div class="field">
              <label for="postal-repo">Repo Name</label>
              <input id="postal-repo" placeholder="${POSTAL_HOME.repo}" />
            </div>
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
          <button id="postal-save-config">Save</button>
        </details>
      </section>
    </section>

    <section class="tab-page" data-tab-page="arena">
      <p id="link-welcome" class="panel link-welcome" hidden>Two programs are fighting over the same memory, and the last one still running wins. New here? <a href="#how">See how it works</a>.</p>
      <div class="arena-layout">
        <section class="panel arena-core">
          <div class="arena-core-layout">
            <div class="arena-core-main">
              <div class="core-header">
                <h2>Core Memory</h2>
                <p id="core-map-readout" class="hint"></p>
              </div>
              <canvas id="core-map" role="img" aria-label="Map of the whole core"></canvas>
              <p class="hint core-legend"><span class="swatch swatch-a"></span>Warrior A <span class="swatch swatch-b"></span>Warrior B <span class="swatch swatch-active"></span>Executing now. Darker cells are DATs, and recent activity glows. Click the map to move the close-up.</p>
              <div class="core-pager">
                <h3>Close-up</h3>
                <button id="core-page-prev">Prev Page</button>
                <p id="core-page-label" class="hint">Page 1/1</p>
                <button id="core-page-next">Next Page</button>
              </div>
              <div id="memory-grid" class="memory-grid"></div>
              <p class="hint">Each letter is an opcode; hover for its name. Tint = owner. Colored border = waiting process.</p>
              <p id="status-line">No match loaded yet.</p>
            </div>

            <aside class="arena-hud">
              <h2>Arena HUD</h2>
              <p id="hud-mode" class="hint">Mode: Local</p>
              <p id="hud-runtime" class="hint"></p>
              <p class="hint"><strong id="battle-kind">Practice battle, not ranked.</strong> Battles you start here run only in your browser. To compete, <a href="#hill">send a warrior to the hill</a>.</p>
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
                    <option value="64">64x</option>
                    <option value="512">512x</option>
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

    <section class="tab-page" data-tab-page="workshop">
      <section class="panel controls">
        <div class="field">
          <label for="core-size">Core Size</label>
          <input id="core-size" type="number" min="32" max="${MATCH_LIMITS.maxCoreSize}" />
        </div>
        <div class="field">
          <label for="max-cycles">Max Cycles</label>
          <input id="max-cycles" type="number" min="50" max="${MATCH_LIMITS.maxTurns}" title="Counts each warrior's turn, so 80,000 Redcode cycles is 160000." />
        </div>
        <div class="field">
          <label for="process-limit">Process Limit</label>
          <input id="process-limit" type="number" min="1" max="${MATCH_LIMITS.maxProcesses}" title="Maximum simultaneous processes per warrior." />
        </div>
        <div class="field">
          <label for="max-length">Max Length</label>
          <input id="max-length" type="number" min="1" title="Most instructions per warrior. Cannot exceed Min Distance." />
        </div>
        <div class="field">
          <label for="min-distance">Min Distance</label>
          <input id="min-distance" type="number" min="1" title="Least cells between randomized starts. Cannot exceed half the core." />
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
        <div id="mode-field" class="field" hidden>
          <label for="mode-select">Mode</label>
          <select id="mode-select"></select>
        </div>
        <button id="use-ranked-rules" title="Set everything above except Seed to the rules ranked matches use.">Use Ranked Rules</button>
        <p class="hint span-all">Choose the rules and warriors here, then <a href="#arena">play them in the Arena</a>. When one is ready, <a href="#hill">send it to the hill</a>.</p>
      </section>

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
        <p class="hint">To make your own version of a warrior, load it, edit it, then save it under a new name. Saving under the same name updates yours.</p>
        <select id="library-list" size="7"></select>
        <div class="library-actions">
          <button id="load-a">Load -> A</button>
          <button id="load-b">Load -> B</button>
          <button id="save-a">Save A</button>
          <button id="save-b">Save B</button>
          <button id="new-warrior">New</button>
          <button id="rename-warrior">Rename</button>
          <button id="delete-warrior">Delete</button>
          <button id="export-warrior">Export .red</button>
          <button id="import-warrior">Import .red</button>
        </div>
        <input id="import-input" type="file" accept=".red,.txt,text/plain" hidden />
        <p id="library-message" class="hint"></p>
      </section>
    </section>

    <section class="tab-page" data-tab-page="how">
      <section class="panel how">
        <h2>The Game</h2>
        <p>Core War is a game played by programs. Two of them, called warriors, are loaded into the same memory and take turns running one instruction each. They copy themselves, drop bombs and hunt each other, and the last one still running wins. It dates from 1984, and warriors are written in a small language called Redcode. This one is complete:</p>
        <pre class="how-code">;name Imp
MOV 0, 1</pre>
        <p>It copies itself one cell ahead, then runs the copy, forever. <a href="#arena">Watch it fight</a>: it's already loaded.</p>

        <h2>Played By Mail</h2>
        <ol>
          <li><strong>Write a warrior</strong> in the <a href="#workshop">Workshop</a> and try it in the <a href="#arena">Arena</a>. No account needed.</li>
          <li><strong>Send it to <a href="#hill">the hill</a>.</strong> QUARREL opens a GitHub issue with your source filled in, and you post it.</li>
          <li><strong>The referee plays it</strong> for 100 rounds against every warrior on the hill, and replies on your issue, usually within minutes.</li>
          <li><strong>The best 20 stay.</strong> Anyone can watch any round between them.</li>
        </ol>
        <p>There is no game server. GitHub is the post office and the referee. You don't have to trust it, either: your browser re-runs each ranked battle and won't play one that ends differently from the published result.</p>

        <h2>An Open Book</h2>
        <p><strong>Submitting is publishing.</strong> Every warrior's source is public from the moment it is sent in: click its number under <code>Submission</code> on <a href="#hill">the hill</a>. So every champion hands out the plans for beating it, and you can test yours against all of them before you enter.</p>

        <h2>House Rules</h2>
        <ul>
          <li>The ICWS '94 draft of Redcode as pMARS runs it, without p-space, on the settings of KOTH.org's '94 No Pspace hill.</li>
          <li>3 points for a win and 1 for a draw, averaged over everyone on the hill.</li>
          <li>Up to 5 warriors each. You can't edit one, but a <code>;kill</code> line retires it.</li>
          <li>Written by you, an AI or an evolver: all are welcome. If an AI helped, name it on a <code>;model</code> line.</li>
          <li>Build on other people's warriors, and say whose in a <code>;strategy</code> line.</li>
        </ul>

        <h2>Read More</h2>
        <ul>
          <li><a href="./redcode-guide.html">The Beginners' Guide to Redcode</a> by Ilmari Karonen: start here to write a warrior.</li>
          <li><a href="${DOCS_URL}/user/rules.md">The Rules</a> in full, including what the assembler accepts.</li>
          <li><a href="${DOCS_URL}/user/postal-playtest.md">Fight For The Hill</a>: submitting, retiring and scouting.</li>
          <li><a href="https://github.com/${POSTAL_HOME.owner}/${POSTAL_HOME.repo}">QUARREL on GitHub</a>: the source, and how to run your own hill.</li>
        </ul>
      </section>
    </section>

    <footer class="site-footer">
      Created by <a href="https://github.com/scottvr">ScottVR</a>. A <a href="https://github.com/derp-project">DERP</a> exhumation. <a href="https://github.com/${POSTAL_HOME.owner}/${POSTAL_HOME.repo}">Source and rules</a>. <a href="https://github.com/${POSTAL_HOME.owner}/${POSTAL_HOME.repo}/issues/new?template=bug.yml">Report a problem</a>
    </footer>
  </main>
`;

const els = {
  tabLinks: document.querySelectorAll('.top-tabs .tab-btn'),
  tabPages: document.querySelectorAll('.tab-page'),
  srcA: document.querySelector('#src-a'),
  srcB: document.querySelector('#src-b'),
  nameA: document.querySelector('#name-a'),
  nameB: document.querySelector('#name-b'),
  coreSize: document.querySelector('#core-size'),
  maxCycles: document.querySelector('#max-cycles'),
  processLimit: document.querySelector('#process-limit'),
  maxLength: document.querySelector('#max-length'),
  minDistance: document.querySelector('#min-distance'),
  seed: document.querySelector('#seed'),
  startPolicy: document.querySelector('#start-policy'),
  instructionSet: document.querySelector('#instruction-set'),
  modeField: document.querySelector('#mode-field'),
  modeSelect: document.querySelector('#mode-select'),
  useRankedRules: document.querySelector('#use-ranked-rules'),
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
  coreMap: document.querySelector('#core-map'),
  coreMapReadout: document.querySelector('#core-map-readout'),
  corePageLabel: document.querySelector('#core-page-label'),
  grid: document.querySelector('#memory-grid'),
  battleKind: document.querySelector('#battle-kind'),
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
  deleteWarrior: document.querySelector('#delete-warrior'),
  exportWarrior: document.querySelector('#export-warrior'),
  importWarrior: document.querySelector('#import-warrior'),
  importInput: document.querySelector('#import-input'),
  message: document.querySelector('#library-message')
};

const postalEls = {
  choice: document.querySelector('#postal-choice'),
  submit: document.querySelector('#postal-submit'),
  refresh: document.querySelector('#postal-refresh'),
  hillMeta: document.querySelector('#postal-hill-meta'),
  hill: document.querySelector('#postal-hill'),
  first: document.querySelector('#postal-first'),
  second: document.querySelector('#postal-second'),
  round: document.querySelector('#postal-round'),
  watch: document.querySelector('#postal-watch'),
  pairing: document.querySelector('#postal-pairing'),
  diagnostics: document.querySelector('#postal-diagnostics'),
  owner: document.querySelector('#postal-owner'),
  repo: document.querySelector('#postal-repo'),
  liveBaseUrl: document.querySelector('#live-base-url'),
  liveAlphaEnabled: document.querySelector('#live-alpha-enabled'),
  saveConfig: document.querySelector('#postal-save-config')
};

const state = {
  adapters: createModeAdapters(),
  activeMode: 'local',
  library: seedLibraryIfMissing(window.localStorage),
  selectedWarriorId: null,
  /** The library entry last loaded into or saved from each editor. */
  slotWarriorIds: { A: null, B: null },
  instructionProfile: RANKED_RULESET.settings.instructionProfile,
  refreshModeSelector: () => {},
  uiState: normalizeUiState(),
  hillPairing: null,
  battleId: null,
  hillLoaded: false,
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
  coreMapLayout: null,
  shownFrame: null,
  executionLogs: {
    a: [],
    b: [],
    system: ['Ready. Compile to generate trace.']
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

function formatExecutionRow(event) {
  const frame = padInt(event.cycle, 5);
  const pc = padInt(event.pc, 7);
  const opcode = String(event.opcode || 'DAT').toUpperCase().padEnd(4, ' ');
  const processWidth = String(state.match.player.settings.processLimit).length;
  const processId = padInt(event.processId, processWidth);
  return `P${processId} | F${frame} | [${pc}] | ${opcode}`;
}

function resetExecutionFeeds() {
  state.executionLogs.a = [];
  state.executionLogs.b = [];
}

function syncWarriorMeta() {
  // The loaded match may be a replay of warriors other than the ones in the editor.
  const [nameA, nameB] = state.match?.player.names ?? [
    els.nameA.value.trim() || 'Warrior A',
    els.nameB.value.trim() || 'Warrior B'
  ];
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

function makeExecutionRow(event) {
  const nextPc = event.nextPc == null ? 'none' : String(event.nextPc);
  const writes = event.writes.length ? event.writes.join(', ') : 'none';
  return {
    text: formatExecutionRow(event),
    hover: `Proc ${event.processId} | PC ${event.pc} | ${event.instruction.rendered} | Next ${nextPc} | Writes ${writes}`
  };
}

function syncExecutionFeeds() {
  resetExecutionFeeds();
  if (state.match) {
    const { player } = state.match;
    state.executionLogs.a = player.recentEvents(0, ARENA_LOG_LIMIT.warrior).map(makeExecutionRow);
    state.executionLogs.b = player.recentEvents(1, ARENA_LOG_LIMIT.warrior).map(makeExecutionRow);
  }
  renderExecutionFeeds();
}

const TABS = ['hill', 'arena', 'workshop', 'how'];

/** The address picks the tab, so tabs can be linked to and the Back button works. */
/** Links to a battle, shared or ranked, are for watching it, often by someone new to the game. */
function openedFromBattleLink() {
  const { searchParams } = new URL(window.location.href);
  return searchParams.has('q') || searchParams.has('battle');
}

function tabFromUrl() {
  const tab = window.location.hash.slice(1);
  if (TABS.includes(tab)) return tab;
  return openedFromBattleLink() ? 'arena' : 'hill';
}

function showTab(tab) {
  els.tabLinks.forEach((link) => {
    const active = link.hash === `#${tab}`;
    link.classList.toggle('is-active', active);
    if (active) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  els.tabPages.forEach((page) => page.classList.toggle('is-active', page.dataset.tabPage === tab));
  if (tab === 'arena') layoutArena();
  if (tab === 'hill') {
    renderSendChoices();
    if (!state.hillLoaded) void refreshHill();
  }
}

const MATCH_INPUTS = [
  'coreSize',
  'maxCycles',
  'processLimit',
  'maxLength',
  'minDistance',
  'seed',
  'startPolicy',
  'instructionSet'
];
const RUNTIME_INPUTS = [...MATCH_INPUTS, 'speed'];

function readRuntimeInputs() {
  return Object.fromEntries(RUNTIME_INPUTS.map((key) => [key, els[key].value]));
}

/** Fills in the runtime controls named in `values` and leaves the others alone. */
function writeRuntimeInputs(values) {
  RUNTIME_INPUTS.filter((key) => key in values).forEach((key) => {
    els[key].value = String(values[key]);
  });
}

function persistUiState() {
  state.uiState = saveUiState(window.localStorage, {
    ...state.uiState,
    activeMode: state.activeMode,
    ...readRuntimeInputs()
  });
}

function markTraceDirty(reason = 'Configuration changed') {
  state.traceDirty = true;
  if (state.match) {
    els.status.textContent = `${reason}. Compile to apply.`;
  }
}

function syncRuntimeInputs({ persist = true } = {}) {
  const previous = state.uiState;
  state.uiState = normalizeUiState({
    ...state.uiState,
    activeMode: state.activeMode,
    ...readRuntimeInputs()
  });

  writeRuntimeInputs(state.uiState);

  if (persist) persistUiState();
  if (MATCH_INPUTS.some((key) => state.uiState[key] !== previous[key])) {
    markTraceDirty('Runtime settings changed');
  }
  renderRuntimeHud();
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
  // Describe the loaded match, or the inputs once they differ from it.
  const loaded = state.traceDirty ? null : state.match?.player;
  const settings = loaded?.settings ?? getSettings();
  const seed = loaded?.seed ?? getSeedInput();
  const seedText = seed === -1 ? 'random(-1)' : String(seed);
  const modeName = activeAdapter()?.name || state.activeMode;
  els.hudMode.textContent = `Mode: ${modeName}`;
  els.hudRuntime.textContent = `Set: ${settings.instructionSet} | Core: ${settings.coreSize} | Cycles: ${settings.maxCycles} | Seed: ${seedText} | Start: ${settings.startPolicy}`;
}

function initModeSelector() {
  function offeredModes() {
    const liveAlpha = window.localStorage.getItem('quarrel.live.alpha') === '1';
    const flags = liveAlpha ? { ...MODE_FLAGS, live: { enabled: true, visible: true } } : MODE_FLAGS;
    return Object.keys(state.adapters).filter((mode) => flags[mode]?.enabled && flags[mode].visible);
  }

  function applyMode(mode, announce = false) {
    if (!offeredModes().includes(mode)) {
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
    const modes = offeredModes();
    els.modeSelect.innerHTML = '';
    // Without a choice to make, a Mode menu only raises questions.
    els.modeField.hidden = modes.length < 2;
    els.hudMode.hidden = modes.length < 2;
    modes.forEach((mode) => {
      const option = document.createElement('option');
      option.value = mode;
      option.textContent = state.adapters[mode].name;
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
  return Math.max(MIN_PLAYBACK_INTERVAL_MS, Math.floor(85 / speed));
}

/** Turns to advance per tick, once the timer alone can't keep up with the chosen speed. */
function getPlaybackStride() {
  return Math.max(1, Math.round((MIN_PLAYBACK_INTERVAL_MS * state.uiState.speed) / 85));
}

function currentShareUrl() {
  const url = new URL(window.location.href);
  url.hash = '';
  url.search = '';
  if (state.battleId && !state.traceDirty) {
    url.searchParams.set('battle', state.battleId);
    return url.toString();
  }
  const settings = getSettings();
  const payload = makeSharePayload({
    warriorA: { name: els.nameA.value.trim() || 'Warrior A', source: els.srcA.value },
    warriorB: { name: els.nameB.value.trim() || 'Warrior B', source: els.srcB.value },
    settings,
    seed: getSeedInput()
  });
  const encoded = encodeSharePayload(payload);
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
  state.slotWarriorIds = { A: null, B: null };
  // Links made before these settings existed allowed warriors of up to half the core.
  const half = Math.floor(payload.settings.coreSize / 2);
  const { instructionProfile, ...settings } = payload.settings;
  writeRuntimeInputs({
    maxLength: half,
    minDistance: half,
    startPolicy: 'deterministic-fixed',
    ...settings,
    seed: payload.seed
  });
  state.instructionProfile = instructionProfile === '94nop' ? '94nop' : 'default';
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
  document.querySelector('#link-welcome').hidden = !openedFromBattleLink();
  window.addEventListener('hashchange', () => {
    showTab(tabFromUrl());
    window.scrollTo(0, 0);
  });
  showTab(tabFromUrl());
}

function initUiState() {
  const loaded = loadUiState(window.localStorage);
  state.uiState = loaded.state;
  state.activeMode = loaded.state.activeMode;
  writeRuntimeInputs(loaded.state);
  if (loaded.repaired) {
    saveUiState(window.localStorage, loaded.state);
  }
}

function initRuntimeInputPersistence() {
  RUNTIME_INPUTS.map((key) => els[key]).forEach((control) => {
    control.addEventListener('change', () => syncRuntimeInputs({ persist: true }));
    control.addEventListener('blur', () => syncRuntimeInputs({ persist: true }));
  });
  els.useRankedRules.addEventListener('click', () => {
    writeRuntimeInputs(RANKED_RULESET.settings);
    state.instructionProfile = RANKED_RULESET.settings.instructionProfile;
    syncRuntimeInputs({ persist: true });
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

function setPostalDiagnostics(text, isError = false) {
  postalEls.diagnostics.textContent = text;
  postalEls.diagnostics.classList.toggle('error', isError);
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
  state.slotWarriorIds[slot] = warrior.id;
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

function saveWarriorFromSlot(slot) {
  const draft =
    slot === 'A'
      ? { name: els.nameA.value, source: els.srcA.value, description: 'Saved from Warrior A editor' }
      : { name: els.nameB.value, source: els.srcB.value, description: 'Saved from Warrior B editor' };
  const saved = findSavedWarrior(state.library, draft.name, state.slotWarriorIds[slot]);
  // The editor may hold someone else's warrior of the same name, for example from a share link.
  const isUnrelated = saved && saved.id !== state.slotWarriorIds[slot] && saved.source !== draft.source;
  if (isUnrelated && !window.confirm(`Replace your saved "${saved.name}" with this warrior?`)) {
    setLibraryMessage('Not saved. Change the name to save it separately.');
    return;
  }
  const result = upsertWarrior(state.library, saved ? { ...draft, description: saved.description } : draft, {
    id: saved?.id
  });
  if (!result.ok) {
    setLibraryMessage(result.errors.join(' '), true);
    return;
  }
  state.library = result.library;
  state.selectedWarriorId = result.warrior.id;
  state.slotWarriorIds[slot] = result.warrior.id;
  persistLibrary();
  renderLibrary();
  setLibraryMessage(saved ? `Updated "${result.warrior.name}".` : `Saved "${result.warrior.name}" to library.`);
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

  libraryEls.saveA.addEventListener('click', () => saveWarriorFromSlot('A'));
  libraryEls.saveB.addEventListener('click', () => saveWarriorFromSlot('B'));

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

function loadPostalConfigIntoInputs() {
  // Earlier versions stored a GitHub token here. Nothing uses one now, so don't leave it lying around.
  window.localStorage.removeItem('quarrel.postal.token');
  postalEls.owner.value = window.localStorage.getItem('quarrel.postal.repoOwner') || '';
  postalEls.repo.value = window.localStorage.getItem('quarrel.postal.repoName') || '';
  postalEls.liveBaseUrl.value = window.localStorage.getItem('quarrel.live.baseUrl') || 'http://127.0.0.1:8787';
  postalEls.liveAlphaEnabled.value = window.localStorage.getItem('quarrel.live.alpha') === '1' ? '1' : '0';
}

function savePostalConfigFromInputs() {
  window.localStorage.setItem('quarrel.postal.repoOwner', postalEls.owner.value.trim());
  window.localStorage.setItem('quarrel.postal.repoName', postalEls.repo.value.trim());
  window.localStorage.setItem('quarrel.live.baseUrl', postalEls.liveBaseUrl.value.trim() || 'http://127.0.0.1:8787');
  window.localStorage.setItem('quarrel.live.alpha', postalEls.liveAlphaEnabled.value === '1' ? '1' : '0');
}

const EDITOR_CHOICES = { 'editor-a': 'A', 'editor-b': 'B' };

function editorDraft(slot) {
  const [name, source] = slot === 'A' ? [els.nameA, els.srcA] : [els.nameB, els.srcB];
  return { name: name.value.trim() || `Warrior ${slot}`, source: source.value };
}

/** Lists the warriors that can be sent: the ones in the editors, then the player's other saved ones. */
function renderSendChoices() {
  const { choice } = postalEls;
  const chosen = choice.value;
  const editors = Object.entries(EDITOR_CHOICES).map(([value, slot]) => ({ value, slot, ...editorDraft(slot) }));
  // A saved warrior that is open in an editor may have newer changes there, so offer only that version.
  const isOpen = ({ id, name }) => editors.some((editor) => state.slotWarriorIds[editor.slot] === id && editor.name === name);
  const saved = state.library.warriors.filter((warrior) => !warrior.builtIn && !isOpen(warrior));

  const group = (label, options) => {
    const element = document.createElement('optgroup');
    element.label = label;
    element.append(...options);
    return element;
  };
  choice.replaceChildren(
    group('In the Workshop editors', editors.map(({ value, slot, name }) => new Option(`${name} (Warrior ${slot})`, value)))
  );
  if (saved.length > 0) {
    choice.append(group('Your saved warriors', saved.map(({ id, name }) => new Option(name, id))));
  }
  if ([...choice.options].some(({ value }) => value === chosen)) choice.value = chosen;
}

async function submitChosenWarrior() {
  const { value } = postalEls.choice;
  const slot = EDITOR_CHOICES[value];
  const { name, source } = slot ? editorDraft(slot) : state.library.warriors.find(({ id }) => id === value);
  const response = await state.adapters.postal.submitWarrior({ name, source });
  if (!response.ok) {
    setPostalDiagnostics(response.errors.join('\n'), true);
    return;
  }
  // Copy before opening the tab, because the page can't write to the clipboard once it loses focus.
  const copied = await navigator.clipboard.writeText(response.source).then(() => true, () => false);
  const opened = window.open(response.url, '_blank');
  const steps = [opened ? 'GitHub opened in a new tab.' : `Your browser blocked the new tab. Open this link:\n${response.url}`];
  if (response.prefilled) steps.push('Check that your warrior is filled in, then create the issue.');
  else steps.push(`It is too long to fill in for you. Paste it into "Warrior source"${copied ? '; it is on your clipboard' : ''}, then create the issue.`);
  const { all, names } = response.kills;
  if (all || names.length > 0) {
    steps.push(`Its ;kill line retires ${all ? 'all your warriors' : names.join(', ')} first, even if this one doesn't make the hill.`);
  }
  setPostalDiagnostics(`${response.name} passed the ranked checks. ${steps.join(' ')}`);
}

function hillRow(entry) {
  const row = document.createElement('tr');
  const cells = [entry.rank, entry.name, entry.ownerLogin, entry.score, entry.age ?? '-', entry.wins, entry.losses, entry.draws];
  row.append(
    ...cells.map((value) => {
      const cell = document.createElement('td');
      cell.textContent = value;
      return cell;
    })
  );
  // In a new tab, because leaving the page would lose unsaved work in the editors.
  const link = document.createElement('a');
  Object.assign(link, {
    href: submissionUrl(entry.issue),
    target: '_blank',
    rel: 'noopener',
    textContent: `#${entry.issue}`,
    title: `Source and results of ${entry.name}, on GitHub`
  });
  const submission = document.createElement('td');
  submission.append(link);
  row.append(submission);
  return row;
}

function fillWarriorChoices(select, entries, chosen) {
  const options = entries.map(({ issue, name, ownerLogin }) => new Option(`${name} (${ownerLogin})`, String(issue)));
  select.replaceChildren(...options);
  if (entries.some(({ issue }) => String(issue) === chosen)) select.value = chosen;
}

async function refreshHill() {
  state.hillLoaded = true;
  const { first, second } = postalEls;
  const chosen = [first.value, second.value];
  const response = await state.adapters.postal.getLeaderboard();
  const { entries, updatedAt } = response.leaderboard ?? { entries: [] };
  postalEls.hill.replaceChildren(...entries.map(hillRow));
  fillWarriorChoices(first, entries, chosen[0]);
  fillWarriorChoices(second, entries, chosen[1]);
  if (first.value === second.value && entries.length > 1) second.selectedIndex = first.selectedIndex === 0 ? 1 : 0;
  if (!response.ok) postalEls.hillMeta.textContent = `Couldn't load the hill: ${response.errors.join(' ')}`;
  else if (entries.length === 0) postalEls.hillMeta.textContent = 'Nobody is on the hill yet. The first warrior in takes it.';
  else postalEls.hillMeta.textContent = `Last battle ${new Date(updatedAt).toLocaleString()}. New results take a minute or so to show up.`;
  await refreshPairing();
}

async function refreshPairing() {
  const { first, second, round, pairing, watch } = postalEls;
  const wanted = [first.value, second.value];
  state.hillPairing = null;
  watch.disabled = true;
  pairing.textContent = '';
  if (!wanted[0] || wanted[0] === wanted[1]) {
    if (wanted[0]) pairing.textContent = 'Pick two different warriors.';
    return;
  }
  const response = await state.adapters.postal.getPairing(...wanted.map(Number));
  // The choice may have changed while this was loading.
  if (first.value !== wanted[0] || second.value !== wanted[1]) return;
  if (!response.ok) {
    pairing.textContent = response.errors.join(' ');
    return;
  }
  const { wins, losses, draws, rounds } = response;
  state.hillPairing = response;
  watch.disabled = false;
  round.max = String(rounds);
  pairing.textContent = `${first.selectedOptions[0].text} won ${wins}, lost ${losses} and drew ${draws} of ${rounds} rounds.`;
}

/** Fetches a ranked battle, checks it against the published result and loads it. Returns any errors. */
async function openBattle(battleId) {
  const response = await state.adapters.postal.getReplay(battleId);
  if (!response.ok) return response.errors;
  loadMatch(response, `Ranked battle ${battleId}`, battleId);
  pushSystemLog(`Battle ${battleId} verified: re-running it gave the published result.`);
  return [];
}

async function watchRound() {
  if (!state.hillPairing) return;
  const { challenger, opponent } = state.hillPairing;
  const battleId = `${challenger}.${opponent}.${postalEls.round.value}`;
  setPostalDiagnostics(`Fetching and re-running battle ${battleId}...`);
  const errors = await openBattle(battleId);
  if (errors.length > 0) {
    setPostalDiagnostics(errors.join('\n'), true);
    return;
  }
  setPostalDiagnostics(`Battle ${battleId} is loaded and matches the published result.`);
  window.location.hash = 'arena';
}

/** Plays the battle a link points to, such as the ones in the referee's replies. */
async function watchLinkedBattle(battleId) {
  els.battleKind.textContent = `Ranked battle ${battleId}.`;
  els.results.textContent = 'Fetching the battle and checking it against the published result...';
  const errors = await openBattle(battleId);
  if (errors.length === 0) {
    runPlayback();
    return;
  }
  els.battleKind.textContent = "That battle couldn't be opened.";
  els.results.textContent = errors.join(' ');
  pushSystemLog(`Battle ${battleId}: ${errors.join(' ')}`, { isError: true });
}

function initPostalControls() {
  loadPostalConfigIntoInputs();
  postalEls.watch.disabled = true;
  postalEls.submit.addEventListener('click', () => void submitChosenWarrior());
  postalEls.refresh.addEventListener('click', () => void refreshHill());
  postalEls.first.addEventListener('change', () => void refreshPairing());
  postalEls.second.addEventListener('change', () => void refreshPairing());
  postalEls.watch.addEventListener('click', () => void watchRound());
  postalEls.saveConfig.addEventListener('click', () => {
    savePostalConfigFromInputs();
    state.refreshModeSelector();
    setPostalDiagnostics('Settings saved.');
    void refreshHill();
  });
}

function getSettings() {
  const { coreSize, maxCycles, processLimit, maxLength, minDistance, instructionSet, startPolicy } =
    normalizeUiState(readRuntimeInputs());
  const instructionProfile = instructionSet === 'icws-94' ? state.instructionProfile : 'default';
  return { coreSize, maxCycles, processLimit, maxLength, minDistance, instructionSet, instructionProfile, startPolicy };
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
  const gapPx = 1;
  const availableWidth = Math.max(220, els.grid.clientWidth || els.grid.parentElement?.clientWidth || 1024);
  const cols = Math.max(1, Math.floor((availableWidth + gapPx) / (cssPxVar('--cell-w-px', 8) + gapPx)));
  const cellsPerPage = cols * CLOSE_UP_ROWS;
  return { pageCount: Math.ceil(totalCells / cellsPerPage), cellsPerPage, cols };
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
  // Page sizes change with the window, so stay on the same cells rather than the same page number.
  const pageIndex = resetPage ? 0 : Math.min(Math.floor(state.pagination.pageStart / cellsPerPage), pageCount - 1);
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

/** Sizes the core map to the space available. */
function layoutMap() {
  // A hidden tab has no width; the map is laid out when the tab is shown.
  const width = els.coreMap.parentElement.clientWidth;
  if (!state.match || width === 0) return;
  const { min, max, viewportShare } = CORE_MAP_HEIGHT;
  const height = Math.max(min, Math.min(max, window.innerHeight * viewportShare));
  const layout = layoutCoreMap(state.match.player.settings.coreSize, width, height);
  const scale = window.devicePixelRatio || 1;
  els.coreMap.width = Math.round(layout.cols * layout.size * scale);
  els.coreMap.height = Math.round(layout.rows * layout.size * scale);
  els.coreMap.style.width = `${layout.cols * layout.size}px`;
  els.coreMap.getContext('2d').setTransform(scale, 0, 0, scale, 0, 0);
  state.coreMapLayout = layout;
}

/** Refits the map and close-up after the window or the visible tab changes. */
function layoutArena() {
  if (!state.match) return;
  syncPagination(state.match.player.settings.coreSize);
  layoutMap();
  renderFrame(state.frame);
}

function renderCoreMap(frame) {
  state.shownFrame = frame;
  if (!state.coreMapLayout) return;
  drawCoreMap(els.coreMap.getContext('2d'), state.coreMapLayout, {
    frame,
    activity: state.match.player.activity,
    fadeTurns: Math.max(MAP_FADE.turns, getPlaybackStride() * MAP_FADE.ticks),
    closeUp: { start: state.pagination.pageStart, end: state.pagination.pageEnd }
  });
}

function mapAddress(event) {
  return state.match && state.coreMapLayout ? cellAtPoint(state.coreMapLayout, event.offsetX, event.offsetY) : null;
}

function describeCell(address) {
  if (address == null) {
    els.coreMapReadout.textContent = '';
    return;
  }
  const { owners, opcodes } = state.shownFrame;
  const owner = owners[address] == null ? 'untouched' : state.match.player.names[owners[address]];
  els.coreMapReadout.textContent = `Cell ${address} | ${opcodes[address]} | ${owner}`;
}

function showInCloseUp(address) {
  setPage(Math.floor(address / state.pagination.cellsPerPage));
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

const RESULT_REASONS = Object.freeze({
  elimination: 'by elimination',
  mutual_destruction: 'mutual destruction',
  cycle_limit: 'cycle limit reached'
});

function describeResult({ result, names }) {
  const reason = RESULT_REASONS[result.reason] ?? result.reason;
  return result.winnerId == null ? `Draw: ${reason}` : `${names[result.winnerId]} wins ${reason}`;
}

function renderResults({ result, settings, names, seed }, kind) {
  const winner = result.winnerId == null ? 'Draw' : names[result.winnerId];
  const rows = [
    ['Battle', kind],
    ['Winner', winner],
    ['Reason', RESULT_REASONS[result.reason] ?? result.reason],
    ['Cycles', `${result.cycles} / max ${settings.maxCycles}`],
    ['Seed', seed]
  ];
  // Warrior names can come from share links and replays, so they must never be parsed as HTML.
  els.results.replaceChildren(
    ...rows.map(([label, value]) => {
      const row = document.createElement('p');
      const heading = document.createElement('strong');
      heading.textContent = `${label}:`;
      row.append(heading, ` ${value}`);
      return row;
    })
  );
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
  const { player } = state.match;
  const frame = player.seek(index);

  state.frame = index;
  syncExecutionFeeds();
  els.slider.value = String(index);
  const rangePercent = `${(index / Math.max(1, player.lastFrame)) * 100}%`;
  els.slider.style.setProperty('--range-percent', rangePercent);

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

  renderCoreMap(frame);

  const event = player.currentEvent();
  if (!event) {
    els.status.textContent = 'Loaded, before frame 0 (runtime feed below)';
    return;
  }
  const warriorName = player.names[event.warriorId];
  // Frames are shown by the cycle they ran, counting from 0. The slider has one more stop, for the initial load.
  els.status.textContent = `Frame ${event.cycle}/${player.lastFrame - 1} | ${warriorName} @ ${event.pc} (${event.opcode})`;
  if (index === player.lastFrame) {
    const ending = document.createElement('strong');
    ending.className = `battle-ending ${{ 0: 'winner-a', 1: 'winner-b' }[player.result.winnerId] ?? 'no-winner'}`;
    ending.textContent = describeResult(player);
    els.status.append(' | ', ending);
  }
}

/** `kind` says what sort of battle this is, because a practice battle looks just like a ranked one. Only ranked ones have an ID. */
function loadMatch(match, kind, battleId = null) {
  pausePlayback();
  state.match = match;
  state.battleId = battleId;
  state.traceDirty = false;
  state.frame = 0;
  renderRuntimeHud();
  resetExecutionFeeds();
  syncWarriorMeta();

  const { player } = match;
  syncPagination(player.settings.coreSize, { resetPage: true });
  layoutMap();
  els.slider.max = String(player.lastFrame);
  els.battleKind.textContent = `${kind}.`;
  renderResults(player, kind);
  pushSystemLog(`Match loaded: ${player.lastFrame} turns.`);
  renderFrame(0);
  showInCloseUp(player.seek(0).processes[0].queue[0]);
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
    pushSystemLog(`Compile failed in ${adapter.name} mode: ${execution.errors.join(' | ')}`, { isError: true });
    els.status.textContent = `Execution unavailable in ${adapter.name} mode.`;
    els.results.textContent = `Compile request failed in ${adapter.name} mode. Review System Feed for details.`;
    return;
  }

  loadMatch(execution, mode === 'live' ? 'Live battle' : 'Practice battle, not ranked');
  if (autoPlay) {
    runPlayback();
  }
}

function stepFrame() {
  if (!state.match) return;
  renderFrame(Math.min(state.match.player.lastFrame, state.frame + 1));
}

function runPlayback() {
  if (!state.match || state.timer) return;
  const intervalMs = getPlaybackIntervalMs();
  state.timer = window.setInterval(() => {
    const { lastFrame } = state.match.player;
    if (state.frame >= lastFrame) {
      pausePlayback();
      return;
    }
    renderFrame(Math.min(lastFrame, state.frame + getPlaybackStride()));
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
els.coreMap.addEventListener('click', (event) => {
  const address = mapAddress(event);
  if (address != null) showInCloseUp(address);
});
els.coreMap.addEventListener('pointermove', (event) => describeCell(mapAddress(event)));
els.coreMap.addEventListener('pointerleave', () => describeCell(null));
window.addEventListener('keydown', (event) => {
  if (event.code === 'Space' && !shouldIgnoreGlobalHotkey(event)) {
    event.preventDefault();
    togglePlaybackHotkey();
  }
});

// Seeking backwards re-runs the match, so while dragging only render the latest position.
let scrubTarget = null;
function scrubTo(event) {
  pausePlayback();
  const alreadyScheduled = scrubTarget !== null;
  scrubTarget = Number(event.target.value);
  if (alreadyScheduled) return;
  window.requestAnimationFrame(() => {
    const target = scrubTarget;
    scrubTarget = null;
    renderFrame(target);
  });
}
els.slider.addEventListener('input', scrubTo);

initUiState();
initLibraryHandlers();
initModeSelector();
initRuntimeInputPersistence();
initPostalControls();
hydrateFromUrl();
initTabs();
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
window.addEventListener('resize', layoutArena);
const linkedBattle = new URL(window.location.href).searchParams.get('battle');
if (linkedBattle) void watchLinkedBattle(linkedBattle);
else void compileMatch({ autoPlay: false });
