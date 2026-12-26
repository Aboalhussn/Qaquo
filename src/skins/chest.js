// The three chests as models: reed (woven reeds of the marshes, tied with rope), copper (hammered, from the coppersmiths' market), babil (glazed lapis bricks with golden rosettes).
//   const c = createChest('reed', { quality }) -> { root, lid, open(0..1), light(colour, leak, beam), update(dt), dispose() }
// 2 wide, 1.3 deep, standing on y = 0, the front looks to +Z. Three draw calls: the body, the lid, and the light that comes out of it.
import * as THREE from 'three';
import { at, Bag, bagMaterial, mix, rand } from './kit.js';
const W = 2, D = 1.3, H = 0.88, PI = Math.PI, v3 = (x, y, z) => new THREE.Vector3(x, y, z);

// Sheets: (u, v, h) -> a point; u runs along, v up (over the lid: from the front edge to the back one), h stands out of it
const front = (w, h, z, y0 = 0) => (u, v, o) => v3((u - 0.5) * w, y0 + v * h, z + o), back = (w, h, z, y0 = 0) => (u, v, o) => v3((0.5 - u) * w, y0 + v * h, -z - o);
const right = (d, h, x, y0 = 0) => (u, v, o) => v3(x + o, y0 + v * h, (0.5 - u) * d), left = (d, h, x, y0 = 0) => (u, v, o) => v3(-x - o, y0 + v * h, (u - 0.5) * d);
const arch = (w, ry, rz) => (u, v, o) => { const a = PI * v; return v3((u - 0.5) * w, Math.sin(a) * (ry + o), Math.cos(a) * (rz + o)); };
// The round ends of an arched lid
function ends(b, w, ry, rz, color, metal, rough, n = 14) { for (const s of [1, -1]) for (let i = 0; i < n; i++) { const p = k => v3(s * w / 2, Math.sin(PI * k / n) * ry, Math.cos(PI * k / n) * rz), o = v3(s * w / 2, 0, 0), a = p(i), c = p(i + 1); s > 0 ? b.face(o, c, a, o, color, metal, rough) : b.face(o, a, c, o, color, metal, rough); } }
const quad = (b, P, u0, u1, v0, v1, h, color, metal, rough) => b.face(P(u0, v0, h), P(u1, v0, h), P(u1, v1, h), P(u0, v1, h), color, metal, rough);
// A raised pillow on a sheet: a flat top with four slanted sides
function pillow(b, P, u0, u1, v0, v1, e, f, h, color, metal = 0, rough = 0.7, dark = mix(color, 0x000000, 0.28)) {
  const lo = [P(u0, v0, 0), P(u1, v0, 0), P(u1, v1, 0), P(u0, v1, 0)], hi = [P(u0 + e, v0 + f, h), P(u1 - e, v0 + f, h), P(u1 - e, v1 - f, h), P(u0 + e, v1 - f, h)];
  b.face(...hi, color, metal, rough); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; b.face(lo[i], lo[j], hi[j], hi[i], i === 2 ? mix(color, 0xffffff, 0.16) : i === 0 ? dark : color, metal, rough); }
}
const rope = (b, r, x, y, z, o = {}, turns = 2) => { for (let i = 0; i < turns; i++) { const s = (i - (turns - 1) / 2) * 0.055; b.add(new THREE.TorusGeometry(r, 0.032, 5, 10), i % 2 ? 0xb8743c : 0x9a5a2a, at(x + (o.x || 0) * s, y + (o.y || 0) * s, z + (o.z || 0) * s, o.rx, o.ry, o.rz), 0, 0.9); } };

