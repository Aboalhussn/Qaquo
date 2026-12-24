// Who painted what. Every paintable face of the map is a patch of 25 cm cells inside one big sheet; floors count for the score, walls are only for climbing.
// The server owns the sheet; browsers get the same drops in the same order and so hold the same sheet. Only + - * / and sqrt are used on the way, never sin or cos, so every machine agrees.
import { MAP, topAt, inside } from './map.js';
export const CELL = 0.25, WIDTH = 1024, NONE = 0; // a cell holds 0 = bare, 1 = team 0, 2 = team 1
const eps = 1e-6, sheets = new WeakMap();

// ---- the patches: { id, solid, type: 'floor' | 'wall', o: corner, u, v: unit ways, n: outwards, w, h: cells, sx, sy: place in the sheet, box }
function layout(map) {
  if (sheets.has(map)) return sheets.get(map);
  const list = [], add = (solid, type, o, u, v, n, lu, lv) => { const w = Math.ceil(lu / CELL - eps), h = Math.ceil(lv / CELL - eps); if (w > 0 && h > 0) list.push({ solid: solid.id, type, o, u, v, n, w, h, lu, lv, sx: 0, sy: 0 }); };
  for (const s of map.solids) {
    if (!s.paint) continue; const X = s.x1 - s.x0, Z = s.z1 - s.z0, yb = Math.max(s.y0, map.water + 0.6), Y = s.y1 - yb;
    if (!s.ramp) add(s, 'floor', [s.x0, s.y1, s.z0], [1, 0, 0], [0, 0, 1], [0, 1, 0], X, Z);
    else { const along = s.ramp[0] === 'x' ? X : Z, rise = s.y1 - s.yl, l = Math.sqrt(along * along + rise * rise), c = along / l, k = rise / l, up = s.ramp[1] === '+'; // v climbs the slope
      if (s.ramp[0] === 'z') add(s, 'floor', [s.x0, s.yl, up ? s.z0 : s.z1], [1, 0, 0], [0, k, up ? c : -c], [0, c, up ? -k : k], X, l); else add(s, 'floor', [up ? s.x0 : s.x1, s.yl, s.z0], [0, 0, 1], [up ? c : -c, k, 0], [up ? -k : k, c, 0], Z, l); }
    add(s, 'wall', [s.x0, yb, s.z0], [1, 0, 0], [0, 1, 0], [0, 0, -1], X, Y); add(s, 'wall', [s.x0, yb, s.z1], [1, 0, 0], [0, 1, 0], [0, 0, 1], X, Y);
    add(s, 'wall', [s.x0, yb, s.z0], [0, 0, 1], [0, 1, 0], [-1, 0, 0], Z, Y); add(s, 'wall', [s.x1, yb, s.z0], [0, 0, 1], [0, 1, 0], [1, 0, 0], Z, Y);
  }
  // which cells can be seen and reached: 0 no, 1 wall, 2 floor that counts
  const solids = map.solids.filter(s => s.kind !== 'grate' && s.kind !== 'gate'), near = list.map(p => solids.filter(s => { const a = corner(p, 0, 0), b = corner(p, p.lu, p.lv); return s.x1 > Math.min(a[0], b[0]) - 0.1 && s.x0 < Math.max(a[0], b[0]) + 0.1 && s.z1 > Math.min(a[2], b[2]) - 0.1 && s.z0 < Math.max(a[2], b[2]) + 0.1; }));
  const kept = []; list.forEach((p, i) => {
    const own = map.solids[p.solid], mask = new Uint8Array(p.w * p.h); let n = 0;
    for (let b = 0; b < p.h; b++) for (let a = 0; a < p.w; a++) {
      const [x, y, z] = corner(p, Math.min(p.lu, (a + 0.5) * CELL), Math.min(p.lv, (b + 0.5) * CELL)); if (p.type === 'wall' && own.ramp && y > topAt(own, x, z)) continue;
      const qx = x + p.n[0] * 0.06, qy = y + p.n[1] * 0.06, qz = z + p.n[2] * 0.06; if (near[i].some(s => inside(s, qx, qy, qz))) continue;
      if (p.type === 'floor' && near[i].some(s => inside(s, x, y + 0.7, z))) continue; mask[b * p.w + a] = p.type === 'floor' ? 2 : 1; n++;
    }
    if (n) { p.mask = mask; p.n0 = n; kept.push(p); }
  });
  // place them in the sheet: tallest first, shelf after shelf
  let x = 0, y = 0, shelf = 0; for (const p of [...kept].sort((a, b) => b.h - a.h || b.w - a.w || a.solid - b.solid)) { if (x + p.w > WIDTH) { x = 0; y += shelf; shelf = 0; } p.sx = x; p.sy = y; x += p.w; shelf = Math.max(shelf, p.h); }
  let H = 1; while (H < y + shelf) H *= 2; const mask = new Uint8Array(WIDTH * H); let floor = 0;
  kept.forEach((p, id) => { p.id = id; for (let b = 0; b < p.h; b++) for (let a = 0; a < p.w; a++) { const m = p.mask[b * p.w + a]; mask[(p.sy + b) * WIDTH + p.sx + a] = m; if (m === 2) floor++; } delete p.mask;
    const a = corner(p, 0, 0), b = corner(p, p.lu, p.lv); p.box = [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.min(a[2], b[2]), Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.max(a[2], b[2])]; });
  const L = { patches: kept, height: H, mask, floor, solids }; sheets.set(map, L); return L;
}
function corner(p, a, b) { return [p.o[0] + p.u[0] * a + p.v[0] * b, p.o[1] + p.u[1] * a + p.v[1] * b, p.o[2] + p.u[2] * a + p.v[2] * b]; }

