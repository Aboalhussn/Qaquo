// node src/race/dev/test-split.mjs : the cells of a divided screen, and the pixel limits it uses.
import assert from 'node:assert/strict';
import { layout } from '../render/split.js';
import { createAutoResolution } from '../../app/perf.js';
for (const [n, w, h, cols, rows] of [[1, 1920, 1080, 1, 1], [2, 1920, 1080, 2, 1], [2, 700, 1000, 1, 2], [3, 1366, 768, 2, 2], [4, 1920, 1080, 2, 2], [4, 400, 900, 1, 4], [5, 1920, 1080, 3, 2], [6, 1366, 768, 3, 2], [6, 800, 1200, 2, 3]]) {
  const l = layout(n, w, h); assert.deepEqual([l.cols, l.rows, l.cells.length, l.empty.length], [cols, rows, n, cols * rows - n], `${n} on ${w}x${h}`);
  const area = [...l.cells, ...l.empty].reduce((s, c) => s + c.w * c.h, 0); assert(Math.abs(area - 1) < 1e-9);
}
let r = 0; const a = createAutoResolution(null, { min: 0.75, max: 1, set: v => { r = v; } }), run = (sec, ms) => { for (let t = 0; t < sec * 1000; t += ms) a.tick(ms + (r - 1) * 4); };
a.limit(0.6, 1); assert.equal(r, 1); for (let i = 0; i < 400; i++) { for (let k = 0; k < 30; k++) a.tick(20 + r * 22); } assert(r < 0.7 && r >= 0.6, `split goes down to ${r}`);
a.limit(0.75, 1, 1); assert.equal(r, 1); run(20, 16); assert.equal(r, 1);
console.log('split ok');
