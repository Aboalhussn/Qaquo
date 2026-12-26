// The ways through a map for computer players: a net of places (nodes) and ways between them (edges), and the controllers that run a way.
// Every way was tried out with stepRunner by scripts/bomb/nav.mjs, with the very controllers of this file, and lies ready in nav/<map>-<layout>.js:
// a phone only reads it. loadNav(yard) -> Promise<Nav|null>, navOf(yard) -> Nav or null (not there yet).
import { BODY, ITEMS } from './config.js';
import { floorOf, isFree } from './sim.js';
import { FILES } from './nav/index.js';
export const WALK = 0, DROP = 1, JUMP = 2, CLIMB = 3, SLIDE = 4, PAD = 5; // kinds of ways. DROP walks over an edge, CLIMB is a jump that ends with the hands on an edge
export const KIND = ['walk', 'drop', 'jump', 'climb', 'slide', 'pad'], VERSION = 4, NARROW = 1, RISE = 2; // flags. NARROW: a beam or plank, no room to the side. RISE: a roof hangs over; stand still at the border, jump straight up, then reach in
const TOP = BODY.run, hyp = Math.hypot;

// Changes whenever anything that decides about a way changes. test/bomb-bots.test.mjs compares it with the one in the file.
export function navHash(yard) {
  let h = 2166136261; const eat = v => { const s = typeof v === 'number' ? String(Math.round(v * 1000) || 0) : String(v); for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h = Math.imul(h ^ 59, 16777619); };
  eat(VERSION); eat(yard.r); for (const b of yard.solids) for (const k of ['x', 'z', 'hx', 'hz', 'rot', 'y0', 'y1', 'tilt', 'along', 'sign', 'wave']) eat(b[k] ?? 0); for (const l of [yard.pads, yard.stars, yard.boxes, yard.spawns]) for (const p of l) for (const k of ['x', 'y', 'z', 'v', 'wave']) eat(p[k] ?? 0);
  for (const k of ['radius', 'height', 'low', 'step', 'run', 'accel', 'airAccel', 'gravity', 'fall', 'jump', 'slide', 'slideDrag', 'grab', 'climb', 'climbPer']) eat(BODY[k]); return (h >>> 0).toString(36);
}
// Bytes <-> text. Nodes: x z y in cm (2 bytes each), wave. Edges, one node after the other: to (2), kind + wave * 8 + flag * 32, time / 0.03, start / 0.05, spare / 0.05, pad.
export const pack = a => { const c = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'; let s = ''; for (let i = 0; i < a.length; i += 3) { const v = (a[i] << 16) | ((a[i + 1] || 0) << 8) | (a[i + 2] || 0); s += c[v >> 18] + c[(v >> 12) & 63] + (i + 1 < a.length ? c[(v >> 6) & 63] : '=') + (i + 2 < a.length ? c[v & 63] : '='); } return s; };
const unpack = s => { const t = atob(s), a = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) a[i] = t.charCodeAt(i); return a; };