const MAKE = {
  reed(b, l, low) {
    const R = rand(77), tone = [0xe8c068, 0xf3d684, 0xd9ab4e, 0xefcd76, 0xcf9d44];
    // basket weave: small mats of three stems, lying and standing by turns
    const weave = (bag, P, nu, nv) => { for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const lie = (i + j) % 2, c = tone[(R() * 5) | 0]; for (let k = 0; k < 3; k++) { const a = k / 3 + 0.015, z = (k + 1) / 3 - 0.015, col = mix(c, k === 1 ? 0xfff0bd : 0x9a6a24, k === 1 ? 0.18 : 0.12 * R()); lie ? pillow(bag, P, i / nu, (i + 1) / nu, (j + a) / nv, (j + z) / nv, 0.09 / nu, 0.09 / nv, 0.045, col) : pillow(bag, P, (i + a) / nu, (i + z) / nu, j / nv, (j + 1) / nv, 0.09 / nu, 0.09 / nv, 0.045, col); } } };
    const w = W - 0.12, d = D - 0.12; b.box(w - 0.02, H, d - 0.02, 0x5b3514, 0, H / 2, 0); weave(b, front(w, H - 0.1, d / 2, 0.05), 12, 5); weave(b, right(d, H - 0.1, w / 2, 0.05), 7, 5); weave(b, left(d, H - 0.1, w / 2, 0.05), 7, 5); if (!low) weave(b, back(w, H - 0.1, d / 2, 0.05), 12, 5);
    // bundles of reeds hold the edges, like the posts of a marsh house
    const bundle = (bag, len, x, y, z, o = {}) => { const n = low ? 5 : 7; for (let i = 0; i < n; i++) { const a = i / n * PI * 2, r = 0.052, m = at(x, y, z, o.rx, o.ry, o.rz).multiply(at(Math.cos(a) * r, 0, Math.sin(a) * r)); bag.add(new THREE.CylinderGeometry(0.036, 0.036, len, 6), tone[i % 5], m); } };
    for (const x of [-1, 1]) for (const z of [-1, 1]) { bundle(b, H + 0.02, x * W / 2 - x * 0.06, H / 2, z * D / 2 - z * 0.06); for (const y of [0.13, 0.44, 0.75]) rope(b, 0.105, x * (W / 2 - 0.06), y, z * (D / 2 - 0.06), { rx: PI / 2, y: 1 }); }
    for (const y of [0.05, H - 0.03]) { for (const z of [-1, 1]) bundle(b, W - 0.2, 0, y, z * (D / 2 - 0.04), { rz: PI / 2 }); for (const x of [-1, 1]) bundle(b, D - 0.2, x * (W / 2 - 0.04), y, 0, { rx: PI / 2 }); } for (const x of [-0.5, 0.5]) for (const y of [0.05, H - 0.03]) rope(b, 0.1, x, y, D / 2 - 0.04, { ry: PI / 2, x: 1 }, 3);
    const ry = 0.52, rz = D / 2 - 0.06; ends(l, w - 0.04, ry - 0.02, rz - 0.02, 0xc9973f, 0, 0.9); for (const s of [1, -1]) for (let i = 1; i < 7; i++) { const a = PI * i / 7; l.add(new THREE.CylinderGeometry(0.03, 0.03, 0.93 * Math.hypot(Math.cos(a) * rz, Math.sin(a) * ry), 5), tone[i % 5], at(s * (w / 2 - 0.01), Math.sin(a) * ry * 0.48, Math.cos(a) * rz * 0.48, Math.atan2(Math.cos(a) * rz, Math.sin(a) * ry))); }
    weave(l, arch(w, ry, rz), 12, 9); l.box(w - 0.06, 0.02, D - 0.16, 0x5b3514, 0, 0.01, 0); for (const x of [-0.5, 0.5, -0.98, 0.98]) for (let i = 0; i < 2; i++) { const wide = Math.abs(x) > 0.9; for (let k = 0; k < (low ? 10 : 16); k++) { const n = low ? 10 : 16, a0 = PI * k / n, a1 = PI * (k + 1) / n, r = 0.075, am = (a0 + a1) / 2, L = PI * rz / n * 1.12; l.add(new THREE.CylinderGeometry(wide ? 0.05 : 0.034, wide ? 0.05 : 0.034, L, 6), wide ? tone[(k + i) % 5] : i ? 0xb8743c : 0x9a5a2a, at(x + (i - 0.5) * (wide ? 0.07 : 0.06), Math.sin(am) * (ry + r - 0.02), Math.cos(am) * (rz + r - 0.02), -am)); } }
    for (const z of [-1, 1]) bundle(l, W - 0.06, 0, 0.04, z * (D / 2 - 0.03), { rz: PI / 2 });
    // the clasp: a glazed tile with a wooden pin
    l.box(0.4, 0.46, 0.09, 0x18b7a6, 0, -0.04, D / 2 + 0.08, { bevel: 0.035, rough: 0.2 }); l.box(0.3, 0.36, 0.05, 0x35dccb, 0, -0.04, D / 2 + 0.115, { bevel: 0.02, rough: 0.15 }); l.add(new THREE.SphereGeometry(0.085, 10, 8), 0x7a3f1a, at(0, -0.06, D / 2 + 0.15, 0, 0, 0, [1, 1, 0.7]), 0, 0.4);
  },
  copper(b, l, low) {
    const R = rand(41), pits = []; for (let i = 0; i < 700; i++) pits.push([R() * 4, R() * 4, 0.7 + R() * 0.6]);
    // hammered: every blow left a shallow dent, dark in its middle and bright on its edge
    const beaten = (bag, P, W, H, off) => { const k = low ? 15 : 26, nu = Math.round(W * k), nv = Math.round(H * k), hs = [], nr = [], pt = (i, j) => P(i / nu, j / nv, hs[j * (nu + 1) + i]), ox = off * 2, oy = off * 1.7, near = pits.filter(q => q[0] > ox - 0.2 && q[0] < ox + W + 0.2 && q[1] > oy - 0.2 && q[1] < oy + H + 0.2);
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const x = ox + i / nu * W, y = oy + j / nv * H; let m = 9; for (const q of near) { const e = ((q[0] - x) ** 2 + (q[1] - y) ** 2) / q[2]; if (e < m) m = e; } hs.push(Math.min(0.03, m * 2.6)); }
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) nr.push(v3().subVectors(pt(Math.min(nu, i + 1), j), pt(Math.max(0, i - 1), j)).cross(v3().subVectors(pt(i, Math.min(nv, j + 1)), pt(i, Math.max(0, j - 1)))).normalize());
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const id = [j * (nu + 1) + i, j * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i]; bag.face(pt(i, j), pt(i + 1, j), pt(i + 1, j + 1), pt(i, j + 1), id.map(q => mix(0xa8481c, 0xf59a56, Math.min(1, 0.25 + hs[q] * 40))), low ? 0.8 : 0.55, 0.34, id.map(q => nr[q])); } };
    const w = W - 0.08, d = D - 0.08; b.box(w - 0.02, H - 0.02, d - 0.02, 0x5a2210, 0, H / 2, 0); beaten(b, front(w, H, d / 2), w, H, 0.1); beaten(b, right(d, H, w / 2), d, H, 0.4); beaten(b, left(d, H, w / 2), d, H, 0.7); if (!low) beaten(b, back(w, H, d / 2), w, H, 0.9);
    const G = { metal: low ? 0.9 : 0.7, rough: 0.25, bevel: 0.025 }, GOLD = 0xffb648, band = (bag, y, h) => { bag.box(W + 0.05, h, D + 0.05, GOLD, 0, y, 0, G); };
    band(b, 0.07, 0.14); band(b, H - 0.05, 0.1); for (const x of [-1, 1]) for (const z of [-1, 1]) b.box(0.2, H - 0.05, 0.2, 0xe89a3c, x * (W / 2 - 0.08), H / 2, z * (D / 2 - 0.08), G);
    const nail = (bag, x, y, z, m) => bag.add(new THREE.SphereGeometry(0.036, low ? 5 : 8, low ? 3 : 5), 0xffe2ac, m || at(x, y, z), 0.8, 0.2); for (let i = 0; i < 11; i++) { const x = -0.9 + i * 0.18; nail(b, x, 0.07, D / 2 + 0.03); if (Math.abs(x) > 0.3) nail(b, x, H - 0.05, D / 2 + 0.03); } for (let i = 0; i < 6; i++) for (const s of [-1, 1]) nail(b, s * (W / 2 + 0.03), 0.07, -0.45 + i * 0.18); for (const x of [-1, 1]) for (const y of [0.28, 0.48, 0.68]) nail(b, x * (W / 2 - 0.08), y, D / 2 + 0.03);
    for (const s of [-1, 1]) { b.add(new THREE.TorusGeometry(0.17, 0.035, 8, 18), GOLD, at(s * (W / 2 + 0.07), 0.42, 0, 0, PI / 2 + s * 0.25), 0.7, 0.25); b.add(new THREE.SphereGeometry(0.075, 10, 8), GOLD, at(s * (W / 2 + 0.02), 0.59, 0), 0.7, 0.25); }
    const ry = 0.55, rz = D / 2 - 0.05; beaten(l, arch(w, ry, rz), w, 1.75, 0.3);
    { const P = arch(w, ry, rz), q = (a, r, h) => P(0.5 + Math.sin(a) * r / w, 0.3 + Math.cos(a) * r / 1.75, h); for (const [r, h, c] of [[0.31, 0.04, 0xf3b040], [0.2, 0.06, 0x18b7a6]]) for (let i = 0; i < 16; i++) { const a = PI * i / 8, e = i % 2 ? 0.72 : 1, f = i % 2 ? 1 : 0.72, a1 = PI * (i + 1) / 8, m = v3().copy(q(0, 0, h + 0.012)); l.face(m, q(a1, r * f, h), q(a, r * e, h), m, c, r > 0.25 ? 0.7 : 0, 0.22); l.face(q(a, r * e, h), q(a1, r * f, h), q(a1, r * f * 1.06, 0), q(a, r * e * 1.06, 0), mix(c, 0, 0.3), 0.5, 0.3); } } ends(l, w, ry, rz, 0xcf7038, 0.6, 0.35, 18); l.box(W + 0.05, 0.09, D + 0.05, GOLD, 0, 0.045, 0, G);
    for (const x of [-0.72, 0.72]) for (let k = 0; k < 14; k++) { const a = PI * (k + 0.5) / 14; l.add(new THREE.BoxGeometry(0.15, 0.03, PI * 0.62 / 14 * 1.15), GOLD, at(x, Math.sin(a) * (ry + 0.03), Math.cos(a) * (rz + 0.03), PI / 2 - a), 0.7, 0.25); if (k % 2) nail(l, 0, 0, 0, at(x, Math.sin(a) * (ry + 0.05), Math.cos(a) * (rz + 0.05))); }
    // the lock: a round shield with a ring one could knock with
    l.add(new THREE.CylinderGeometry(0.25, 0.27, 0.07, 24), GOLD, at(0, -0.02, D / 2 + 0.06, PI / 2), 0.75, 0.22); l.add(new THREE.CylinderGeometry(0.17, 0.19, 0.05, 24), 0x18b7a6, at(0, -0.02, D / 2 + 0.1, PI / 2), 0, 0.15); l.add(new THREE.TorusGeometry(0.15, 0.034, 8, 22), 0xffe2ac, at(0, -0.1, D / 2 + 0.15, 0.18), 0.8, 0.2); l.add(new THREE.SphereGeometry(0.06, 10, 8), 0xffe2ac, at(0, 0.05, D / 2 + 0.14), 0.8, 0.2);
  },
  babil(b, l, low) {
    const R = rand(19), blue = [0x1d49c9, 0x163a9f, 0x2b69ea, 0x1a42b6, 0x3b86f5, 0x12307f], G = { metal: low ? 0.9 : 0.72, rough: 0.24, bevel: 0.02 }, GOLD = 0xffb21f;
    const wall = (bag, P, W, H, rows) => { const n = Math.round(W / 0.2); for (let j = 0; j < rows; j++) for (let i = -1; i < n + 1; i++) { const s = j % 2 ? 0.5 : 0, u0 = Math.max(0, (i + s) / n), u1 = Math.min(1, (i + 1 + s) / n); if (u1 - u0 < 0.012) continue; const g = 0.006 / W, k = 0.007 / H; pillow(bag, P, u0 + g, u1 - g, j / rows + k, (j + 1) / rows - k, 0.014 / W, 0.014 / H, 0.03, blue[(R() * 6) | 0], 0.05, 0.16); } };
    // daisies as on glazed walls: white petals, a golden heart
    const daisy = (bag, r, m) => { bag.add(new THREE.CylinderGeometry(r * 1.16, r * 1.2, 0.04, 24), GOLD, m.clone().multiply(at(0, 0, 0, PI / 2)), 0.7, 0.25); bag.add(new THREE.CylinderGeometry(r * 1.05, r * 1.05, 0.05, 24), 0x0f2560, m.clone().multiply(at(0, 0, 0.004, PI / 2)), 0, 0.2); for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2; bag.add(new THREE.SphereGeometry(1, 8, 5), 0xfff4da, m.clone().multiply(at(Math.sin(a) * r * 0.62, Math.cos(a) * r * 0.62, 0.03, 0, 0, -a, [r * 0.17, r * 0.38, 0.03])), 0, 0.25); } bag.add(new THREE.SphereGeometry(r * 0.27, 12, 8), GOLD, m.clone().multiply(at(0, 0, 0.035, 0, 0, 0, [1, 1, 0.5])), 0.7, 0.2); };
    const w = W - 0.06, d = D - 0.06; b.box(w - 0.01, H - 0.02, d - 0.01, 0x0f2560, 0, H / 2, 0); wall(b, front(w, H - 0.1, d / 2, 0.06), w, H, 7); wall(b, right(d, H - 0.1, w / 2, 0.06), d, H, 7); wall(b, left(d, H - 0.1, w / 2, 0.06), d, H, 7); if (!low) wall(b, back(w, H - 0.1, d / 2, 0.06), w, H, 7);
    b.box(W + 0.12, 0.13, D + 0.12, GOLD, 0, 0.065, 0, G); b.box(W + 0.06, 0.09, D + 0.06, GOLD, 0, H - 0.045, 0, G); for (const x of [-1, 1]) for (const z of [-1, 1]) { b.box(0.15, H, 0.15, GOLD, x * (W / 2 - 0.02), H / 2, z * (D / 2 - 0.02), G); b.box(0.24, 0.12, 0.24, 0xffcf5a, x * (W / 2 - 0.02), 0.04, z * (D / 2 - 0.02), G); }
    for (const x of [-0.6, 0.6]) daisy(b, 0.17, at(x, 0.44, D / 2 + 0.01)); for (const s of [-1, 1]) daisy(b, 0.17, at(s * (W / 2 + 0.01), 0.44, 0, 0, s * PI / 2));
    // the lid is a stepped tower top, with stepped battlements all round
    l.box(W + 0.1, 0.1, D + 0.1, GOLD, 0, 0.05, 0, G); l.box(w - 0.02, 0.3, d - 0.02, 0x0f2560, 0, 0.23, 0); wall(l, front(w, 0.26, d / 2, 0.1), w, 0.26, 2); wall(l, right(d, 0.26, w / 2, 0.1), d, 0.26, 2); wall(l, left(d, 0.26, w / 2, 0.1), d, 0.26, 2); l.box(W + 0.06, 0.07, D + 0.06, GOLD, 0, 0.39, 0, G);
    l.box(W - 0.42, 0.15, D - 0.42, 0x1d49c9, 0, 0.49, 0, { bevel: 0.02, rough: 0.2 }); l.box(W - 0.38, 0.05, D - 0.38, GOLD, 0, 0.57, 0, G); l.box(W - 0.86, 0.12, D - 0.74, 0x2b69ea, 0, 0.64, 0, { bevel: 0.02, rough: 0.2 }); l.box(W - 0.82, 0.04, D - 0.7, GOLD, 0, 0.71, 0, G);
    const step = (x, z, ry) => { const m = (o, y, wd, h) => l.add(new THREE.BoxGeometry(wd, h, 0.07), GOLD, at(x, y, z, 0, ry), 0.72, 0.24); m(0, 0.455, 0.19, 0.07); m(0, 0.52, 0.12, 0.07); m(0, 0.575, 0.055, 0.05); }; for (let i = 0; i < 8; i++) for (const z of [1, -1]) step(-0.9 + i * 0.257, z * (D / 2 - 0.02), 0); for (let i = 0; i < 4; i++) for (const x of [-1, 1]) step(x * (W / 2 - 0.02), -0.39 + i * 0.26, PI / 2);
    l.box(0.46, 0.5, 0.09, GOLD, 0, -0.02, D / 2 + 0.09, { ...G, bevel: 0.03 }); daisy(l, 0.15, at(0, 0.02, D / 2 + 0.14)); l.add(new THREE.SphereGeometry(0.1, 12, 10), 0xe0402a, at(0, 0.8, 0, 0, 0, 0, [1, 0.9, 1]), 0, 0.12); l.add(new THREE.CylinderGeometry(0.15, 0.19, 0.06, 16), GOLD, at(0, 0.74, 0), 0.72, 0.24);
  },
};
const HINGE = v3(0, H, -D / 2 + 0.03), cache = new Map();
function shapes(id, low) { const k = id + low; if (!cache.has(k)) { const b = new Bag(), l = new Bag(); MAKE[id](b, l, low); cache.set(k, [b.geometry(), l.geometry().translate(0, -0, D / 2 - 0.03)]); } return cache.get(k); }