// ---- a drop: { x, y, z, r, team, seed 0..127 }, 8 bytes on the line. Both sides use the rounded numbers.
export const DROP = 8;
export function packDrop(b, o, d) { const i = (v, k) => Math.max(-32767, Math.min(32767, Math.round(v * k))); b.setInt16(o, i(d.x, 100)); b.setInt16(o + 2, i(d.y, 100)); b.setInt16(o + 4, i(d.z, 100)); b.setUint8(o + 6, Math.max(1, Math.min(255, Math.round(d.r * 40)))); b.setUint8(o + 7, (d.team & 1) | ((d.seed & 127) << 1)); }
export function readDrop(b, o) { return { x: b.getInt16(o) / 100, y: b.getInt16(o + 2) / 100, z: b.getInt16(o + 4) / 100, r: b.getUint8(o + 6) / 40, team: b.getUint8(o + 7) & 1, seed: b.getUint8(o + 7) >> 1 }; }
export const roundDrop = d => { const b = new DataView(new ArrayBuffer(DROP)); packDrop(b, 0, d); return readDrop(b, 0); };
// 128 blob outlines: 16 radii around, and three small spots beside the blob
const next = s => (Math.imul(s, 1103515245) + 12345) >>> 0, SHAPES = Array.from({ length: 128 }, (_, k) => { let s = next(next(k * 7919 + 17)); const rnd = () => { s = next(s); return (s >>> 16) / 65536; }, e = Array.from({ length: 16 }, () => 0.8 + rnd() * 0.36); return { e: e.map((v, i) => (e[(i + 15) % 16] + v * 2 + e[(i + 1) % 16]) / 4), spots: Array.from({ length: 3 }, () => { const a = rnd() * 2 - 1, b = rnd() * 2 - 1, l = Math.sqrt(a * a + b * b) + 0.01, d = 1.08 + rnd() * 0.3; return [a / l * d, b / l * d, 0.09 + rnd() * 0.13]; }) }; });

