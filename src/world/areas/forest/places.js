// Landmarks and stops: the giant treehouse, camp, lookout tower, log cabin, gates and signs.
import { THREE, G, LOD, paint, join, rng, shade, V, move, log, beam, tube, rope, lantern, planks } from './build.js';
import { leaves, LP } from './plants.js';
const W = 0xb97b48, D = 0x7a4a2f, D2 = 0x563524, CUT = 0xe6bd85, BARK = 0x86583c;
export const frame = (bag, X, Y, Z, RY) => (g, x = 0, y = 0, z = 0, ry = 0, o = {}) => bag.add(move(g, x, y, z, ry, o.rx || 0, o.rz || 0, o.s ?? 1), X, Y, Z, RY, { mat: o.mat, cast: o.cast });
export const toWorld = (X, Z, RY, x, z) => [X + Math.cos(RY) * x + Math.sin(RY) * z, Z - Math.sin(RY) * x + Math.cos(RY) * z];

// roof of overlapping shingle rows. ridge along local x
function shingles(w, run, rise, rows, per, c, r) {
  const out = [], a = Math.atan2(rise, run), L = Math.hypot(run, rise);
  for (const g of [1, -1]) for (let i = 0; i < rows; i++) for (let j = 0; j < per; j++) { const ww = w / per; out.push(G.box(ww * 1.01, 0.12, L / rows + 0.2, shade(c, r(-0.16, 0.12) + i * 0.02)).rotateX(g * (a + 0.05)).translate(-w / 2 + (j + 0.5) * ww, rise - ((i + 0.5) / rows) * rise + 0.04 + r(0, 0.03), g * ((i + 0.5) / rows) * run)); }
  return join(out);
}
const flagGeo = (w, h, c) => { const p = [], k = [], n = 6; const q = new THREE.PlaneGeometry(w, h, n, 1).translate(w / 2, 0, 0); void p; void k; return paint(q, c, shade(c, -0.2)); };

