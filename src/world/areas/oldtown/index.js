// الحي القديم: brick houses with carved wooden windows, a market hall, a covered lane, a clock tower and a tea house.
import * as THREE from 'three';
import { rng, shade } from '../../core/kit.js';
import { makeSigns } from '../../core/signs.js';
import { town, DIRT } from '../oldtown.terrain.js';
import { Part } from './part.js';
import { brickMaterial } from './brickmat.js';
import { plan, PLACES } from './plan.js';
import { DESIGNS, BRICKS, WOODS, F, pot, awning } from './houses.js';
import * as M from './landmarks.js';
import * as R from './props.js';

export default async function (k) {
  const { T, L, PAL } = k, low = k.quality === 'low', r = rng(41), A = Math.PI, C = [PAL.coral, PAL.teal, PAL.yellow, PAL.violet];
  k.mats.brick = brickMaterial(k.quality === 'low');
  const sg = (id, text, bg, fg, stripe) => ({ id, text, bg, fg, stripe }), sign = await makeSigns(k, [
    sg('tea', 'چايخانة الطرف', PAL.coral, PAL.white, PAL.yellow), sg('spice', 'بهارات أم سجاد', 0xe8941c, PAL.white, 0x8a2f1c), sg('kubba', 'كبة على أصولها', PAL.teal, PAL.white, PAL.yellow), sg('souq', 'سوگ اللمّة', PAL.navy, PAL.yellow, PAL.teal),
    sg('town', 'الحي القديم', PAL.teal, 0xfff6e0, PAL.yellow), sg('tailor', 'خياط المستعجل', PAL.violet, PAL.white, PAL.pink), sg('barber', 'حلاق شعرة وشعيرة', PAL.blue, PAL.white, PAL.coral), sg('fruit', 'فواكه ضحكة جدّو', 0x39a052, PAL.white, PAL.yellow),
    sg('rugs', 'سجاد طاير', 0xb8322c, PAL.yellow, PAL.white), sg('bread', 'صمون حار هسّه', PAL.yellow, 0x7a2f1c, PAL.coral), sg('watch', 'ساعات متأخرة', PAL.navy, PAL.white, PAL.yellow), sg('dolma', 'دولمة بيبي', PAL.pink, PAL.white, PAL.violet),
    sg('lamps', 'فوانيس نص الليل', 0x4a3aa8, PAL.yellow, PAL.orange), sg('dates', 'تمر على كيفك', 0x7a4526, 0xffe2a8, PAL.orange), sg('cloth', 'أقمشة قوس قزح', PAL.white, PAL.violet, PAL.coral), sg('pickle', 'طرشي أبو الحموضة', 0x7fae2c, PAL.white, PAL.yellow),
  ]);
  // Part that can also place a sign in its own frame
  const part = () => { const P = new Part(low); P.signs = []; P.sign = (id, x, y, z, w, h) => { const [ox, oy, oz, c, s] = P.t; P.signs.push([id, ox + x * c + z * s, oy + y, oz - x * s + z * c, Math.atan2(s, c), w, h]); }; P.put = (x, y, z, ry) => { for (const [id, a, b, c, q, w, h] of P.signs) k.add(sign(id, w, h).rotateY(ry + q).translate(x + a * Math.cos(ry) + c * Math.sin(ry), y + b, z - a * Math.sin(ry) + c * Math.cos(ry)), 0, 0, 0, 0, 'signs', { cast: false }); /* all signs in one mesh */ P.build(k, x, y, z, ry); }; return P; };
  const loc = (h, x, z) => [h.x + x * Math.cos(h.ry) + z * Math.sin(h.ry), h.z - x * Math.sin(h.ry) + z * Math.cos(h.ry)];
  const palms = [], oranges = [], boug = [[], []], jars = [], pots = [], planters = [], crates = [], benches = [], carts = [], posts = [], guffas = [];

  // ---- houses
  const houses = plan(T).filter((h, i) => !(low && h.far && i % 2)), shop = ['spice', 'kubba', 'barber', 'tailor', 'bread', 'watch', 'dolma', 'pickle', 'dates', 'fruit', 'lamps', 'rugs', 'cloth']; let si = 0;
  const plaster = [PAL.cream, 0xffe0b0, 0xf6c9a0, 0xfff0d8, 0xd6ebe2];
  houses.forEach((h, i) => {
    const q = rng(100 + i * 7), y0 = Math.min(...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => k.y(...loc(h, a * h.w / 2, b * h.d / 2)))), yf = Math.max(y0, k.y(...loc(h, 0, h.d / 2 + 0.5)));
    const y = h.y = Math.min(y0 + 1.2, yf) + 0.06, o = h.o = { wall: BRICKS[(i * 3 + (i >> 2)) % 7], wall2: h.design === 'jetty' ? plaster[i % 5] : h.design === 'arcade' && i % 2 ? plaster[(i + 2) % 5] : null, wood: WOODS[(i * 2 + (i >> 1)) % 6], door: [PAL.teal, 0x9a5a30, PAL.blue, 0xc9503f, 0x6f452c, PAL.green][(i * 5 + 1) % 6], accent: [PAL.teal, PAL.coral, PAL.blue, PAL.green, PAL.violet, 0xe8941c][(i * 7) % 6], trim: 0xfff0d2, tile: h.tile ?? [PAL.teal, PAL.blue, PAL.teal, PAL.violet][i % 4], roof: [0xecd3a8, 0xe3c494, 0xf2dcb8][i % 3], k: i, ...h };
    if (low && h.far) o.top = o.top?.slice(0, 1);
    const P = part(); if (h.far) P.low = true; const sol = DESIGNS[h.design](P, h.w, h.d, o, q);
    if (['arcade', 'vault'].includes(h.design)) { const id = shop[si++ % shop.length]; if (h.design === 'arcade') { const bal = h.bal, Y = bal ? F + 0.98 : F * (h.floors ?? 2) + 2.05, Z = h.d / 2 + (bal ? 1.12 : 0.1), w = bal ? 4.4 : 5.4; P.box(0, Y - w / 8 - 0.07, Z - 0.06, w + 0.24, w / 4 + 0.14, 0.12, PAL.woodDark, { faces: 'fblrt' }); P.sign(id, 0, Y, Z + 0.02, w, w / 4); } else P.sign(id, (h.flip ? -1 : 1) * h.w / 4, 3.05, h.d / 2 + 0.2, 3.4, 0.85); }
    P.put(h.x, y, h.z, h.ry);
    for (const [x, z, w, d, H] of sol) { const [X, Z] = loc(h, x, z); k.solid(X, Z, w, d, h.ry, y - 1, H + 1); }
    // greenery and things at the door
    if (h.design === 'court') { const [x, z] = loc(h, 0, 1.2); (i % 2 ? palms : oranges).push([x, y, z, q(0, 6), i % 2 ? 1.05 : 1.15]); k.solid(x, z, 0.8, 0.8, 0, y, 4, 'tree'); for (const g of [-1, 1]) { const [a, b] = loc(h, g * 2.6, 4.2); planters.push([a, y, b, h.ry + A / 2, 0.8]); } k.spot('entrance', ...loc(h, 0, h.d / 2 + 0.5), h.ry); k.spot('spawn', ...loc(h, 0, 4), h.ry); }
    if (h.design === 'terrace') k.spot('lookout', ...loc(h, 0, h.d * 0.2), h.ry, y + F);
    if (h.design === 'arcade') k.spot('entrance', ...loc(h, 0, h.d / 2 - 1.4), h.ry);
    if (!h.far && h.design !== 'arcade' && q() < 0.75) { const g = h.flip ? 1 : -1, x = h.design === 'terrace' ? 0 : g * -(h.w / 2 - 0.5), [X, Z] = loc(h, h.design === 'terrace' ? (h.flip ? 1 : -1) * 0.8 : x, h.d / 2 + (h.design === 'court' ? 0.05 : 0.05)); if (h.design !== 'terrace' || true) boug[i % 2].push([X, y, Z, h.ry, h.design === 'jetty' ? [0.62, 0.72, 0.9] : [0.8, 1, 1]]); }
    if (!h.far) for (const g of [-1, 1]) if (q() < (low ? 0.25 : 0.5)) { const [X, Z] = loc(h, g * (h.w / 2 - q(0.3, 1.2)), h.d / 2 + q(0.6, 0.9)); (q() < 0.45 ? jars : pots).push([X, y - 0.04, Z, q(0, 6), q(0.75, 1.15), shade([0xd98a58, 0xc9683f, 0xe8b27a, 0x6fbfb4][Math.floor(q(0, 4))], q(-0.1, 0.1))]); }
    if (h.bridge) { const b = h.bridge, y2 = k.y(b.x, b.z), B = part(); M.laneBridge(B, b.w, o.wood, o.wall, i); B.put(b.x, y2, b.z, b.ry); k.spot('entrance', b.x, b.z, b.ry); }
  });

  houses.forEach((h, i) => { if (h.far || h.design === 'court' || h.design === 'arcade') return; if (!low && (i % 2 || h.z > 160)) { const [X, Z] = loc(h, h.w * 0.22 * (i % 4 > 1 ? 1 : -1), -h.d / 2 - 0.05); if (k.mine(X, Z)) boug[(i >> 1) % 2].push([X, k.y(X, Z), Z, h.ry + A, [0.95, 1.1, 1]]); } });

  // ---- landmarks
  const place = (fn, x, z, ry, y = k.y(x, z), ...a) => { const P = part(); fn(P, ...a); P.put(x, y, z, ry); return P; }, H = PLACES.hall, hy = k.y(H.x, H.z) + 0.05;
  place(M.marketHall, H.x, H.z, 0, hy, H.r); for (let i = 0; i < 8; i++) { const a = (i + 0.5) * A / 4, R0 = H.r / Math.cos(A / 8) - 0.7; k.solid(H.x + Math.sin(a) * R0, H.z + Math.cos(a) * R0, 4.6, 0.9, a, hy, 6.4); if (i % 2) k.spot('entrance', H.x + Math.sin(i * A / 4) * H.r, H.z + Math.cos(i * A / 4) * H.r, i * A / 4); }
  { const p = T.at(PLACES.tower.s, PLACES.tower.d), y = k.y(p.x, p.z) + 0.05; place(M.clockTower, p.x, p.z, p.h + A / 2, y); k.solid(p.x, p.z, 6.8, 6.8, p.h, y, 26); for (const g of [-1, 1]) { const a = p.h + A / 2 + g * 0.9; planters.push([p.x + Math.sin(a) * 6.4, y, p.z + Math.cos(a) * 6.4, a, 1]); } PLACES.towerAt = p; }
  { const p = T.at(PLACES.tea.s, PLACES.tea.d), ry = p.h + A / 2, y = k.y(p.x, p.z) + 0.05, h = { x: p.x, z: p.z, ry }; place(P => M.teaHouse(P, 'tea', rng(8)), p.x, p.z, ry, y); k.solid(...loc(h, 0, -1.5), 16, 7, ry, y, 5.4); for (const x of [-7.75, -2.65, 2.65, 7.75]) k.solid(...loc(h, x, 4.7), 0.7, 0.5, ry, y, 4.3); for (const x of [-5, 0, 5]) k.spot('entrance', ...loc(h, x, 5), ry);
    for (const [x, z, q] of [[-6.4, 6.6, 0], [-3.6, 6.7, 0.1], [3.6, 6.6, 0], [6.4, 6.7, -0.1]]) { benches.push([...sw(loc(h, x, z), y), ry + q, 1, [PAL.coral, PAL.violet, PAL.teal][Math.abs(Math.round(x)) % 3]]); } }
  { const p = T.at(334), P = part(); M.roadGate(P, 'town'); P.put(p.x, p.y - 0.1, p.z, p.h); for (const g of [-1, 1]) { const q = T.at(334, g * 13.6); k.solid(q.x, q.z, 4.1, 4.3, p.h, p.y, 14); } }
  { const g = PLACES.gate, h = g, y = k.y(g.x, g.z); place(M.marketGate, g.x, g.z, g.ry, y, 'souq'); for (const s of [-1, 1]) k.solid(...loc(h, s * 3.6, 0), 2.8, 1.5, g.ry, y, 7); k.spot('entrance', g.x, g.z, g.ry); }
  function sw([x, z], y) { return [x, y, z]; }

  // ---- market: stalls [x, z, ry, kind]; the first ones line the road
  const stalls = [], Y = (x, z) => k.y(x, z) + 0.05;
  { let n = 0; for (let s = 441; s < 512; s += 5.4) { if (s > 463 && s < 472 || s > 490 && s < 495) continue; const p = T.at(s, -15.6); stalls.push([p.x, p.z, p.h - A / 2, n++ % 6]); } }
  for (const [x, z, a, t] of [[31, 98, -2.2, 0], [36, 92, -2.2, 3], [30, 112, -1.57, 1], [30, 117, -1.57, 5], [42, 88, 0, 2], [53, 84, 0, 0], [58, 84, 0, 4], [72, 90, 0, 5], [77, 90, 0, 1], [37, 137, 0, 3], [82, 104, -1.57, 2], [82, 126, -1.57, 0], [-14, 176, 1.57, 2], [-13, 183, 1.4, 4], [112, 206, 3.0, 5]]) stalls.push([x, z, a, t]);
  for (const [x, a] of [[49, 5], [54, 1], [59, 3], [65.5, 2], [70.5, 0], [75.5, 4]]) stalls.push([x, 161.2, A, a]); // covered lane
  if (low) for (let i = stalls.length - 1; i > 0; i -= 4) stalls.splice(i, 1);
  stalls.forEach(([x, z, ry, t], i) => { const P = part(); R.stall(P, t, C[(i * 3 + (i >> 2)) % 4], r); P.put(x, Y(x, z), z, ry); k.solid(x, z, 3, 1.4, ry, null, 1.1, 'prop'); if (i % 4 === 0) k.spot('cover', x - Math.sin(ry) * 1.4, z - Math.cos(ry) * 1.4, ry); if (i % 3 === 1) crates.push([x + Math.cos(ry) * 2.6, Y(x, z), z - Math.sin(ry) * 2.6, ry + 0.3, 0.9]); });
  { const P = part(), h = { x: H.x, z: H.z, ry: 0 }; for (let i = 0; i < 8; i++) P.at(0, 0, 0, i * A / 4 + A / 8, () => { P.box(0, 0, 2.4, 2.3, 0.8, 1, 0xc98a4a, { bot: shade(PAL.wood, -0.35), faces: 'flrt' }); P.box(0, 0.12, 2.92, 1.9, 0.5, 0.02, C[i % 4], { faces: 'f' }); for (const x of [-0.55, 0, 0.55]) { const c = [PAL.orange, 0xe8352f, 0x7fc43c, PAL.yellow, 0x8a3fb0, 0xf59a35, PAL.pink, 0xb7d84a][i]; P.cyl(x, 0.8, 2.45, 0.33, 0.05, 0.42, 6, c, { bot: shade(c, -0.2), cap: false }); } }); P.cyl(0, 0, 0, 1.7, 1.4, 1.5, 8, PAL.teal, { bot: shade(PAL.teal, -0.3) }); for (let i = 0; i < 7; i++) P.cyl(Math.sin(i) * 0.9 * (i ? 1 : 0), 1.5, Math.cos(i) * 0.9 * (i ? 1 : 0), 0.45, 0.1, 0.6, 6, [PAL.green, 0x7fc43c][i % 2], { cap: false }); P.put(h.x, hy, h.z, 0); k.solid(H.x, H.z, 4.6, 4.6, 0, hy, 1.3, 'prop'); k.spot('cover', H.x, H.z + 4, 0); }
  // cloth roofs over the lane
  { const P = part(); for (let i = 0; i < 12; i++) { const x = 41.5 + i * 3.3, c = C[(i * 3) % 4], w = 2.3, n = low ? 3 : 5; for (let j = 0; j < n; j++) { const f = j / n, g = (j + 1) / n, z = t => 151.3 + t * 9.6, y = t => 5.2 - Math.sin(t * A) * 0.7 - t * 0.5 + (i % 3) * 0.12; P.two([[x, y(g), z(g)], [x + w, y(g) - 0.1, z(g)], [x + w, y(f) - 0.1, z(f)], [x, y(f), z(f)]], j % 2 ? c : shade(c, 0.28)); } if (i % 2) M.lamp(P, x - 0.5, 3.6, 155.5, 1.3, C[i % 4], 1.4); else P.box(x + 1.1, 0, 162.6, 0.14, 4.7, 0.14, PAL.woodDark, { faces: 'fblr' }); } P.put(0, Y(60, 156), 0, 0); }

  // ---- strings of flags and lanterns over the road, lights over lanes
  { const span = (P, a, b, sag, flags, seed) => { const n = low ? 8 : flags ? 18 : 12, at = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * A) * sag, a[2] + (b[2] - a[2]) * t], l = Math.hypot(b[0] - a[0], b[2] - a[2]), ux = (b[0] - a[0]) / l, uz = (b[2] - a[2]) / l; for (let i = 0; i < n; i++) { const p = at(i / n), q = at((i + 1) / n), m = at((i + 0.5) / n); P.two([[p[0], p[1], p[2]], [q[0], q[1], q[2]], [q[0], q[1] + 0.06, q[2]], [p[0], p[1] + 0.06, p[2]]], PAL.woodDark); const c = [...C, PAL.pink, PAL.blue][(i + seed) % 6]; if (flags && i % 3) P.two([[m[0] - ux * 0.42, m[1] + 0.02, m[2] - uz * 0.42], [m[0], m[1] - 0.95, m[2]], [m[0] + ux * 0.42, m[1] + 0.02, m[2] + uz * 0.42]], c); else M.lamp(P, m[0], m[1] - 0.3, m[2], flags ? 1.4 : 0.75, flags ? c : PAL.yellow, 0); } };
    for (const [s, i] of [[448, 0], [474, 1], [500, 2], [556, 3], [586, 4], [612, 5], [388, 2], [660, 1]]) { const P = part(), a = T.at(s, -12.7), b = T.at(s, 12.7); for (const p of [a, b]) { P.cyl(p.x, p.y - 0.8, p.z, 0.2, 0.13, 11, 6, C[(i + 1) % 4], { bot: shade(C[(i + 1) % 4], -0.2) }); P.cyl(p.x, p.y + 10.2, p.z, 0.3, 0, 0.7, 6, PAL.yellow); k.solid(p.x, p.z, 0.5, 0.5, 0, p.y, 9, 'prop'); } span(P, [a.x, a.y + 9.8, a.z], [b.x, b.y + 9.8, b.z], 1.5, true, i); // built at the origin of its cell
      const g = P; P.t = [0, 0, 0, 1, 0]; for (const m of Object.values(g.m)) for (let v = 0; v < m.p.length; v += 3) { m.p[v] -= a.x; m.p[v + 2] -= a.z; } P.put(a.x, 0, a.z, 0); }
    const P = part(); if (!low) for (const [a, b] of [[[41, 6.4, 78], [44, 7.5, 107]], [[56, 6.4, 74], [57, 7.5, 103]], [[72, 6.4, 78], [69, 7.5, 104]], [[90, 6, 98], [75, 7.5, 110]], [[90, 6, 134], [75, 7.5, 122]], [[21, 6, 118], [48, 7.5, 114]], [[-60, 6, 116], [-39, 6, 104]], [[-58, 6, 133], [-40, 6, 124]], [[-60, 6, 113], [-42, 6, 128]]]) span(P, [a[0], a[1], a[2]], [b[0], b[1], b[2]], 1.4, false, 0); P.cyl(21, 0, 118, 0.14, 0.1, 6.2, 5, PAL.teal); P.put(0, 1.2, 0, 0); }

  // ---- low wall along the road
  { const open = [[461, 466, -1], [517, 522, -1], [331, 337, 0], [630, 634, 1], [646, 650, 1], [527, 535, 1], [355.5, 359.5, 1], [385, 393, 1], [421, 428, 1], [545, 549, -1], [636, 642, -1], [380.5, 384, -1], [553, 556, 1]], shut = (s, g) => open.some(([a, b, q]) => s > a && s < b && (q === g || q === 0));
    const a0 = 299, items = [[], []], piers = []; for (const g of [-1, 1]) { let n = 0, was = true; for (let s = a0; s < 669; ) { const p = T.at(s, g * 11.8); let e = s + 1.4; while (e < s + 7) { const q = T.at(e, g * 11.8); if (Math.hypot(q.x - p.x, q.z - p.z) >= 4) break; e += 0.1; } const q = T.at(e, g * 11.8), x = (p.x + q.x) / 2, z = (p.z + q.z) / 2, sh = shut((s + e) / 2, g); if (!sh) { const ry = Math.atan2(-(q.z - p.z), q.x - p.x); items[0].push([x, (p.y + q.y) / 2, z, ry + (g > 0 ? A : 0), 1]); k.solid(x, z, 4, 0.44, ry, p.y, 1.15); } if (sh !== was || (n % 5 === 0 && !sh)) piers.push([p.x, p.y, p.z, p.h, 1, C[n % 4 === 0 ? 1 : 0]]); was = sh; n++; s = e; } }
    k.scatter(R.barrier(low), items[0].concat(items[1]), 'brick', { cell: 200 }); k.scatter(R.pier(low), piers.map(p => p.slice(0, 5)), 'solid', { cell: 400 }); }

  // ---- paving, laid exactly on the ground triangles
  { const { step, nx, h } = L.GRID, W = nx + 1, pos = [], nor = [], col = [], wear = [], idx = [], c = new THREE.Color(), c2 = new THREE.Color(), id = new Map();
    const vert = (i, j) => { const key = j * W + i; if (id.has(key)) return id.get(key); const x = L.WORLD.minX + i * step, z = L.WORLD.minZ + j * step, t = town(x, z), d = k.roadDist(x, z), n = Math.sin(x * 0.13 + 1) * Math.sin(z * 0.11) * 0.5 + 0.5, hd = Math.hypot(x - H.x, z - H.z); c.set(0xeccfa0).lerp(c2.set(0xdfae7e), n * 0.7); if (hd < 26) c.lerp(c2.set(0xf0b98a), 0.6); if (hd < 14) c.lerp(c2.set(0xf7dcae), 0.7);
      pos.push(x, h[key] + 0.045, z); const g = (a, b) => (h[a] - h[b]) / (2 * step), gx = g(key + 1, key - 1), gz = g(key + W, key - W), l = Math.hypot(gx, 1, gz); nor.push(-gx / l, 1 / l, -gz / l); col.push(c.r, c.g, c.b); const mine = L.areaWeights(x, z).oldtown; wear.push(Math.max(0, Math.min(1, 1 - Math.min(t / 9, (mine - 0.82) / 0.15) + (d < 17 ? 0.1 : 0)))); id.set(key, wear.length - 1); return wear.length - 1; };
    for (let j = 60; j < 135; j++) for (let i = 50; i < 114; i++) { const x = L.WORLD.minX + (i + 0.5) * step, z = L.WORLD.minZ + (j + 0.5) * step; if (town(x, z) < -4 || !k.mine(x, z) || k.roadDist(x, z) < 7) continue; const a = vert(i, j), b = vert(i + 1, j), e = vert(i, j + 1), f = vert(i + 1, j + 1); if (Math.min(wear[a], wear[b], wear[e], wear[f]) >= 1) continue; idx.push(a, e, b, b, e, f); }
    const g = new THREE.BufferGeometry(); for (const [n, a, s] of [['position', pos, 3], ['normal', nor, 3], ['color', col, 3], ['wear', wear, 1]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, s)); g.setIndex(idx); const m = new THREE.Mesh(g, k.mats.brick); m.receiveShadow = true; m.name = 'oldtown:paving'; k.group.add(m); }

  // ---- squares, gardens and groves
  const boxes = k.walls, clear = (x, z, m) => boxes.every(b => { const c = Math.cos(b.rot), s = Math.sin(b.rot), dx = x - b.x, dz = z - b.z; return Math.abs(dx * c - dz * s) > b.hx + m || Math.abs(dx * s + dz * c) > b.hz + m; });
  { const P = part(), x = -52, z = 116, y = Y(x, z); P.cyl(0, -0.3, 0, 2.5, 2.5, 0.85, 8, 0xf2d3a4, { bot: 0xb98a5c }); P.cyl(0, 0.55, 0, 2.7, 2.7, 0.14, 8, 0xfff0d2); P.cyl(0, 0.62, 0, 2.2, 2.2, 0.1, 8, 0x35bfd6, { mat: 'shiny' }); P.lathe(0, 0.7, 0, [[0.3, 0], [0.22, 1], [0.9, 1.35], [0.95, 1.5], [0.2, 1.4], [0.16, 2], [0, 2.3]], 8, PAL.teal, { pick: i => [PAL.teal, PAL.teal, 0xfff0d2, 0x7fe0ea, PAL.teal, PAL.yellow][i] }); for (let i = 0; i < 8; i++) P.at(0, 0, 0, (i + 0.5) * A / 4, () => P.box(0, 0.05, 2.32, 1.5, 0.35, 0.02, i % 2 ? PAL.blue : PAL.teal, { faces: 'f' })); P.put(x, y, z, 0); k.solid(x, z, 4.6, 4.6, 0, y, 0.75, 'prop'); for (let i = 0; i < 4; i++) { const a = i * A / 2 + 0.78, X = x + Math.sin(a) * 6.5, Z = z + Math.cos(a) * 6.5; if (clear(X, Z, 1)) { oranges.push([X, y, Z, a, 1.2]); k.solid(X, Z, 0.7, 0.7, 0, y, 3, 'tree'); } } for (const [a, q] of [[0, 0], [1.57, 1.57], [3.14, 3.14]]) benches.push([x + Math.sin(a) * 4.6, y, z + Math.cos(a) * 4.6, q, 1, C[Math.round(a) % 4]]); }
  const tree = (list, x, z, s, a = r(0, 6)) => { if (!k.mine(x, z) || k.roadDist(x, z) < 12.9 || !clear(x, z, 0.9)) return; list.push([x, k.y(x, z) - 0.05, z, a, s]); k.solid(x, z, 0.8, 0.8, 0, null, list === palms ? 7 : 3, 'tree'); };
  // beside the road
  for (const [s, d, q] of [[303, 13.6, 1], [327, 14, 1.1], [343, 14, 0.95], [361.5, -14, 1], [386, 15, 1.1], [390, 21, 1], [395, 16, 0.95], [426, 15.5, 1.1], [431, 20, 1], [436, -14.4, 0.95], [466, -20, 1.05], [493, -20, 1.1], [514, -15, 1], [526, 14.2, 0.95], [519, 14, 1.1], [540, 15, 1.05], [546, 18, 0.9], [543, -14.5, 1], [549, -18, 1.1], [624, 15, 1], [628, 19, 1.1], [650, 15, 0.95], [655, 20, 1.1], [662, 15, 1], [630, -15, 1], [638, -20, 1.05], [644, -15, 0.95], [661, -15, 1.1], [666, 21, 0.9]]) { const p = T.at(s, d); tree(palms, p.x, p.z, q); }
  for (const [x, z] of [[45, 104], [80, 97], [79, 133], [45, 128], [86, 84], [24, 88], [26, 128], [60, 98]]) tree(palms, x, z, r(0.85, 1.1));
  for (const [s, d] of [[410, 14.5], [350, 13.8], [534, -16], [625, -14.5], [560, 14.3], [600, 14.3], [430, 14.6]]) { const p = T.at(s, d); tree(oranges, p.x, p.z, 1.05); }
  // orchard in rows on the slope, palm groves to the sea and towards the meadow
  for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) if (!low || (i + j) % 2) tree(oranges, -58 + i * 9 + r(-1, 1), -8 - j * 8 + r(-1, 1), r(0.9, 1.25));
  const grove = (n, x0, x1, z0, z1) => { for (let i = 0; i < n * (low ? 0.4 : 1); i++) tree(palms, r(x0, x1), r(z0, z1), r(0.75, 1.15)); };
  grove(12, 0, 60, 238, 272); grove(8, 60, 130, 246, 268); grove(7, 112, 150, 206, 240); grove(7, 105, 122, 60, 125); grove(5, 60, 105, 35, 58); grove(5, -80, -20, 158, 180); grove(6, -40, 5, 200, 235); grove(4, -80, -50, 15, 30);
  // garden walls: a low broken line of old brick with cover
  for (const [x, z, a, w] of [[-20, -14, 0.1, 14], [-50, -16, -0.1, 12], [16, -4, 0.2, 10], [112, 88, 1.4, 11], [104, 70, 0.9, 9], [6, 226, 0.4, 10], [118, 224, -0.5, 10], [-66, 168, 0.1, 11], [27, 104, 0.6, 3.4], [44, 134, 0, 3.4], [84, 116, 1.57, 3.4], [-46, 127, 0, 3.2], [-62, 104, 1.2, 3.2]]) { if (!k.free(x, z, 1.5)) continue; const P = part(), n = Math.max(1, Math.round(w / 3)), y = k.y(x, z), c = 0xd9a06a; for (let i = 0; i < n; i++) { const X = (i - (n - 1) / 2) * 3, hh = [1.35, 1.1, 1.3, 0.85][(i * 3 + n) % 4], wz = [x + X * Math.cos(a), z - X * Math.sin(a)]; P.at(X, k.y(...wz) - y, 0, 0, () => { P.box(0, -0.8, 0, 3.02, 0.8 + hh, 0.55, c, { mat: 'brick', bot: shade(c, -0.25), faces: 'fblr' }); P.box(0, hh, 0, 3.1, 0.13, 0.75, 0xffeccb, { faces: 'fblrtu' }); }); } P.put(x, y, z, a); k.solid(x, z, n * 3, 0.55, a, y - 0.5, 1.8, 'prop'); k.spot('cover', x + Math.sin(a) * 1.2, z + Math.cos(a) * 1.2, a); }
  // round boats by the sea and at the tower
  for (const [x, z, a, q] of [[-22, 184, 0.4, 1], [-16, 189, 2, 0.85], [22, 262, 1, 1], [28, 266, 0.2, 1.1], [52, 264, 2.4, 0.95], [84, 262, 0.7, 1], [112, 222, 1.2, 1]]) if (clear(x, z, 1.8) && k.free(x, z, 2)) { guffas.push([x, k.y(x, z) - 0.05, z, a, q]); k.solid(x, z, 2.8 * q, 2.8 * q, 0, null, 1.2 * q, 'prop'); k.spot('cover', x + 2.4, z, 0); }
  // carts, crates, planters
  for (const [x, z, a] of [[28, 122, 0.6], [47, 95, 2.2], [66, 94, -0.8], [86, 110, 1.2], [44, 158, 1.4], [-44, 109, 0.4], [-60, 124, 2], [36, 126, -1]]) if (clear(x, z, 1)) { carts.push([x, Y(x, z), z, a, 1]); k.solid(x, z, 1.5, 2, a, null, 1.1, 'prop'); k.spot('cover', x + 1.6, z, a); }
  for (const [x, z, a] of [[33, 121, 0.2], [88, 126, 1], [54, 133, 0], [-41, 113, 0.5], [-57, 108, 0.8], [85, 156, 0.2]]) if (clear(x, z, 1)) { crates.push([x, Y(x, z), z, a, 1]); k.solid(x + 0.4, z, 2, 1.1, a, null, 1.3, 'prop'); k.spot('cover', x, z + 1.4, 0); }
  for (const s of [452, 480, 508]) { const p = T.at(s, -13.4); if (clear(p.x, p.z, 0.8)) planters.push([p.x, p.y - 0.3, p.z, p.h - A / 2, 0.9]); }
  for (const p of planters) k.solid(p[0], p[2], 2.4, 1.1, p[3], p[1], 1.2, 'prop');
  for (const [x, z, a] of [[40, 110, 0], [22, 108, 0], [52, 92, 0], [70, 139, 0], [86, 142, 0], [-50, 126, 0], [-54, 106, 0], [-62, 128, 0], [90, 152, 0], [-30, 160, 0]]) if (clear(x, z, 1)) k.spot('spawn', x, z, a);
  // lamp posts along the pavement, turned to the walkers
  for (const g of [-1, 1]) for (let s = 306; s < 668; s += low ? 40 : 20) { const p = T.at(s + (g > 0 ? 8 : 0), g * 13.1); if (k.mine(p.x, p.z) && clear(p.x, p.z, 0.4)) posts.push([p.x, k.y(p.x, p.z), p.z, p.h + g * A / 2 + A, 1]); }

  const far = { cell: 400 };
  const near = p => k.roadDist(p[0], p[2]) < 20 || Math.hypot(p[0] - H.x, p[2] - H.z) < 30 || Math.hypot(p[0] + 52, p[2] - 116) < 12; k.scatter(R.palm(low, 3), palms.filter(near), 'leafcard', far); k.scatter(R.palm(true, 11), palms.filter(p => !near(p)), 'leafcard', far); k.scatter(R.orange(low), oranges.filter(near), 'foliage', far); k.scatter(R.orange(true), oranges.filter(p => !near(p)), 'foliage', far);
  boug.forEach((b, i) => k.scatter(R.bougain(low, 4 + i, i ? PAL.pink : 0xd8409a), b, 'foliage', far)); k.scatter(R.lampPost(low), posts, 'solid', far); k.scatter(R.jar(low), jars, 'solid', far);
  { const P = new Part(low); pot(P, 0, 0, 0, 1.4, 0); pot(P, 0.75, 0, 0.15, 1.1, 3); pot(P, 0.3, 0, 0.6, 0.9, 2); k.scatter(P.one(), pots.map(p => p.slice(0, 5)), 'solid', far); }