const CELL = 2.5;
export class Nav {
  constructor(data) {
    const a = unpack(data.nodes), e = unpack(data.edges), n = this.n = a.length / 9, i16 = (b, k) => ((b[k] | (b[k + 1] << 8)) << 16) >> 16; this.hash = data.hash;
    this.x = new Float32Array(n); this.y = new Float32Array(n); this.z = new Float32Array(n); this.wave = new Uint8Array(n); this.open = new Uint8Array(n); this.at = new Int32Array(n + 1);
    for (let k = 0; k < n; k++) { const o = k * 9; this.x[k] = i16(a, o) / 100; this.z[k] = i16(a, o + 2) / 100; this.y[k] = i16(a, o + 4) / 100; this.wave[k] = a[o + 6]; this.open[k] = a[o + 7]; this.at[k + 1] = this.at[k] + a[o + 8]; }
    const m = this.m = e.length / 7; this.from = new Uint16Array(m); this.to = new Uint16Array(m); this.kind = new Uint8Array(m); this.gone = new Uint8Array(m); this.flag = new Uint8Array(m); this.time = new Float32Array(m); this.s = new Float32Array(m); this.spare = new Float32Array(m); this.pad = new Uint8Array(m);
    for (let k = 0, v = 0; k < m; k++) { while (k >= this.at[v + 1]) v++; const o = k * 7; this.from[k] = v; this.to[k] = e[o] | (e[o + 1] << 8); this.kind[k] = e[o + 2] & 7; this.gone[k] = (e[o + 2] >> 3) & 3; this.flag[k] = e[o + 2] >> 5; this.time[k] = e[o + 3] * 0.03; this.s[k] = e[o + 4] * 0.05; this.spare[k] = e[o + 5] * 0.05; this.pad[k] = e[o + 6]; }
    this.cells = new Map(); for (let k = 0; k < n; k++) { const c = this.cell(this.x[k], this.z[k]); if (!this.cells.has(c)) this.cells.set(c, []); this.cells.get(c).push(k); }
    this.heap = new Int32Array(m + n + 8); this.keys = new Float32Array(m + n + 8); this.done = new Uint8Array(n);
  }
  cell(x, z) { return (Math.floor(x / CELL) + 512) * 1024 + Math.floor(z / CELL) + 512; }
  // The nearest node on the same height. -1 when there is none within three metres
  near(x, y, z, high = 0.7) {
    let best = -1, d = 3; const i0 = Math.floor(x / CELL), j0 = Math.floor(z / CELL); for (let i = i0 - 1; i <= i0 + 1; i++) for (let j = j0 - 1; j <= j0 + 1; j++) { const l = this.cells.get((i + 512) * 1024 + j + 512); if (l) for (const k of l) { if (Math.abs(this.y[k] - y) > high) continue; const e = hyp(this.x[k] - x, this.z[k] - z) + Math.abs(this.y[k] - y); if (e < d) { d = e; best = k; } } } return best;
  }
  field() { return { t: new Float32Array(this.n), by: new Int32Array(this.n), order: new Uint16Array(this.n), count: 0, start: [] }; }
  // How long it takes from a place to every node: f.t (Infinity = not within `max` seconds), f.by = the edge one arrives with (-1 = straight from the place).
  // o: { yard, sh, max, hard: seconds more for difficult ways, not: Set of edges to leave out, soon: { fallen, r } what will soon be gone costs more, last: only count for a rough field }
  fill(f, x, y, z, o = {}) {
    const { t, by, order } = f, { at, to, time, kind, gone, wave, heap, keys, done } = this, sh = o.sh || null, fallen = sh ? sh.fallen : 0, lim = sh ? sh.r - 0.45 : 1e3, max = o.max || 99, hard = o.hard || 0, not = o.not || null, soon = o.soon || null; t.fill(Infinity); by.fill(-1); done.fill(0); f.count = 0; let size = 0;
    const push = (k, v) => { let i = size++; while (i > 0) { const p = (i - 1) >> 1; if (keys[p] <= v) break; keys[i] = keys[p]; heap[i] = heap[p]; i = p; } keys[i] = v; heap[i] = k; };
    // every node one can walk to straight away is a start, so nobody runs back to the nearest one first
    const i0 = Math.floor(x / CELL), j0 = Math.floor(z / CELL); let any = false; for (let i = i0 - 1; i <= i0 + 1; i++) for (let j = j0 - 1; j <= j0 + 1; j++) { const l = this.cells.get((i + 512) * 1024 + j + 512); if (l) for (const k of l) { if (Math.abs(this.y[k] - y) > 0.95) continue; const d = hyp(this.x[k] - x, this.z[k] - z); if (d > 2.6 || ((d > 0.5 || Math.abs(this.y[k] - y) > 0.3) && o.yard && !straight(o.yard, x, y, z, this.x[k], this.z[k], sh, 0, this.y[k]))) continue; t[k] = d / TOP; push(k, t[k]); any = true; } }
    if (!any) { const k = this.near(x, y, z, 1.5); if (k >= 0) { t[k] = hyp(this.x[k] - x, this.z[k] - z) / TOP + 0.3; push(k, t[k]); } }
    while (size) {
      const k = heap[0], v = keys[0]; const lk = heap[--size], lv = keys[size]; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= size) break; if (c + 1 < size && keys[c + 1] < keys[c]) c++; if (keys[c] >= lv) break; keys[i] = keys[c]; heap[i] = heap[c]; i = c; } keys[i] = lv; heap[i] = lk;
      if (done[k] || v > t[k]) continue; done[k] = 1; order[f.count++] = k; if (v > max) continue;
      for (let e = at[k]; e < at[k + 1]; e++) {
        const q = to[e]; if (done[q] || (fallen && ((wave[q] && wave[q] <= fallen) || (gone[e] && gone[e] <= fallen))) || (sh && hyp(this.x[q], this.z[q]) > lim) || (not && not.has(e))) continue;
        let c = v + time[e]; if (hard && kind[e] >= JUMP) c += hard * (this.spare[e] < 0.35 ? 1.3 : 0.6); if (hard && this.flag[e] & NARROW) c += hard * 0.5; if (soon && ((wave[q] && wave[q] <= soon.fallen) || hyp(this.x[q], this.z[q]) > soon.r - 0.6)) c += 1.2;
        if (c < t[q]) { t[q] = c; by[q] = e; push(q, c); }
      }
    }
    return f;
  }
  // The edges from where the field starts to node k, first node first: { first, edges }
  way(f, k) { const edges = []; let q = k, g = 0; while (f.by[q] >= 0 && g++ < 400) { edges.push(f.by[q]); q = this.from[f.by[q]]; } return { first: q, edges: edges.reverse(), to: k }; }
  inField(f, x, y, z) { const k = this.near(x, y, z, 1.2); return k < 0 ? Infinity : f.t[k]; }
}

