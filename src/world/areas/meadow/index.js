// المروج: the meadow between the old town and the mountains. Windmill hill, crop patches, farm, lake shore, orchard.
import * as THREE from 'three';
import { makeSigns } from '../../core/signs.js';
import { FIELDS } from '../meadow.terrain.js';
import { block, G, rng, shade, at, beam, blob, tris, mix, Bag } from './lib.js';
import * as V from './plants.js';
import * as O from './things.js';
import { barrier, field, ribbon } from './land.js';
const PI = Math.PI, soft = (w, h, d, r, c, b = null) => (O.opt.lite ? block(w, h, d, c, b, 1) : G.round(w, h, d, r, c, b));

export default async function (k) {
  const P = k.PAL, T = k.T, LAKE = k.L.LAKE, hi = k.quality !== 'low', N = n => Math.round(n * k.dense), R = rng(77);
  O.opt.lite = !hi; const bag = new Bag(k), flat = new Bag(k, 'solid', false), gloss = new Bag(k, 'shiny', true, () => 0);
  const sign = await makeSigns(k, [
    { id: 'area', text: 'المروج', bg: P.teal, fg: P.white, stripe: P.yellow }, { id: 'farm', text: 'مزرعة قاقو', bg: P.cream, fg: 0xa9382c, stripe: P.coral },
    { id: 'gate', text: 'أهلاً بالمزرعة', bg: P.woodDark, fg: P.cream }, { id: 'honey', text: 'عسل وفواكه', bg: P.coral, fg: P.white, stripe: P.yellow },
    { id: 'lake', text: 'البحيرة', bg: P.woodDark, fg: P.cream }, { id: 'mill', text: 'الطاحونة', bg: P.woodDark, fg: P.cream }, { id: 'peaks', text: 'الجبال', bg: P.woodDark, fg: P.cream },
  ]);
  const board = (id, w, h, x, y, z, ry) => k.add(sign(id, w, h), x, y, z, ry, 'signs', { cast: false });
  const low = (x, z, r) => Math.min(...[[0, 0], [r, r], [-r, r], [r, -r], [-r, -r]].map(([a, b]) => k.y(x + a, z + b)));
  const S = new Map(); // scattered kinds -> items
  const plant = (kind, x, z, s = 1, tint, y = null, ry = R(0, 6.28)) => { let a = S.get(kind); if (!a) S.set(kind, a = []); a.push([x, y ?? k.y(x, z) - 0.05, z, ry, s, tint]); };
  const keep = []; // [x, z, r] kept clear of trees and flowers
  const clear = (x, z, m = 0) => k.free(x, z, 1.4) && keep.every(c => Math.hypot(x - c[0], z - c[1]) > c[2] + m) && FIELDS.every(f => { const dx = x - f.x, dz = z - f.z, c = Math.cos(f.rot), s = Math.sin(f.rot); return Math.abs(dx * c - dz * s) > f.w / 2 + m || Math.abs(dx * s + dz * c) > f.l / 2 + m; });
  const green = () => [0xffffff, 0xf2ffd8, 0xe3f6d0, 0xfff3c8, 0xd6eec8][Math.floor(R(0, 5))];
  const tree = (kind, x, z, s = 1, tint = kind === 'blossom' ? 0xffffff : green(), solid = true) => { if (!k.free(x, z, 3.2)) return; plant(kind, x, z, [s * R(0.94, 1.06), s * R(0.92, 1.1), s * R(0.94, 1.06)], tint, k.y(x, z) - 0.15); if (solid) k.solid(x, z, 0.8, 0.8, 0, k.y(x, z), 4, 'tree'); keep.push([x, z, 1.2]); };
  const road = (s, d) => T.at(s, d);

  // ---------------------------------------------------------------- windmill hill
  const mill = { x: 174, z: 41, ry: -0.3 }; mill.y = k.y(mill.x, mill.z) - 0.25; keep.push([mill.x, mill.z, 9]);
  bag.put(O.windmill(P), mill.x, mill.y, mill.z, mill.ry); k.solid(mill.x, mill.z, 9, 9, mill.ry, mill.y, 18); k.solid(mill.x, mill.z, 9, 9, mill.ry + PI / 4, mill.y, 18);
  const rot = new THREE.Mesh(O.sails(P), k.mats.solid); rot.castShadow = true; rot.position.set(mill.x + Math.sin(mill.ry) * 5.05, mill.y + 15.2, mill.z + Math.cos(mill.ry) * 5.05); rot.rotation.order = 'YXZ'; rot.rotation.y = mill.ry; k.group.add(rot); k.animate((dt, t) => { rot.rotation.z = -0.35 - t * 0.38; });
  k.spot('lookout', mill.x + 7, mill.z + 5, 0.9);

  // ---------------------------------------------------------------- crops
  const F = Object.fromEntries(FIELDS.map(f => [f.id, f]));
  field(k, flat, F.lavender, { gap: 2, w: 1.35, h: 0.62, color: (r, i) => (i % 2 ? 0x8a63f0 : 0x7a55e6), low: () => 0x5a4a9a, step: 3.3, plant: (x, z) => hi && plant('lavender', x + R(-0.25, 0.25), z, R(0.85, 1.15)), every: hi ? 3 : 9 });
  field(k, flat, F.sunflower, { gap: 1.9, w: 1.1, h: 0.95, color: r => (r % 2 ? 0x4f9f38 : 0x5cad3e), low: () => P.leafDeep, step: 3.5, plant: (x, z) => plant('sunflower', x + R(-0.2, 0.2), z + R(-0.3, 0.3), R(0.86, 1.14), undefined, null, -0.55 + R(-0.28, 0.28)), every: hi ? 2.35 : 6 });
  field(k, flat, F.wheat, { gap: 1.25, w: 1.22, h: 0.9, color: (r, i) => ((r + i) % 3 ? 0xf6c945 : 0xffdb6b), low: () => 0xc58f2e, step: 4, jitter: 0.05 });
  field(k, flat, F.cabbage, { gap: 2, w: 1.5, h: 0.16, color: () => 0x8a5e3c, low: () => 0x7a5234, step: 4 });
  const veg = [P.leafLight, 0x9b59c9, 0x6fc24a, P.leafLight, 0xb06bd6, 0x4fae52]; field(k, flat, F.cabbage, { gap: 2, w: 0, plant: (x, z, r) => { bag.put(blob(hi ? 0.55 : 0.2, 0, r + x, 0.1, veg[r % 6], shade(veg[r % 6], -0.35), [1, 0.7, 1]), x, k.y(x, z) + 0.36, z, x, hi ? 1 : 2.9); }, every: hi ? 2 : 3.4 });
  const tul = ['red', 'yellow', 'pink', 'white', 'violet', 'orange'];
  field(k, flat, F.tulips, { gap: 1.45, w: 1.15, h: 0.4, color: (r, i) => shade([P.coral, P.yellow, P.pink, 0xfff3e0, 0x9a78ff, P.orange][Math.floor(r / 3) % 6], i % 2 ? 0.05 : -0.05), low: () => 0x4a8f38, step: 4, plant: (x, z, r, n) => plant(tul[Math.floor(r / 3) % 6], x + R(-0.15, 0.15), z, R(0.95, 1.2)), every: hi ? 3 : 6 });
  field(k, flat, F.stripes, { gap: 4, w: 3.7, h: 0.55, color: r => [0xffd94a, 0x8fd04a, 0xff9fb8, 0x6fbf45][r % 4], low: r => [0xc9a52e, 0x5fa038, 0xd9708f, 0x4a9438][r % 4], step: 4, jitter: 0.04 });

  // ---------------------------------------------------------------- farm
  const farm = [];
  const put = (g, x, z, ry, sink = 0.05, s = 1, b = bag, y = k.y(x, z)) => b.put(g, x, y - sink, z, ry, s);
  const barn = { x: 291, z: 194, ry: -1.9 }, by = k.y(barn.x, barn.z); keep.push([barn.x, barn.z, 13]); put(O.barn(P), barn.x, barn.z, barn.ry, 0.02);
  const loc = (o, u, v) => [o.x + u * Math.cos(o.ry) + v * Math.sin(o.ry), o.z - u * Math.sin(o.ry) + v * Math.cos(o.ry)];
  for (const s of [-1, 1]) { const [a, b] = loc(barn, s * 5.35, 0); k.solid(a, b, 0.5, 16, barn.ry, by, 6); for (const e of [-1, 1]) { const [c, d] = loc(barn, s * 3.7, e * 7.85); k.solid(c, d, 3.5, 0.6, barn.ry, by, 6); } }
  for (const e of [-1, 1]) { const [a, b] = loc(barn, 0, e * 9.2); k.spot('entrance', a, b, barn.ry + (e < 0 ? PI : 0)); }
  { const [a, b] = loc(barn, 0, 8.32); board('farm', 5, 1.25, a, by + 4.12, b, barn.ry); }
  for (const [u, v, r] of [[-3.9, -5.5, 0], [-3.9, -4.4, 0.1], [-3.8, -5, 0.05, 1], [3.9, 5.2, 0], [3.9, 1.6, 0.2], [-3.9, 2.2, 1.5]]) { const [a, b] = loc(barn, u, v); put(O.hayBlock(P), a, b, barn.ry + r, u === -3.8 ? -0.6 : 0); }
  const home = { x: 263, z: 207, ry: -2.2 }, hy = low(home.x, home.z, 4); keep.push([home.x, home.z, 10]); bag.put(O.house(P), home.x, hy + 0.15, home.z, home.ry); { const [a, b] = loc(home, 0, 1.2); k.solid(a, b, 11.6, 10, home.ry, hy, 7); }
  const silo = [303, 207]; keep.push([...silo, 4]); gloss.put(O.silo(P), silo[0], low(...silo, 2) + 0.1, silo[1], -1.2); k.solid(...silo, 4.6, 4.6, 0, null, 11); k.solid(...silo, 4.6, 4.6, PI / 4, null, 11);
  gloss.put(O.tractor(P), 279, k.y(279, 181), 181, -2.5); k.solid(279, 181, 2.4, 4, -2.5, null, 2.2, 'prop'); put(O.trailer(P), 281.6, 184.4, -2.5); k.solid(281.6, 184.4, 2.3, 3.4, -2.5, null, 1.7, 'prop'); keep.push([280, 183, 4.5]);
  put(O.well(P), 272, 199, 0.6); k.solid(272, 199, 2.3, 2.3, 0, null, 1.1, 'prop'); k.spot('cover', 272, 201.5, PI); keep.push([272, 199, 2.5]);
  const gs = 848, gp = road(gs, 13.6); bag.put(O.gateArch(P), gp.x, gp.y - 0.1, gp.z, gp.h + PI / 2); board('gate', 3.9, 0.92, gp.x + Math.sin(gp.h + PI / 2) * 0.15, gp.y + 4.36, gp.z + Math.cos(gp.h + PI / 2) * 0.15, gp.h + PI / 2);
  for (const e of [-1, 1]) { const q = road(gs + e * 2.3, 13.6); k.solid(q.x, q.z, 1, 1, q.h, q.y, 5); } k.spot('entrance', gp.x, gp.z, gp.h + PI / 2); keep.push([gp.x, gp.z, 4]);
  const lane = (pts, w = 2.6, c = P.path) => { const cv = ribbon(k, flat, pts, w, c); for (let i = 0; i <= 12; i++) { const p = cv.getPointAt(i / 12); keep.push([p.x, p.z, w / 2 + 0.8]); } return cv; };
  const L0 = road(gs, 11.4), L1 = road(gs, 20); lane([[L0.x, L0.z], [L1.x, L1.z], [264, 181], [270, 187.5], [276, 189.3], [282.5, 191.1], [291, 194], [300, 197]], 3.7); lane([[270, 187.5], [267, 195], [259, 201]], 2.2); lane([[299, 196.6], [307, 198.5], [315, 200], [322, 208], [318, 226], [300, 240]], 2.8);

  // ---------------------------------------------------------------- lake shore
  const lv = LAKE.level;
  const J = { x: 258, z: 91.5, ry: PI - 0.12 }; bag.put(O.jetty(P), J.x, lv + 0.62, J.z, J.ry); k.spot('lookout', J.x, J.z + 2, PI); keep.push([J.x, J.z, 3]);
  const jl = (u, v) => loc(J, u, v); { const [a, b] = jl(2.4, 8); bag.put(O.boat(P, P.coral, P.white), a, lv - 0.12, b, J.ry + 0.15); const [c, d] = jl(-2.5, 9.6); bag.put(O.boat(P, P.teal, P.yellow), c, lv - 0.12, d, J.ry + PI - 0.12); bag.put(O.boat(P, P.yellow, P.white), 243.5, k.y(243.5, 91.8) + 0.12, 91.8, 0.5, 1, 0, 0.16); bag.put(O.boat(P, P.blue, P.white), 233, lv - 0.12, 64, 1.1); }
  const gz = { x: 289, z: 90, ry: 0 }, gy = k.y(gz.x, gz.z); bag.put(O.gazebo(P), gz.x, gy, gz.z, 0); keep.push([gz.x, gz.z, 6]); k.spot('entrance', gz.x, gz.z + 4, 0); k.spot('lookout', gz.x - 1, gz.z - 1, -2.2);
  for (let i = 0; i < 8; i++) if (i % 4 !== 3) { const a = (i + 1) / 8 * 6.283, x = gz.x + Math.sin(a) * 3, z = gz.z + Math.cos(a) * 3; k.solid(x, z, 2.5, 0.3, a, gy, 1.1); }
  const e1 = road(807.5, -11.6), e2 = road(902, -11.6), e3 = road(738, -11.6), e4 = road(973.5, -11.6);
  const pathA = lane([[e1.x, e1.z], [241, 107], [251, 99], [J.x, J.z]], 2.2), pathB = lane([[J.x, J.z + 1.5], [268, 97], [280, 97.5], [gz.x, gz.z + 4.5]], 1.9), pathC = lane([[e2.x, e2.z], [294, 118], [291, 106], [gz.x, gz.z + 4.5]], 2.2);
  lane([[e3.x, e3.z], [170, 87], [181, 78], [189, 66], [186, 54], [178, 49.5]], 2.2); lane([[e4.x, e4.z], [308, 72], [300, 78], [gz.x + 4.5, gz.z - 2]], 1.8);
  if (hi) for (const [cv, a, b] of [[pathA, 0.2, 0.95], [pathC, 0.1, 0.92]]) for (let t = a; t < b; t += 1.35 / cv.getLength()) { const p = cv.getPointAt(t); flat.put(G.cyl(0.44, 0.4, 0.14, 6, R(0, 1) < 0.5 ? P.rockLight : P.cream), p.x + R(-0.25, 0.25), k.y(p.x, p.z) + 0.04, p.z + R(-0.25, 0.25), R(0, 6), [R(0.9, 1.3), 1, R(0.8, 1.1)]); }
  const post = (id, s, d, w = 2.4) => { const p = road(s, d), ry = p.h + PI + (d > 0 ? -0.35 : 0.35); bag.put(G.box(0.16, 2.5, 0.16, P.wood, P.woodDark), p.x, p.y - 0.3, p.z, ry); bag.put(at(soft(w + 0.2, 0.74, 0.12, 0.05, P.wood), 0, 0, 0), p.x + Math.sin(ry) * 0.08, p.y + 1.55, p.z + Math.cos(ry) * 0.08, ry); board(id, w, 0.6, p.x + Math.sin(ry) * 0.16, p.y + 1.92, p.z + Math.cos(ry) * 0.16, ry); keep.push([p.x, p.z, 1.6]); };
  post('lake', 803, -13.4); post('mill', 733, -13.4); post('peaks', 998, 13.4);
  { const q = pathC.getPointAt(0.12), t = pathC.getTangentAt(0.12); put(O.roseArch(P), q.x, q.z, Math.atan2(t.x, t.z)); k.spot('entrance', q.x, q.z, Math.atan2(t.x, t.z)); }
  // welcome board
  { const p = road(684, 15.2), ry = p.h + PI - 0.3; for (const s of [-1, 1]) bag.put(G.box(0.3, 4.4, 0.3, P.wood, P.woodDark), p.x + Math.cos(ry) * s * 2.9, p.y - 0.5, p.z - Math.sin(ry) * s * 2.9, ry); bag.put(soft(6.9, 1.95, 0.24, 0.1, P.white), p.x, p.y + 1.95, p.z, ry); board('area', 6.4, 1.6, p.x + Math.sin(ry) * 0.14, p.y + 2.92, p.z + Math.cos(ry) * 0.14, ry); bag.put(at(G.extrude([[-3.8, 0], [3.8, 0], [0, 0.95]], 0.7, P.roof, shade(P.roof, -0.15)), 0, 0, 0), p.x, p.y + 3.9, p.z, ry); k.solid(p.x, p.z, 6.6, 0.5, ry, p.y, 4); keep.push([p.x, p.z, 3.6]); }
  // honey and fruit stand
  { const p = road(797.5, 15.4), ry = p.h + PI / 2; bag.put(O.stall(P), p.x, p.y - 0.15, p.z, ry); board('honey', 3.3, 0.82, p.x + Math.sin(ry) * 1.62, p.y + 3.12, p.z + Math.cos(ry) * 1.62, ry); bag.put(soft(3.5, 0.95, 0.1, 0.04, P.white), p.x + Math.sin(ry) * 1.54, p.y + 2.65, p.z + Math.cos(ry) * 1.54, ry); k.solid(p.x, p.z, 3.6, 2.4, ry, p.y, 3, 'prop'); keep.push([p.x, p.z, 4]); const c = road(801, 15), d = road(794, 15.6); for (const [q, col] of [[c, P.coral], [d, P.orange]]) { put(O.crate(P, col), q.x, q.z, q.h); k.solid(q.x, q.z, 1.2, 1.2, q.h, null, 1.1, 'prop'); } k.spot('cover', c.x, c.z, c.h + PI / 2); }
  // picnic
  for (const [x, z, r] of [[270, 106, 0.4], [277, 110, 1.3]]) { put(O.table(P), x, z, r); k.solid(x, z, 2.2, 1.9, r, null, 0.8, 'prop'); keep.push([x, z, 2]); } put(O.parasol(P, P.teal), 270, 108.2, 0); put(O.blanket(P), 264, 111, 0.5); if (hi) put(O.blanket(P, P.violet), 262, 103.5, 1.1); put(O.parasol(P, P.pink), 280, 108, 0); keep.push([264, 111, 1.8], [262, 103.5, 1.8]);
  // paddock with sheep on the lake side
  const pen = [[296, 125], [310, 112], [316, 97], [309, 88], [299, 97], [298.5, 111]].slice(0); 
  const fence = (pts, close = true) => { const n = pts.length - (close ? 0 : 1); for (let i = 0; i < n; i++) { const [ax, az] = pts[i], [bx, bz] = pts[(i + 1) % pts.length], l = Math.hypot(bx - ax, bz - az), m = Math.max(1, Math.round(l / (hi ? 2.8 : 4))); const rails = hi ? [0.4, 0.75, 1.05] : [0.5, 1]; for (let j = 0; j < m; j++) { const q = t => { const x = ax + (bx - ax) * t, z = az + (bz - az) * t; return [x, k.y(x, z), z]; }, a = q(j / m), b = q((j + 1) / m); bag.raw(at(G.box(0.15, 1.45, 0.15, P.white, 0xe3d6c4), a[0], a[1] - 0.3, a[2]), a[0], a[2]); for (const y of rails) bag.raw(beam([a[0], a[1] + y, a[2]], [b[0], b[1] + y, b[2]], 0.09, P.white), a[0], a[2]); } k.solid((ax + bx) / 2, (az + bz) / 2, 0.3, l, Math.atan2(bx - ax, bz - az), null, 1.1); } };
  fence([[312, 90], [314.5, 100], [309.5, 111], [303, 116.5], [297.5, 108], [299, 96]]); keep.push([306, 103, 8.5]);
  for (const [x, z, r, b] of [[303, 100, 1], [306, 103.5, 2.4], [309, 97, -1], [302, 107.5, 0.3], [305.5, 109.5, 3], [308.5, 106, 4, 1], [310.5, 93, 2]]) put(O.sheep(P, b), x, z, r, 0.03, R(1, 1.18));
  // cows on the pasture east of the last straight
  for (const [x, z, r, g] of [[349, 58, -1.7, 1], [354, 50, -2.6, 0], [346, 44, -0.7, 1], [360, 56, 0.5, 0]]) { put(O.cow(P, g), x, z, r, 0.05, R(1, 1.08)); k.solid(x, z, 1.1, 2.4, r, null, 1.6, 'prop'); keep.push([x, z, 2]); }
  if (hi) for (const [x, z, r] of [[322, 232, 1], [316, 236, 2.2]]) put(O.cow(P, 1), x, z, r); if (hi) for (const [x, z, r] of [[146, 20, 1], [139, 12, 2.5], [150, 8, 4]]) put(O.sheep(P), x, z, r);
  // hives by the tulips
  [P.yellow, P.teal, P.pink, P.blue, P.orange].forEach((c, i) => { const x = 349 + i * 2.3, z = 130 - i * 0.9; put(O.hive(P, c), x, z, -0.9); k.solid(x, z, 1, 0.9, -0.9, null, 1.3, 'prop'); keep.push([x, z, 1.4]); });

  // ---------------------------------------------------------------- hay, crates, low walls: cover for people on foot
  for (const [x, z, r] of [[300, 172, 0.4], [306, 177, 1.6], [313, 169, 2.3], [316, 181, 0.9], [327, 178, 0.2], [230, 206, 1], [172, 172, 0.7]]) { put(O.hayBale(P), x, z, r, 0.08); k.solid(x, z, 1.35, 1.5, r, null, 1.45, 'prop'); keep.push([x, z, 1.6]); } k.spot('cover', 300, 174, 0); k.spot('cover', 313, 171, 0);
  for (const [x, z, r, c] of [[288.6, 182, 0.3, P.coral], [290, 182.4, 0.1], [289.4, 181, 0.7], [297, 203.5, 0.2, P.orange]]) { put(O.crate(P, c), x, z, r); k.solid(x, z, 1.2, 1.2, r, null, 1.1, 'prop'); } k.spot('cover', 288.6, 180, 0);
  [[262, 192, -0.6], [281, 206, 0.3], [284, 98, 1.5], [247, 103, 0.7]].forEach(([x, z, r], i) => { put(O.planter(P, i), x, z, r); k.solid(x, z, 2.3, 1.1, r, null, 1.2, 'prop'); k.spot('cover', x, z + 1.4, 0); keep.push([x, z, 1.8]); });
  const dry = (x0, z0, x1, z1) => { const l = Math.hypot(x1 - x0, z1 - z0), h = Math.atan2(x1 - x0, z1 - z0); for (let j = 0; j < 3; j++) for (let v = j % 2 ? 0.45 : 0; v < l; v += hi ? 0.92 : 1.7) { const x = x0 + (x1 - x0) * v / l, z = z0 + (z1 - z0) * v / l; bag.put(block(0.66 - j * 0.05, 0.42, R(0.84, 0.92) * (hi ? 1 : 1.8), [P.rockLight, P.rock, P.rockWarm, P.rockLight][Math.floor(R(0, 4))], P.rock), x, k.y(x, z) - 0.12 + j * 0.39, z, h + R(-0.05, 0.05)); } k.solid((x0 + x1) / 2, (z0 + z1) / 2, 0.7, l, h, null, 1.15); k.spot('cover', (x0 + x1) / 2 + 1.2, (z0 + z1) / 2, h); };
  dry(188, 72, 193, 63); dry(248, 191, 254, 197); dry(338, 74, 339.5, 82); dry(281, 27, 288, 30); keep.push([190, 67, 5], [251, 194, 4], [339, 78, 4], [285, 28, 4]);
  put(O.scarecrow(P), 158, 73, -0.4, 0, 1.25); put(O.scarecrow(P), 239, 176, -2.3, 0, 1.15);

  // ---------------------------------------------------------------- barrier along both sides
  const B = barrier(k, bag, (c, x, y, z, s) => plant(c, x, z, s, undefined, y)), pinks = [P.pink, P.white, 0xffb3c8], warm = [P.yellow, P.white, P.orange];
  B.white(670, 712, 1); B.hedge(716, 744, 1, pinks); B.bed(745.5, 754, 1, ['red', 'yellow', 'white']); B.white(755.5, 793, 1); B.hedge(800, 828, 1, warm); B.bed(829.5, 838, 1, ['pink', 'violet', 'white']); B.wood(839.5, 845.4, 1); B.wood(850.6, 888, 1); B.hedge(889.5, 912, 1, pinks); B.bed(913.5, 922, 1, ['yellow', 'orange', 'red']); B.white(923.5, 958, 1); B.wood(962, 1001, 1); B.stones(1003, 1050, 1);
  B.hedge(670, 698, -1, warm); B.wood(699.5, 735.5, -1); B.white(740.5, 776, -1); B.bed(777.5, 785, -1, ['violet', 'white', 'pink']); B.hedge(786.5, 805, -1, pinks); B.wood(810, 846, -1); B.bed(847.5, 857, -1, ['red', 'pink', 'yellow']); B.white(858.5, 899.5, -1); B.hedge(904.5, 928, -1, warm); B.wood(929.5, 971, -1); B.white(976, 1003, -1); B.stones(1005, 1050, -1);

  // ---------------------------------------------------------------- trees, placed by hand first
  const near = [ // [s, d, scale, kind]
    [690, -18, 1.05], [722, 17.5, 0.95], [757, -17.5, 0.9], [771, 18, 1.1], [789, -18.5, 0.85, 'blossom'], [812, 18.5, 1.05], [824, -19, 1], [836, 18, 0.95, 'blossom'], [874, 18.5, 0.9], [880, -18, 0.95], [896, 18.5, 1], [917, -18.5, 0.95, 'blossom'], [932, 18, 0.9], [955, -18.5, 1.05], [986, 18.5, 1], [1012, -19, 0.8], [1022, 19, 0.7], [1036, 23, 0.8], [1008, 24, 0.85], [997, 30, 1]];
  near.forEach(([s, d, sc, kd], i) => { const p = road(s, d); tree(kd || (i % 2 ? 'roundA' : 'roundB'), p.x, p.z, sc); });
  for (let i = 0; i < 6; i += hi ? 1 : 2) { const p = road(673 + i * 7, i % 2 ? -23 : -21.5); if (k.mine(p.x, p.z)) tree('poplar', p.x, p.z, R(0.9, 1.1)); }
  for (let i = 0; i < 8; i += hi ? 1 : 2) tree('poplar', 236 + i * 8.4, 219 + 4 * Math.sin(i * 0.8), R(0.95, 1.2)); // wind row behind the farm
  for (let i = 0; i < 5; i++) tree('poplar', 128 + i * 8, 47 - i * 3.5, R(0.85, 1.1));
  for (let i = 0; i < 5; i++) for (let j = 0; j < 8; j++) { const x = 346 + i * 7 + R(-0.6, 0.6), z = 68 + j * 7 + R(-0.6, 0.6); if ((i * 3 + j) % 5 !== 4 && (hi || (i + j * 2) % 4)) tree(j % 5 === 4 ? 'apple' : 'blossom', x, z, R(0.95, 1.2), [0xffffff, 0xfff0f2, 0xffe6ee][(i + j) % 3]); }
  for (const [x, z, s, kd] of [[254, 214, 1, 'midA'], [276, 213, 0.9, 'apple'], [314, 193, 1.1, 'midB'], [252, 188, 0.8, 'blossom'], [308, 186, 0.85, 'midA'], [283, 101.5, 0.9, 'midB'], [274, 100, 0.8, 'blossom'], [300, 84, 0.9, 'blossom'], [234, 104, 0.9, 'midA'], [221, 95, 1, 'midB'], [207, 88, 0.95, 'midA'], [194, 84, 0.9, 'blossom'], [200, 74, 1.1, 'midB'], [194, 45, 1, 'midA'], [158, 32, 1.05, 'midB'], [162, 28, 0.9, 'midA'], [187, 27, 0.9, 'blossom'], [302, 62, 0.95, 'midA'], [298, 52, 0.85, 'midB'], [289, 38, 0.9, 'midA'], [268, 27, 0.8, 'far'], [226, 28, 1, 'midB'], [214, 31, 1.1, 'midA'], [203, 38, 0.95, 'blossom'], [205, 166, 1, 'midA'], [152, 176, 1.1, 'midB'], [148, 170, 0.9, 'midA'], [195, 121, 0.95, 'midB'], [218, 141, 1, 'midA'], [222, 146, 0.85, 'blossom'], [206, 158, 0.9, 'midB']]) if (clear(x, z, -1)) tree(kd, x, z, s);
  // groves and hedgerows further out
  const grove = (cx, cz, rx, rz, n, kinds, s = 1) => { if (!hi) n = Math.ceil(n * 0.7); for (let i = 0, q = 0; i < n && q < n * 12; q++) { const a = R(0, 6.28), d = Math.sqrt(R(0, 1)), x = cx + Math.cos(a) * d * rx, z = cz + Math.sin(a) * d * rz; if (!clear(x, z, 2.2) || !k.free(x, z, 9) || k.y(x, z) < 1.6 || keep.some(c => Math.hypot(x - c[0], z - c[1]) < 3.4)) continue; tree(kinds[i % kinds.length], x, z, s * R(0.8, 1.2)); i++; } };
  grove(262, 252, 44, 11, N(hi ? 12 : 9), ['far', 'farB', 'far'], 1.15); grove(170, 262, 22, 12, N(8), ['farB', 'far']); grove(336, 210, 22, 26, N(7), ['far', 'farB', 'midA']); grove(372, 185, 10, 24, N(6), ['far', 'farB']); grove(180, 218, 14, 14, N(8), ['far', 'farB']);
  grove(150, -20, 26, 14, N(9), ['far', 'farB'], 1.1); grove(205, 4, 22, 14, N(10), ['farB', 'far', 'blossom']); grove(122, 34, 12, 26, N(5), ['far', 'farB']); grove(245, 18, 20, 7, N(6), ['far', 'farB'], 0.9); grove(376, 40, 10, 22, N(6), ['far', 'farB'], 0.9); grove(346, 24, 16, 9, N(7), ['far', 'farB', 'midA'], 0.85); grove(130, 96, 10, 12, N(4), ['midA', 'farB']);
  // bushes: along field edges and around buildings
  const bushAt = (x, z, s = 1, t) => { if (clear(x, z, 0.2)) R(0, 1) < 0.3 ? plant('bushP', x, z, s * R(0.7, 1)) : plant('bush', x, z, s * R(0.8, 1.25), t); };
  for (const f of FIELDS) for (let i = 0; i < N(3); i++) { const c = Math.cos(f.rot), s = Math.sin(f.rot), side = i % 2 ? 1 : -1, u = side * (f.w / 2 + 1.6), v = R(-0.5, 0.5) * f.l; bushAt(f.x + u * c + v * s, f.z - u * s + v * c, 1, green()); }
  for (let i = 0; i < N(18); i++) { const p = road(R(672, 1046), (R(0, 1) < 0.5 ? 1 : -1) * R(15, 21)); bushAt(p.x, p.z, R(0.7, 1), green()); }

  // ---------------------------------------------------------------- boulders toward the mountains
  const boulder = (x, z, r, i) => { if (!k.free(x, z, 1 + r)) return; bag.put(blob(r, hi && r > 1.6 ? 1 : 0, i * 2.1, 0.13, i % 3 ? P.rockLight : P.rockWarm, P.rock, [1.1, 0.78, 0.95], true), x, low(x, z, r * 0.6) + r * 0.22, z, i); if (r > 0.9) { k.solid(x, z, r * 1.7, r * 1.6, i, null, r, 'prop'); keep.push([x, z, r]); } if (r > 1.4) for (let j = 0; j < 3; j++) { const a = i + j * 1.3; bag.put(blob(r * R(0.25, 0.42), 0, j, 0.12, P.rockLight, P.rock, [1, 0.8, 1], true), x + Math.cos(a) * r * 1.2, k.y(x + Math.cos(a) * r * 1.2, z + Math.sin(a) * r * 1.2) + 0.1, z + Math.sin(a) * r * 1.2, a); } };
  [[996, 17, 1.0], [1006, 18, 1.7], [1016, 16.5, 1.2], [1024, 21, 2.3], [1036, 17, 1.4], [1043, 24, 2.8], [1048, 17, 1.7], [1000, -18, 1.1], [1014, -24, 1.7], [1022, -17, 1.3], [1032, -20, 2.1], [1041, -16.5, 1.3], [1046, -23, 2.5], [968, 24, 1.2], [1030, 32, 2.4], [1012, 30, 1.8]].forEach(([s, d, r], i) => { const p = road(s, d); boulder(p.x, p.z, r, i + 1); });
  [[333, 41, 1.5], [341, 29, 2.5], [352, 33, 1.4], [337, 20, 1.9], [360, 24, 2.2]].forEach(([x, z, r], i) => k.mine(x, z) && boulder(x, z, r, i + 30));
  for (let i = 0; i < N(26); i++) { const a = R(0, 6.28), q = R(1.0, 1.12); const x = LAKE.x + Math.cos(a) * LAKE.rx * q, z = LAKE.z + Math.sin(a) * LAKE.rz * q; if (Math.hypot(x - J.x, z - J.z) > 5) flat.put(blob(R(0.25, 0.7), 0, i, 0.12, i % 2 ? P.rockLight : P.rock, P.rockDark, [1.1, 0.7, 1], true), x, k.y(x, z) + 0.05, z, i); }

  // ---------------------------------------------------------------- reeds, lilies, ducks
  for (const [a0, a1, n] of [[3.6, 5.6, 28], [0.05, 0.5, 7], [2.3, 3.2, 16], [1.75, 2.1, 6]]) for (let i = 0; i < N(n); i++) { const a = R(a0, a1), q = R(0.9, 1.02), x = LAKE.x + Math.cos(a) * LAKE.rx * q, z = LAKE.z + Math.sin(a) * LAKE.rz * q; plant('reeds', x, z, R(0.8, 1.25), undefined, Math.max(k.y(x, z), lv - 0.7)); }
  for (const [cx, cz, n] of [[222, 74, 15], [272, 46, 12], [274, 74, 11], [246, 41, 9], [213, 58, 8]]) for (let i = 0; i < N(n); i++) { const x = cx + R(-5, 5), z = cz + R(-3.2, 3.2), r = R(0.35, 0.75), a = R(0, 6), pad = []; for (let j = 0; j < 8; j++) { const b = a + 0.25 + j / 8 * 5.8, c = a + 0.25 + (j + 1) / 8 * 5.8; pad.push([[0, 0, 0], [Math.cos(c) * r, 0.02, Math.sin(c) * r], [Math.cos(b) * r, 0.02, Math.sin(b) * r], P.leafLight, P.leaf]); } flat.put(tris(pad), x, lv + 0.07 + i * 0.002, z); if (i % 3 === 0) for (let j = 0; j < 2; j++) flat.put(blob(0.2 - j * 0.09, 0, i, 0, j ? P.yellow : i % 2 ? P.white : P.pink, null, [1.1, 0.8, 1.1]), x + 0.1, lv + 0.2 + j * 0.12, z); }
  const ducks = new THREE.InstancedMesh(O.duck(P), k.mats.solid, 6), birds = new THREE.InstancedMesh(O.bird(P), k.mats.solid, 7), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1), v = new THREE.Vector3();
  ducks.frustumCulled = birds.frustumCulled = false; ducks.castShadow = true; k.group.add(ducks, birds);
  k.animate((dt, t) => {
    for (let i = 0; i < 6; i++) { const a = 0.9 + t * 0.035 - i * 0.055, s = i ? 0.8 : 1.15; m.compose(v.set(LAKE.x + Math.cos(a) * (26 + (i % 2)), lv + 0.03 + 0.02 * Math.sin(t * 2 + i), LAKE.z + Math.sin(a) * (14 + (i % 2) * 0.7)), q.setFromEuler(e.set(0, Math.atan2(-Math.sin(a) * 26, Math.cos(a) * 14), 0)), one.clone().multiplyScalar(s)); ducks.setMatrixAt(i, m); }
    for (let i = 0; i < 7; i++) { const a = -t * 0.16 + i * 0.17 + (i % 2) * 0.1; m.compose(v.set(235 + Math.cos(a) * (48 + i * 2), 34 + i * 0.9 + Math.sin(t * 0.5 + i), 70 + Math.sin(a) * (40 + i * 2)), q.setFromEuler(e.set(0, Math.atan2(Math.sin(a), -Math.cos(a) * 0.9), 0.3)), v.clone().set(1.3, 1.3 + 3 * Math.sin(t * 6 + i * 1.7), 1.3)); birds.setMatrixAt(i, m); }
    ducks.instanceMatrix.needsUpdate = birds.instanceMatrix.needsUpdate = true;
  });

  // ---------------------------------------------------------------- flowers and grass
  const patch = (kind, cx, cz, rx, rz, n, s = 1.1) => { n = N(n * (hi ? 0.66 : 0.38)); for (let i = 0; i < n; i++) { const a = R(0, 6.28), d = Math.pow(R(0, 1), 0.62), x = cx + Math.cos(a) * d * rx, z = cz + Math.sin(a) * d * rz; if (clear(x, z, 0.2) && k.y(x, z) > lv + 0.15) plant(R(0, 1) < 0.08 ? 'white' : kind, x, z, s * R(0.85, 1.25)); } };
  patch('pink', 251, 117, 9, 8, 95); patch('yellow', 266, 121, 9, 7, 85); patch('violet', 282, 121, 8, 7, 80); patch('white', 243, 113, 5, 5, 30); patch('pink', 292, 104, 5, 8, 35); patch('yellow', 306, 80, 6, 7, 45); patch('violet', 311, 66, 5, 9, 50); patch('pink', 306, 52, 5, 8, 40); patch('yellow', 298, 40, 7, 6, 40);
  patch('violet', 180, 84, 10, 5, 55); patch('pink', 206, 84, 11, 5, 60); patch('red', 186, 60, 7, 10, 60); patch('yellow', 176, 27, 12, 6, 40); patch('red', 160, 118, 8, 8, 55); patch('white', 208, 126, 8, 7, 40); patch('yellow', 231, 152, 9, 8, 65); patch('red', 245, 164, 7, 5, 45); patch('pink', 292, 166, 8, 6, 50); patch('yellow', 322, 160, 5, 9, 50); patch('violet', 336, 128, 6, 10, 60); patch('red', 341, 106, 3.5, 12, 45); patch('white', 340, 60, 4, 9, 30); patch('orange', 338, 34, 9, 12, 70); patch('pink', 143, 122, 4, 9, 0);
  for (let s = 671; s < 1002; s += hi ? 2.2 : 4.6) for (const g of [-1, 1]) { const p = road(s, g * R(13, 14.6)), c = tul[Math.floor((s + (g > 0 ? 9 : 0)) / 17) % 6]; if (clear(p.x, p.z)) plant(R(0, 1) < 0.72 ? c : 'tuft', p.x, p.z, R(0.8, 1.15)); }
  for (let i = 0; i < N(hi ? 440 : 230); i++) { const p = road(R(671, 1048), (R(0, 1) < 0.5 ? 1 : -1) * (12.6 + Math.pow(R(0, 1), 1.7) * 24)); if (clear(p.x, p.z)) plant('tuft', p.x, p.z, R(0.8, 1.7)); }
  for (let i = 0; i < N(150); i++) { const a = R(0, 6.28), d = R(1.06, 1.4), x = LAKE.x + Math.cos(a) * LAKE.rx * d, z = LAKE.z + Math.sin(a) * LAKE.rz * d; if (clear(x, z)) plant('tuft', x, z, R(0.9, 1.8)); }

  // ---------------------------------------------------------------- spawns
  for (const [x, z, r] of [[270, 183, 0.6], [310, 172, -1.6], [268, 104, 2], [186, 73, 2.6], [355, 62, -1.5], [285, 38, -0.7], [206, 205, 2.4], [160, 20, 1], [226, 205, 2]]) k.spot('spawn', x, z, r);

  // ---------------------------------------------------------------- hand everything over
  const kinds = {
    roundA: [V.roundTree(P, hi, 1)], roundB: [V.roundTree(P, hi, 5, 0x7cc744, 0x2f8a44)], midA: [V.midTree(P, hi, 3)], midB: [V.midTree(P, hi, 6, 0x7cc744, 0x2f8a44)], far: [V.farTree(P)], farB: [V.farTree(P, 0x7fc548, P.leafDeep, 9)], poplar: [V.poplar(P, hi)], blossom: [V.blossomTree(P, hi)], apple: [V.appleTree(P, hi)],
    bush: [V.bush(P)], bushP: [V.bush(P, 0xff9dbd, 0x4f9a45)], reeds: [V.reeds(P), false], sunflower: [V.sunflower(P, hi), false], lavender: [V.lavender(P), false], tuft: [V.tuft(P), false],
    red: [V.flowers(P.kerbA, P.coral, P, 1), false], yellow: [V.flowers(P.yellow, 0xffe066, P, 2), false], pink: [V.flowers(P.pink, 0xffb3cf, P, 3), false], violet: [V.flowers(0x9a78ff, 0xc3a8ff, P, 4), false], white: [V.flowers(P.white, 0xfff0b8, P, 5), false], orange: [V.flowers(P.orange, P.yellow, P, 6), false],
  };
  for (const [id, items] of S) k.scatter(kinds[id][0], items, 'foliage', { cast: kinds[id][1] !== false, cell: kinds[id][1] === false ? 1000 : 200 });
  bag.flush(); flat.flush(); gloss.flush();
}
