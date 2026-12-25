// Two arms seen by their owner: one skinned mesh, one draw call, about 5000 triangles for both.
// createArms({ look }) -> { mesh, look, place(side, position, turn, elbow, pose), dispose() }. side 0 = right, 1 = left. Everything in the space of the mesh, metres.
// look = 0..5 (a character of the war mode) or an object like the ones in LOOKS; team = colour of the parts that carry the team.
import * as THREE from 'three';
import DATA from './hand-data.js';
import { BONES, REST, matrices, armSize } from './skeleton.js';
import { closeMaterial } from './material.js';
const TAU = Math.PI * 2, mix = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const raw = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), read = {};
const data = k => { if (read[k]) return read[k]; const d = DATA[k]; return (read[k] = { n: d.n, pos: new Int16Array(raw(d.pos).buffer), nor: new Int8Array(raw(d.nor).buffer), tone: raw(d.tone), si: raw(d.si), sw: raw(d.sw), idx: new Uint16Array(raw(d.idx).buffer), nail: d.nail }); };
// size = the hand against the bones · to = how far behind the wrist the skin shows · extras draw what is worn
export const LOOKS = [
  { skin: 0xd8a480, nail: 0xf0c3a4, to: 0.2, size: 1, worn: w => { w.sleeve(0.165, 0xfff1d2, { loose: 0.013, fold: 0.034, cuff: 0xf0dfba }); w.watch('L', 0x7a4527, 0xf2b43c, 0xfff8e6); w.ring('R', 3, 0xf2b43c); } },
  { glove: { base: 0xfbfaf4, palm: 0xd3e6dd, tip: 'T', strap: 0x2a3160 }, skin: 0xe9b287, to: 0.03, size: 1, worn: w => { w.sleeve(0.037, 0xffc531, { loose: 0.0185, fold: 0.03, cuff: 'T', stripe: 0x2a3160 }); w.band(0.013, 0.036, 0.0138, 0x2a3160); w.band(0.012, 0.009, 0.0149, 'T'); } },
  { skin: 0xe9bd9e, nail: 0xb5482e, henna: 0x9c3f22, to: 0.05, size: 0.96, worn: w => { w.sleeve(0.05, 0x1c8f8a, { loose: 0.02, fold: 0.03, cuff: 0xffeccb, pattern: 0xe8437a }); w.bangle(0.012, 0xffc531); w.bangle(0.0225, 0xffd25e); w.bangle(0.033, 0xffc531); w.ring('L', 3, 0xffc531, 0x1c8f8a); } },
  { skin: 0xe9ba9a, nail: 0xf6cfb8, flour: 1, to: 0.18, size: 1.06, worn: w => { w.sleeve(0.13, 0xfffaf0, { loose: 0.016, fold: 0.04, cuff: 0xf6ead6, piping: 0xd9743f }); } },
  { skin: 0xd8a582, nail: 0xeebfa0, grease: 0x3a3038, to: 0.5, size: 0.97, worn: w => { w.band(0.03, 0.036, 0.0046, 'T'); w.band(0.03, 0.007, 0.0054, 0xfff1d6); w.sleeve(0.36, 0xfff1d6, { loose: 0.02, fold: 0.02, cuff: 0xffb84a }); w.plaster('L', 1); } },
  { skin: 0xefc3a4, nail: 0xf9d8c4, to: 0.05, size: 0.99, worn: w => { w.sleeve(0.028, 0x7a5cff, { loose: 0.021, fold: 0.045, cuff: 0x5a3fd0, rib: 1, stripe: 0xa993ff }); w.led('L', 0.016, 0x1b1f33, 0x27d3e6); } },
];
const A = new THREE.Color(), B = new THREE.Color(), WARM = new THREE.Color();
const restM = matrices(REST), G = 0.62, SKIN = -1; // SKIN in the metal slot tells the material to light it like skin

