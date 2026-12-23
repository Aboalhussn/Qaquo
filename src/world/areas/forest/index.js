// الغابة: a green corridor that opens at the river. Layout and planting; the pieces live in the other files.
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { leafMaterial } from './leafmat.js';
import { makeSigns } from '../../core/signs.js';
import { G, join, rng, shade, V, Bag, LOD, post, log, beam, lantern, region, THREE } from './build.js';
import * as P from './plants.js';
import { roadBridge, footBridge, BRIDGE } from './bridge.js';
import { giantTree, ropeBridge, platformTree, camp, crate, canoe, tower, cabin, pathGate, roadGate, logPile } from './places.js';
import { GLADES, PATHS, pathDist } from '../forest.terrain.js';

export default async function (k) {
  const { T, L, PAL } = k, low = k.quality === 'low', bag = new Bag(k), S0 = 1538, S1 = 2020, near = (x, z) => { const q = T.nearest(x, z); return { s: q.s, d: q.d, rd: Math.hypot(x - T.x[q.i], z - T.z[q.i]) }; };
  const sign = await makeSigns(k, [
    { id: 'forest', text: 'غابة قاقو', bg: 0x2c7a3f, fg: 0xfffdf6, stripe: 0xffc531 }, { id: 'tree', text: 'الشجرة الكبيرة', bg: 0xf7e6c4, fg: 0x6f452c }, { id: 'camp', text: 'المخيم', bg: 0xf7e6c4, fg: 0x6f452c },
    { id: 'cabin', text: 'كوخ الغابة', bg: 0xf7e6c4, fg: 0x6f452c }, { id: 'tower', text: 'برج المراقبة', bg: 0xf7e6c4, fg: 0x6f452c }, { id: 'river', text: 'النهر', bg: 0x2f7fae, fg: 0xfffdf6 }, { id: 'deer', text: 'انتبه! غزلان', bg: 0xffc531, fg: 0x2a3160 }]);
  const signs = [], add0 = k.add.bind(k); k.add = (g, x, y, z, ry, mat, o) => { if (mat !== 'signs') return add0(g, x, y, z, ry, mat, o); signs.push(g.rotateY(ry || 0).translate(x, y, z)); return k; };
  LOD.low = low; k.mats.leaf = leafMaterial(low);
  const W = (s, d) => { const p = T.at(s, d); return [p.x, p.z]; };

  // ---- landmarks
  const [gx, gz] = GLADES.giant, CROSS = 1684, wl = T.at(CROSS, -16), wr = T.at(CROSS, 16), deckY = T.at(CROSS).y + 9.4;
  giantTree.walk = Math.atan2(wl.z - gz, wl.x - gx); const giant = giantTree(k, bag, gx, gz, low);
  const ga = giant.p(giantTree.walk, giant.R1 - 0.1, giant.DY), toG = V(gx - wl.x, 0, gz - wl.z).normalize();
  const c1 = platformTree(k, bag, wl.x, wl.z, deckY, 21), c2 = platformTree(k, bag, wr.x, wr.z, deckY, 22); k.scatter(c1, [[wl.x, deckY, wl.z]], 'leaf', { cell: Infinity }); k.scatter(c2, [[wr.x, deckY, wr.z]], 'leaf', { cell: Infinity });
  ropeBridge(bag, V(wl.x + toG.x * 1.8, deckY, wl.z + toG.z * 1.8), ga, 0.5, low);
  { const u = V(wr.x - wl.x, 0, wr.z - wl.z).normalize(), a = V(wl.x + u.x * 1.8, deckY, wl.z + u.z * 1.8), b = V(wr.x - u.x * 1.8, deckY, wr.z - u.z * 1.8); ropeBridge(bag, a, b, 0.9, low, 0.8); for (let i = 1; i < 6; i++) { const t = i / 6, q = a.clone().lerp(b, t); q.y += -4 * 0.9 * t * (1 - t) - 0.1; lantern(bag, q.x, q.y, q.z, 1.5, i); } }
  roadBridge(k, bag); footBridge(k, bag, -38, -164.5, -135);
  camp(k, bag, GLADES.camp[0], GLADES.camp[1], low);
  const CR = 2.55; cabin(k, bag, sign, GLADES.cabin[0] + 1, GLADES.cabin[1] + 2, Math.PI + 0.42, low);
  tower(k, bag, GLADES.tower[0], GLADES.tower[1], 0.55, low); void CR;
  roadGate(k, bag, sign, 1553);
  const gate = (id, s, d) => { const p = T.at(s, d); pathGate(k, bag, sign, id, p.x, p.z, p.h + (d > 0 ? Math.PI / 2 : -Math.PI / 2) + Math.PI); };
  gate('tree', 1668, -14.6); gate('camp', 1858, 14.6); gate('tower', 1935, 14.6); gate('cabin', 1975, -14.6);
  const gaps = [[1668, -1], [1858, 1], [1935, 1], [1975, -1], [1722, 1], [1600, -1], [1893, -1]];

  // ---- roadside edge: timber rails on stone posts, mossy boulders, openings for walkers
  const r = rng(2), big = [], small = [], RAIL = 0xb97b48;
  for (const g of [1, -1]) { const n = Math.round((S1 - S0) / (low ? 8 : 6.6)), st = (S1 - S0) / n; let rocks = 0;
    for (let i = 0; i <= n; i++) { const s = S0 + i * st, a = T.at(s, g * 11.75), b = T.at(s + st, g * 11.75), y = a.y - 0.42, m = s + st / 2;
      if (m > BRIDGE[0] - 1 && m < BRIDGE[1] + 1) continue; const open = gaps.some(([q, e]) => e === g && Math.abs(q - m) < 3.6), prev = gaps.some(([q, e]) => e === g && Math.abs(q - m + st) < 3.6);
      if (!open || !prev) { bag.add(post(1.48, 0.44, 0.34), a.x, y, a.z, r(0, 3)); }
      if (open || i === n) continue;
      if (rocks <= 0 && r() < 0.16) { rocks = 4; for (let j = 0; j < 3; j++) { const p = T.at(s + 1.1 + j * 1.9, g * r(12.75, 12.95)); big.push([p.x, p.y - 0.15, p.z, r(0, 6), [r(0.95, 1.1), r(1, 1.5), r(0.95, 1.1)]]); } }
      else { rocks--; for (const h of low ? [0.9] : [0.5, 0.98]) bag.add(log(V(a.x, a.y + h - 0.12 + r(-0.04, 0.04), a.z), V(b.x, b.y + h - 0.12 + r(-0.04, 0.04), b.z), 0.12, 0.1, 4, shade(RAIL, r(-0.16, 0.12)))); }
      for (const e of [-0.25, 0.25]) { const c = T.at(m + e * st, g * 11.95); k.solid(c.x, c.z, 0.5, st / 2, c.h, c.y - 0.4, 1.4, 'prop'); } } }

  // ---- where plants may stand
  const glade = (x, z, f = 0.95) => { for (const q in GLADES) { const [a, b, rr] = GLADES[q]; if (Math.hypot(x - a, z - b) < rr * f) return true; } return false; };
  const placed = [], clear = [[...W(1808, -26), 8], [...W(1784, 38), 10], [-38, -164, 7], [-38, -135, 7], [-203, -103, 5], [-36, -158, 7]]; for (const [s, d] of [[1668, -16], [1858, 16], [1935, 16], [1975, -16]]) clear.push([...W(s, d), 5]);
  for (const q of [wl, wr]) placed.push([q.x, q.z, 3.5]);
  const room = (x, z, rad) => !placed.some(q => Math.hypot(q[0] - x, q[1] - z) < rad + q[2]) && !clear.some(q => Math.hypot(q[0] - x, q[1] - z) < q[2]);
  const A = {}; const put = (kind, x, z, sc, ry, tint, dy = -0.15) => { (A[kind] ||= []).push([x, k.y(x, z) + dy, z, ry, sc, tint]); };
  const trunkBox = (x, z, s = 0.8) => k.solid(x, z, s, s, 0, null, 9, 'tree');
  const tint = () => { const v = r(0.86, 1.08), w = r(-0.05, 0.05); return new THREE.Color(Math.min(1, v + w), Math.min(1, v), Math.min(1, v - w)).getHex(); };
  // which trees grow here: birches by the camp and the glade, pines near the mountain and on ridges, autumn in pockets
  const mixAt = (x, z) => { const a = L.noise(x / 24 + 5, z / 24), b = L.noise(x / 28 - 9, z / 28 + 3), pineW = 0.18 + 0.75 * L.smooth(20, 95, x) + 0.35 * L.smooth(-240, -262, z); const u = r(); if (a > 0.42) return u < 0.55 ? 'maple' : u < 0.8 ? 'maple2' : 'oak'; if (b > 0.34 && u < 0.6) return 'birch'; if (u < pineW) return 'pine'; const v = r(); return v < 0.52 ? 'oak' : v < 0.91 ? 'oakTall' : v < 0.96 ? 'maple' : 'birch'; };
  const reach = { oak: 5, oakTall: 3.9, maple: 3.2, maple2: 3.2, birch: 2.3, pine: 3.6, old: 7.6, willow: 4.6 }, foot = { oak: 3, oakTall: 2.5, maple: 2.2, maple2: 2.2, birch: 1.5, pine: 2.2, old: 5, willow: 3.4 };

  // 1. arching trees that make the corridor
  for (const [s, d] of [[1586, 14], [1596, -13.8], [1606, 14], [1619, -13.8], [1629, 14], [1641, -13.8], [1651, 14], [1698, -13.8], [1712, -13.8], [1734, 14], [1839, 14], [1846, -13.8], [1872, 14], [1882, -13.8], [1892, 14], [1906, -13.8], [1922, -13.8], [1948, 14], [1954, -13.8], [1966, 14]].filter((_, i) => !low || i % 2 === 0)) { const p = T.at(s, d); if (!room(p.x, p.z, 2.5)) continue; placed.push([p.x, p.z, 2.6]); put(s === 1651 || s === 1882 || s === 1948 || s === 1702 ? 'archA' : 'arch', p.x, p.z, r(1.02, 1.2), p.h + (d > 0 ? 0 : Math.PI) + r(-0.25, 0.25), tint(), -0.1); trunkBox(p.x, p.z, 1); }
  // 2. old giants in chosen places
  for (const [x, z, s] of [[...W(1630, 22), 1.05], [...W(1577, -19), 1], [...W(1735, 20), 1.12], [...W(1840, -20), 1.05], [...W(1900, -21), 1], [...W(1925, 25), 1.1], [2, -172, 0.95], [-50, -190, 1], [-216, -72, 0.95], [-150, -118, 1], [-18, -118, 1.1]]) if (k.free(x, z, 1) && room(x, z, 3) && (!low || r() < 0.4)) { placed.push([x, z, 5]); put('old', x, z, s, r(0, 6), tint()); trunkBox(x, z, 1.8); }
  // 3. willows leaning over the river
  for (const [x, z] of [[-60, -163.5], [-52, -134], [-112, -130], [-118, -161], [-8, -167], [14, -124], [-150, -176]]) if (k.mine(x, z) && near(x, z).rd > 17 && room(x, z, 2)) { placed.push([x, z, 3.4]); put('willow', x, z, r(0.95, 1.2), r(0, 6), tint()); trunkBox(x, z, 1); }
  // 4. front row along the road, then everything behind it
  const rowKind = s => (s < 1590 ? 'pine' : null);
  const tryTree = (x, z, isNear, force = null) => { if (!k.free(x, z, 1) || glade(x, z) || pathDist(x, z) < 3) return false; const rv = L.riverDist(x, z).d; if (rv < 13.5 || k.y(x, z) < 1.4) return false; let kind = force || mixAt(x, z); const q = near(x, z); let sc = isNear ? r(0.85, 1.18) : r(1.15, 1.6); if (q.rd - reach[kind] * sc < 9.3) kind = isNear && q.rd > 13.2 ? 'birch' : null; if (!kind) return false; if (!room(x, z, foot[kind] * sc)) return false; placed.push([x, z, foot[kind] * sc]); const lod = isNear && !(low && q.rd > 14.6); if (!lod) sc *= 1; const f = lod ? kind : q.rd > (low ? 38 : 64) ? (kind === 'pine' ? 'deepPine' : kind[0] === 'm' ? 'deepAutumn' : 'deepRound') : { oak: 'farRound', oakTall: 'farTall', maple: 'farAutumn', maple2: 'farAutumn', birch: 'farLight', pine: 'farPine' }[kind]; put(f, x, z, [sc, sc * r(0.9, 1.15), sc], r(0, 6.28), tint()); trunkBox(x, z); return true; };
  for (const [x, z] of [[-58, -117], [-49, -125], [-63, -106], [-104, -112], [-110, -168]]) tryTree(x, z, !low, 'oakTall');
  for (const g of [1, -1]) for (let s = S0 + 6; s < S1 - 4; s += 7.2) { const fade = s > 1996 ? r() < 0.5 : true; if (!fade || (s > 1764 && s < 1826)) continue; const p = T.at(s + r(-1.5, 1.5), g * r(14.4, 19)); tryTree(p.x, p.z, true, rowKind(s)); }
  const wood = (n, R0, R1, isNear) => { let c = 0; for (let i = 0; i < 14000 && c < n; i++) { const x = r(-300, 140), z = r(-292, -22); if (!k.mine(x, z)) continue; const q = near(x, z); if (q.rd < R0 || q.rd > R1) continue; const w = L.areaWeights(x, z).forest; if (r() > L.smooth(0.45, 0.9, w) + 0.12) continue; if (tryTree(x, z, isNear)) c++; } };
  wood(low ? 0 : 15, 19, 32, true); wood(low ? 19 : 92, low ? 19 : 27, low ? 38 : 64, false); wood(low ? 50 : 146, low ? 38 : 64, 150, false);

  // ---- geometry: detailed near the road, simple in the depth. Three regions so what is behind you costs nothing.
  const S = (name, geo, mat = 'leaf', o = {}) => { const a = A[name]; if (!a) return; const parts = o.one ? [a] : [0, 1, 2].map(q => a.filter(t => region(t[0]) === q)); for (const p of parts) if (p.length) k.scatter(geo, p, mat, { cell: Infinity, ...o }); };
  S('arch', P.arch(1, P.LP.oak2), 'leaf', { one: true }); S('archA', P.arch(2, P.LP.autumn), 'leaf', { one: true }); S('old', P.oldTree(3), 'leaf', { one: true }); { const [strands, dome] = P.willow(4); S('willow', dome, 'leaf', { one: true }); S('willow', strands, 'leafcard', { one: true, cast: false }); }
  S('oak', P.oak(5)); S('oakTall', P.oakTall(6)); S('maple', P.maple(7, P.LP.autumn), 'leaf', { one: true }); S('maple2', P.maple(8, P.LP.red), 'leaf', { one: true }); S('birch', P.birch(9), 'leaf', { one: true }); S('pine', P.pine(10), 'leaf', { one: true });
  S('farRound', P.farRound(12, P.LP.oak)); S('farTall', P.farTall(13, P.LP.oak2)); S('farPine', P.farPine(14), 'leaf', { one: true }); S('deepRound', P.deepRound(17, P.LP.oak)); S('deepAutumn', P.deepRound(18, P.LP.autumn), 'leaf', { one: true }); S('deepPine', P.deepPine(19), 'leaf', { one: true }); S('farLight', P.farTall(15, P.LP.birch), 'leaf', { one: true }); S('farAutumn', P.farRound(16, P.LP.autumn), 'leaf', { one: true });

  // ---- river: boulders on the banks, rapids, stepping stones, reeds, logs
  const RP = L.RIVER.pts, cv = new THREE.CatmullRomCurve3(RP.map(p => new THREE.Vector3(p[0], 0, p[1])), false, 'centripetal'), foam = [];
  const river = (u, d) => { const p = cv.getPointAt(u), t = cv.getTangentAt(u), x = p.x - t.z * d, z = p.z + t.x * d, q = L.riverDist(p.x, p.z); return { x, z, y: L.riverLevel(q.t) - 0.05, h: Math.atan2(t.x, t.z) }; };
  const wet = (u, d, s, up = 0) => { const p = river(u, d); if (!k.mine(p.x, p.z)) return; (s[1] > 0.7 || s > 0.7 ? big : small).push([p.x, p.y + up, p.z, r(0, 6), s]); if (Math.abs(d) < 8.5 && !low) foam.push([p.x, p.y, p.z, p.h, Array.isArray(s) ? s[0] : s]); };
  const nb = Math.round(38 * Math.max(0.35, k.dense)); for (let i = 0; i < nb; i++) { const u = r(0.02, 0.86), g = r() < 0.5 ? 1 : -1, p = river(u, g * r(8.3, 11.5)); if (!k.mine(p.x, p.z) || near(p.x, p.z).rd < 14 || Math.abs(p.x + 38) < 3) continue; const s = r(0.35, 1.5) * r(0.6, 1); (s > (low ? 1.1 : 0.85) ? big : small).push([p.x, Math.max(k.y(p.x, p.z), p.y - 0.3) + s * 0.1, p.z, r(0, 6), [s * r(0.9, 1.3), s * r(0.8, 1.1), s]]); if (s > 0.9) k.solid(p.x, p.z, s * 1.6, s * 1.6, 0, null, s, 'prop'); }
  for (const u of [0.1, 0.155, 0.21, 0.265, 0.33]) for (let d = -7; d <= 7; d += low ? 3 : r(1.7, 2.8)) { const s = r(0.55, 1.15); wet(u + r(-0.006, 0.006), d, [s, s * r(0.8, 1.2), s], 0.05); } // rapids
  for (let i = 0; i < 9; i++) wet(0.6 + Math.sin(i * 1.3) * 0.003, -7.4 + i * 1.85, [0.78, 0.3, 0.7], 0.02); // stepping stones below the camp
  { const p = river(0.435, 11.5), q = river(0.452, 2.5); bag.add(log(V(p.x, k.y(p.x, p.z) + 0.3, p.z), V(q.x, q.y - 0.15, q.z), 0.5, 0.34, 8, 0x86583c, 0xe6bd85)); canoe(bag, river(0.63, -9.6).x, river(0.63, 9.6).y + 0.35, river(0.63, -9.6).z, river(0.63, 0).h + 0.3, PAL.coral);  }
  const fg = []; for (const [x, y, z, h, s] of foam) { const m = 8, sh = Array.from({ length: m }, (_, i) => { const a = (i / m) * 6.283, k2 = r(0.85, 1.25); return new THREE.Vector2(Math.cos(a) * s * 1.16 * k2, Math.sin(a) * s * 1.12 * k2 * (Math.sin(a) > 0 ? 1 : 1.5)); }); fg.push([sh, x, y, z, h]); }
  if (fg.length) for (const [sh, x, y, z, h] of fg) { const g = new THREE.ShapeGeometry(new THREE.Shape(sh)).rotateX(-Math.PI / 2); const n = g.attributes.position.count, c = new Float32Array(n * 3).fill(0.8).map((v, i) => [0.62, 0.86, 0.9][i % 3]); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); bag.add(g, x, y + 0.05 + r(0, 0.03), z, h, { cast: false }); }
  for (let i = 0; i < 70 * k.dense; i++) { const u = r(0.03, 0.5), g = i % 2 ? 1 : -1, p = river(u, g * r(8.2, 13.5)); if (!k.mine(p.x, p.z) || near(p.x, p.z).rd < 14 || Math.abs(p.x + 38) < 3) continue; if (i % 3) small.push([p.x, k.y(p.x, p.z) + 0.08, p.z, r(0, 6), [r(0.35, 0.95), r(0.4, 0.8), r(0.35, 0.8)]]); else (A[i % 2 ? 'fern' : 'tuft'] ||= []).push([p.x, k.y(p.x, p.z), p.z, r(0, 6), r(1.1, 1.8), tint()]); }
  const nr = Math.round(90 * k.dense); for (let i = 0; i < nr; i++) { const u = 0.1 + 0.76 * ((Math.floor(i / 5) + 0.5) / (nr / 5)) + r(-0.007, 0.007), g = Math.floor(i / 5) % 2 ? 1 : -1, p = river(Math.min(0.88, u), g * r(7.4, 9.4)); if (!k.mine(p.x, p.z) || Math.abs(p.x + 38) < 3 || near(p.x, p.z).rd < 13) continue; (A.reeds ||= []).push([p.x, Math.max(k.y(p.x, p.z), p.y - 0.4), p.z, r(0, 6), r(0.8, 1.25), tint()]); }

  // ---- undergrowth
  const ug = (kind, x, z, s) => (A[kind] ||= []).push([x, k.y(x, z) - 0.04, z, r(0, 6.28), s, tint()]);
  const kinds = ['tuft', 'tuft', 'fern', 'flowerA', 'tuft', 'fern', 'flowerB', 'bush', 'fern', 'tuft'];
  const patch = (x, z, wide) => { const m = Math.floor((L.noise(x / 9, z / 9) + 1) * 5) % 10; let kind = kinds[(m + (r() < 0.35 ? 3 : 0)) % 10]; if ((kind[0] === 'f' && kind !== 'fern' || kind === 'bush') && r() < (low ? 0.6 : 0.36)) kind = 'tuft'; if (!k.mine(x, z) || near(x, z).rd < 12.7 + (kind === 'bush' ? 0.8 : 0) || L.riverDist(x, z).d < 10.5 || pathDist(x, z) < 1.3 || k.y(x, z) < 1) return; ug(kind, x, z, kind === 'bush' ? r(0.75, 1.35) : kind === 'tuft' ? r(0.8, 1.5) : r(0.8, 1.3)); void wide; };
  for (const g of [1, -1]) for (let s = S0; s < S1; s += 1.25 / k.dense) { if (s > BRIDGE[0] + 4 && s < BRIDGE[1] - 4) continue; const p = T.at(s, g * (12.8 + 9 * Math.pow(r(), 1.7))); patch(p.x, p.z); }
  const deep = Math.round(230 * k.dense); for (let i = 0, c = 0; i < 4000 && c < deep; i++) { const t = placed[Math.floor(r(0, placed.length))], a = r(0, 6.28), d = r(1.2, 4.5), x = t[0] + Math.cos(a) * d, z = t[1] + Math.sin(a) * d; if (near(x, z).rd > 60) continue; patch(x, z); c++; }
  for (const [x, z] of [[-190.5, -90], [-199.5, -91], [-191, -83.8], [-201, -84.6], [-133, -108], [-121, -105], [-14, -200], [-24, -196]]) { ug('flowerA', x, z, 1.3); ug('flowerB', x + 0.9, z + 0.5, 1.2); }
  for (const q in GLADES) { const [a, b, R] = GLADES[q]; for (let i = 0; i < 26 * k.dense; i++) { const t = r(0, 6.28), d = R * r(0.7, 1.1); patch(a + Math.cos(t) * d, b + Math.sin(t) * d); } }
  for (let i = 0; i < (low ? 1 : 10); i++) { const t = placed[Math.floor(r(0, Math.min(placed.length, 170)))], a = r(0, 6.28), x = t[0] + Math.cos(a) * 1.5, z = t[1] + Math.sin(a) * 1.5; if (k.free(x, z, 1.4) && pathDist(x, z) > 1.5) (r() < 0.6 ? (A.mushA ||= []) : (A.mushB ||= [])).push([x, k.y(x, z), z, r(0, 6), r(0.9, 1.7)]); }
  S('tuft', P.tuft(1), 'leafcard', { cast: false, one: true }); S('fern', P.fern(2), 'leafcard', { cast: false, one: true }); S('flowerA', P.flowers(3, 0xffd24a), 'leafcard', { cast: false, one: true }); S('flowerB', P.flowers(4, 0xff8fc0), 'leafcard', { cast: false, one: true }); S('bush', P.bush(5, P.LP.oak2), 'leaf', { one: true }); S('reeds', P.reeds(6), 'leafcard', { cast: false, one: true });
  S('mushA', P.mushrooms(7, 0xff6b57), 'solid', { one: true }); S('mushB', P.mushrooms(8, 0xf5a742), 'solid', { one: true });

  // rocks, stumps, fallen logs, log piles
  for (let i = 0, c = 0; i < 900 && c < 20 * k.dense; i++) { const x = r(-280, 110), z = r(-280, -40), q = near(x, z); if (q.rd > 45 || !k.free(x, z, 2.4) || glade(x, z, 0.8) || pathDist(x, z) < 2.4 || L.riverDist(x, z).d < 12 || !room(x, z, 0.3)) continue; c++; const s = r(0.5, 1.9); placed.push([x, z, s]); (s > 0.7 ? big : small).push([x, k.y(x, z) + s * 0.15, z, r(0, 6), [s * r(0.9, 1.3), s * r(0.7, 1.1), s]]); if (s > 0.9) k.solid(x, z, s * 1.7, s * 1.7, 0, null, s, 'prop'); if (r() < 0.7) small.push([x + s * 1.3, k.y(x + s * 1.3, z) + 0.05, z + r(-1, 1), r(0, 6), r(0.25, 0.55)]); }
  // chosen cover rocks around the glades
  for (const [x, z] of [[-33, -196], [-10, -172], [-137, -104], [-117, -124], [-184, -86], [-212, -86]]) { big.push([x, k.y(x, z) + 0.35, z, r(0, 6), [1.3, 1.25, 1.1]]); k.solid(x, z, 2.2, 1.9, 0, null, 1.25, 'prop'); k.spot('cover', x, z); }
  A.big = big; A.small = small; S('big', P.rock(3, low ? 0 : 1), 'solid', { one: true }); S('small', P.rock(4, 0), 'solid', { one: true });
  A.stump = []; for (const [x, z] of [W(1722, 15.5), W(1610, -17), W(1893, -15), [-188, -66], [-203, -66], [-12, -194], [-140, -122]]) { A.stump.push([x, k.y(x, z), z, r(0, 6), r(0.9, 1.3)]); k.solid(x, z, 1.1, 1.1, 0, null, 0.9, 'prop'); } S('stump', P.stump(5), 'solid', { one: true });
  const fallen = (x, z, a, len, R) => { const dx = Math.cos(a) * len / 2, dz = Math.sin(a) * len / 2, p = V(x - dx, k.y(x - dx, z - dz) + R * 0.7, z - dz), q = V(x + dx, k.y(x + dx, z + dz) + R * 0.6, z + dz); bag.add(log(p, q, R, R * 0.78, 9, 0x80563c, 0xe0b47c)); bag.add(log(p.clone().lerp(q, 0.25).add(V(0, R * 0.12, 0)), p.clone().lerp(q, 0.72).add(V(0, R * 0.12, 0)), R * 0.98, R * 0.86, 8, 0x74a344)); const m = p.clone().lerp(q, 0.6); bag.add(log(m, m.clone().add(V(-dz * 0.25, R * 2.4, dx * 0.25)), R * 0.3, R * 0.16, 5, 0x80563c, 0xe0b47c)); k.solid(x, z, len, R * 2, -a, null, R * 1.6, 'prop'); k.spot('cover', x, z, -a); };
  fallen(...W(1609, 17), 0.6, 7, 0.62); fallen(-4, -184, 1.1, 6.5, 0.7); fallen(...W(1868, -18), 2.6, 6, 0.55); fallen(-27, -122, 0.3, 7, 0.65); fallen(...W(1992, 17), 1.2, 5, 0.5);
  const pile = (x, z, a, rows) => { logPile(bag, x, k.y(x, z) - 0.05, z, a, rows); k.solid(x, z, 3.4, rows * 0.6 + 0.6, a, null, rows * 0.42 + 0.1, 'prop'); k.spot('cover', x, z, a); }; pile(-187.5, -74.5, 0.9, 4); pile(...W(1602, -17.5), T.at(1602).h + 1.57, 3); pile(-206, -68, -0.4, 3);
  crate(k, bag, -213, -142.5, 0.4, 1.2); crate(k, bag, -198.5, -155, 1.1, 1.1); crate(k, bag, -30, -174, 0.2, 1.2);
  // chopping block with an axe by the cabin
  { const x = -188, z = -66, y = k.y(x, z) + 0.95; bag.add(beam(V(x, y - 0.1, z), V(x + 0.55, y + 0.65, z + 0.2), 0.06, 0.08, 0xc98d58)); bag.add(G.box(0.34, 0.2, 0.06, 0xaeb6c4), x + 0.02, y - 0.15, z, -0.35); }
  // small roadside boards
  const board = (id, s, d, w = 2.6) => { const p = T.at(s, d), ry = p.h + Math.PI, y = k.y(p.x, p.z); for (const e of [-w * 0.36, w * 0.36]) bag.add(log(V(p.x + Math.cos(ry) * e, y - 0.4, p.z - Math.sin(ry) * e), V(p.x + Math.cos(ry) * e, y + 2.3, p.z - Math.sin(ry) * e), 0.1, 0.09, 6, 0x7a4a2f, 0xe6bd85)); bag.add(G.box(w + 0.2, w / 4 + 0.18, 0.12, 0x7a4a2f), p.x, y + 1.42, p.z, ry); k.add(sign(id, w, w / 4), p.x + Math.sin(ry) * 0.075, y + 1.51 + w / 8, p.z + Math.cos(ry) * 0.075, ry, 'signs', { cast: false }); };
  board('deer', 1625, 13.2); board('river', 1748, 13.2); board('deer', 1912, -13.2);

  // ---- life: two deer near the road, birds circling the big tree
  const deer = (x, z, a, graze) => { const y = k.y(x, z), c = 0xc98748, f = (g, X, Y, Z, o) => bag.add(g.translate(X, Y, Z), x, y, z, a, o); f(G.round(0.5, 0.62, 1.25, 0.2, c, 0xe8c79a, 1), 0, 0.82, 0); for (const e of [-0.15, 0.15]) for (const q of [-0.45, 0.45]) f(G.cyl(0.05, 0.08, 0.95, 5, c, 0x5d3c28), e, 0, q); const h = graze ? [0, 0.55, 1.05] : [0, 1.75, 0.95]; bag.add(log(V(0, 1.2, 0.5), V(...h), 0.17, 0.11, 6, c), x, y, z, a); f(G.round(0.24, 0.26, 0.5, 0.09, c, 0xe8c79a, 1), h[0], h[1] - 0.12, h[2] + 0.12); for (const e of [-1, 1]) { f(G.cone(0.07, 0.24, 4, 0xb0713f).rotateZ(-e * 0.9), e * 0.12, h[1] + 0.1, h[2] - 0.06); f(G.box(0.03, 0.06, 0.06, 0x2a2430), e * 0.125, h[1] + 0.02, h[2] + 0.16); if (!graze) bag.add(tube2(e), x, y + h[1] + 0.12, z, a, { s: 1 }); } f(G.box(0.14, 0.2, 0.08, 0xfff6e6), 0, 1.15, -0.64); };
  const tube2 = e => join([log(V(e * 0.07, 0, 0.92), V(e * 0.24, 0.32, 0.82), 0.03, 0.025, 4, 0xe6cfa8), log(V(e * 0.24, 0.32, 0.82), V(e * 0.18, 0.6, 0.92), 0.025, 0.012, 4, 0xe6cfa8), log(V(e * 0.2, 0.24, 0.84), V(e * 0.34, 0.46, 0.98), 0.02, 0.01, 4, 0xe6cfa8)]);
  deer(...W(1724, 19), 2.2, false); if (!low) { deer(...W(1719, 21.5), 0.7, true); deer(-14, -112, 1, false); }
  const birds = new THREE.Group(), bg = []; for (let i = 0; i < 9; i++) { const a = r(-0.5, 0.5) + (i % 3) * 0.2, R = r(17, 24), y = r(-3, 4), c = 0xfffdf6, w = 0.95; bg.push(P.cards([[0, 0, 0.35, 0, 0, -0.35, w, 0.35, -0.15, c, c], [0, 0, -0.35, 0, 0, 0.35, -w, 0.35, -0.15, c, c], [0.09, 0, 0, -0.09, 0, 0, 0, 0.02, 0.6, c, 0xffc531]]).translate(R, y, 0).rotateY(a)); }
  const bm = new THREE.Mesh(join(bg), k.mats.leafcard); bm.position.set(gx, 46, gz); bm.name = 'forest:birds'; birds.add(bm); k.group.add(birds); k.animate((dt, t) => { bm.rotation.y = -t * 0.22; bm.position.y = 46 + Math.sin(t * 0.5) * 1.5; });

  // ---- trodden path strips that follow the ground
  for (const line of PATHS) { const pts = new THREE.CatmullRomCurve3(line.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal'), n = Math.round(pts.getLength() / 1.2), pos = [], id = [], col = []; for (let i = 0; i <= n; i++) { const p = pts.getPointAt(i / n), t = pts.getTangentAt(i / n); for (let j = 0; j < 4; j++) { const w = [-1.25, -0.6, 0.6, 1.25][j] * (1 + 0.25 * L.noise(i * 0.6, j * 3)), x = p.x - t.z * w, z = p.z + t.x * w; pos.push(x, L.terrainY(x, z) + (j === 0 || j === 3 ? 0.02 : 0.08), z); const c = new THREE.Color(j === 0 || j === 3 ? 0xb98a58 : 0xd8b27c); c.multiplyScalar(0.92 + 0.14 * r()); col.push(c.r, c.g, c.b); if (i && j) { const b = i * 4 + j, a = b - 4; id.push(a - 1, b - 1, a, a, b - 1, b); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(id); g.computeVertexNormals(); if (g.attributes.normal.getY(0) < 0) { for (let i = 0; i < id.length; i += 3) { const q = id[i]; id[i] = id[i + 1]; id[i + 1] = q; } g.setIndex(id); g.computeVertexNormals(); } bag.add(g, 0, 0, 0, 0, { mat: 'road', cast: false }); }
  bag.flush(); k.add = add0; k.add(mergeGeometries(signs), 0, 0, 0, 0, 'signs', { cast: false });

  // ---- places for the on-foot mode
  for (const [x, z] of [[-30, -178], [-16, -192], [-128, -110], [-131, -107], [-193, -88], [-201, -87], [-201, -147], [-32, -120]]) k.spot('spawn', x, z, 0);
}
