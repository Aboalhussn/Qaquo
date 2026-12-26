// Finds and tries out every way the computer players of the bomb mode can run: walking, dropping, jumping, climbing, sliding, tyres.
//   node scripts/bomb/nav.mjs [map id ...]     writes shared/bomb/nav/<id>-<layout>.js. Run it after every change of a map (or of the numbers in BODY).
// A way is kept only when stepRunner arrives with the controllers of shared/bomb/nav.js from a stand, at full speed, from the side and with a holder's haste.
import { writeFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { BODY, LEVELS } from '../../shared/bomb/config.js';
import { MAPS, getYard } from '../../shared/bomb/map.js';
import { newRunner, stepRunner, floorOf, standAt, isFree } from '../../shared/bomb/sim.js';
import { WALK, DROP, JUMP, CLIMB, SLIDE, PAD, KIND, NARROW, RISE, Nav, pack, navHash, runLeg, legState, wish, straight } from '../../shared/bomb/nav.js';
const dir = fileURLToPath(new URL('../../shared/bomb/nav/', import.meta.url)), hyp = Math.hypot, STEP = 1.5, HASTE = Math.max(...LEVELS.map(l => l.haste));

function places(yard) {
  const N = [], put = (x, z, y, gap, why) => { const f = standAt(yard, x, z, y + 0.02); if (f === null || Math.abs(f - y) > 0.06) return; for (const p of yard.pads) if (hyp(p.x - x, p.z - z) < p.r + 0.35 && Math.abs(p.y - f) < 0.6) return; for (const n of N) if (Math.abs(n.y - f) < 0.6 && hyp(n.x - x, n.z - z) < gap) return; let b = null; for (const s of yard.solids) { const c = Math.cos(s.rot), k = Math.sin(s.rot), dx = x - s.x, dz = z - s.z, u = c * dx - k * dz, q = k * dx + c * dz; if (Math.abs(u) > s.hx + 0.12 || Math.abs(q) > s.hz + 0.12) continue; const top = s.tilt ? s.y1 + s.tilt * s.sign * (s.along === 'x' ? u / s.hx : q / s.hz) : s.y1; if (Math.abs(top - f) < 0.06 && (!b || (b.wave && !s.wave))) b = s; } N.push({ x, y: f, z, wave: b ? b.wave : 0, why }); };
  for (const s of yard.stars) put(s.x, s.z, s.y, 0.5, 'star'); for (const s of yard.boxes) put(s.x, s.z, s.y, 0.5, 'box'); for (const s of yard.spawns) put(s.x, s.z, s.y, 1, 'spawn');
  // tops: along the middle line of each piece, big ones first
  for (const b of yard.solids.filter(b => b.t !== 'rim' && b.hx > 0.2 && b.hz > 0.2 || b.t === 'beam').sort((p, q) => q.hx * q.hz - p.hx * p.hz)) {
    const nu = Math.max(1, Math.round(2 * b.hx / STEP)), nq = Math.max(1, Math.round(2 * b.hz / STEP)), c = Math.cos(b.rot), s = Math.sin(b.rot);
    for (let i = 0; i < nu; i++) for (let j = 0; j < nq; j++) { const u = -b.hx + (i + 0.5) * 2 * b.hx / nu, q = -b.hz + (j + 0.5) * 2 * b.hz / nq, top = b.tilt ? b.y1 + b.tilt * b.sign * (b.along === 'x' ? u / b.hx : q / b.hz) : b.y1; if (top > 0.05) put(b.x + c * u + s * q, b.z - s * u + c * q, top, 0.95, b.t); }
  }
  // where a roof hangs over a deck one climbs it from the open border of the deck
  for (const b of yard.solids) if (b.t !== 'rim' && !b.tilt && b.y1 > 1.5 && b.hx > 0.8 && b.hz > 0.8) { const c = Math.cos(b.rot), s = Math.sin(b.rot), at = (u, q) => [b.x + c * u + s * q, b.z - s * u + c * q]; for (const [ex, ez] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = Math.max(1, Math.round((ex ? b.hz : b.hx) * 2 / 1.4)); for (let k = 0; k < n; k++) { const t = -1 + (2 * k + 1) / n, u = ex ? ex * (b.hx - 0.06) : t * b.hx, q = ez ? ez * (b.hz - 0.06) : t * b.hz, [x, z] = at(u, q), [ix, iz] = at(u - ex, q - ez); if (isFree(yard, x, b.y1, z, 3.6) && !isFree(yard, ix, b.y1, iz, 3.2)) put(x, z, b.y1, 0.45, 'border'); } } }
  // the ground: the freest spot of each square, then the squares between, so that doors and gaps get one too
  const clear = (x, z) => { let r = 0; for (r = 0.45; r < 1.3; r += 0.2) for (let a = 0; a < 8; a++) { const px = x + Math.sin(a * Math.PI / 4) * r, pz = z + Math.cos(a * Math.PI / 4) * r; if (hyp(px, pz) > yard.r - 0.4 || !isFree(yard, px, 0, pz)) return r; } return r; };
  for (const [size, gap] of [[2, 1.55], [1, 1.35]]) for (let x = -yard.r; x < yard.r; x += size) for (let z = -yard.r; z < yard.r; z += size) { let best = null, v = 0.4; for (let i = 0.25; i < size; i += 0.5) for (let j = 0.25; j < size; j += 0.5) { if (standAt(yard, x + i, z + j, 0) !== 0) continue; const c = clear(x + i, z + j) - 0.05 * hyp(i - size / 2, j - size / 2); if (c > v) { v = c; best = [x + i, z + j]; } } if (best) put(best[0], best[1], 0, gap, 'ground'); }
  return N;
}

const out = { x: 0, z: 0, jump: false, slide: false }, inp = { mx: 0, mz: 0, yaw: 0, pitch: 0, jump: false, slide: false, haste: 1 };
let sims = 0;
function run(yard, leg, { along = 0, side = 0, v = 0, across = 0, haste = 1, dt = 1 / 30, off = 0 } = {}) {
  const dx = leg.bx - leg.ax, dz = leg.bz - leg.az, D = hyp(dx, dz), ux = dx / D, uz = dz / D, x = leg.ax + ux * along - uz * side, z = leg.az + uz * along + ux * side, w = newRunner({ x, z, y: floorOf(yard, x, z, leg.ay + 0.05) }); if (Math.abs(w.y - leg.ay) > 0.45) return null; sims++;
  w.vx = ux * v - uz * across; w.vz = uz * v + ux * across; const st = legState(); let gone = 0, air = 0, climbed = false; inp.haste = haste;
  for (let k = 0; k < 220; k++) { const r = runLeg(w, leg, st, dt, out, off); if (r) return r > 0 ? { t: k * dt, gone, air, climbed, v: hyp(w.vx, w.vz) } : null; inp.yaw = Math.atan2(-out.x, -out.z); wish(out, inp.yaw, inp); inp.jump = out.jump; inp.slide = out.slide; stepRunner(w, inp, dt, yard); if (w.climb) climbed = true; if (!w.ground) air = Math.max(air, w.air); if (w.on && w.on.wave) gone = gone ? Math.min(gone, w.on.wave) : w.on.wave; }
  return null;
}
const FULL = [{}, { v: BODY.run }, { v: BODY.run * HASTE, haste: HASTE }, { v: BODY.run, dt: 0.05 }, { v: BODY.run, dt: 1 / 60 }], ROUGH = [{ side: 0.3 }, { side: -0.3 }, { across: 5 }, { across: -5 }];
const all = (yard, leg, list, off = 0) => { let t = 0, gone = 0, air = 0, climbed = 0; for (const s of list) { const r = run(yard, leg, { ...s, off }); if (!r) return null; if (s.v === BODY.run && !s.dt) t = r.t; if (r.gone) gone = gone ? Math.min(gone, r.gone) : r.gone; air = Math.max(air, r.air); if (r.climbed) climbed++; } return { t, gone, air, climbed }; };

function ways(yard, N) {
  const n = N.length, E = N.map(() => []), legs = (a, b, kind, o = {}) => ({ kind, ax: N[a].x, ay: N[a].y, az: N[a].z, bx: N[b].x, by: N[b].y, bz: N[b].z, s: 0, pad: null, ...o });
  const pairs = (max, ok) => { const l = []; for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) if (a !== b) { const d = hyp(N[a].x - N[b].x, N[a].z - N[b].z); if (d < max && d > 0.3 && ok(N[b].y - N[a].y, d)) l.push([a, b, d]); } return l.sort((p, q) => p[2] - q[2]); };
  // the time over the ways found so far, not longer than max
  const T = new Float64Array(n), known = (a, b, max) => { T.fill(Infinity); T[a] = 0; const open = [a]; while (open.length) { let i = 0; for (let k = 1; k < open.length; k++) if (T[open[k]] < T[open[i]]) i = k; const q = open.splice(i, 1)[0]; if (q === b) return T[q]; for (const e of E[q]) { const c = T[q] + e.t; if (c < T[e.b] && c <= max) { if (T[e.b] === Infinity) open.push(e.b); T[e.b] = c; } } } return Infinity; };
  const add = (a, b, kind, leg, r, extra = {}) => E[a].push({ b, kind, t: Math.max(0.09, r.t), gone: r.gone, s: leg.s, spare: 0, flag: 0, pad: 0, ...extra });
  for (const [a, b, d] of pairs(3.6, dy => Math.abs(dy) < 2.2)) {
    if (known(a, b, d / BODY.run * 1.12 + 0.02) < Infinity) continue; const leg = legs(a, b, WALK), r = all(yard, leg, FULL); if (!r) continue; if (r.air > 0.08 && N[b].y > N[a].y - 0.45 && r.air > 0.2) continue;
    const soft = all(yard, leg, ROUGH); add(a, b, r.air > 0.12 ? DROP : WALK, leg, r, { flag: soft ? 0 : NARROW });
  }
  for (const [a, b, d] of pairs(6.5, dy => dy < -0.45)) { const guess = d / BODY.run + 0.1; if (known(a, b, guess * 1.2 + 0.1) < Infinity) continue; const leg = legs(a, b, DROP), r = all(yard, leg, FULL); if (r) add(a, b, DROP, leg, r, { flag: all(yard, leg, ROUGH.slice(0, 2)) ? 0 : NARROW }); }
  const tried = (a, b, d, kind, from, to, step, most) => { // the middle of the longest stretch of starts that work
    const ok = []; for (let s = from; s <= to + 1e-6; s += step) ok.push([s, !!run(yard, legs(a, b, kind, { s }), { v: BODY.run })]); let best = null; for (let i = 0; i < ok.length; i++) if (ok[i][1]) { let j = i; while (j + 1 < ok.length && ok[j + 1][1]) j++; if (!best || j - i > best[1] - best[0]) best = [i, j]; i = j; } if (!best) return; const mid = (ok[best[0]][0] + ok[best[1]][0]) / 2, half = (ok[best[1]][0] - ok[best[0]][0]) / 2;
    for (const s of [mid, mid + half * 0.4, mid - half * 0.4]) { const leg = legs(a, b, kind, { s: Math.round(s * 20) / 20 }), r = all(yard, leg, FULL); if (!r || r.t > most) continue; const sp = Math.min(half, 1.5); if (!all(yard, leg, [{ v: BODY.run }, { side: 0.18, v: 5 }, { side: -0.18, v: 5 }], 0.12) || !all(yard, leg, [{ v: BODY.run }, { side: 0.18 }, { side: -0.18 }], -0.12)) continue; let side = 0; for (const o of ROUGH) if (run(yard, leg, o)) side++; if (side < 2) continue; add(a, b, kind === JUMP && r.climbed >= 3 ? CLIMB : kind, leg, r, { spare: side < 4 ? Math.min(sp, 0.3) : sp, flag: side < 4 ? NARROW : 0 }); return true; }
  };
  for (const [a, b, d] of pairs(5.2, dy => Math.abs(dy) < 0.4)) { // under something low
    const guess = d / BODY.run; if (known(a, b, guess * 1.35 + 0.15) < Infinity) continue; let low = false; for (let s = 0.4; s < d; s += 0.2) { const x = N[a].x + (N[b].x - N[a].x) * s / d, z = N[a].z + (N[b].z - N[a].z) * s / d, f = floorOf(yard, x, z, N[a].y); if (!isFree(yard, x, f, z)) { if (!isFree(yard, x, f, z, BODY.low)) { low = false; break; } low = true; } } if (low) tried(a, b, d, SLIDE, 0, d - 0.6, 0.15, guess * 2 + 0.5);
  }
  for (const [a, b, d] of pairs(8.4, dy => dy < 2.95 && dy > -7)) { const guess = d / BODY.run + Math.max(0, N[b].y - N[a].y) * 0.12; if (known(a, b, guess * 1.3 + 0.18) < Infinity) continue; tried(a, b, d, JUMP, 0, Math.min(d - 0.4, 6), 0.15, guess * 1.6 + 0.6); }
  for (const [a, b, d] of pairs(3.4, dy => dy > 1.2 && dy < 2.8)) { if (N[a].why !== 'border' || known(a, b, 3) < Infinity) continue; const leg = legs(a, b, CLIMB, { flag: RISE }), r = all(yard, leg, [...FULL, { side: 0.12 }, { side: -0.12 }, { across: 5 }]); if (r) add(a, b, CLIMB, leg, r, { spare: 0.5, flag: RISE }); }
  yard.pads.forEach((p, k) => { const up = p.v * p.v / (2 * BODY.gravity); for (let a = 0; a < n; a++) { const da = hyp(N[a].x - p.x, N[a].z - p.z); if (da > 3.4 || Math.abs(N[a].y - p.y) > 0.6) continue; for (let b = 0; b < n; b++) { const db = hyp(N[b].x - p.x, N[b].z - p.z); if (N[b].y < 0.8 || db > 7.5 || N[b].y > p.y + up + BODY.grab) continue; const guess = da / BODY.run + 1.1; if (known(a, b, guess * 1.2 + 0.1) < Infinity) continue; const leg = legs(a, b, PAD, { pad: p }), r = all(yard, leg, FULL); if (r) add(a, b, PAD, leg, r, { pad: k, spare: 0.5 }); } } });
  return E;
}
// Where somebody who falls from above ends between two pieces with no room to stand (the room server would put a friend back again and again)
function pits(yard) {
  const l = []; for (let x = -yard.r; x < yard.r; x += 0.25) for (let z = -yard.r; z < yard.r; z += 0.25) { if (hyp(x, z) > yard.r - 0.6) continue; const w = newRunner({ x, z, y: 12 }); w.ground = false; for (let k = 0; k < 60 && !w.ground; k++) stepRunner(w, { yaw: 0 }, 1 / 30, yard); if (!isFree(yard, w.x, w.y + 0.12, w.z, BODY.low - 0.2) && !l.some(p => hyp(p[0] - w.x, p[1] - w.z) < 1.5 && Math.abs(p[2] - w.y) < 0.5)) l.push([w.x, w.z, w.y]); }
  return l.map(p => p.map(v => +v.toFixed(1)).join(','));
}
function trim(yard, N, E) { // places nobody gets away from are left out; those one only reaches with an item from a box stay, so that nobody is lost up there
  let live = N.map(() => true); for (let again = true; again;) { again = false; const seen = f => { const s = new Set(), q = [N.findIndex((p, i) => live[i] && p.why === 'spawn')]; s.add(q[0]); while (q.length) for (const v of f(q.pop())) if (!s.has(v) && live[v]) { s.add(v); q.push(v); } return s; }, back = N.map(() => []); E.forEach((l, a) => l.forEach(e => back[e.b].push(a))); const B = seen(b => back[b]); for (let i = 0; i < N.length; i++) if (live[i] && !B.has(i)) { live[i] = false; again = true; } }
  const id = []; let c = 0; live.forEach((v, i) => { id[i] = v ? c++ : -1; }); const lost = N.filter((p, i) => !live[i]); return { N: N.filter((p, i) => live[i]), E: E.filter((l, i) => live[i]).map(l => l.filter(e => live[e.b]).map(e => ({ ...e, b: id[e.b] }))), lost };
}
function write(yard, N, E, open) {
  const a = [], e = [], i16 = v => { const k = Math.round(v * 100) & 0xffff; return [k & 255, k >> 8]; }, b8 = v => Math.max(0, Math.min(255, Math.round(v)));
  N.forEach((p, i) => { a.push(...i16(p.x), ...i16(p.z), ...i16(p.y), p.wave, open ? open[i] : 0, E[i].length); for (const q of E[i]) e.push(q.b & 255, q.b >> 8, q.kind | (q.gone << 3) | (q.flag << 5), b8(q.t / 0.03), b8(q.s / 0.05), b8(q.spare / 0.05), q.pad); });
  return { hash: navHash(yard), nodes: pack(a), edges: pack(e) };
}
const ids = process.argv.slice(2).filter(a => !a.startsWith('-'));
for (const id of ids.length ? ids : Object.keys(MAPS)) for (const layout of [...new Set(LEVELS.map(l => l.layout))]) {
  const from = Date.now(), yard = getYard(id, layout); sims = 0; let N = places(yard), E = ways(yard, N), t = trim(yard, N, E); ({ N, E } = t);
  // how open a place is: how many places one can be at within 1.4 seconds
  const nav = new Nav(write(yard, N, E)), f = nav.field(), open = N.map(p => { nav.fill(f, p.x, p.y, p.z, { max: 1.4 }); let c = 0; for (const v of f.t) if (v < 1.4) c++; return Math.min(255, c * 2); });
  const d = write(yard, N, E, open), file = `// Made by scripts/bomb/nav.mjs, do not edit.\nexport default { hash: '${d.hash}', nodes: '${d.nodes}', edges: '${d.edges}' };\n`; writeFileSync(`${dir}${id}-${layout}.js`, file);
  const kinds = KIND.map((k, i) => `${k} ${E.flat().filter(e => e.kind === i).length}`).join(', '), from0 = nav.fill(f, yard.spawns[0].x, yard.spawns[0].y, yard.spawns[0].z), miss = l => l.filter(s => { const k = nav.near(s.x, s.y, s.z); return k < 0 || from0.t[k] === Infinity || hyp(nav.x[k] - s.x, nav.z[k] - s.z) > 0.6; }).map(s => `${s.x},${s.z},${s.y}`);
  console.log(`${id}-${layout}: ${N.length} places, ${E.flat().length} ways (${kinds}), ${(file.length / 1024).toFixed(1)} KB, ${sims} runs, ${((Date.now() - from) / 1000).toFixed(0)} s`); if (t.lost.length) console.log('  left out, no way out:', t.lost.map(p => `${p.why} ${p.x.toFixed(1)},${p.z.toFixed(1)},${p.y.toFixed(1)}`).join(' | ')); const gaps = pits(yard); if (gaps.length) console.log('  !! gaps too narrow for a body, but one falls into them (close them or make them 0.8 wide):', gaps.join(' | ')); for (const k of ['stars', 'boxes']) if (miss(yard[k]).length) console.log(`  !! no way to ${k}:`, miss(yard[k]).join(' | '));
}
const files = readdirSync(dir).filter(f => f !== 'index.js' && f.endsWith('.js')).sort(); writeFileSync(dir + 'index.js', `// Made by scripts/bomb/nav.mjs. A map's ways are only loaded where computer players run on it.\nexport const FILES = {\n${files.map(f => `  '${f.slice(0, -3)}': () => import('./${f}'),\n`).join('')}};\n`);