const ready = new Map(), asked = new Map(), keyOf = y => `${y.id}-${y.layout}`;
export const navOf = yard => ready.get(keyOf(yard)) || null;
export function loadNav(yard) { const k = keyOf(yard); if (!asked.has(k)) asked.set(k, !FILES[k] ? Promise.resolve(null) : FILES[k]().then(m => { const n = new Nav(m.default); ready.set(k, n); return n; }).catch(() => { asked.delete(k); return null; })); return asked.get(k); }

// Can one simply walk there: even ground, nothing in the way, no tyres. wide = room to both sides, ty = the height it has to end on
export function straight(yard, x, y, z, tx, tz, sh = null, wide = 0.12, ty = null) {
  const dx = tx - x, dz = tz - z, d = hyp(dx, dz); if (d < 0.05) return true; const n = Math.ceil(d / 0.32), ux = dx / d, uz = dz / d; let f = y;
  for (let k = 1; k <= n; k++) { const s = d * k / n, px = x + ux * s, pz = z + uz * s, g = floorOf(yard, px, pz, f, sh); if (g < f - 0.4 || !isFree(yard, px, g, pz, BODY.height, sh)) return false; f = g; if (wide > 0) for (let a = -1; a <= 1; a += 2) { const qx = px - uz * a * (wide + 0.28), qz = pz + ux * a * (wide + 0.28), h = floorOf(yard, qx, qz, f, sh); if (h < f - 0.45) return false; } }
  if (ty !== null && Math.abs(f - ty) > 0.4) return false;
  if (y < 1 || f < 1) for (const p of yard.pads) { const u = Math.max(0, Math.min(d, (p.x - x) * ux + (p.z - z) * uz)); if (Math.abs(p.y - f) < 0.8 && hyp(x + ux * u - p.x, z + uz * u - p.z) < p.r + 0.75) return false; }
  return true;
}