export function createGrid(map = MAP) {
  const L = layout(map), cells = new Uint8Array(WIDTH * L.height), count = [0, 0]; let version = 0;
  const cols = new Map(), key = (x, z) => (Math.floor(x / 2) + 64) * 256 + Math.floor(z / 2) + 128; // floors by 2 m squares
  for (const p of L.patches) if (p.type === 'floor') for (let x = Math.floor(p.box[0] / 2) * 2; x < p.box[3]; x += 2) for (let z = Math.floor(p.box[2] / 2) * 2; z < p.box[5]; z += 2) { const k = key(x, z); if (!cols.has(k)) cols.set(k, []); cols.get(k).push(p); }
  const walls = L.patches.filter(p => p.type === 'wall');
  // Is there something solid straight between a drop and the face? (paint does not go through a platform)
  const blocked = (x, y, z, p, d) => { for (let k = 1; k < 4; k++) { const t = d * k / 4, a = x - p.n[0] * t, b = y - p.n[1] * t, c = z - p.n[2] * t; for (const s of L.solids) if (s.id !== p.solid && inside(s, a, b, c, 0.02)) return true; } return false; };
  const grid = {
    map, width: WIDTH, height: L.height, cells, mask: L.mask, patches: L.patches, floor: L.floor, count, get version() { return version; },
    // Puts a drop on every face it touches. Returns the floor cells that changed to this team. onRect(sx, sy, w, h) tells which parts of the sheet changed.
    splat(d, onRect = null) {
      const { x, y, z, r, team } = d, me = team + 1, S = SHAPES[d.seed & 127]; let won = 0;
      for (const p of L.patches) {
        const B = p.box, R = r * 1.45; if (x < B[0] - R || x > B[3] + R || y < B[1] - r || y > B[4] + r || z < B[2] - R || z > B[5] + R) continue;
        const ex = x - p.o[0], ey = y - p.o[1], ez = z - p.o[2], f = ex * p.n[0] + ey * p.n[1] + ez * p.n[2]; if (f < -0.3 || f > r * 0.96) continue; if (f > 0.5 && blocked(x, y, z, p, f)) continue;
        const cu = ex * p.u[0] + ey * p.u[1] + ez * p.u[2], cv = ex * p.v[0] + ey * p.v[1] + ez * p.v[2], q = Math.sqrt(r * r - (f > 0 ? f * f : 0)), far = q * 1.45;
        const a0 = Math.max(0, Math.floor((cu - far) / CELL)), a1 = Math.min(p.w - 1, Math.floor((cu + far) / CELL)), b0 = Math.max(0, Math.floor((cv - far) / CELL)), b1 = Math.min(p.h - 1, Math.floor((cv + far) / CELL)); if (a0 > a1 || b0 > b1) continue; let any = false;
        for (let b = b0; b <= b1; b++) for (let a = a0; a <= a1; a++) {
          const du = ((a + 0.5) * CELL - cu) / q, dv = ((b + 0.5) * CELL - cv) / q, l2 = du * du + dv * dv; let hit = l2 < 0.6;
          if (!hit && l2 < 1.4) { const s = Math.abs(du) + Math.abs(dv), g = (dv >= 0 ? (du >= 0 ? dv / s : 2 - dv / s) : du < 0 ? 2 - dv / s : 4 + dv / s) * 4, i = Math.floor(g) & 15, t = g - Math.floor(g), e = S.e[i] + (S.e[(i + 1) & 15] - S.e[i]) * t; hit = l2 < e * e; }
          if (!hit && r > 0.6) for (const w of S.spots) { const m = du - w[0], n = dv - w[1]; if (m * m + n * n < w[2] * w[2]) { hit = true; break; } }
          if (!hit) continue; const i = (p.sy + b) * WIDTH + p.sx + a, m = L.mask[i], was = cells[i]; if (!m || was === me) continue; cells[i] = me; any = true; if (m === 2) { won++; count[team]++; if (was) count[was - 1]--; }
        }
        if (any) onRect?.(p.sx + a0, p.sy + b0, a1 - a0 + 1, b1 - b0 + 1);
      }
      version++; return won;
    },
    // The colour under feet at height y: 0 bare, 1, 2; -1 when the floor there takes no paint. slack = how far the floor may be below.
    under(x, y, z, slack = 0.35) {
      let best = null, top = -99; for (const p of cols.get(key(x, z)) || []) { if (x < p.box[0] || x > p.box[3] || z < p.box[2] || z > p.box[5]) continue; const h = topAt(map.solids[p.solid], x, z); if (h > top && h <= y + 0.3 && h >= y - slack) { top = h; best = p; } }
      return best ? at(best, x, top, z) : -1;
    },
    // The colour of a wall beside a point, for climbing. n = the wall's outward direction, e.g. (1, 0) for a wall seen from +x
    wall(x, y, z, nx, nz) { for (const p of walls) { if (p.n[0] !== nx || p.n[2] !== nz || y < p.box[1] || y > p.box[4]) continue; const d = (x - p.o[0]) * nx + (z - p.o[2]) * nz; if (d < -0.2 || d > 0.8) continue; if (nx ? z < p.box[2] || z > p.box[5] : x < p.box[0] || x > p.box[3]) continue; const c = at(p, x, y, z); if (c >= 0) return c; } return -1; },
    share(team) { return count[team] / L.floor; }, // 0..1 of all the floor that counts
    clear() { cells.fill(0); count[0] = count[1] = 0; version++; },
    // The whole sheet for somebody who arrives late: runs of equal cells
    pack() { const out = []; let i = 0; const n = cells.length; while (i < n) { const v = cells[i]; let k = 1; while (i + k < n && cells[i + k] === v && k < 16383) k++; if (k < 64) out.push((v << 6) | k); else out.push((v << 6), k >> 8, k & 255); i += k; } return Uint8Array.from(out); },
    unpack(b) { let i = 0; for (let o = 0; o < b.length && i < cells.length;) { const v = b[o] >> 6; let k = b[o++] & 63; if (!k) { k = (b[o] << 8) | b[o + 1]; o += 2; } cells.fill(v, i, i + k); i += k; } count[0] = count[1] = 0; for (let k = 0; k < cells.length; k++) if (cells[k] && L.mask[k] === 2) count[cells[k] - 1]++; version++; },
  };
  const at = (p, x, y, z) => { const ex = x - p.o[0], ey = y - p.o[1], ez = z - p.o[2], a = Math.min(p.w - 1, Math.max(0, Math.floor((ex * p.u[0] + ey * p.u[1] + ez * p.u[2]) / CELL))), b = Math.min(p.h - 1, Math.max(0, Math.floor((ex * p.v[0] + ey * p.v[1] + ez * p.v[2]) / CELL))), i = (p.sy + b) * WIDTH + p.sx + a; return L.mask[i] ? cells[i] : -1; };
  return grid;
}