// few of each: baked into the merged mesh instead of one draw call per kind
  const bake = (g, items) => { for (const it of items) { const c = g.clone(); if (it[5] !== undefined) { const t = new THREE.Color(it[5]), a = c.attributes.color; for (let i = 0; i < a.count; i++) a.setXYZ(i, a.getX(i) * t.r, a.getY(i) * t.g, a.getZ(i) * t.b); } k.add(c, it[0], it[1], it[2], it[3], 'solid', { s: it[4] }); } };
  bake(R.planter(low), planters); bake(R.crates(low), crates); bake(R.bench(low), benches); bake(R.cart(low), carts); bake(R.guffa(low), guffas);
  { const t = []; for (let i = 0; i < 700 * k.dense; i++) { const x = r(-110, 150), z = r(-35, 275); if (town(x, z) < -3 && k.free(x, z, 1)) for (let j = 0; j < 3; j++) { const X = x + r(-0.7, 0.7), Z = z + r(-0.7, 0.7); t.push([X, k.y(X, Z) - 0.03, Z, r(0, 6), r(0.7, 1.4), shade(0xffffff, -r(0, 0.2))]); } } k.scatter(R.tuft, t, 'leafcard', { cast: false, cell: 200 }); }
  if (!low) bake(R.cat(low), [[332.5, 12.1, 0xf59a35], [470, -11.8, 0x5a5560], [505, 11.8, 0xf2e6d8], [590, 11.8, 0xf59a35]].map(([s, d, c]) => { const p = T.at(s, d); return [p.x, p.y + 1.13, p.z, p.h + 1, 1.2, c]; }));

  // ---- gentle life: teapot vane, pigeons, a kite from a rooftop
  const mesh = (fn, mat) => { const P = new Part(low); fn(P); const m = new THREE.Mesh(P.one(), k.mats[mat]); m.castShadow = true; k.group.add(m); return m; };
  const vane = mesh(M.teapot, 'shiny'); vane.position.set(H.x, hy + 18, H.z);
  const bird = new Part(true); bird.two([[0, 0, 0.35], [0.55, 0.16, -0.05], [0, 0.02, -0.3]], 0xffffff).two([[0, 0, 0.35], [0, 0.02, -0.3], [-0.55, 0.16, -0.05]], 0xe8ecf4); const n = low ? 8 : 16, flock = new THREE.InstancedMesh(bird.one(), k.mats.solid, n), o3 = new THREE.Object3D(), tw = PLACES.towerAt; flock.frustumCulled = false; k.group.add(flock);
  const kite = mesh(P => { P.two([[0, 1.1, 0], [0.8, 0, 0], [0, -1.3, 0], [-0.8, 0, 0]], PAL.coral); P.two([[0, 1.1, 0.02], [0.8, 0, 0.02], [0, 0, 0.02]], PAL.yellow); for (let i = 0; i < 5; i++) P.two([[-0.05, -1.3 - i * 0.6, 0], [0.05, -1.3 - i * 0.6, 0], [0.25 * (i % 2 ? 1 : -1), -1.8 - i * 0.6, 0]], C[i % 4]); }, 'solid');
  const move = (dt, t) => { vane.rotation.y = 0.9 + Math.sin(t * 0.23) * 0.8 + Math.sin(t * 0.9) * 0.08; for (let i = 0; i < n; i++) { const a = t * 0.38 + i * 0.13 + Math.sin(i * 7) * 0.2, R1 = 15 + Math.sin(i * 3.1) * 3; o3.position.set(tw.x + 8 + Math.sin(a) * R1, 24 + Math.sin(t * 0.6 + i) * 1.6 + (i % 4), tw.z + Math.cos(a) * R1); o3.rotation.set(0, a + A / 2, 0.35); o3.scale.set(1, 1 + 4 * Math.sin(t * 11 + i * 2), 1); o3.updateMatrix(); flock.setMatrixAt(i, o3.matrix); } flock.instanceMatrix.needsUpdate = true; kite.position.set(-52 + Math.sin(t * 0.5) * 3, 27 + Math.sin(t * 0.8) * 1.5, 22 + Math.cos(t * 0.37) * 2); kite.rotation.set(-0.3, 0.2 + Math.sin(t * 0.6) * 0.3, Math.sin(t * 1.3) * 0.25); };
  move(0, 0); k.animate(move);
}
