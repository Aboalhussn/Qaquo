import * as THREE from 'three';
import { G, join, paint, rng } from '../../core/kit.js';
import { arch } from './index.js';
// A reed hall over the road from s0 to s1: thick arches, a woven skin between them, open ends with a lattice above.
export function hall(k, s0, s1, C) {
  const T = k.T, R = T.wall + 2.6, H = 12.5, ribs = Math.round((s1 - s0) / 6.5), one = arch(R, H, 1.05, C);
  for (let i = 0; i <= ribs; i++) { const s = s0 + ((s1 - s0) * i) / ribs, p = T.at(s); k.add(one, p.x, p.y - 0.6, p.z, p.h); for (const e of [1, -1]) { const q = T.at(s, e * R); k.solid(q.x, q.z, 2.2, 2.2, q.h, q.y, 10); } }
  const n = 16, skin = Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI * (i / n); return [Math.cos(a), Math.sin(a)]; });
  const band = (scale, from, to, mat, flip) => { const pr = skin.slice(from, to + 1).map(([x, y]) => [x * R * scale, y * H * scale - 0.6]); k.along(s0 - 1.2, s1 + 1.2, flip ? pr.reverse() : pr, (s, i, j) => ((i + j) % 2 ? C.reed : (i * 5 + j * 3) % 7 < 3 ? C.reedLight : 0xcfa550), { step: 1.6, mat }); };
  band(1.03, 0, 6, 'solid', true); band(1.03, 10, 16, 'solid', true); band(1.0, 0, 6, 'solid', false); band(1.0, 10, 16, 'solid', false);          // two sides, seen from out and in; the top stays open for the light
  for (const j of [6, 8, 10]) { const [x, y] = skin[j]; const d = x * R, h = y * H - 0.6; k.along(s0 - 1.2, s1 + 1.2, [[d - 0.4, h - 0.3], [d - 0.4, h + 0.35], [d + 0.4, h + 0.35], [d + 0.4, h - 0.3], [d - 0.4, h - 0.3]], C.reedDark, { step: 4 }); }
  for (const s of [s0 - 1.4, s1 + 1.4]) { const p = T.at(s); for (let i = -4; i <= 4; i++) { const x = i * R * 0.19, top = Math.sqrt(Math.max(0, 1 - (x / R) ** 2)) * H - 0.9, base = 8.2; if (top > base) k.add(G.cyl(0.18, 0.18, top - base, 6, C.reedLight, C.reed), p.x + Math.cos(p.h) * x, p.y + base, p.z - Math.sin(p.h) * x); } k.add(G.box(R * 1.45, 0.5, 0.5, C.coral), p.x, p.y + 8, p.z, p.h); }
  for (let i = 0; i < ribs; i++) { const s = s0 + ((i + 0.5) / ribs) * (s1 - s0), p = T.at(s); k.add(G.cyl(0.05, 0.05, 2.2, 4, C.woodDark), p.x, p.y + 9.6, p.z); k.add(G.ball(0.62, 1, 0xffd98a), p.x, p.y + 9.2, p.z, 0, 'glow', { s: [1, 1.25, 1] }); }
}
export function hut(r, C) { // a small vaulted house, about 9 x 6 x 4.4
  const L = 8.4, R = 2.9, H = 4.2, list = [], n = 9, pos = [], col = [], a = new THREE.Color(), out = (i, j, m) => { const t = (i / n) * Math.PI; return [Math.cos(t) * R, Math.sin(t) * H, -L / 2 + (j / m) * L]; };
  for (let j = 0; j < 7; j++) for (let i = 0; i < n; i++) { const A = out(i, j, 7), B = out(i + 1, j, 7), D = out(i, j + 1, 7), E = out(i + 1, j + 1, 7); pos.push(...A, ...B, ...D, ...B, ...E, ...D); a.set((i + j) % 2 ? C.reed : C.reedLight); for (let q = 0; q < 6; q++) col.push(a.r, a.g, a.b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); list.push(g);
  for (const z of [-L / 2, -L / 6, L / 6, L / 2]) list.push(arch(R + 0.15, H + 0.15, 0.3, C).translate(0, 0, z));
  for (const e of [1, -1]) { const s = new THREE.Shape(Array.from({ length: 11 }, (_, i) => { const t = (i / 10) * Math.PI; return new THREE.Vector2(Math.cos(t) * R, Math.sin(t) * H); })), w = paint(new THREE.ShapeGeometry(s), C.reedLight, C.reedDark); if (e < 0) w.rotateY(Math.PI); list.push(w.translate(0, 0, e * (L / 2 - 0.05)), G.round(1.5, 2.3, 0.2, 0.08, 0x5a3a24).translate(0, 0, e * (L / 2)), G.box(1.9, 0.25, 0.4, r() < 0.5 ? C.coral : C.teal).translate(0, 2.35, e * (L / 2))); }
  return join(list);
}
export function boat(k, x, y, z, ry, C, r) { // long and thin with high ends
  const n = 9, L = 6.4, pos = [], idx = [], P = i => { const u = (i / n) * 2 - 1, w = 0.72 * Math.sqrt(Math.max(0, 1 - u ** 4)) + 0.03, y0 = -0.12 + 1.15 * Math.abs(u) ** 3.2; return [[-w, y0 + 0.5, u * L / 2], [-w * 0.6, y0, u * L / 2], [w * 0.6, y0, u * L / 2], [w, y0 + 0.5, u * L / 2]]; };
  for (let i = 0; i <= n; i++) pos.push(...P(i).flat()); for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { const a = i * 4 + j, b = a + 1, c = a + 4, d = c + 1; idx.push(a, c, b, b, c, d, a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); const h = g.toNonIndexed(); h.computeVertexNormals(); paint(h, 0x5b3a28, 0x3a251b);
  const list = [h, G.box(1.15, 0.08, 0.35, C.wood).translate(0, 0.32, 0.9), G.box(1.15, 0.08, 0.35, C.wood).translate(0, 0.32, -0.9)]; if (r() < 0.6) list.push(G.cyl(0.05, 0.04, 5, 5, C.reedLight).rotateX(1.35).translate(0.2, 0.45, -2)); if (r() < 0.6) list.push(...[0, 1, 2].map(i => G.cyl(0.16, 0.13, 2.2, 6, C.green, C.greenDeep).rotateX(Math.PI / 2).translate((i - 1) * 0.3, 0.4 + (i % 2) * 0.12, -1.1)));
  k.add(join(list), x, y, z, ry);
}
export function reedGeo(r, n, h, C, heads) { // a clump: bent blades, a few with a plume
  const pos = [], col = [], a = new THREE.Color(), b = new THREE.Color();
  for (let i = 0; i < n; i++) { const t = r(0, 6.283), d = r(0, 0.75), x = Math.cos(t) * d, z = Math.sin(t) * d, H = h * r(0.65, 1.1), lean = r(0.12, 0.55), lx = Math.cos(t) * lean * H * 0.4, lz = Math.sin(t) * lean * H * 0.4, w = r(0.07, 0.13) * (heads ? 1.3 : 1), px = -Math.sin(t + 0.6) * w, pz = Math.cos(t + 0.6) * w;
    a.set(C.greenDeep); b.set(r() < 0.55 ? C.reed : C.greenLight); const m = [x + lx * 0.35, H * 0.6, z + lz * 0.35], q = [x + lx, H, z + lz], put = (p, u) => { pos.push(...p); const c = a.clone().lerp(b, u); col.push(c.r, c.g, c.b); };
    const A = [x - px, 0, z - pz], B = [x + px, 0, z + pz], D = [m[0] - px, m[1], m[2] - pz], E = [m[0] + px, m[1], m[2] + pz]; put(A, 0); put(B, 0); put(D, 0.6); put(B, 0); put(E, 0.6); put(D, 0.6); put(D, 0.6); put(E, 0.6); put(q, 1);
    if (heads && i % 3 === 0) { const f = 0.17, c = new THREE.Color(0xf6dfb4), g = (p) => { pos.push(...p); col.push(c.r, c.g, c.b); }; for (const [ux, uz] of [[f, 0], [0, f]]) { g([q[0] - ux, H - 0.1, q[2] - uz]); g([q[0] + ux, H - 0.1, q[2] + uz]); g([q[0], H + 0.75, q[2]]); g([q[0] + ux, H - 0.1, q[2] + uz]); g([q[0] - ux, H - 0.1, q[2] - uz]); g([q[0], H - 0.4, q[2]]); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); return g; // lit from above like the ground, so a clump never shows black blades
}
export function palmGeo(r, C) {
  const list = [], H = 9; for (let i = 0; i < 7; i++) list.push(G.cyl(0.42 - i * 0.025, 0.36 - i * 0.025, H / 7 + 0.1, 7, 0x9a7048, 0x6d4a30).translate(Math.sin(i / 7) * i * 0.13, (i * H) / 7, 0));
  const top = [Math.sin(1) * 0.9, H, 0]; for (let i = 0; i < 13; i++) { const a = (i / 13) * 6.283, len = r(3.4, 4.2), up = i % 2 ? 0.9 : 0.35, pos = [], n = 5, at = u => [Math.cos(a) * len * u, up * Math.sin(u * 2.2) * 1.5 - u * u * 2.3, Math.sin(a) * len * u]; for (let j = 0; j < n; j++) for (const e of [1, -1]) { const p = at(j / n), q = at((j + 1) / n), w = 0.62 * Math.sin(Math.PI * (0.15 + 0.8 * (j / n))), w1 = 0.62 * Math.sin(Math.PI * Math.min(1, 0.15 + 0.8 * ((j + 1) / n))), sx = -Math.sin(a) * e, sz = Math.cos(a) * e; pos.push(...p, ...q, p[0] + sx * w, p[1] - 0.28 * w, p[2] + sz * w, ...q, q[0] + sx * w1, q[1] - 0.28 * w1, q[2] + sz * w1, p[0] + sx * w, p[1] - 0.28 * w, p[2] + sz * w); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); list.push(paint(g, i % 3 ? 0x6f9c3f : 0x92b84a).translate(...top)); }
  for (let i = 0; i < 4; i++) list.push(G.ball(0.35, 1, 0xd9812f).scale(1, 1.4, 1).translate(top[0] + Math.cos(i * 1.6) * 0.5, H - 0.55, Math.sin(i * 1.6) * 0.5)); return join(list);
}
export function lantern(k, x, y, z, C) {
  k.add(G.cyl(0.13, 0.1, 3.4, 6, C.wood, C.woodDark), x, y, z); k.add(G.cyl(0.42, 0.06, 0.4, 6, C.coral), x, y + 4.0, z); k.add(G.cyl(0.3, 0.36, 0.62, 6, 0xffdc92), x, y + 3.38, z, 0, 'glow', { cast: false });
}
export function buffalo(C) { // wide body, low head, horns that sweep back. Looks along -Z
  const hide = new THREE.MeshLambertMaterial({ vertexColors: true }), object = new THREE.Group(), dark = 0x4b4350, light = 0x6d6270, body = new THREE.Group(); object.add(body);
  const ball = (r, s, p, c = light, b = dark) => G.ball(r, 2, c, b).scale(...s).translate(...p);
  const trunk = join([ball(1, [0.98, 0.92, 1.55], [0, 1.6, 0.1]), ball(0.9, [0.9, 0.85, 0.85], [0, 1.75, -0.95]), ball(0.62, [0.8, 0.85, 1.05], [0, 1.75, -1.95]), ball(0.4, [0.85, 0.62, 0.8], [0, 1.5, -2.5], 0x8b7f88, light), ...[1, -1].flatMap(e => [ball(0.11, [1, 1, 1], [e * 0.42, 1.98, -2.2], 0xffffff, 0xffffff), ball(0.065, [1, 1, 1], [e * 0.48, 1.99, -2.27], 0x15121a, 0x15121a), ball(0.07, [1, 0.8, 0.6], [e * 0.15, 1.56, -2.83], 0x2b2530, 0x2b2530), ball(0.26, [1.3, 0.35, 0.7], [e * 0.78, 1.92, -1.75])]), ...[1, -1].flatMap(e => [0, 1, 2, 3].map(i => G.cyl(0.16 - i * 0.032, 0.13 - i * 0.032, 0.5, 6, i > 2 ? 0x2d2730 : 0xe7d9bd).rotateZ(-e * (1.35 - i * 0.5)).rotateX(0.5 + i * 0.12).translate(e * (0.36 + [0, 0.46, 0.8, 0.95][i]), 2.18 + [0, 0.1, 0.36, 0.75][i], -1.85 + i * 0.25))), G.cyl(0.05, 0.07, 1.1, 5, dark).rotateX(-0.25).translate(0, 0.95, 1.62), ball(0.13, [1, 1.5, 1], [0, 0.9, 1.68], 0x2b2530, 0x2b2530)]);
  body.add(new THREE.Mesh(trunk, hide)); const legs = [[-0.5, -0.8], [0.5, -0.8], [-0.5, 1], [0.5, 1]].map(([x, z], i) => { const m = new THREE.Mesh(join([G.cyl(0.2, 0.26, 1.2, 7, light, dark).translate(0, -1.2, 0), G.cyl(0.23, 0.2, 0.22, 7, 0x2b2530).translate(0, -1.22, 0)]), hide); m.position.set(x, 1.22, z); object.add(m); return m; });
  return { object, update(p, t) { object.rotation.y = p.h + Math.PI; const w = Math.sin(t * 5); legs.forEach((l, i) => { l.rotation.x = (i === 0 || i === 3 ? w : -w) * 0.45; }); body.position.y = Math.abs(w) * 0.05; body.rotation.z = w * 0.02; }, dispose() { object.traverse(o => o.geometry?.dispose()); hide.dispose(); } };
}
// ---- landmarks and life
export function heronMonument(C) { // a 20 m heron woven from reeds, on a round raft of bundles
  const list = [G.cyl(6.2, 5.6, 1.6, 14, C.reedLight, C.reedDark), G.cyl(6.4, 6.4, 0.35, 14, C.coral).translate(0, 1, 0)], seg = (a, b, r0, r1, c, d) => { const v = new THREE.Vector3(...b).sub(new THREE.Vector3(...a)), g = G.cyl(r0, r1, v.length(), 9, c, d); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize())); list.push(g.translate(...a)); }, ball = (r, s, p, c, d) => list.push(G.ball(r, 2, c, d).scale(...s).translate(...p));
  for (const e of [1, -1]) { seg([e * 1.1, 1.4, 0.2], [e * 0.9, 5.2, -0.5], 0.3, 0.24, C.wood, C.woodDark); seg([e * 0.9, 5.2, -0.5], [e * 0.9, 8.4, 0.3], 0.26, 0.42, C.wood, C.woodDark); ball(0.42, [1, 1, 1], [e * 0.9, 5.2, -0.5], C.coral, C.coral); }
  ball(3, [0.86, 0.82, 1.35], [0, 10.2, 0.8], C.cream, C.reed); for (const e of [1, -1]) { ball(2.7, [0.3, 0.66, 1.45], [e * 2.2, 10.6, 1.4], C.teal, 0x0f7a78); ball(2, [0.3, 0.5, 1.5], [e * 2.5, 9.9, 2.5], 0x0f7a78, 0x0b5560); }
  const N = [[0, 11.2, -2.4], [0, 13.2, -4], [0, 15.4, -3.8], [0, 17.2, -2.7], [0, 18.9, -3]]; for (let i = 0; i < 4; i++) { seg(N[i], N[i + 1], 1.05 - i * 0.18, 0.88 - i * 0.18, C.cream, 0xf3dfb4); ball(1 - i * 0.18, [1.06, 0.5, 1.06], N[i], C.gold, C.gold); }
  ball(1.05, [0.85, 0.85, 1.15], [0, 19.4, -3.4], C.cream, 0xf3dfb4); seg([0, 19.3, -4.2], [0, 18.7, -8.4], 0.42, 0.05, C.gold, C.coral); for (const e of [1, -1]) { ball(0.2, [1, 1, 1], [e * 0.72, 19.6, -4], 0x20242e, 0x20242e); } seg([0, 19.9, -2.8], [0, 21, 0.4], 0.26, 0.05, C.teal, 0x0f7a78); seg([0, 19.7, -2.6], [0, 20, 0.9], 0.24, 0.05, 0x0f7a78, 0x0f7a78);
  return join(list);
}
export function sailboat(C, r) { // wide wooden boat with one slanted sail
  const n = 10, L = 13, pos = [], idx = [], ring = i => { const u = (i / n) * 2 - 1, w = 2.1 * Math.sqrt(Math.max(0, 1 - Math.abs(u) ** 3)) + 0.05, y0 = -0.5 + 1.9 * Math.abs(u) ** 3; return [[-w, y0 + 1.6, u * L / 2], [-w * 0.55, y0, u * L / 2], [w * 0.55, y0, u * L / 2], [w, y0 + 1.6, u * L / 2]]; };
  for (let i = 0; i <= n; i++) pos.push(...ring(i).flat()); for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { const a = i * 4 + j, b = a + 1, c = a + 4, d = c + 1; idx.push(a, c, b, b, c, d, a, b, c, b, d, c); }
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g = g.toNonIndexed(); g.computeVertexNormals(); const hull = paint(g, 0xa3623a, 0x5a3322);
  const list = [hull, G.box(3.4, 0.12, 8, C.plank).translate(0, 0.7, 0), G.cyl(0.2, 0.12, 11, 7, C.wood, C.woodDark).translate(0, 0.4, -1)], col = [C.coral, C.cream, C.gold, C.teal][Math.floor(r(0, 4))], alt = col === C.cream ? C.coral : C.cream, S = [], K = [], a = new THREE.Color();
  for (let i = 0; i < 6; i++) { const at = (u, v) => [Math.sin(v * Math.PI) * 1.1 * (1 - u * 0.4), 2 + u * 9.4 - v * 0.6 * (1 - u), -3.6 + u * 2.6 + v * 6.8 * (1 - u)]; for (let j = 0; j < 5; j++) { const P = at(i / 6, j / 5), Q = at((i + 1) / 6, j / 5), R = at(i / 6, (j + 1) / 5), T = at((i + 1) / 6, (j + 1) / 5); a.set(i % 2 ? col : alt); for (const p of [P, R, Q, Q, R, T, P, Q, R, Q, T, R]) { S.push(...p); K.push(a.r, a.g, a.b); } } }
  const s = new THREE.BufferGeometry(); s.setAttribute('position', new THREE.Float32BufferAttribute(S, 3)); s.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); s.computeVertexNormals(); list.push(s);
  for (let i = 0; i < 4; i++) list.push(G.round(0.8, 0.7, 0.8, 0.12, [C.gold, C.green, C.coral, C.reed][i]).translate((i % 2) * 1.1 - 0.5, 0.8, 2 + (i >> 1) * 1.1)); return join(list);
}
export function market(C, r) { // a market boat: awning, baskets of fruit and fish
  const c = [C.coral, C.teal, C.gold][Math.floor(r(0, 3))], list = [G.round(3.2, 0.9, 7.4, 0.35, 0x8b5534, 0x5a3322).translate(0, -0.35, 0), G.box(2.7, 0.1, 6.8, C.plank).translate(0, 0.5, 0)];
  for (const [x, z] of [[-1.3, -2], [1.3, -2], [-1.3, 2], [1.3, 2]]) list.push(G.cyl(0.08, 0.08, 2.7, 5, C.wood).translate(x, 0.5, z));
  for (let i = 0; i < 8; i++) list.push(G.box(3.7, 0.12, 0.62, i % 2 ? C.cream : c).rotateX(0).translate(0, 3.15 + 0.28 * Math.sin((i / 7) * Math.PI), -2.17 + i * 0.62), G.extrude([[-0.31, 0], [0.31, 0], [0, -0.5]], 0.06, i % 2 ? C.cream : c).rotateY(Math.PI / 2).translate(1.85, 3.15, -2.17 + i * 0.62), G.extrude([[-0.31, 0], [0.31, 0], [0, -0.5]], 0.06, i % 2 ? C.cream : c).rotateY(Math.PI / 2).translate(-1.85, 3.15, -2.17 + i * 0.62));
  for (let i = 0; i < 6; i++) { const x = (i % 2) * 1.5 - 0.75, z = (i >> 1) * 1.7 - 1.7, f = [0xf2913d, 0x8fbf3f, 0xe5533d, 0xf7cf4a, 0xb9d2dc, 0xa64d7c][i]; list.push(G.cyl(0.42, 0.58, 0.5, 9, C.reed, C.reedDark).translate(x, 0.55, z)); for (let j = 0; j < 5; j++) list.push(G.ball(0.23, 1, f).translate(x + Math.cos(j * 1.256) * 0.25, 1.12, z + Math.sin(j * 1.256) * 0.25)); list.push(G.ball(0.25, 1, f).translate(x, 1.32, z)); }
  return join(list);
}
export const egret = () => join([G.ball(0.42, 1, 0xffffff, 0xe8dcd2).scale(0.75, 0.75, 1.35).translate(0, 1.25, 0.1), G.cyl(0.12, 0.08, 0.85, 6, 0xffffff).rotateX(-0.35).translate(0, 1.4, -0.4), G.ball(0.15, 1, 0xffffff).translate(0, 2.25, -0.72), G.cone(0.07, 0.5, 5, 0xffb02e).rotateX(-Math.PI / 2).translate(0, 2.22, -0.82), G.cyl(0.035, 0.035, 0.95, 4, 0x39343f).translate(0.13, 0, 0), G.cyl(0.035, 0.035, 0.95, 4, 0x39343f).translate(-0.13, 0, 0)]);
