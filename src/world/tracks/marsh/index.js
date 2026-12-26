// هور الصباح: sunrise over the marshes. Reed halls, wooden bridges, boats and buffalo. Everything here is our own design.
import * as THREE from 'three';
import { G, join, rng, shade } from '../../core/kit.js';
import { buildDeck } from '../../core/deck.js';
import { hall, hut, boat, reedGeo, palmGeo, buffalo, lantern, heronMonument, sailboat, market, egret } from './things.js';

const C = { reed: 0xd9b45c, reedDark: 0xa67c36, reedLight: 0xf0d58a, green: 0x7fa646, greenLight: 0xb4c95a, greenDeep: 0x4d7c3e, mud: 0xa98459, wood: 0xa9713f, woodDark: 0x6b4327, plank: 0xc99a63, plankB: 0xb98650, coral: 0xff6f59, teal: 0x17a79b, cream: 0xfff0d2, gold: 0xffc64a };
const dir = new THREE.Vector3(-0.62, 0.4, -0.52).normalize();
export const look = {
  sky: { top: 0x5a8fd6, mid: 0xf6b9a4, low: 0xffe3b0, sun: 0xffe2a0, dir, veil: 0.55, disc: 2.6 }, haze: 0xffd6b0, fog: [120, 760], haze2: { 2: [110, 700], 3: [100, 620], 4: [100, 620], 5: [90, 540], 6: [90, 540] },
  clouds: { top: 0xffe9d6, low: 0xe39aa6, count: 14, lift: 10 }, light: { sun: 0xffc98a, power: 3.3, sky: 0xffd9d0, earth: 0x8f8a5a, fill: 1.35 }, floor: 0x9a8a5c, reflect: 0.4, exposure: 1.02,
  road: { asphalt: 0xcaa677, line: 0xb48d5c, shoulder: 0x9c7a50, dash: null, kerbA: C.teal, kerbB: C.cream, start: false }, fx: { dirt: 0x9c7a4c, path: C.reed, log: C.reed, logDark: C.reedDark, stone: C.reedLight, stoneDark: C.reedDark, ramp: C.teal, rampAlt: C.cream, rampEdge: C.coral, flag: C.gold },
  water: { col: 0x57b9b4, deep: 0x1f7f8f, foam: 0xfff1da, sky: 0xffc9b0 },
};
const c0 = new THREE.Color(), c1 = new THREE.Color(), mix = (a, b, t) => c0.set(a).lerp(c1.set(b), Math.max(0, Math.min(1, t))).getHex();
export function tint(x, z, y, slope, road, L) {
  const n = L.fbm(x / 22, z / 22, 3) + 0.5; let c = mix(C.greenLight, C.green, n * 1.3); c = mix(C.mud, c, L.smooth(0.1, 0.9, y - n * 0.4)); if (y < -0.3) c = mix(c, 0x3f7f78, 0.7);
  return road < 14 ? mix(0x9d8450, c, L.smooth(9.5, 14, road)) : c;
}
export const moverModel = kind => (kind === 'buffalo' ? buffalo(C) : null);