// The light that comes out: thin sheets along the gap under the lid (leak), a wide beam over the open chest (beam), and the floor of light inside
let lightGeo = null; const lightShape = () => { if (lightGeo) return lightGeo; const p = [], u = [], k = [], q = (a, b, c, d, kind) => { for (const [v, x, y] of [[a, 0, 0], [b, 1, 0], [c, 1, 1], [a, 0, 0], [c, 1, 1], [d, 0, 1]]) { p.push(v.x, v.y, v.z); u.push(x, y); k.push(kind); } }, z = D / 2 + 0.085, x = W / 2 + 0.085, s = 0.62;
  q(v3(-x, H - s, z), v3(x, H - s, z), v3(x, H + s, z), v3(-x, H + s, z), 0); q(v3(x, H - s, z), v3(x, H - s, -z), v3(x, H + s, -z), v3(x, H + s, z), 0); q(v3(-x, H - s, -z), v3(-x, H - s, z), v3(-x, H + s, z), v3(-x, H + s, -z), 0);
  q(v3(-2.5, H - 0.1, 0.05), v3(2.5, H - 0.1, 0.05), v3(2.5, H + 4.4, -0.1), v3(-2.5, H + 4.4, -0.1), 1); q(v3(-W / 2 + 0.09, H + 0.004, D / 2 - 0.09), v3(W / 2 - 0.09, H + 0.004, D / 2 - 0.09), v3(W / 2 - 0.09, H + 0.004, -D / 2 + 0.09), v3(-W / 2 + 0.09, H + 0.004, -D / 2 + 0.09), 2);
  lightGeo = new THREE.BufferGeometry(); lightGeo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); lightGeo.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); lightGeo.setAttribute('kind', new THREE.Float32BufferAttribute(k, 1)); return lightGeo; };