// ---------- running one way ----------
// leg = { kind, ax ay az, bx by bz, s: metres from a where the button goes down, pad: null | { x, y, z, r } } ; run it with a fresh state { t: 0, up: 0, on: false }
// Writes the wish into out: { x, z: direction and how hard (0..1), jump, slide }. Returns 0 on the way, 1 there, -1 it went wrong.
export const legState = () => ({ t: 0, up: 0, on: false, slid: 0 });
export function runLeg(w, leg, st, dt, out, off = 0) {
  st.t += dt; out.jump = out.slide = false; const dx = leg.bx - leg.ax, dz = leg.bz - leg.az, D = hyp(dx, dz) || 1e-6, ux = dx / D, uz = dz / D, ex = leg.bx - w.x, ez = leg.bz - w.z, ed = hyp(ex, ez), flat = ed < 1e-6 ? 1 : ed, p = (w.x - leg.ax) * ux + (w.z - leg.az) * uz, v = hyp(w.vx, w.vz);
  const to = (x, z, go = 1) => { const l = hyp(x, z) || 1; out.x = x / l * go; out.z = z / l * go; }, home = a => to(ex, ez, w.y < leg.by - 0.4 ? 1 : Math.min(1, Math.sqrt(2 * a * Math.max(0, ed - 0.15)) * 0.85 / TOP)), line = ahead => { const s = Math.min(D, Math.max(p, 0) + ahead); to(leg.ax + ux * s - w.x, leg.az + uz * s - w.z); };
  if (w.climb) { to(ux, uz); st.on = true; return st.t > 5 ? -1 : 0; }
  if (leg.kind <= DROP) {
    if (w.ground && ed < 0.4 && Math.abs(w.y - leg.by) < 0.45) return 1; if ((w.thrown > 0 && !w.ground) || st.t > D / 3 + 1.6 || (w.ground && w.y < Math.min(leg.by, leg.ay) - 0.7)) return -1; if (!w.ground) home(BODY.airAccel); else line(1.1); return 0;
  }
  if (leg.kind === PAD) {
    if (!st.on) { if (w.thrown > 0) st.on = true; else { to(leg.pad.x - w.x, leg.pad.z - w.z); return st.t > 3.2 ? -1 : 0; } }
    if (w.ground) { if (ed < 0.45 && Math.abs(w.y - leg.by) < 0.45) return 1; if (Math.abs(w.y - leg.by) > 0.7) return st.t > 0.3 && w.thrown <= 0 ? -1 : 0; to(ex, ez); return st.t > 6 ? -1 : 0; } home(7); return st.t > 6 ? -1 : 0;
  }
  if (leg.kind === SLIDE) {
    if (!st.slid) { line(1.1); if (p + v * dt * 0.5 >= leg.s + off && w.ground) { out.slide = true; st.slid = 1e-3; } return st.t > D / 3 + 2 ? -1 : 0; }
    st.slid += dt; to(ex, ez); out.slide = st.slid < 0.3; if (ed < 0.55 && Math.abs(w.y - leg.by) < 0.45) return 1; return st.slid > 2.4 || w.y < leg.by - 0.7 ? -1 : 0;
  }
  if (leg.flag & RISE && w.y < leg.by - BODY.step) {
    if (!st.up) { const x = leg.ax - w.x, z = leg.az - w.z, l = hyp(x, z); if (l > 0.11 || v > 0.9) to(x, z, l > 0.11 ? Math.min(1, l * 2) : 0.01); else { to(ux, uz, 0.01); if (w.ground && !w.held) { out.jump = true; st.up = 1e-3; } } return st.t > 1.6 || w.y < leg.ay - 0.8 ? -1 : 0; }
    st.up += dt; out.jump = w.vy > 0 || st.up < 0.09; const high = w.y > leg.by - BODY.grab + 0.03; to(ux, uz, high ? 1 : 0.01); return st.up > 1.4 || (w.ground && st.up > 0.2) ? -1 : 0;
  }
  // JUMP, CLIMB: run up, press, steer in the air
  if (!st.up) { line(1.1); if (p + v * dt * 0.5 >= leg.s + off && w.ground) { out.jump = !w.held; if (out.jump) st.up = 1e-3; } return st.t > D / 3 + 2 || w.y < leg.ay - 0.8 ? -1 : 0; }
  st.up += dt; if (!w.ground || st.up < 0.09) { out.jump = w.vy > 0 || st.up < 0.09; st.on = st.on || !w.ground; if (w.y < leg.by - BODY.step) { if (ed > 0.5) to(ex, ez); else to(ux, uz); } else home(BODY.airAccel); return st.up > 3 ? -1 : 0; }
  if (Math.abs(w.y - leg.by) > 0.7) return -1; to(ex, ez); return ed < 0.45 ? 1 : st.up > 3 ? -1 : 0;
}
export const legOf = (nav, e, yard) => { const a = nav.from[e], b = nav.to[e]; return { e, kind: nav.kind[e], flag: nav.flag[e], ax: nav.x[a], ay: nav.y[a], az: nav.z[a], bx: nav.x[b], by: nav.y[b], bz: nav.z[b], s: nav.s[e], spare: nav.spare[e], pad: nav.kind[e] === PAD ? yard.pads[nav.pad[e]] : null }; };
// From a wish in the world to what the legs get, for somebody who looks along yaw
export function wish(out, yaw, inp) { const s = Math.sin(yaw), c = Math.cos(yaw); inp.mz = -s * out.x - c * out.z; inp.mx = c * out.x - s * out.z; return inp; }
export const SPRING = ITEMS.find(i => i.key === 'spring').jump;
