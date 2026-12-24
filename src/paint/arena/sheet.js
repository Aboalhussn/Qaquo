// The painted sheet on the graphics card. grid.cells is copied into an own texture in which every patch has a 3 cell margin:
// the margin holds the cells of the floor next door (no jog where two floors meet) or repeats the last own cell (nothing bleeds between patches).
// R = team 0, G = team 1, B = 0 past a free edge (worn edges), A = open air (soft dark corners). New paint swells in, only changed rectangles are sent.
import * as THREE from 'three';
import { CELL } from '../../../shared/paint/grid.js';
const PAD = 3, W = 1024, SWELL = 0.15;

export function createSheet(grid, renderer) {
  const P = grid.patches, place = [], at = (p, a, b) => [p.o[0] + p.u[0] * a + p.v[0] * b, p.o[1] + p.u[1] * a + p.v[1] * b, p.o[2] + p.u[2] * a + p.v[2] * b];
  let x = 0, y = 0, shelf = 0; for (const p of [...P].sort((a, b) => b.h - a.h || b.w - a.w)) { const w = p.w + PAD * 2, h = p.h + PAD * 2; if (x + w > W) { x = 0; y += shelf; shelf = 0; } place[p.id] = [x + PAD, y + PAD]; x += w; shelf = Math.max(shelf, h); }
  let H = 64; while (H < y + shelf) H *= 2;
  const data = new Uint8Array(W * H * 4), from = new Int32Array(W * H).fill(-1), owner = new Uint8Array(W * H), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  // floors that go on in (nearly) the same plane
  const friends = P.map(p => P.filter(q => q !== p && dot(p.n, q.n) > 0.9 && q.box[0] < p.box[3] + 1 && q.box[3] > p.box[0] - 1 && q.box[1] < p.box[4] + 1 && q.box[4] > p.box[1] - 1 && q.box[2] < p.box[5] + 1 && q.box[5] > p.box[2] - 1));
  const beside = (p, c) => { for (const q of friends[p.id]) { const e = [c[0] - q.o[0], c[1] - q.o[1], c[2] - q.o[2]]; if (Math.abs(dot(e, q.n)) > 0.24) continue; const a = Math.floor(dot(e, q.u) / CELL), b = Math.floor(dot(e, q.v) / CELL); if (a < 0 || b < 0 || a >= q.w || b >= q.h) continue; const i = (q.sy + b) * grid.width + q.sx + a; if (grid.mask[i]) return i; } return -1; };
  const solidAt = c => { for (const s of solids) if (c[0] > s.x0 && c[0] < s.x1 && c[2] > s.z0 && c[2] < s.z1 && c[1] > s.y0 && c[1] < s.y1) return true; return false; }, solids = grid.map.solids.filter(s => !['grate', 'gate', 'rail'].includes(s.kind) && !s.ramp);
  for (const p of P) {
    const [ox, oy] = place[p.id], w = p.w + PAD * 2, h = p.h + PAD * 2, open = new Float32Array(w * h).fill(1);
    for (let b = -PAD; b < p.h + PAD; b++) for (let a = -PAD; a < p.w + PAD; a++) {
      const own = a >= 0 && b >= 0 && a < p.w && b < p.h, k = (oy + b) * W + ox + a; let i = own ? (p.sy + b) * grid.width + p.sx + a : -1, edge = 255; owner[k] = p.id;
      if (own && !grid.mask[i]) { i = -1; open[(b + PAD) * w + a + PAD] = 0; }
      if (!own) { const c = at(p, (a + 0.5) * CELL, (b + 0.5) * CELL); i = beside(p, c); if (i < 0) { const f = [c[0] + p.n[0] * 0.1, c[1] + p.n[1] * 0.1, c[2] + p.n[2] * 0.1]; if (solidAt(f)) open[(b + PAD) * w + a + PAD] = 0; else edge = 0; } }
      if (i < 0) { let best = 99; for (let v = -PAD; v <= PAD; v++) for (let u = -PAD; u <= PAD; u++) { const s = a + u, t = b + v, l = u * u + v * v; if (l >= best || s < 0 || t < 0 || s >= p.w || t >= p.h) continue; const j = (p.sy + t) * grid.width + p.sx + s; if (grid.mask[j]) { best = l; i = j; } } }
      from[k] = i; data[k * 4 + 2] = edge;
    }
    for (let pass = 0; pass < 2; pass++) for (const [n, m, s, t] of [[w, h, 1, w], [h, w, w, 1]]) { const line = new Float32Array(n); for (let j = 0; j < m; j++) { for (let i = 0; i < n; i++) { let v = 0; for (let d = -2; d <= 2; d++) v += open[Math.max(0, Math.min(n - 1, i + d)) * s + j * t]; line[i] = v / 5; } for (let i = 0; i < n; i++) open[i * s + j * t] = line[i]; } }
    for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) data[((oy - PAD + b) * W + ox - PAD + a) * 4 + 3] = open[b * w + a] * 255;
  }
  // for every cell of the grid: the places where it shows
  const first = new Int32Array(grid.cells.length + 1), list = new Int32Array(from.length); for (const i of from) if (i >= 0) first[i + 1]++; for (let i = 0; i < grid.cells.length; i++) first[i + 1] += first[i]; { const n = first.slice(); for (let k = 0; k < from.length; k++) if (from[k] >= 0) list[n[from[k]]++] = k; }
  const make = () => { const t = new THREE.DataTexture(data, W, H, THREE.RGBAFormat, THREE.UnsignedByteType); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; }, texture = make(), source = make();
  const shown = new Uint8Array(grid.cells.length), live = new Int32Array(32768); let n = 0, all = false;
  const box = P.map(() => [W, H, -1, -1]), dirty = [], region = new THREE.Box2(), to = new THREE.Vector2(), stats = { rects: 0, bytes: 0, ms: 0 };
  const touch = k => { const o = owner[k], d = box[o], cx = k & (W - 1), cy = k >> 10; if (d[2] < 0) dirty.push(o); if (cx < d[0]) d[0] = cx; if (cx > d[2]) d[2] = cx; if (cy < d[1]) d[1] = cy; if (cy > d[3]) d[3] = cy; };
  const put = (i, r, g) => { for (let j = first[i]; j < first[i + 1]; j++) { const k = list[j]; data[k * 4] = r; data[k * 4 + 1] = g; if (!all) touch(k); } };
  return {
    texture, width: W, height: H, place, stats,
    changed(sx, sy, w, h) { for (let b = sy; b < sy + h; b++) for (let a = sx, i = b * grid.width + sx; a < sx + w; a++, i++) { const c = grid.cells[i]; if (shown[i] === c) continue; const waits = shown[i] & 128; shown[i] = c | 128; if (!waits) { if (n < live.length) live[n++] = i; else { shown[i] = c; put(i, c === 1 ? 255 : 0, c === 2 ? 255 : 0); } } } },
    reset() { all = true; n = 0; for (let i = 0; i < shown.length; i++) { const c = grid.cells[i]; shown[i] = c; if (grid.mask[i]) put(i, c === 1 ? 255 : 0, c === 2 ? 255 : 0); } },
    update(dt) {
      const step = Math.max(1, Math.round(Math.min(1, dt / SWELL) * 255)); let m = 0;
      for (let q = 0; q < n; q++) { const i = live[q], k = list[first[i]] * 4, c = shown[i] & 3, r = c === 1 ? Math.min(255, data[k] + step) : Math.max(0, data[k] - step), g = c === 2 ? Math.min(255, data[k + 1] + step) : Math.max(0, data[k + 1] - step); if (first[i] < first[i + 1]) put(i, r, g); if (r === (c === 1 ? 255 : 0) && g === (c === 2 ? 255 : 0)) shown[i] = c; else live[m++] = i; } n = m;
      if (all || (dirty.length && !renderer)) { texture.needsUpdate = true; all = false; stats.bytes = data.length; for (const o of dirty) { box[o][0] = W; box[o][1] = H; box[o][2] = box[o][3] = -1; } dirty.length = 0; return; }
      stats.rects = dirty.length; stats.bytes = 0; if (!dirty.length) return; const t0 = performance.now();
      for (const o of dirty) { const d = box[o]; region.min.set(d[0], d[1]); region.max.set(d[2] + 1, d[3] + 1); to.set(d[0], d[1]); renderer.copyTextureToTexture(source, texture, region, to); stats.bytes += (d[2] - d[0] + 1) * (d[3] - d[1] + 1) * 4; d[0] = W; d[1] = H; d[2] = d[3] = -1; }
      dirty.length = 0; stats.ms = performance.now() - t0;
    },
    dispose() { texture.dispose(); source.dispose(); },
  };
}
