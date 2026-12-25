// The arena from above, read straight from the painted sheet: which cell every pixel shows is worked out once, so a picture costs one short loop.
import { TEAMS } from '../../shared/paint/config.js';
import { topAt } from '../../shared/paint/map.js';
const PX = 4, CELL = 0.25; // pixels per metre
const rgb = (n, k = 1) => 0xff000000 | (Math.min(255, (n & 255) * k) << 16) | (Math.min(255, ((n >> 8) & 255) * k) << 8) | Math.min(255, (n >> 16) * k);
export function createMinimap() {
  let grid = null, turn = false, W = 0, H = 0, cell = null, tone = null, img = null, out = null, seen = -1; const base = document.createElement('canvas'), g = base.getContext('2d'), ink = [];
  for (const t of TEAMS) ink.push([0.72, 0.84, 0.94, 1.04, 1.12].map(k => rgb(t.color, k)));
  function bind(to, team) { // own side is always at the bottom
    grid = to; turn = team === 1; seen = -1; const { box: B, solids } = to.map; W = Math.round((B.x1 - B.x0) * PX); H = Math.round((B.z1 - B.z0) * PX); base.width = W; base.height = H; img = g.createImageData(W, H); out = new Uint32Array(img.data.buffer); cell = new Int32Array(W * H).fill(-1); tone = new Uint8Array(W * H); const top = new Float32Array(W * H).fill(-99);
    const spot = (x, z) => { let u = Math.floor((x - B.x0) * PX), v = Math.floor((z - B.z0) * PX); if (turn) { u = W - 1 - u; v = H - 1 - v; } return u < 0 || v < 0 || u >= W || v >= H ? -1 : v * W + u; }, half = 0.5 / PX;
    for (const s of solids) { if (s.kind === 'gate' || s.kind === 'back') continue; for (let x = Math.max(B.x0, s.x0) + half; x < Math.min(B.x1, s.x1); x += 1 / PX) for (let z = Math.max(B.z0, s.z0) + half; z < Math.min(B.z1, s.z1); z += 1 / PX) { const i = spot(x, z), h = topAt(s, x, z); if (i < 0 || h <= top[i] || s.kind === 'grate') continue; top[i] = h; tone[i] = s.kind === 'rail' ? 9 : Math.max(0, Math.min(4, Math.round(h))); cell[i] = -1; } }
    for (const p of to.patches) { if (p.type !== 'floor') continue; const s = solids[p.solid]; for (let x = p.box[0] + half; x < p.box[3]; x += 1 / PX) for (let z = p.box[2] + half; z < p.box[5]; z += 1 / PX) { const i = spot(x, z); if (i < 0 || Math.abs(topAt(s, x, z) - top[i]) > 0.02) continue;
      const ex = x - p.o[0], ey = top[i] - p.o[1], ez = z - p.o[2], a = Math.min(p.w - 1, Math.max(0, Math.floor((ex * p.u[0] + ey * p.u[1] + ez * p.u[2]) / CELL))), b = Math.min(p.h - 1, Math.max(0, Math.floor((ex * p.v[0] + ey * p.v[1] + ez * p.v[2]) / CELL))); cell[i] = (p.sy + b) * to.width + p.sx + a; } }
  }
  const bare = [0xffb3a698, 0xffc4b9ab, 0xffd6ccc0, 0xffe5ddd3, 0xfff2ede6], EDGE = 0xff5c4636 | 0, NOTHING = 0;
  function refresh() { if (!grid || grid.version === seen) return false; seen = grid.version; const C = grid.cells; for (let i = 0; i < out.length; i++) { const c = cell[i], t = tone[i], v = c >= 0 ? C[c] : 0; out[i] = v ? ink[v - 1][t] : t === 9 ? EDGE : c >= 0 || t ? bare[t] : NOTHING; } g.putImageData(img, 0, 0); return true; }
  // Place on the picture, 0..1 from the top left, and the way an arrow there must turn
  const at = (x, z, o) => { const B = grid.map.box; o.u = (x - B.x0) / (B.x1 - B.x0); o.v = (z - B.z0) / (B.z1 - B.z0); if (turn) { o.u = 1 - o.u; o.v = 1 - o.v; } return o; };
  return { base, bind, refresh, at, turn: yaw => -yaw + (turn ? Math.PI : 0), get ready() { return !!grid; }, get w() { return W; }, get h() { return H; }, k: PX };
}