function build(look, team) {
  const P = [], N = [], C = [], M = [], J = [], W = [], I = [], hex = c => (c === 'T' ? team : c);
  let side = 1, base = 0; // side 1 = right, -1 = left; base = first bone of that arm
  const vert = (p, n, c, rough, metal, j, w) => { P.push(p[0] * side, p[1], p[2]); N.push(n[0] * side, n[1], n[2]); C.push(c.r, c.g, c.b); M.push(rough, metal); for (let i = 0; i < 4; i++) { J.push(base + (j[i] || 0)); W.push(w[i] || 0); } return P.length / 3 - 1; };
  const tri = (a, b, c) => (side > 0 ? I.push(a, b, c) : I.push(a, c, b));
  // ring by ring round the arm: rows [z, lift over the skin], normals from the shape itself
  function wrap(rows, seg, colour, o = {}) {
    const R = rows.length, pt = (r, k) => { const [z, up] = rows[r], a = k / seg * TAU, [x, y] = armSize(z), l = typeof up === 'function' ? up(a) : up, c = Math.cos(a), s = Math.sin(a); return [c * (x + l), 0.001 + s * (y + l), z + (o.wave ? o.wave(a, r) : 0)]; }, bone = o.bone || (z => { const t = sm(-0.012, 0.022, z); return [[0, 1], [t, 1 - t]]; }); const at = 0;
    const seen = new Map(), cell = (r, k) => hex(typeof colour === 'function' ? colour((k + 0.5) / seg, r) : colour), corner = (r, k, c) => { k %= seg; const id = `${r},${k},${c}`; let v = seen.get(id); if (v !== undefined) return v; const p = pt(r, k), u = pt(r, k + 1), d = pt(r, k - 1), f = pt(Math.min(R - 1, r + 1), k), b = pt(Math.max(0, r - 1), k), e1 = u.map((v, i) => v - d[i]), e2 = f.map((v, i) => v - b[i]), n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], l = Math.hypot(...n) || 1, [j, w] = bone(p[2]); A.set(c); if (o.shade) A.multiplyScalar(o.shade(k / seg * TAU, r)); v = vert(p, n.map(v => v / l), A, o.rough ?? 0.85, o.metal ?? 0, j, w); seen.set(id, v); return v; };
    void at; for (let r = 0; r < R - 1; r++) for (let k = 0; k < seg; k++) { const q = cell(r, k), a = corner(r, k, q), b = corner(r, k + 1, q), c = corner(r + 1, k, q), d = corner(r + 1, k + 1, q); tri(a, b, c); tri(b, d, c); }
  }
  // a small solid riding on one bone; p = place in the space of that bone at rest
  const v3 = new THREE.Vector3(), n3 = new THREE.Vector3();
  function solid(g, mat, bone, colour, rough, metal) { const p = g.attributes.position, n = g.attributes.normal, at = []; for (let i = 0; i < p.count; i++) { v3.fromBufferAttribute(p, i).applyMatrix4(mat); n3.fromBufferAttribute(n, i).transformDirection(mat); A.set(hex(colour)); at.push(vert([v3.x, v3.y, v3.z], [n3.x, n3.y, n3.z], A, rough, metal, [bone], [1])); } const ix = g.index; for (let i = 0; i < (ix ? ix.count : p.count); i += 3) { const q = k => at[ix ? ix.getX(i + k) : i + k]; tri(q(0), q(1), q(2)); } }
  const my = S => (S === 'R') === (side > 0), HAND = new THREE.Matrix4();
  const w = {
    sleeve(from, c, { loose, fold, cuff, stripe, piping, pattern, rib }) {
      // the opening: rolled edge that turns inwards, then loose cloth with folds up the arm
      const wob = (z, a) => Math.sin(a * 2 + z * 60) * 0.0022 + Math.sin(a * 3 - z * 95 + side) * 0.0016, edge = [[from + 0.012, 0.001], [from + 0.002, loose * 0.55], [from, loose * 0.82], [from + 0.003, loose + 0.001], [from + fold * 0.5, loose + (rib ? -0.001 : 0.002)], [from + fold - 0.003, loose + (rib ? 0.0005 : 0.001)], [from + fold, loose - 0.003]];
      wrap(edge, 24, rib ? (t => (Math.floor(t * 24) % 2 ? cuff : c)) : cuff, { shade: (a, r) => [0.4, 0.5, 0.8, 1, 1, 0.98, 0.7][r], rough: 0.9 });
      if (piping !== undefined) wrap([[from + fold * 0.62, loose + 0.0022], [from + fold * 0.66, loose + 0.0034], [from + fold * 0.76, loose + 0.0034], [from + fold * 0.8, loose + 0.0018]], 20, piping, { rough: 0.8 });
      const z = [0, 0.012, 0.03, 0.05, 0.075, 0.105, 0.14, 0.175, 0.21, 0.28].map(q => from + fold - 0.002 + q).concat(0.72); wrap(z.map((q, r) => [q, a => loose * (r ? 1.05 : 0.7) + (r === 1 ? 0.004 : 0) + (r ? wob(q, a) + (r % 2 ? 0.0022 : -0.0012) : 0)]), 18, (t, r) => (stripe !== undefined && Math.abs(t - 0.25) < 0.05 ? stripe : pattern !== undefined && r % 3 === 1 && r < 9 ? pattern : c), { shade: (a, r) => (r % 2 ? 1.02 : 0.9) + 0.03 * Math.sin(a * 3) });
    },
    band(z, width, lift, c, rough = 0.8, metal = 0) { const h = width / 2; wrap([[z - h, lift > 0.01 ? 0.006 : lift * 0.35], [z - h + 0.0008, lift * 0.8], [z - h + 0.0028, lift], [z + h - 0.0028, lift], [z + h - 0.0008, lift * 0.8], [z + h, lift * 0.35]], 20, c, { rough, metal, shade: (a, r) => [0.6, 0.9, 1, 1, 0.9, 0.6][r] }); },
    bangle(z, c) { const r = 0.0026; wrap([0, 1, 2, 3, 4, 5].map(i => { const a = i / 5 * TAU; return [z - Math.cos(a) * r, 0.0032 + Math.sin(a) * r]; }), 22, c, { rough: 0.24, metal: 0.75, wave: a => Math.sin(a + z * 200) * 0.0016 }); },
    watch(S, strap, metal, face) { if (!my(S)) return; this.band(0.03, 0.021, 0.0046, strap, 0.7); const g = new THREE.CylinderGeometry(0.0155, 0.0165, 0.007, 20), f = new THREE.CircleGeometry(0.0128, 20).rotateX(-Math.PI / 2), hand1 = new THREE.BoxGeometry(0.0014, 0.0006, 0.0085).translate(0, 0, -0.0034), hand2 = new THREE.BoxGeometry(0.0062, 0.0006, 0.0014).translate(0.0026, 0, 0), y = 0.001 + 0.0195 + 0.0062, m = (dy = 0) => HAND.makeTranslation(0, y + dy, 0.03); solid(g, m(), 0, metal, 0.25, 0.7); solid(f, m(0.0037), 0, face, 0.4, 0); solid(hand1, m(0.0042), 0, 0x2b2430, 0.5, 0); solid(hand2, m(0.0042), 0, 0x2b2430, 0.5, 0); },
    led(S, z, c, light) { if (!my(S)) return; this.band(z, 0.014, 0.0046, c, 0.6); solid(new THREE.BoxGeometry(0.012, 0.0014, 0.0075), HAND.makeTranslation(0, 0.0252, z), 0, light, 0.4, 2); },
    ring(S, finger, c, stone) { if (!my(S)) return; const r = [0, 0.0109, 0.011, 0.0104, 0.0094][finger] * 0.985, m = HAND.copy(restM[finger * 3]).multiply(new THREE.Matrix4().makeTranslation(0, 0.0002, -0.0215)); solid(new THREE.TorusGeometry(r, 0.0013, 6, 18), m, 2 + finger * 3, c, 0.22, 0.75); if (stone !== undefined) solid(new THREE.OctahedronGeometry(0.0038, 1).scale(1, 0.7, 1).translate(0, r + 0.0008, 0), m, 2 + finger * 3, stone, 0.15, 0.1); },
    plaster(S, finger) { if (!my(S)) return; const m = HAND.copy(restM[finger * 3 + 1]).multiply(new THREE.Matrix4().makeTranslation(0, 0, -0.0135)); solid(new THREE.CylinderGeometry(0.0097, 0.0100, 0.0125, 14, 1, true).rotateX(-Math.PI / 2), m, 3 + finger * 3, 0xf6d9b4, 0.85, 0); solid(new THREE.BoxGeometry(0.0085, 0.0008, 0.0068), m.multiply(new THREE.Matrix4().makeTranslation(0, 0.0098, 0)), 3 + finger * 3, 0xffefd9, 0.85, 0); },
  };
  const D = data(look.glove ? 'glove' : 'hand'), S5 = 1 / 5e4;
  for (const s of [1, -1]) {
    side = s; base = s > 0 ? 0 : BONES; const to = look.to, map = new Int32Array(D.n * 3).fill(-1);
    const add = (i, zone = 0) => { const at = i + zone * D.n; if (map[at] >= 0) return map[at]; const p = [D.pos[i * 3] * S5, D.pos[i * 3 + 1] * S5, D.pos[i * 3 + 2] * S5], n = [D.nor[i * 3] / 127, D.nor[i * 3 + 1] / 127, D.nor[i * 3 + 2] / 127], ao = D.tone[i * 4] / 255, warm = D.tone[i * 4 + 1] / 255, tip = D.tone[i * 4 + 2], palm = D.tone[i * 4 + 3]; let rough = 0.56, metal = SKIN;
      if (look.glove) { const g = look.glove; A.set(hex([g.base, g.tip, g.palm][zone])); A.multiplyScalar(mix(0.5, 1, ao)); rough = 0.72; metal = 0; }
      else { A.set(look.skin); WARM.copy(A); WARM.r = Math.min(1, WARM.r * 1.04); WARM.g *= 0.78; WARM.b *= 0.74; A.lerp(WARM, warm * 0.6); B.copy(A).multiply(WARM.setRGB(0.52, 0.34, 0.33)); A.lerp(B, clamp((1 - ao) * 1.7)); if (look.henna && tip) A.lerp(B.set(look.henna), 0.7); const h = Math.abs(Math.sin(p[0] * 311 + p[2] * 197) * Math.cos(p[1] * 401 - p[2] * 233)); if (look.flour) A.lerp(B.set(0xfffaf2), clamp((h - 0.45) * 1.3) * (p[2] < -0.06 ? 0.62 : 0.2)); if (look.grease) A.lerp(B.set(look.grease), clamp((h - 0.62) * 2.2) * (p[2] < -0.05 ? 0.5 : 0.22)); }
      return (map[at] = vert(p, n, A, rough, metal, [D.si[i * 4], D.si[i * 4 + 1], D.si[i * 4 + 2]], [D.sw[i * 4] / 255, D.sw[i * 4 + 1] / 255, D.sw[i * 4 + 2] / 255])); };
    for (let t = 0; t < D.idx.length; t += 3) { const a = D.idx[t], b = D.idx[t + 1], c = D.idx[t + 2]; if (Math.min(D.pos[a * 3 + 2], D.pos[b * 3 + 2], D.pos[c * 3 + 2]) * S5 > to) continue; const z = !look.glove ? 0 : [a, b, c].every(v => D.tone[v * 4 + 2]) ? 1 : [a, b, c].every(v => D.tone[v * 4 + 3]) && D.nor[a * 3 + 1] + D.nor[b * 3 + 1] + D.nor[c * 3 + 1] < -200 ? 2 : 0; tri(add(a, z), add(b, z), add(c, z)); } // a glove changes colour along whole triangles: clean edges, no stains
    if (D.nail.length) for (let f = 0; f < 5; f++) { const at = []; for (let i = 0; i < 25; i++) { const o = (f * 25 + i) * 6, v = Math.floor(i / 5); A.set(look.nail); if (!look.henna && v === 4) A.lerp(B.set(0xfff6ea), 0.6); if (v === 0) A.multiplyScalar(0.86); at.push(vert(D.nail.slice(o, o + 3), D.nail.slice(o + 3, o + 6), A, 0.28, 0, [4 + f * 3], [1])); } for (let v = 0; v < 4; v++) for (let u = 0; u < 4; u++) { const a = at[v * 5 + u], b = at[v * 5 + u + 1], c = at[v * 5 + u + 5], d = at[v * 5 + u + 6]; tri(a, b, c); tri(b, d, c); } }
    look.worn?.(w);
  }
  const g = new THREE.BufferGeometry(), F = THREE.Float32BufferAttribute; g.setAttribute('position', new F(P, 3)); g.setAttribute('normal', new F(N, 3)); g.setAttribute('color', new F(C, 3)); g.setAttribute('aMat', new F(M, 2)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(J, 4)); g.setAttribute('skinWeight', new F(W, 4)); g.setIndex(I); void G; return g;
}
const cache = new Map();
const geometry = (look, team) => { if (typeof look !== 'number') return build(look, team); const k = `${look}|${team}`; if (!cache.has(k)) cache.set(k, build(LOOKS[look], team)); return cache.get(k); };

