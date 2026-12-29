const MAX_CELL_PX = 24;
const LEVELS = 24;
const EMPTY = '#0c1212';
const EMPTY_IN_CLOSE_UP = '#253030';
const ACTIVE = '#ffffff';
// Per owner: resting colors for code and for DATs (mostly bombs), and the color of fresh activity.
const PALETTE = Object.freeze([
  { code: [140, 62, 60], dat: [74, 36, 36], fresh: [255, 176, 150] },
  { code: [44, 124, 107], dat: [22, 66, 58], fresh: [168, 255, 232] }
]);

function makeRamp(from, to) {
  return Array.from({ length: LEVELS + 1 }, (_, level) => {
    const channels = from.map((channel, idx) => Math.round(channel + ((to[idx] - channel) * level) / LEVELS));
    return `rgb(${channels.join(',')})`;
  });
}

const RAMPS = PALETTE.map(({ code, dat, fresh }) => ({ code: makeRamp(code, fresh), dat: makeRamp(dat, fresh) }));

/** Finds the largest square cells, in CSS pixels, that show the whole core in the space given. */
export function layoutCoreMap(totalCells, maxWidth, maxHeight) {
  const guess = Math.ceil(Math.sqrt((maxWidth * maxHeight) / totalCells));
  for (let size = Math.min(MAX_CELL_PX, guess); size > 1; size -= 1) {
    const cols = Math.min(totalCells, Math.floor(maxWidth / size));
    const rows = Math.ceil(totalCells / Math.max(1, cols));
    if (cols > 0 && rows * size <= maxHeight) return { totalCells, size, cols, rows };
  }
  const cols = Math.max(1, Math.floor(maxWidth));
  return { totalCells, size: 1, cols, rows: Math.ceil(totalCells / cols) };
}

/** Returns the core address at a point on the map, or null outside it. */
export function cellAtPoint({ totalCells, size, cols }, x, y) {
  const col = Math.floor(x / size);
  const row = Math.floor(y / size);
  const address = row * cols + col;
  return x >= 0 && y >= 0 && col < cols && address < totalCells ? address : null;
}

/** How recently something happened, from 0 (never, or long ago) to LEVELS (this turn). */
function freshness(cycle, turn, fadeTurns) {
  if (turn < 0) return 0;
  return Math.max(0, Math.round(LEVELS * (1 - (cycle - turn) / fadeTurns)));
}

/**
 * Draws the whole core. Cells take their owner's color, and glow after being written or executed.
 * Once a warrior is eliminated its cells go dark, or its last moves would glow on as if it were alive.
 * @param {CanvasRenderingContext2D} ctx Scaled so that one unit is one CSS pixel
 * @param {{ frame: object, activity: { written: Int32Array, executed: Int32Array }, fadeTurns: number, closeUp: { start: number, end: number } }} view
 */
export function drawCoreMap(ctx, layout, { frame, activity, fadeTurns, closeUp }) {
  const { totalCells, size, cols, rows } = layout;
  const inner = size >= 4 ? size - 1 : size;
  const at = (address) => [(address % cols) * size, Math.floor(address / cols) * size];
  ctx.fillStyle = '#040707';
  ctx.fillRect(0, 0, cols * size, rows * size);

  const eliminated = frame.processes.map(({ queue }) => queue.length === 0);
  const queued = new Set(frame.processes.flatMap(({ queue }) => queue));
  for (let address = 0; address < totalCells; address += 1) {
    const owner = frame.owners[address];
    const [x, y] = at(address);
    if (owner == null) {
      ctx.fillStyle = address >= closeUp.start && address < closeUp.end ? EMPTY_IN_CLOSE_UP : EMPTY;
    } else {
      const ramp = eliminated[owner] || frame.opcodes[address] === 'DAT' ? RAMPS[owner].dat : RAMPS[owner].code;
      const level = Math.max(
        eliminated[owner] ? 0 : freshness(frame.cycle, activity.written[address], fadeTurns),
        eliminated[owner] ? 0 : freshness(frame.cycle, activity.executed[address], fadeTurns),
        queued.has(address) ? LEVELS / 2 : 0
      );
      ctx.fillStyle = ramp[level];
    }
    ctx.fillRect(x, y, inner, inner);
  }

  if (frame.pc != null) {
    const [x, y] = at(frame.pc);
    ctx.fillStyle = ACTIVE;
    ctx.fillRect(x - 1, y - 1, inner + 2, inner + 2);
  }
}
