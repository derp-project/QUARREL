import test from 'node:test';
import assert from 'node:assert/strict';
import { cellAtPoint, drawCoreMap, layoutCoreMap } from '../src/quarrel-ui/coreMap.js';
import { createMatchPlayer } from '../src/mars-vm/player.js';

test('the map shows every cell within the space available', () => {
  for (const total of [32, 128, 800, 8000, 8192]) {
    for (const [width, height] of [[1016, 420], [640, 360], [320, 300]]) {
      const { size, cols, rows } = layoutCoreMap(total, width, height);
      assert.ok(cols * rows >= total && cols * size <= width && rows * size <= height, `${total} in ${width}x${height}`);
    }
  }
  assert.ok(layoutCoreMap(8000, 1016, 420).size >= 7);
});

test('points map back to addresses, and to nothing outside the core', () => {
  const layout = { totalCells: 25, size: 10, cols: 10, rows: 3 };
  assert.equal(cellAtPoint(layout, 5, 5), 0);
  assert.equal(cellAtPoint(layout, 45, 25), 24);
  assert.equal(cellAtPoint(layout, 55, 25), null);
  assert.equal(cellAtPoint(layout, 105, 5), null);
});

test('recent activity glows, fades, and is forgotten when seeking back', () => {
  const settings = { coreSize: 100, maxCycles: 60, processLimit: 4 };
  const { player } = createMatchPlayer({ name: 'imp', source: 'MOV 0, 1' }, { name: 'idle', source: 'JMP 0' }, settings);
  const colorsAt = (index) => {
    const frame = player.seek(index);
    const colors = [];
    const ctx = { fillRect: () => colors.push(ctx.fillStyle) };
    drawCoreMap(ctx, layoutCoreMap(100, 200, 200), {
      frame,
      activity: player.activity,
      fadeTurns: 20,
      closeUp: { start: 0, end: 10 }
    });
    return colors.slice(1);
  };
  const late = colorsAt(60);
  assert.notEqual(late[29], late[5]);
  assert.equal(late[4], late[5]);
  const early = colorsAt(2);
  assert.notEqual(early[1], early[5]);
  assert.equal(early[20], early[40]);
});