const lightMat = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false, uniforms: { uC: { value: new THREE.Color(0xffffff) }, uLeak: { value: 0 }, uBeam: { value: 0 }, uT: { value: 0 } },
  vertexShader: 'attribute float kind; varying vec2 vUv; varying float vK; void main() { vUv = uv; vK = kind; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform vec3 uC; uniform float uLeak, uBeam, uT; varying vec2 vUv; varying float vK;
    void main() { float a; vec3 c = uC;
      if (vK < 0.5) { float x = vUv.x * 19.0, st = 0.55 + 0.45 * sin(x + uT * 2.1) * sin(x * 0.37 - uT * 1.3 + 2.0), d = abs(vUv.y - 0.5) * 2.0, e = smoothstep(0.0, 0.1, vUv.x) * smoothstep(1.0, 0.9, vUv.x); float r = 0.1 + 0.9 * uLeak * st; a = uLeak * e * (exp(-d * d * 160.0) * 1.5 + pow(max(0.0, 1.0 - d / r), 2.0) * 0.75); c = mix(uC, vec3(1.0), exp(-d * d * 260.0) * 0.8); }
      else if (vK < 1.5) { float y = vUv.y, x = (vUv.x - 0.5) * 2.0, w = 0.34 + y * 0.6, q = x / w, st = 0.62 + 0.38 * sin(q * 9.0 + uT * 0.9) * sin(q * 4.3 - uT * 0.6); a = uBeam * st * pow(max(0.0, 1.0 - abs(q)), 1.2) * pow(1.0 - y, 1.6) * smoothstep(0.0, 0.05, y) * 0.85; c = mix(uC, vec3(1.0), 0.35 * (1.0 - y) * max(0.0, 1.0 - abs(q))); }
      else { a = uBeam * 1.2; c = mix(uC, vec3(1.0, 0.97, 0.86), 0.4); }
      if (a < 0.004) discard; gl_FragColor = vec4(c * a, 1.0); }` });

// The beam alone, for the pillar of light of a legendary one: 5 wide, 4.5 high, its foot on y = 0
export function createPillar() { const g = new THREE.PlaneGeometry(5, 4.6).translate(0, 2.2, 0), k = new Float32Array(4).fill(1); g.setAttribute('kind', new THREE.BufferAttribute(k, 1)); const m = new THREE.Mesh(g, lightMat()), U = m.material.uniforms; m.renderOrder = 2; m.visible = false; m.frustumCulled = false; return { root: m, set(color, k) { U.uC.value.set(color); U.uBeam.value = k; m.visible = k > 0.01; }, update(dt) { U.uT.value += dt; }, dispose() { g.dispose(); m.material.dispose(); m.removeFromParent(); } }; }

export function createChest(id, { quality = 'high' } = {}) {
  const low = quality === 'low', [body, top] = shapes(id, low), m = bagMaterial(low), root = new THREE.Group(), lid = new THREE.Group(), light = new THREE.Mesh(lightShape(), lightMat()), U = light.material.uniforms; light.renderOrder = 3; light.visible = false; light.frustumCulled = false;
  lid.position.copy(HINGE); lid.add(new THREE.Mesh(top, m)); root.add(new THREE.Mesh(body, m), lid, light);
  return { root, lid, id, height: id === 'babil' ? 1.72 : 1.45, open(k) { lid.rotation.x = -k * 1.95; }, light(color, leak, beam = 0) { if (color !== null) U.uC.value.set(color); U.uLeak.value = leak; U.uBeam.value = beam; light.visible = leak > 0.01 || beam > 0.01; }, update(dt) { U.uT.value += dt; }, dispose() { light.material.dispose(); root.removeFromParent(); } };
}