export function createArms({ look = 0, team = 0xff6b57 } = {}) {
  const L = typeof look === 'number' ? LOOKS[look] : look, bones = Array.from({ length: BONES * 2 }, () => new THREE.Bone()), inv = [];
  for (const s of [1, -1]) for (let i = 0; i < BONES; i++) { const m = new THREE.Matrix4(); if (i > 1) { m.copy(restM[i - 2]); if (s < 0) mirror(m); m.invert(); } inv.push(m); }
  const mesh = new THREE.SkinnedMesh(geometry(look, team), closeMaterial()), skeleton = new THREE.Skeleton(bones, inv); mesh.bindMode = THREE.DetachedBindMode; mesh.bind(skeleton, new THREE.Matrix4()); mesh.frustumCulled = false; mesh.name = 'fp-arms';
  // written straight into the bones, in the space of the mesh: they never join the scene
  const H = new THREE.Matrix4(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), size = new THREE.Vector3().setScalar(L.size || 1), links = Array.from({ length: 15 }, () => new THREE.Matrix4());
  return {
    mesh, look: L, get size() { return L.size || 1; },
    place(side, p, q, elbow, pose, scale = 1) {
      const o = side * BONES; H.compose(p, q, one.copy(size).multiplyScalar(scale)); bones[o + 1].matrixWorld.copy(H); matrices(pose, links); for (let i = 0; i < 15; i++) { if (side) mirror(links[i]); bones[o + 2 + i].matrixWorld.multiplyMatrices(H, links[i]); }
      // forearm: from the wrist towards the elbow, turned as the hand is turned
      Z.subVectors(elbow, p).normalize(); Y.set(0, 1, 0).applyQuaternion(q); X.crossVectors(Y, Z); if (X.lengthSq() < 0.02) X.set(1, 0, 0).applyQuaternion(q); X.normalize(); Y.crossVectors(Z, X); bones[o].matrixWorld.makeBasis(X, Y, Z).scale(one).setPosition(p);
    },
    dispose() { skeleton.dispose(); if (typeof look !== 'number') mesh.geometry.dispose(); },
  };
}
// The same matrix seen in a mirror that swaps left and right.
function mirror(m) { const e = m.elements; e[1] = -e[1]; e[2] = -e[2]; e[4] = -e[4]; e[8] = -e[8]; e[12] = -e[12]; return m; }