export function giantTree(k, bag, X, Z, low) {
  const Y = k.y(X, Z) - 0.4, r = rng(11), p = (a, d, y) => V(X + Math.cos(a) * d, Y + y, Z + Math.sin(a) * d);
  // trunk with buttress roots
  const hs = [-1, 0.2, 1.4, 3.2, 6, 9.5, 13.5, 18, 22, 27], rad = [3.9, 3.2, 2.75, 2.35, 2.05, 1.85, 1.7, 1.5, 1.15, 0.5], amp = [1.05, 0.95, 0.62, 0.32, 0.16, 0.12, 0.12, 0.1, 0.05, 0];
  bag.add(tube(hs.map((h, i) => V(X + Math.sin(h * 0.16) * 0.5 * Math.min(1, h / 8), Y + h, Z + Math.cos(h * 0.2) * 0.35 * Math.min(1, h / 8))), rad, low ? 14 : 21, 0x8d6244, 0x4d3428, { lobes: 7, amp, twist: 0.05 }));
  for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.283 + 0.05, l = r(6, 9.5), e = p(a + r(-0.2, 0.2), l, 0); e.y = k.y(e.x, e.z) - 0.35; const m = p(a, 4.6, 0); m.y = k.y(m.x, m.z) + 0.25; bag.add(tube([p(a, 2.8, 1.5), m, e], [0.75, 0.5, 0.12], 5, 0x80583e, 0x4d3428)); }
  // limbs reaching out to the crown
  const L = [[0.3, 9.5, 21, 13], [1.35, 8.5, 24, 16], [2.4, 10, 20, 12.5], [3.4, 9, 24, 15.5], [4.4, 9.6, 20.5, 13], [5.4, 8.4, 25, 17]];
  for (const [a, d, y, y0] of L) bag.add(tube([p(a, 0.9, y0), p(a, d * 0.45, y0 + (y - y0) * 0.4), p(a, d * 0.85, y), p(a, d, y + 2.6)], [0.85, 0.55, 0.36, 0.2], 7, 0x80583e, 0x5d4032));
  const c = [[0, 31, 0, 6.4, 4.6, 6.2, 2]]; for (const [a, d, y] of L) c.push([Math.cos(a) * d, y + 2.4, Math.sin(a) * d, r(5, 6), r(3.3, 4), r(5, 5.8), low ? 1 : 2], [Math.cos(a + 0.5) * d * 0.62, y + 5.6, Math.sin(a + 0.5) * d * 0.62, 4.9, 3.6, 4.8, 1]);
  for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.75; c.push([Math.cos(a) * 12.6, 21.4 + (i % 3) * 1.4, Math.sin(a) * 12.6, 3.3, 2.3, 3.2, 1]); }
  const crown = leaves(c, { dark: 0x1e6238, mid: 0x4aa43a, light: 0xb0e058 }, 5, { lump: 0.3, flat: 0.55 });
  k.scatter(crown, [[X, Y, Z]], 'leaf', { cell: Infinity });
  // main deck, octagonal, at 9 m: planks as wedge ring
  const DY = 9, R0 = 1.7, R1 = 5.4, n = 16;
  const deck = (y, r0, r1, n, col) => { for (let i = 0; i < n; i++) { const a = (i / n) * 6.283, b = ((i + 1) / n) * 6.283, s = new THREE.Shape([[a, r0], [a, r1], [b, r1], [b, r0]].map(([q, R]) => new THREE.Vector2(Math.cos(q) * R, -Math.sin(q) * R))); bag.add(paint(new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: false }).rotateX(-Math.PI / 2), shade(col, r(-0.13, 0.13))), X, Y + y - 0.16, Z); } };
  deck(DY, R0, R1, n, W);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283 + 0.2; bag.add(beam(p(a, 1.6, DY - 3.4), p(a, 4.8, DY - 0.25), 0.24, 0.28, D)); bag.add(beam(p(a, 1.2, DY - 0.32), p(a, R1 - 0.1, DY - 0.32), 0.2, 0.3, D)); }
  const rail = (y, R, n, skip) => { for (let i = 0; i < n; i++) { const a = (i / n) * 6.283, b = ((i + 1) / n) * 6.283; bag.add(G.box(0.13, 1.05, 0.13, D), p(a, R, 0).x, Y + y, p(a, R, 0).z, -a); if (skip(a + 0.01)) continue; bag.add(beam(p(a, R, y + 1), p(b, R, y + 1), 0.1, 0.1, 0xc98d58)); bag.add(rope(p(a, R, y + 0.55), p(b, R, y + 0.55), 0.04, 0.03, 0xe0c08a, 2)); } };
  const wrap = a => ((a % 6.283) + 6.283) % 6.283, near = (a, b, w) => { const d = Math.abs(wrap(a) - wrap(b)); return Math.min(d, 6.283 - d) < w; };
  // hut on the deck, looking south-west to the sun and the river bridge
  const HA = 2.55, H = p(HA, 3.7, DY), hut = frame(bag, H.x, H.y, H.z, -HA + Math.PI / 2);
  hut(G.box(3.8, 2.5, 2.9, 0xc98a52, 0x8a5636)); for (let i = 0; i < 7; i++) hut(G.box(0.07, 2.5, 3.0, 0x7a4a2f), -1.86 + i * 0.62, 0, 0);
  hut(shingles(4.9, 2.2, 1.7, 3, 5, k.PAL.coral, r), 0, 2.3, 0); hut(G.extrude([[-1.6, 0], [1.6, 0], [0, 1.35]], 3.7, 0xb0713f).rotateY(Math.PI / 2), 0, 2.45, 0); hut(G.box(5, 0.16, 0.24, D2), 0, 4.04, 0);
  for (const x of [-1, 1]) { hut(G.box(0.85, 0.85, 0.1, 0xffd987), x, 1, 1.47, 0, { mat: 'glow' }); hut(G.box(1.05, 0.12, 0.2, D2), x, 0.9, 1.5); hut(G.box(1.05, 0.12, 0.2, D2), x, 1.85, 1.5); hut(G.box(0.08, 0.9, 0.16, D2), x, 0.95, 1.5); }
  // second small deck and crow's nest
  const top = 16.2, NA = 4.6; deck(top, 1.2, 3.1, 10, 0xc98d58); rail(top, 3, 10, () => false);
  for (let i = 0; i < 4; i++) { const a = NA + i * 1.57; bag.add(G.box(0.14, 2.7, 0.14, D), p(a, 2.6, 0).x, Y + top, p(a, 2.6, 0).z); }
  bag.add(G.cone(3.9, 1.5, 8, k.PAL.yellow, 0xe08a2a), X, Y + top + 2.6, Z);
  // spiral stair round the trunk, from the ground to the deck
  const st = low ? 26 : 38, A0 = 0.2, TURN = 5.1, sa = i => A0 + (i / st) * TURN;
  for (let i = 0; i < st; i++) { const a = sa(i), y = 0.7 + (i / st) * (DY - 0.7), R = 3.2 - Math.min(1, y / 6) * 0.65 + (y < 2.5 ? (2.5 - y) * 0.7 : 0), q = p(a, R + 0.55, y); bag.add(G.box(1.7, 0.12, 0.52, shade(W, r(-0.12, 0.12))), q.x, q.y, q.z, -a); if (i % 3 === 0 && !low) { const e = p(a, R + 1.35, y); bag.add(G.box(0.1, 1.1, 0.1, D), e.x, e.y, e.z, -a); const j = Math.min(i + 3, st), y2 = 0.7 + (j / st) * (DY - 0.7), R2 = 3.2 - Math.min(1, y2 / 6) * 0.65 + (y2 < 2.5 ? (2.5 - y2) * 0.7 : 0); bag.add(beam(p(a, R + 1.35, y + 1.05), p(sa(j), R2 + 1.35, y2 + 1.05), 0.08, 0.08, 0xc98d58)); bag.add(beam(p(a, 1.6, y - 0.7), p(a, R + 1.2, y - 0.02), 0.12, 0.14, D)); } }
  rail(DY, R1 - 0.15, 16, a => near(a, sa(st), 0.35) || near(a, giantTree.walk ?? 4.7, 0.3));
  // hanging lanterns and a rope swing
  const N = low ? 6 : 11; for (let i = 0; i < N; i++) { const a = i * 2.4, d = r(4.2, 9), y = r(11.5, 17); bag.add(rope(p(a, d, 23), p(a, d, y), 0, 0.035, 0x6b4a34, 1)); lantern(bag, X + Math.cos(a) * d, Y + y, Z + Math.sin(a) * d, 1.9, a); }
  const s = p(0.75, 8.6, 1.1); for (const e of [-0.35, 0.35]) bag.add(rope(V(s.x + e, s.y + 19, s.z), V(s.x + e, s.y, s.z), 0, 0.035, 0xe0c08a, 1)); bag.add(G.box(0.95, 0.08, 0.4, W), s.x, s.y, s.z); bag.add(log(p(0.75, 1, 18.5), p(0.75, 9.2, 20.2), 0.45, 0.28, 6, 0x80583e));
  k.solid(X, Z, 5.4, 5.4, 0.4, Y, 28, 'tree');
  return { p, DY, R1, Y };
}
// Rope bridge between two high points; floor of planks, rope rails.
export function ropeBridge(bag, a, b, sag, low, w = 0.75) {
  const r = rng(Math.round(a.x * 7 + b.z)), len = a.distanceTo(b), n = Math.round(len / (low ? 0.75 : 0.5)), side = V(0, 1, 0).cross(b.clone().sub(a)).normalize(), P = (t, e, up) => a.clone().lerp(b, t).addScaledVector(side, e).add(V(0, up - 4 * sag * t * (1 - t), 0)), ry = Math.atan2(b.x - a.x, b.z - a.z);
  for (let i = 0; i < n; i++) { const p = P((i + 0.5) / n, 0, 0), q = P((i + 1) / n, 0, 0); bag.add(G.box(w * 2 + r(-0.1, 0.15), 0.12, (len / n) * 0.8, shade(W, r(-0.16, 0.14))), p.x, p.y - 0.07, p.z, ry, { rx: -Math.atan2(q.y - p.y, len / n / 2) }); }
  for (const e of [-w, w]) for (const up of [0.02, 1]) bag.add(tube(Array.from({ length: 11 }, (_, i) => P(i / 10, e, up)), Array(11).fill(up > 0.5 ? 0.06 : 0.11), 4, 0xd8b27c));
  for (let i = 1; i < (low ? 0 : 9); i++) for (const e of [-w, w]) bag.add(beam(P(i / 9, e, 0), P(i / 9, e, 1), 0.035, 0.035, 0xe0c08a));
}
// Strong tree with a round platform for the walkway over the road.
export function platformTree(k, bag, x, z, deckY, seed) {
  const y = k.y(x, z), h = deckY - y, r = rng(seed), low = k.quality === 'low';
  bag.add(tube([V(x, y - 1, z), V(x, y + 0.5, z), V(x + 0.1, y + h, z), V(x, y + h + 6, z)], [1.5, 0.95, 0.68, 0.35], 9, 0x86583c, 0x4d3428, { lobes: 3, amp: [0.7, 0.3, 0.05, 0] }));
  const n = 10; for (let i = 0; i < n; i++) { const a = (i / n) * 6.283, c = Math.cos(a), s = Math.sin(a); bag.add(G.extrude([[0.6, -0.2], [2, -0.66], [2, 0.66], [0.6, 0.2]], 0.14, shade(W, r(-0.14, 0.14))).rotateX(-Math.PI / 2), x, deckY - 0.08, z, a); if (i % 2 === 0) bag.add(beam(V(x + c * 0.6, deckY - 1.8, z + s * 0.6), V(x + c * 1.8, deckY - 0.15, z + s * 1.8), 0.16, 0.18, D)); bag.add(G.box(0.1, 1, 0.1, D), x + c * 1.9, deckY, z + s * 1.9, -a); }
  for (let i = 0; i < (low ? 0 : 12); i++) bag.add(G.box(0.8, 0.07, 0.1, W), x, y + 0.8 + i * ((h - 0.8) / 12), z + 0.95 - i * 0.02); lantern(bag, x + 1.5, deckY + 2.4, z, 1.6); bag.add(beam(V(x, deckY + 2.5, z), V(x + 1.7, deckY + 2.5, z), 0.1, 0.12, D));
  k.solid(x, z, 1.8, 1.8, 0, y, h + 5, 'tree');
  return leaves([[x, deckY + 7.6, z, 4.2, 3, 4], [x + 2.4, deckY + 5.8, z + 1.4, 2.8, 1.9, 2.7], [x - 2.5, deckY + 5.6, z - 1, 2.9, 2, 2.8], [x + 0.3, deckY + 5.8, z - 3, 2.6, 1.8, 2.5]].map(c => [c[0] - x, c[1] - deckY, c[2] - z, ...c.slice(3)]), LP.oak, seed);
}
function tent(c1, c2) {
  const w = 1.5, h = 2.05, l = 3.6, th = 0.07, out = [], a = Math.atan2(h, w), L = Math.hypot(w, h) + 0.25;
  for (const g of [1, -1]) { for (let i = 0; i < 4; i++) out.push(G.box(th, L, l / 4 + 0.01, i % 2 ? c2 : c1, shade(i % 2 ? c2 : c1, -0.25)).translate(0, 0, -l / 2 + (i + 0.5) * (l / 4)).rotateZ(g * (Math.PI / 2 - a)).translate(g * (w + 0.1), -0.05, 0)); out.push(G.extrude([[0, 0], [g * w * 0.98, 0], [0, h - 0.05]].sort((p, q) => 0), 0.05, shade(c1, -0.12)).translate(0, 0, -l / 2 + 0.1)); out.push(G.extrude([[g * w * 0.98, 0], [g * w * 0.42, 0], [g * 0.02, h - 0.08]], 0.05, shade(c1, 0.12)).translate(0, 0, l / 2 - 0.06)); out.push(log(V(g * (w + 0.12), -0.1, l / 2 + 0.02), V(-g * 0.12, h + 0.28, l / 2 + 0.02), 0.05, 0.05, 4, D)); }
  out.push(G.box(w * 1.9, 0.08, l * 0.96, 0x4d5b6e), log(V(0, h, -l / 2 - 0.1), V(0, h, l / 2 + 0.15), 0.05, 0.05, 4, D), G.box(0.8, 0.22, 2, 0x7fc4e8, 0x4a8fc0).translate(-0.6, 0.08, -0.4), G.box(0.6, 0.16, 0.4, 0xfffdf6).translate(-0.6, 0.28, -1.1)); return join(out);
}
export function logPile(bag, x, y, z, ry, rows = 4, len = 3.2, R = 0.24) { if (LOD.low) { rows = 2; R = 0.36; } const f = frame(bag, x, y, z, ry), r = rng(Math.round(x * 3 + z)); for (let i = 0; i < rows; i++) for (let j = 0; j < rows + 1 - i; j++) f(log(V(-len / 2 + r(-0.12, 0.12), 0, 0), V(len / 2 + r(-0.12, 0.12), 0, 0), R, R, 7, shade(BARK, r(-0.15, 0.12)), shade(CUT, r(-0.1, 0.06))), 0, R + i * R * 1.72, (j - (rows - i) / 2) * R * 2.02); for (const e of [-1, 1]) for (const g of [-1, 1]) f(G.box(0.12, 1.3, 0.12, D), e * len * 0.38, -0.2, g * (rows * R + R * 1.35)); }
export function camp(k, bag, X, Z, low) {
  const fire = [X, Z], r = rng(33);
  const T = [[-6.4, -3.6, k.PAL.coral, 0xfff0d8], [-1.2, -7.2, k.PAL.yellow, 0xfff6e6], [5.6, -5.4, k.PAL.teal, 0xfff0d8]];
  for (const [dx, dz, a, b] of T) { const x = X + dx, z = Z + dz, ry = Math.atan2(-dx, -dz), y = Math.min(...[[0, 0], [1.5, 1.8], [-1.5, 1.8], [1.5, -1.8], [-1.5, -1.8]].map(([p, q]) => k.y(...toWorld(x, z, ry, p, q)))); bag.add(tent(a, b), x, y + 0.02, z, ry); k.solid(x, z, 3, 3.4, ry, y, 2, 'prop'); }
  const y0 = k.y(...fire); for (let i = 0; i < 9; i++) { const a = i * 0.698; bag.add(G.ball(0.3, 0, 0xa39ca6, 0x5f5b70), X + Math.cos(a) * 0.95, y0 + 0.08, Z + Math.sin(a) * 0.95, a, { s: [1.1, 0.85, 0.9] }); }
  for (let i = 0; i < 5; i++) { const a = i * 1.257; bag.add(log(V(X + Math.cos(a) * 0.7, y0 + 0.02, Z + Math.sin(a) * 0.7), V(X - Math.cos(a) * 0.08, y0 + 0.62, Z - Math.sin(a) * 0.08), 0.09, 0.07, 5, 0x5d3c28, 0xe08a3a)); } bag.add(G.cyl(0.75, 0.65, 0.05, 9, 0x3f3a40), X, y0, Z);
  const fl = join([[0, 0, 0.3, 1.25, 0xff7a2a, 0xffc531], [0.2, 0.1, 0.2, 0.8, 0xffb02e, 0xfff0a0], [-0.2, 0.08, 0.2, 0.9, 0xff8f2e, 0xffdf6a], [0.02, -0.2, 0.18, 0.7, 0xffb02e, 0xfff0a0]].map(([x, z, R, h, a, b]) => tube([V(x, 0, z), V(x * 1.2, h * 0.28, z), V(x * 0.7 + 0.04, h * 0.62, z), V(x * 0.4, h, z)], [R * 0.6, R, R * 0.55, 0.01], 6, a, b)));
  const m = new THREE.Mesh(fl, k.mats.glow); m.position.set(X, y0 + 0.1, Z); m.name = 'forest:fire'; k.group.add(m); k.animate((dt, t) => { m.scale.set(1 + Math.sin(t * 9) * 0.1, 1 + Math.sin(t * 13) * 0.16 + Math.sin(t * 7.3) * 0.1, 1 + Math.cos(t * 8) * 0.1); m.rotation.y = Math.sin(t * 2) * 0.5; });
  for (const a of [0.55, 1.9, 3.5]) { const x = X + Math.cos(a) * 3.1, z = Z + Math.sin(a) * 3.1, y = k.y(x, z), dx = -Math.sin(a) * 1.25, dz = Math.cos(a) * 1.25; bag.add(log(V(x - dx, y + 0.24, z - dz), V(x + dx, y + 0.24, z + dz), 0.3, 0.3, 7, BARK, CUT)); }
  // tripod with a pot, string of lights, table, crates
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.4; bag.add(log(V(X + Math.cos(a) * 1.25, y0 - 0.1, Z + Math.sin(a) * 1.25), V(X, y0 + 2.2, Z), 0.05, 0.04, 4, D)); } bag.add(beam(V(X, y0 + 2.1, Z), V(X, y0 + 1.75, Z), 0.03, 0.03, 0x4d5468)); bag.add(G.lathe([[0, 0], [0.24, 0.04], [0.31, 0.2], [0.27, 0.38]], 8, 0x4d5468), X, y0 + 1.38, Z);
  const PO = [[-9, -0.5], [-4.2, -9.6], [3.6, -9.4], [8.4, -1.2]], tops = PO.map(([a, b]) => { const y = k.y(X + a, Z + b); bag.add(log(V(X + a, y - 0.3, Z + b), V(X + a, y + 4, Z + b), 0.11, 0.08, 5, D)); return V(X + a, y + 3.9, Z + b); });
  if (!low) for (let i = 0; i < 3; i++) { bag.add(rope(tops[i], tops[i + 1], 0.6, 0.025, 0x4a3a35, 5)); for (let j = 1; j < 9; j += 1) { const t = j / 9, q = tops[i].clone().lerp(tops[i + 1], t); bag.add(G.ball(0.13, 0, [0xffd36a, 0xff9a7a, 0x9fe8d8, 0xfff0c0][j % 4]), q.x, q.y - 2.4 * t * (1 - t) - 0.14, q.z, 0, { mat: 'glow' }); } }
  { const x = X + 7.6, z = Z + 3.4, y = k.y(x, z), f = frame(bag, x, y, z, 0.5); f(planks(1.9, 1, 4, W, r).rotateY(Math.PI / 2), 0, 0.76, 0); for (const e of [-1, 1]) { f(planks(1.9, 0.36, 1, W, r), 0, 0.44, e * 0.86); for (const q of [-0.65, 0.65]) f(beam(V(q, 0, e * 0.8), V(q, 0.76, e * 0.12), 0.1, 0.1, D)); } f(G.cyl(0.1, 0.1, 0.22, 7, k.PAL.coral), 0.3, 0.84, 0.1); f(G.cyl(0.14, 0.16, 0.2, 8, 0xfffdf6), -0.4, 0.84, -0.1); k.solid(x, z, 2, 1.9, 0.5, y, 0.85, 'prop'); }
  for (const [a, b, s] of [[-9.6, 3.6, 1.15], [-8.4, 4.4, 1], [9.4, -6.2, 1.2]]) crate(k, bag, X + a, Z + b, a, s);
}
export function crate(k, bag, x, z, ry, s = 1.15) { const y = k.y(x, z) - 0.05, f = frame(bag, x, y, z, ry); f(G.box(s * 0.94, s * 0.96, s * 0.94, 0xc08450, 0x8a5636)); if (k.quality !== 'low') for (const a of [0, 1]) for (const e of [-1, 1]) { f(G.box(s * 0.13, s, s * 0.13, W), a ? e * s * 0.45 : e * s * 0.45, 0, (a ? 1 : -1) * e * s * 0.45); f(G.box(s, s * 0.12, s * 0.06, W), 0, a ? s * 0.88 : 0, e * s * 0.48); f(G.box(s * 0.06, s * 0.12, s, W), e * s * 0.48, a ? s * 0.88 : 0, 0); } k.solid(x, z, s, s, ry, y, s, 'prop'); k.spot('cover', x, z, ry); }
export function canoe(bag, x, y, z, ry, c = 0xff6b57) { const pos = [], n = 9; const sec = i => { const t = i / (n - 1) * 2 - 1, w = 0.52 * Math.pow(1 - t * t, 0.6) + 0.02, u = 0.22 * t * t * t * t * 1.6; return [[-w, 0.52 + u], [-w * 0.72, 0.12 + u * 0.7], [0, u * 0.5], [w * 0.72, 0.12 + u * 0.7], [w, 0.52 + u]].map(([a, b]) => V(a, b, t * 2.3)); };
  for (const inn of [0, 1]) for (let i = 0; i < n - 1; i++) { const a = sec(i), b = sec(i + 1); for (let j = 0; j < 4; j++) { const q = [a[j], b[j], a[j + 1], a[j + 1], b[j], b[j + 1]]; if (!inn) q.reverse(); for (const v of q) pos.push(v.x * (inn ? 0.93 : 1), v.y + (inn ? 0.04 : 0), v.z); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); const m = pos.length / 6, col = new Float32Array(pos.length), A = new THREE.Color(c), B = new THREE.Color(CUT); for (let i = 0; i < pos.length / 3; i++) { const q = i < m ? A : B; col.set([q.r, q.g, q.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  bag.add(join([g, G.box(0.86, 0.06, 0.26, W).translate(0, 0.4, 0.8), G.box(0.86, 0.06, 0.26, W).translate(0, 0.4, -0.8), beam(V(-0.4, 0.62, -0.9), V(0.45, 0.6, 1), 0.06, 0.06, D), G.box(0.24, 0.04, 0.55, 0xffc531).rotateY(0.42).translate(0.5, 0.6, 1.2)]), x, y, z, ry, { rz: 0.06 }); }


export function tower(K, bag, X, Z, RY, low) {
  const y = Math.min(...[[-2.8, -2.8], [2.8, -2.8], [-2.8, 2.8], [2.8, 2.8]].map(([a, b]) => K.y(X + a, Z + b))), f = frame(bag, X, y, Z, RY), H = 10.5, r = rng(3), a = 2.7, b = 1.75, L = t => a + (b - a) * t;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { f(log(V(sx * a, -1.6, sz * a), V(sx * b, H, sz * b), 0.27, 0.2, 7, 0x9a643d, null, D2)); f(G.cyl(0.6, 0.5, 0.7, 6, 0xb0aab4, 0x6d6878), sx * a, -0.35, sz * a); const [wx, wz] = toWorld(X, Z, RY, sx * a, sz * a); K.solid(wx, wz, 0.8, 0.8, RY, y, H, 'prop'); }
  for (const [t0, t1] of [[0.33, 0.62], [0.62, 0.93]]) for (let s = 0; s < 4; s++) { const c = (u, t) => { const p = V(u * L(t), t * H, L(t)); return p.applyAxisAngle(V(0, 1, 0), s * Math.PI / 2); }; f(beam(c(-1, t0), c(1, t1), 0.12, 0.16, W)); f(beam(c(1, t0), c(-1, t1), 0.12, 0.16, W)); f(beam(c(-1.06, t0), c(1.06, t0), 0.16, 0.22, D)); }
  // stairs: two flights inside the frame, then a hatch
  const fl = [[0, 0.33, 1], [0.33, 0.66, -1], [0.66, 1, 1]]; if (!low) for (const [t0, t1, g] of fl) { const n = low ? 8 : 12, x = g * 0.55; for (const e of [-0.42, 0.42]) f(beam(V(x + e, t0 * H, g * 1.55), V(x + e, t1 * H, -g * 1.45), 0.08, 0.24, D)); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; f(G.box(0.8, 0.06, 0.26, W), x, (t0 + (t1 - t0) * t) * H, g * (1.55 - 3 * t)); } if (t1 < 1) f(planks(1.9, 0.95, 3, W, r), 0, t1 * H - 0.05, -g * 1.6); }
  f(planks(5.8, 5.8, 12, W, r), 0, H, 0); for (const e of [-2.6, 0, 2.6]) f(G.box(0.2, 0.26, 5.7, D), e, H - 0.26, 0);
  for (let s = 0; s < 4; s++) { const g = (o, x, yy, z, ry = 0) => f(move(o, x, yy, z, ry).rotateY(s * Math.PI / 2)); g(planks(5.4, 1, 3, 0xc98a52, r, 0.09).rotateX(Math.PI / 2), 0, H + 0.62, 2.72); g(G.box(5.7, 0.12, 0.26, D), 0, H + 1.14, 2.74); g(G.box(0.24, 3, 0.24, D), 2.68, H, 2.68); g(beam(V(-2.6, 2.1, 0), V(-1.7, 2.85, 0), 0.12, 0.14, D), 0, H, 2.68); g(beam(V(2.6, 2.1, 0), V(1.7, 2.85, 0), 0.12, 0.14, D), 0, H, 2.68); }
  // hipped roof in three stepped layers
  for (let i = 0; i < 4; i++) { const R = [4.7, 3.55, 2.4, 1.25][i], R2 = [3.4, 2.25, 1.1, 0.05][i]; f(paint(new THREE.CylinderGeometry(R2, R, 0.82, 4, 1, i > 0).rotateY(Math.PI / 4).translate(0, 0.41, 0), shade(0x2f9d86, 0.05 * i), shade(0x2f7f76, -0.08)), 0, H + 2.95 + i * 0.66, 0); }
  f(G.cyl(0.07, 0.05, 2.6, 5, 0xfff6e6), 0, H + 6, 0); lantern(bag, X, y + H + 2.7, Z, 2, RY);
  const flag = new THREE.Mesh(flagGeo(2.2, 1.2, K.PAL.coral), K.mats.leafcard), p0 = flag.geometry.attributes.position.array.slice(); flag.position.set(X, y + H + 7.9, Z); flag.name = 'forest:flag'; K.group.add(flag);
  K.animate((dt, t) => { const p = flag.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p0[i * 3] * 2.6 - t * 5) * 0.16 * p0[i * 3]); p.needsUpdate = true; flag.rotation.y = 0.9 + Math.sin(t * 0.4) * 0.2; });
  K.spot('lookout', X, Z, RY); return y;
}
export function cabin(K, bag, sign, X, Z, RY, low) {
  const w = 8.4, d = 6.2, hh = 2.95, R = 0.2, r = rng(9), co = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => K.y(...toWorld(X, Z, RY, a * w / 2, b * (d / 2 + 1.5)))), y = Math.max(...co) + 0.25, lo = Math.min(...co) - 0.6, f = frame(bag, X, y, Z, RY);
  f(G.box(w + 0.7, y - lo, d + 0.7, 0xa39ca6, 0x6d6878), 0, lo - y, 0); f(planks(w, d, low ? 6 : 10, 0xc98d58, r), 0, 0, 0);
  const rows = 8, wall = (x0, z0, x1, z1, i, over = 0.32) => { const a = V(x0, 0.2 + i * 0.37, z0), b = V(x1, 0.2 + i * 0.37, z1), u = b.clone().sub(a).normalize().multiplyScalar(over); f(log(a.sub(u), b.add(u), R, R, 6, shade(0xb0713f, r(-0.14, 0.1)), CUT)); }, X2 = w / 2 - 0.2, Z2 = d / 2 - 0.2;
  for (let i = 0; i < rows; i++) { // front has a real doorway 1.7 m wide; windows left and right
    if (i < 7) { if (i > 2 && i < 6) { wall(-X2, Z2, -3.2, Z2, i, 0.1); wall(-1.6, Z2, -0.95, Z2, i, 0.08); wall(0.95, Z2, 1.6, Z2, i, 0.08); wall(3.2, Z2, X2, Z2, i, 0.1); } else { wall(-X2, Z2, -0.95, Z2, i, 0.08); wall(0.95, Z2, X2, Z2, i, 0.08); } } else wall(-X2, Z2, X2, Z2, i);
    wall(-X2, -Z2, X2, -Z2, i); wall(-X2, -Z2, -X2, Z2, i + 0.5 - (i === rows - 1 ? 0.5 : 0)); if (i > 2 && i < 6) { wall(X2, -Z2, X2, -0.9, i, 0.1); wall(X2, 0.9, X2, Z2, i, 0.1); } else wall(X2, -Z2, X2, Z2, i); }
  for (const x of [-2.4, 2.4]) { f(G.box(1.5, 1.05, 0.06, 0xffe2a0), x, 1.2, Z2, 0, { mat: 'glow' }); f(G.box(0.08, 1.1, 0.16, 0xfff6e6), x, 1.2, Z2 + 0.06); f(G.box(1.6, 0.08, 0.16, 0xfff6e6), x, 1.68, Z2 + 0.06); f(G.box(1.8, 0.14, 0.42, 0xfff6e6), x, 1.08, Z2 + 0.12); f(G.box(1.7, 0.3, 0.36, D), x, 0.76, Z2 + 0.42); for (let i = 0; i < 4; i++) f(G.ball(0.2, 0, [K.PAL.coral, K.PAL.yellow, K.PAL.pink, 0xfff6e6][i]), x - 0.6 + i * 0.4, 1.14, Z2 + 0.44); for (const e of [-1, 1]) f(G.box(0.55, 1.2, 0.07, K.PAL.teal), x + e * 1.06, 1.12, Z2 + 0.24); }
  f(G.box(0.06, 1.05, 1.7, 0xffe2a0), X2, 1.2, 0, 0, { mat: 'glow' }); f(G.box(0.16, 1.1, 0.08, 0xfff6e6), X2 + 0.1, 1.2, 0);
  for (const e of [-1, 1]) f(G.box(0.18, 2.7, 0.5, 0xfff6e6, 0xd8c4a0), e * 0.95, 0, Z2); f(G.box(2.2, 0.2, 0.52, 0xfff6e6), 0, 2.62, Z2);
  for (const e of [-1, 1]) f(G.extrude([[-d / 2, 0], [d / 2, 0], [0, 2.35]], 0.24, 0xc98a52, 0xa86d3e).rotateY(Math.PI / 2), e * X2, hh, 0);
  f(shingles(w + 1.5, d / 2 + 0.75, 2.85, low ? 3 : 4, low ? 4 : 8, 0x4f8a78, r), 0, hh - 0.32, 0); f(G.box(w + 1.7, 0.2, 0.34, D2), 0, hh + 2.55, 0);
  // porch
  const P = d / 2 + 1.35; f(planks(5.4, 2.6, 6, W, r), 0, -0.04, P - 0.05); f(G.box(5.2, y - lo - 0.1, 2.4, 0x8d8796, 0x6d6878), 0, lo - y, P - 0.05); for (const e of [-2.5, 2.5]) { f(log(V(e, 0, P + 1), V(e, 2.75, P + 1), 0.13, 0.11, 6, D)); f(beam(V(e, 0.85, d / 2), V(e, 0.85, P + 1), 0.1, 0.12, W)); f(beam(V(e, 2.72, d / 2 - 0.3), V(e, 2.72, P + 1.1), 0.14, 0.18, D)); }
  f(beam(V(-2.8, 2.78, P + 1), V(2.8, 2.78, P + 1), 0.18, 0.2, D)); for (let i = 0; i < 6; i++) f(G.box(1, 0.1, 3.2, shade(0x4f8a78, r(-0.14, 0.1))).rotateX(0.24), -2.5 + i, 3.02, P + 0.05); for (const e of [0, 1]) f(G.box(2, 0.22, 0.45, 0xb0aab4), 0, -0.3 - e * 0.24, P + 1.45 + e * 0.42);
  f(G.box(1.15, 6.6 + (y - lo), 1.2, 0xb8a99c, 0x7c7468), -X2 - 0.7, lo - y, -0.6); f(G.box(1.45, 0.25, 1.5, 0xd8cbb8), -X2 - 0.7, 6.55, -0.6); for (let i = 0; i < (low ? 0 : 12); i++) f(G.box(r(0.3, 0.5), 0.26, r(0.35, 0.6), shade(0xb8a99c, r(-0.2, 0.15))), -X2 - 1.15, 0.3 + i * 0.5, -0.6 + r(-0.4, 0.4));
  // inside: rug, bed, stove
  f(G.box(2.6, 0.04, 1.8, K.PAL.coral), 0, 0.09, 0); f(G.box(1.3, 0.55, 2.2, 0x7fc4e8, D), -3, 0.08, -1.5); f(G.box(1.6, 0.8, 0.8, W, D), 2.8, 0.08, -2);
  const lp = toWorld(X, Z, RY, 1.5, P + 1); lantern(bag, lp[0], y + 2.68, lp[1], 1.5, RY);
  if (sign) { const q = toWorld(X, Z, RY, 0, P + 1.13); f(G.box(2.5, 0.72, 0.08, D), 0, 2.98, P + 1.06); K.add(sign('cabin', 2.3, 0.575), q[0], y + 3.34, q[1], RY, 'signs', { cast: false }); }
  const S = (x, z, a, b, h = 3) => { const [p, q] = toWorld(X, Z, RY, x, z); K.solid(p, q, a, b, RY, y - 0.3, h); }; S(-X2 / 2 - 0.55, Z2, X2 - 0.9, 0.4); S(X2 / 2 + 0.55, Z2, X2 - 0.9, 0.4); S(0, -Z2, w, 0.4); S(-X2, 0, 0.4, d); S(X2, 0, 0.4, d); K.spot('entrance', ...toWorld(X, Z, RY, 0, P + 2.6), RY);
  return y;
}
// Timber gate where a walking path begins; sign hangs from the beam.
export function pathGate(K, bag, sign, id, x, z, ry) {
  const y = Math.min(K.y(...toWorld(x, z, ry, -1.6, 0)), K.y(...toWorld(x, z, ry, 1.6, 0))), f = frame(bag, x, y, z, ry);
  for (const e of [-1.65, 1.65]) { f(log(V(e, -0.4, 0), V(e * 0.97, 3.5, 0), 0.2, 0.16, 6, BARK, CUT)); f(G.ball(0.42, 0, 0xb0aab4, 0x6d6878), e * 1.15, 0.1, 0.1); f(beam(V(e, 2.6, 0), V(e * 0.6, 3.2, 0), 0.1, 0.12, D)); const [a, b] = toWorld(x, z, ry, e, 0); K.solid(a, b, 0.4, 0.4, ry, y, 3.4, 'prop'); }
  f(log(V(-2.3, 3.3, 0), V(2.3, 3.3, 0), 0.17, 0.15, 6, BARK, CUT)); f(G.box(2.5, 0.68, 0.12, D), 0, 3.5, 0); K.add(sign(id, 2.36, 0.59), ...(([a, b]) => [a, y + 3.84, b])(toWorld(x, z, ry, 0, 0.07)), ry, 'signs', { cast: false }); K.add(sign(id, 2.36, 0.59), ...(([a, b]) => [a, y + 3.84, b])(toWorld(x, z, ry, 0, -0.07)), ry + Math.PI, 'signs', { cast: false });
  K.spot('entrance', x, z, ry);
}
// Big log gate over the road at the edge of the forest.
export function roadGate(K, bag, sign, s) {
  const { T } = K, c = T.at(s), f = frame(bag, c.x, c.y, c.z, c.h), r = rng(s);
  for (const e of [-13, 13]) { for (const [dx, dz, h, R] of [[0, 0, 10.4, 0.5], [0.95 * Math.sign(e), 0.35, 8.6, 0.38], [0.2, -0.95, 7.6, 0.36]]) f(log(V(e + dx, -2.2, dz), V(e + dx * 0.8, h, dz * 0.7), R * 1.15, R, 8, shade(BARK, r(-0.1, 0.1)), CUT, D2)); for (const y of [2.2, 6.4]) f(G.cyl(1.32, 1.32, 0.3, 8, 0xd8b27c), e + 0.3 * Math.sign(e), y, -0.1); for (let i = 0; i < 5; i++) f(G.ball(r(0.7, 1.1), 0, 0x9a93a0, 0x5f6a50), e + r(-0.4, 1.6) * Math.sign(e), -0.4, r(-1.6, 1.6), i, { s: [1, 0.75, 1] }); const [a, b] = toWorld(c.x, c.z, c.h, e, 0); K.solid(a, b, 2.2, 2.2, c.h, c.y - 1, 10, 'prop'); }
  f(log(V(-15, 9.8, 0), V(15, 9.8, 0), 0.46, 0.42, 8, BARK, CUT)); f(log(V(-14.2, 7.15, 0), V(14.2, 7.15, 0), 0.28, 0.28, 7, D, CUT));
  for (let i = 0; i < 8; i++) { const x = -10.8 + i * 3.1 - (i > 3 ? 0.1 : 0); if (Math.abs(x) < 4.8) continue; f(beam(V(x, 7.2, 0), V(x + (x < 0 ? 1.7 : -1.7), 9.7, 0), 0.2, 0.22, 0x9a643d)); }
  f(G.box(9, 2.5, 0.3, D, D2), 0, 7.3, 0); for (const g of [-1, 1]) K.add(sign('forest', 8.5, 2.125), c.x + Math.sin(c.h) * 0.17 * g, c.y + 8.56, c.z + Math.cos(c.h) * 0.17 * g, g > 0 ? c.h : c.h + Math.PI, 'signs', { cast: false });
}