export default async function build(k) {
  const { L, T } = k, r = rng(41), low = k.quality === 'low', W = T.wall, deck = s => L.onDeck(((s % T.length) + T.length) % T.length), crossing = (x, z, m) => k.roadDist(x, z) < W + m;
  // ---- bridges: planks on the road, body below, lantern posts
  for (const [s0, s1] of L.DECKS) {
    k.along(s0, s1, [[T.half - 0.05, 0.035], [-T.half + 0.05, 0.035]], (s, i) => [C.plank, C.plankB, 0xd3a670][(i * 7 + (i >> 2)) % 3], { mat: 'road', step: 1.25, cast: false });
    for (const e of [1, -1]) k.along(s0, s1, [[e * (T.half - 0.1), 0.05], [e * (T.half - 0.5), 0.05]].sort((a, b) => b[0] - a[0]), C.cream, { mat: 'road', step: 4, cast: false });
    buildDeck(k, [s0, s1], { beam: C.wood, under: C.woodDark, pillar: 0x86583a, pillarDark: 0x4a3020, gap: 13 });
  }
  // ---- the road on land: beaten earth with cart ruts, reed mats laid across it, and a woven border
  const T2 = T.length, land = s => !deck(s), ruts = [[-5.1, 0.55], [-2.5, 0.62], [2.5, 0.62], [5.1, 0.55]];
  for (const [d, w] of ruts) k.along(0, T2, [[d + w, 0.034], [d - w, 0.034]], (s, i) => [0xb58e5e, 0xae8757, 0xba9465][(i * 5 + (i >> 1)) % 3], { mat: 'road', step: 4, cast: false, gaps: s => !land(s) });
  for (let s = 30; s < T2 - 10; s += 30) { if (!land(s) || !land(s + 4) || !land(s - 1)) continue; const half = T.half - 0.75; k.along(s, s + 3.6, [[half, 0.05], [half - 0.7, 0.055], [half - 1.4, 0.055], [1.4, 0.06], [-1.4, 0.06], [-half + 1.4, 0.055], [-half + 0.7, 0.055], [-half, 0.05]], (q, i, j) => (j === 0 || j === 6 ? C.teal : j === 1 || j === 5 ? C.cream : i % 2 ? C.reedLight : 0xdcb869), { mat: 'road', step: 0.6, cast: false }); }
  for (const e of [1, -1]) { const a = e * (T.half - 0.02), b = e * (T.half - 0.62), pr = e > 0 ? [[a, 0.045], [b, 0.045]] : [[b, 0.045], [a, 0.045]]; k.along(0, T2, pr, (s, i) => [C.coral, C.cream, C.teal, C.cream][i % 4], { mat: 'road', step: 1.5, cast: false, gaps: s => !land(s) }); }
  // ---- the edge: posts with two ropes on land, a railing on bridges
  const post = join([G.cyl(0.17, 0.13, 1.5, 7, C.wood, C.woodDark), G.cyl(0.21, 0.21, 0.24, 7, C.cream).translate(0, 1.18, 0)]), posts = [];
  for (const e of [1, -1]) {
    for (let s = 1.5; s < T.length - 1; s += 3) { const p = T.at(s, e * (W + 0.35)); if (L.cutDist(p.x, p.z) < 6.6) continue; posts.push([p.x, p.y - 0.3, p.z, p.h]); }
    const open = s => { const p = T.at(s, e * (W + 0.35)); return L.cutDist(p.x, p.z) < 6.8; };
    for (const [y, col] of [[1.02, C.coral], [0.6, C.cream]]) { const d = e * (W + 0.35); k.along(0, T.length, [[d - 0.055, y - 0.05], [d - 0.055, y + 0.05], [d + 0.055, y + 0.05], [d + 0.055, y - 0.05], [d - 0.055, y - 0.05]], col, { step: 3, cast: false, gaps: open }); }
  }
  k.scatter(post, posts, 'solid', { cast: !low });
  // ---- start: an arch of reed bundles
  { const p = T.at(1); k.add(join([arch(W + 1.2, 8.6, 1.15, C), arch(W + 1.2, 8.6, 1.15, C).translate(0, 0, 2.6)]), p.x, p.y - 0.3, p.z, p.h);
    for (const e of [1, -1]) { const q = T.at(2.2, e * (W + 1.5)); k.solid(q.x, q.z, 2.6, 4, q.h, q.y, 8); }
    for (let i = 0; i < 15; i++) { const a = (i + 0.5) / 15 * Math.PI, x = Math.cos(a) * (W + 0.2), y = Math.sin(a) * 7.6; for (const z of [-0.75, 3.35]) k.add(G.extrude([[-0.62, 0], [0.62, 0], [0, -1.5]], 0.08, [C.coral, C.gold, C.teal][i % 3]), p.x - (-Math.cos(p.h)) * x + Math.sin(p.h) * z, p.y + y - 0.1, p.z - Math.sin(p.h) * x + Math.cos(p.h) * z, p.h, 'solid', { cast: false }); } }
  // ---- the great hall: the road runs right through it
  hall(k, L.S(7.25), L.S(8.05), C);
  // ---- plants
  const big = reedGeo(rng(3), low ? 7 : 13, 3.4, C, true), small = reedGeo(rng(5), low ? 5 : 9, 1.7, C, false), palm = palmGeo(rng(8), C), tall = [], bush = [], palms = [], lily = [];
  const put = (n, near, far, list, s0, s1, min) => { for (let i = 0; i < n; i++) { const s = r(0, T.length), e = r() < 0.5 ? -1 : 1, d = W + near + (far - near) * r() ** 1.7, p = T.at(s, e * d), g = L.terrainY(p.x, p.z); if (g < min || crossing(p.x, p.z, near - 0.3)) continue; const y = Math.max(g, -0.7); list.push([p.x, y - 0.1, p.z, r(0, 6.28), r(s0, s1), [0xffffff, 0xfff0c8, 0xe4f0c0, 0xffe2b0][Math.floor(r(0, 4))]]); } };
  put(1500 * k.dense, 1.6, 9, tall, 0.8, 1.5, -1.6); put(1500 * k.dense, 6, 40, tall, 0.85, 1.6, -1.6); for (let i = 0; i < 170 * k.dense; i++) { const s = r(0, T.length), p = T.at(s, (r() < 0.5 ? -1 : 1) * (W + r(5, 24))), g = L.terrainY(p.x, p.z); if (g > 0.5 && !crossing(p.x, p.z, 4)) palms.push([p.x, g - 0.1, p.z, r(0, 6.28)]); } put(1300 * k.dense, 1.2, 11, bush, 0.7, 1.3, -0.5);
  for (let i = 0; i < 1900 * k.dense; i++) { const x = r(L.WORLD.minX + 20, L.WORLD.maxX - 20), z = r(L.WORLD.minZ + 20, L.WORLD.maxZ - 20), g = L.terrainY(x, z); if (g < -1.3 || crossing(x, z, 3)) continue; (g > 0.9 && r() < 0.05 ? palms : tall).push([x, Math.max(g, -0.7) - 0.1, z, r(0, 6.28), r(0.8, 1.5), 0xffffff]); }
  for (let i = 0; i < 900 * k.dense; i++) { const s = r(0, T.length), p = T.at(s, (r() < 0.5 ? -1 : 1) * (W + r(3, 40))), g = L.terrainY(p.x, p.z); if (g > -0.8 || crossing(p.x, p.z, 1.5)) continue; lily.push([p.x, 0.03, p.z, r(0, 6.28), r(0.6, 1.5)]); }
  k.scatter(big, tall, 'leafcard', { cast: !low }); k.scatter(small, bush, 'leafcard', { cast: false }); k.scatter(palm, palms.map(p => [p[0], p[1], p[2], p[3], r(0.85, 1.3)]), 'leafcard');
  const pad = join([G.cyl(0.55, 0.5, 0.05, 9, 0x6fae4a, 0x4f8f3e), ...[0, 1, 2, 3, 4].map(i => G.cone(0.11, 0.3, 4, 0xff9fbe, 0xffe2ea).rotateZ(0.6).rotateY(i * 1.256).translate(0.2, 0.06, 0)), G.ball(0.07, 0, C.gold).translate(0.2, 0.18, 0)]); k.scatter(pad, lily, 'solid', { cast: false });
  // ---- reed villages on small islands, with their boats
  const free = (x, z, m) => k.roadDist(x, z) > W + m && L.cutDist(x, z) > 8 + m, floats = [], village = (x, z, n, spread, seed) => {
    const q = rng(seed); for (let i = 0, t = 0; i < n && t < 60; t++) { const a = q(0, 6.283), d = Math.sqrt(q()) * spread, X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d; if (!free(X, Z, 9) || floats.some(f => Math.hypot(f[0] - X, f[1] - Z) < 15)) continue; floats.push([X, Z]); const g = Math.max(0.35, L.terrainY(X, Z) + 0.2), h = q(0, 6.28), s = q(0.85, 1.25);
      k.add(G.cyl(8.5 * s, 7.6 * s, g + 1.6, 12, C.reedLight, C.reedDark), X, -1.3, Z, h, 'ground'); k.add(hut(q, C), X, g, Z, h, 'solid', { s }); lantern(k, X + Math.cos(h) * 5.8 * s, g, Z - Math.sin(h) * 5.8 * s, C); boat(k, X + Math.cos(h + 2) * 11 * s, 0.05, Z - Math.sin(h + 2) * 11 * s, q(0, 6.28), C, q); i++; } };
  village(-190, 60, 4, 34, 1); village(-140, 130, 5, 46, 2); village(170, 20, 6, 48, 3); village(205, 82, 3, 28, 4); village(20, 130, 4, 34, 5); village(-20, -110, 6, 52, 6); village(90, -190, 4, 40, 7); village(345, -40, 4, 34, 8); village(-350, 20, 4, 40, 9); village(-90, 285, 5, 46, 10); village(330, 130, 3, 30, 11);
  village(-92, 176, 4, 30, 12); village(-20, 175, 4, 32, 13); village(150, -150, 3, 26, 14); village(240, -160, 4, 34, 15); village(-300, -140, 4, 34, 16); village(-150, -20, 4, 30, 17); village(130, 165, 4, 30, 18); village(320, 40, 3, 26, 19);
  // landmarks: the woven heron by the crossing, sails far and near, the floating market along the start
  k.add(heronMonument(C), -52, 0, 66 - 74, 2.5); for (const [x, z, h] of [[60, 118, 0.8], [215, -20, 2.2], [-120, 40, 1.2], [-20, -190, 0.3], [330, -170, 1.9], [-360, 110, 2.8], [150, 230, 1.1], [-200, 300, 0.2], [370, 120, 2.4], [20, 260, 1.7], [-330, -190, 0.9], [185, 60, 0.4]]) if (free(x, z, 8) && L.terrainY(x, z) < -1) k.add(sailboat(C, r), x, 0.1, z, h);
  for (const e of [1, -1]) for (let s = 22; s < 128; s += 15) { const p = T.at(s + e * 3, e * (W + 9 + r(0, 4))); if (!free(p.x, p.z, 4)) continue; k.add(market(C, r), p.x, Math.max(0.15, L.terrainY(p.x, p.z) + 0.3), p.z, p.h + r(-0.3, 0.3)); }
  const wade = []; for (let i = 0; i < 150 * k.dense; i++) { const s = r(0, T.length), p = T.at(s, (r() < 0.5 ? -1 : 1) * (W + r(4, 28))), g = L.terrainY(p.x, p.z); if (g > -0.9 && g < 0.5 && !crossing(p.x, p.z, 3)) wade.push([p.x, Math.max(g, -0.5), p.z, r(0, 6.28), r(1, 1.5)]); } k.scatter(egret(), wade, 'solid', { cast: false });
  // boats and anglers' poles near the road
  for (let i = 0; i < 26; i++) { const s = r(0, T.length), p = T.at(s, (r() < 0.5 ? -1 : 1) * (W + r(9, 26))); if (L.terrainY(p.x, p.z) > -1 || !free(p.x, p.z, 6)) continue; boat(k, p.x, 0.05, p.z, r(0, 6.28), C, r); }
  // lanterns along the high bridge and through the bends
  for (const [s0, s1] of L.DECKS) for (let s = s0 + 5; s < s1; s += 16) for (const e of [1, -1]) { const p = T.at(s, e * (W + 0.8)); lantern(k, p.x, p.y - 0.2, p.z, C); }
  // bend signs: woven boards with an arrow
  const arrow = G.extrude([[-0.9, -0.28], [0.1, -0.28], [0.1, -0.75], [1, 0], [0.1, 0.75], [0.1, 0.28], [-0.9, 0.28]], 0.1, C.cream);
  for (let i = 0; i < T.N; i += 5) { const cv = T.curv[i]; if (Math.abs(cv) < 0.022) continue; const s = i * T.ds, e = cv > 0 ? -1 : 1, p = T.at(s, e * (W + 2)); if (deck(s) || crossing(p.x, p.z, 1) || L.cutDist(p.x, p.z) < 8) continue; const h = p.h + e * (Math.PI / 2 + 0.55); k.add(G.round(3, 2.1, 0.25, 0.1, C.coral, shade(C.coral, -0.2)), p.x, p.y + 0.7, p.z, h); k.add(e < 0 ? arrow : arrow.clone().rotateZ(Math.PI), p.x + Math.sin(h) * 0.17, p.y + 1.75, p.z + Math.cos(h) * 0.17, h, 'solid', { cast: false }); for (const a of [-1.1, 1.1]) k.add(G.cyl(0.12, 0.1, 1.4, 6, C.woodDark), p.x + Math.cos(h) * a, p.y - 0.4, p.z - Math.sin(h) * a); }
  // ---- buffalo that only look on, and birds in the sunrise
  const still = buffalo(C).object; still.updateMatrixWorld(true); const parts = []; still.traverse(o => { if (o.isMesh) parts.push(o.geometry.clone().applyMatrix4(o.matrixWorld)); }); const cow = join(parts), herd = [];
  for (const [x, z] of [[-205, 40], [110, 40], [235, 60], [-60, -90], [20, 170], [-260, 60]]) for (let i = 0; i < 3; i++) { const X = x + r(-14, 14), Z = z + r(-14, 14); if (!free(X, Z, 5)) continue; herd.push([X, Math.max(L.terrainY(X, Z), -0.95), Z, r(0, 6.28), r(0.9, 1.1)]); }
  k.scatter(cow, herd, 'solid');
  const wing = new THREE.BufferGeometry(); wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.5, 0, 0, -0.4, 1.7, 0.35, -0.15, 0, 0, 0.5, -1.7, 0.35, -0.15, 0, 0, -0.4], 3)); wing.setAttribute('color', new THREE.Float32BufferAttribute(Array(18).fill(0.98), 3)); wing.computeVertexNormals();
  const flock = new THREE.InstancedMesh(wing, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, color: 0xfff4ea }), 27), M = new THREE.Matrix4(), e = new THREE.Euler(), q = new THREE.Quaternion(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1); flock.frustumCulled = false; flock.userData.bystander = true; k.group.add(flock);
  const seat = Array.from({ length: 27 }, (_, i) => [Math.floor(i / 9), i % 9]);
  const fly = (dt, t) => { seat.forEach(([g, i], n) => { const a = t * 0.05 + g * 2.1, R = 150 + g * 55, side = (i % 2 ? 1 : -1) * Math.ceil(i / 2), x = Math.cos(a) * R - Math.sin(a) * -Math.abs(side) * 2.6 + Math.cos(a) * side * 2.4, z = Math.sin(a) * R + Math.cos(a) * -Math.abs(side) * 2.6 + Math.sin(a) * side * 2.4; one.set(1, 1 + Math.sin(t * 7 + n) * 2.2, 1); flock.setMatrixAt(n, M.compose(v.set(x, 34 + g * 9 + Math.sin(t + n) * 0.6, z), q.setFromEuler(e.set(0, -a + Math.PI, 0)), one)); }); flock.instanceMatrix.needsUpdate = true; };
  fly(0, 0); k.animate(fly);
}
function arch(R, H, w, C) { // a bundle of reeds bent into a half ring
  const n = 14, list = []; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI, b = ((i + 1) / n) * Math.PI, x0 = Math.cos(a) * R, y0 = Math.sin(a) * H, x1 = Math.cos(b) * R, y1 = Math.sin(b) * H, l = Math.hypot(x1 - x0, y1 - y0), t = w * (1.15 - 0.35 * Math.sin((a + b) / 2)); list.push(G.cyl(t, t, l * 1.08, 8, i % 2 ? C.reed : C.reedLight).translate(0, -l * 0.54, 0).rotateZ(Math.atan2(y1 - y0, x1 - x0) - Math.PI / 2).translate((x0 + x1) / 2, (y0 + y1) / 2, 0), G.cyl(t * 1.12, t * 1.12, 0.22, 8, C.coral).rotateZ(Math.atan2(y1 - y0, x1 - x0) - Math.PI / 2).translate(x1, y1, 0)); } return join(list);
}
export { arch };
