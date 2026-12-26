// نومية and زرّوفة. 1 = ربيع (a garden on wheels), 2 = رائدة الفضاء (a little rocket and its astronaut).
import * as THREE from 'three';
import { neckAt } from '../../drivers/zarafa.js';
import { CHROMED, GOLDEN, at, bloom, glow, leaf, lit, mesh, near, put, ring, row, signs, star } from './wear.js';

const YELLOW = 0xffc21a, CREAM = 0xfff3dc, TEAL = 0x12b3ac, DARK = 0x1c2029, SILVER = 0xd3dae6, GOLD = 0xffb81f, WHITE = 0xfdf8ee, CORAL = 0xff4d6d, COAT = 0xfbd592, PATCH = 0xb4581f, HOOF = 0x4a2a20, TIP = 0x3a2019;
const LEAF = 0x3f9c3f, LEAF2 = 0x79c552, ROSE = 0xff6f9f, BLUSH = 0xffc4d8, LILAC = 0xb58cf0, SNOW = 0xffffff, TAU = Math.PI * 2;
const HUES = [ROSE, SNOW, YELLOW, LILAC, 0xff8a5c, BLUSH], heart = h => h === YELLOW ? 0xd9641a : 0xffc53a;

const meadow = (g, n) => { // printed cotton: blossoms and leaves on pale pink
  g.fillStyle = '#ffd3e0'; g.fillRect(0, 0, n, n); const one = (f, x, y) => { for (const a of [-n, 0, n]) for (const b of [-n, 0, n]) { g.save(); g.translate(x * n + a, y * n + b); f(); g.restore(); } };
  for (const [x, y, r, t] of [[0.14, 0.42, 0.085, 0.5], [0.4, 0.13, 0.08, 2.2], [0.62, 0.55, 0.09, 4], [0.86, 0.3, 0.08, 1.2], [0.3, 0.72, 0.085, 5.2], [0.8, 0.9, 0.08, 3]]) one(() => { g.rotate(t); g.fillStyle = '#6fbf5a'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * r * n * 0.95, 0, r * n * 0.75, r * n * 0.3, 0, 0, 7); g.fill(); } }, x, y);
  for (const [x, y, r, c, d] of [[0.2, 0.2, 0.13, '#ff5f94', '#c9285f'], [0.68, 0.24, 0.12, '#ffffff', '#ffc21a'], [0.47, 0.5, 0.115, '#ffc21a', '#e0701a'], [0.12, 0.72, 0.1, '#ffffff', '#ff8fb5'], [0.62, 0.8, 0.135, '#ff7fa8', '#c9285f'], [0.92, 0.6, 0.09, '#c79bf5', '#ffffff']]) one(() => { g.rotate(x * 9); g.fillStyle = c; for (let i = 0; i < 5; i++) { g.rotate(TAU / 5); g.beginPath(); g.ellipse(0, -r * n * 0.55, r * n * 0.36, r * n * 0.5, 0, 0, 7); g.fill(); } g.fillStyle = d; g.beginPath(); g.arc(0, 0, r * n * 0.27, 0, 7); g.fill(); }, x, y);
};
const spring = {
  map: { [TEAL]: LEAF, [CREAM]: 0xffffff, [GOLD]: ROSE, 0xffd93b: LEAF2 },
  parts: { slice: null, seven: null, fenders: { map: { paint: YELLOW } }, roll: null, cloth: null, lemons: null, plate: null, grille: null, strip: null },
  paint: { id: 'zarafa-spring', rough: 0.45, coat: 0.6, print: { size: 0.42, draw: meadow } },
  wheels: { rim: 0xffffff, hub: YELLOW, well: LEAF, spokeWidth: 0.082 }, // daisies
  extra(c) {
    const tub = c.shells[0], low = c.quality === 'low', posy = (p, n, r, i, both = false) => bloom(c, p, n, r, HUES[i % 6], heart(HUES[i % 6]), { both, petals: 5 + i % 2 });
    // garland round the open roof
    const K = low ? 11 : 18; for (let i = 0; i < K; i++) { const a = (i + 0.5) / K * TAU, x = Math.sin(a) * 0.35, z = 0.1 - Math.cos(a) * 0.355, p = at(c, [x, 0, z], [0, 1, 0], 0.07, tub), n = [Math.sin(a) * 0.9, 0.75, -Math.cos(a) * 0.9]; posy(p, n, i % 3 ? 0.056 : 0.078, i); leaf(c, i % 2 ? LEAF : LEAF2, p, [Math.cos(a) * 0.8 + n[0] * 0.6, 0.0, Math.sin(a) * 0.8 + n[2] * 0.6], [0, 1, 0], 0.115, 0.03); }
    // a climbing vine on each flank, flowers on the mudguards and in the smile of the bumper
    c.both(LEAF, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(row(9, k => new THREE.Vector3(...at(c, [0, 0.5 + 0.06 * Math.sin(k * 9), near(-0.5, 0.52, k)], [1, 0.1, 0], 0.004, tub)))), low ? 12 : 20, 0.011, 4));
    for (let i = 0; i < 7; i++) { const k = i / 6, y = 0.5 + 0.06 * Math.sin(k * 9), z = near(-0.48, 0.5, k), p = at(c, [0, y + (i % 2 ? 0.03 : -0.02), z], [1, 0.1, 0], 0.012, tub); posy(p, [1, 0.25, 0], i === 3 ? 0.105 : i % 2 ? 0.05 : 0.066, i === 3 ? 0 : i + 1, true); for (const s of [-1, 1]) leaf(c, s > 0 ? LEAF : LEAF2, p, [0.1, s * 0.8, 0.6], [1, 0, 0], 0.11, 0.032, true); }
    for (const [z, r, y, i] of [[-0.52, 0.066, 0.665, 0], [-0.42, 0.05, 0.665, 1], [0.4, 0.062, 0.712, 3], [0.52, 0.076, 0.712, 0], [0.62, 0.05, 0.69, 1]]) { posy([0.61 + (i % 2) * 0.05, y, z], [0.1, 1, (z > 0 ? 0.5 : -0.3)], r, i, true); leaf(c, LEAF, [0.61, y - 0.01, z], [-0.7, 0.05, 0.5], [0, 1, 0], 0.12, 0.034, true); }
    for (const x of [0, 0.1, 0.2]) posy([x, 0.285, -0.835 + x * x], [0, 0.35, -1], x ? 0.05 : 0.07, x ? Math.round(x * 10) : 2, x > 0);
    // the basket overflows
    const Z = 0.655, Y = 0.85; c.ball(LEAF, 0.215, 0.07, 0.14, 0, Y - 0.01, Z, { segs: 11 });
    const N = low ? 10 : 19; for (let i = 0; i < N; i++) { const a = i * 2.4, q = Math.sqrt((i + 0.4) / N), x = Math.sin(a) * q * 0.225, z = Math.cos(a) * q * 0.15; posy([x, Y + 0.105 - q * q * 0.085, Z + z], [x * 3.2, 0.75, z * 4.5 + 0.1], i % 3 === 0 ? 0.08 : 0.06, i + (i > 6)); if (i % 2) leaf(c, i % 4 === 1 ? LEAF : LEAF2, [x, Y + 0.02, Z + z], [x * 4, 0.35, z * 5], [0, 1, 0], 0.14, 0.036); }
    for (const [x, h, i] of [[-0.12, 0.2, 0], [0.02, 0.25, 2], [0.13, 0.19, 3]]) { c.limb(LEAF, [x * 0.6, Y, Z], [x, Y + h - 0.02, Z + 0.05], 0.009, 0.007, { sides: 5 }); c.sweep(HUES[i], [[x, Y + h - 0.035, Z + 0.05], [x * 1.05, Y + h, Z + 0.053], [x * 1.1, Y + h + 0.055, Z + 0.057]], [0.018, 0.038, 0.012], { segs: 5, sides: 6, up: [0, 0, 1] }); } // tulips
    // big blossom where the plate was, on a bow
    for (const s of [-1, 1]) { c.sheet(ROSE, (u, v) => { const w = (v - 0.5) * (0.05 + 0.13 * Math.sin(Math.min(1, u * 1.2) * 2.5)); return [s * (0.015 + 0.17 * u), 0.4 + w + 0.02 * u, 0.765 + 0.045 * Math.sin(u * Math.PI)]; }, { nu: low ? 3 : 5, nv: 2, thick: 0.008 }); c.sheet(ROSE, (u, v) => [s * (0.02 + 0.075 * u) + (v - 0.5) * (0.035 + 0.045 * u), 0.39 - 0.18 * u, 0.775 + 0.05 * u], { nu: 3, nv: 1, thick: 0.006 }); }
    bloom(c, [0, 0.4, 0.79], [0, 0.1, 1], 0.085, SNOW, YELLOW, { petals: 8, deep: 0xffd9e6 });
    butterfly(c, [0.17, 1.14, 0.62], 0x5cc8ff, 0.09); butterfly(c, [-0.56, 0.8, 0.5], 0xff9a3c, 0.075);
  },
  body: { parts: { bands: null }, map: { [TEAL]: 0x6cc04e, [CORAL]: ROSE, [GOLD]: YELLOW }, extra(t) { for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; bloom(t, [Math.sin(a) * 0.142, 0.315 + 0.012 * Math.cos(a), -0.004 - Math.cos(a) * 0.15], [Math.sin(a), 0.8, -Math.cos(a)], i % 2 ? 0.042 : 0.055, HUES[i % 6], heart(HUES[i % 6])); } } },
  head: {
    parts: { glasses: null, scarf: null, rings: null }, map: { [GOLD]: ROSE },
    extra(h) {
      const low = h.quality === 'low'; // crown of flowers round the horns
      const K = low ? 10 : 13; for (let i = 0; i < K; i++) { const a = i / K * TAU, x = Math.sin(a) * 0.137, y = 0.03 + 0.146 * Math.sqrt(1 - (x / 0.168) ** 2) + 0.03, z = -0.005 - Math.cos(a) * 0.108, p = [x * 1.06, 1.1 + (y - 0.03 * Math.abs(Math.cos(a))) * 1.06, -0.075 + z * 1.06], n = [Math.sin(a), 0.7, -Math.cos(a)]; bloom(h, p, n, i % 3 ? 0.052 : 0.066, HUES[(i * 5 + 2) % 6], heart(HUES[(i * 5 + 2) % 6]), { petals: 5 + i % 2 }); leaf(h, i % 2 ? LEAF : LEAF2, p, [n[0] + n[2] * 0.6, 0.1, n[2] - n[0] * 0.6], [0, 1, 0], 0.095, 0.026); }
      // two garlands on the neck and a silk ribbon on the wind
      for (const [t, k, r] of [[0.8, 10, 0.054], [0.34, low ? 8 : 11, 0.056]]) for (let i = 0; i < k; i++) { const a = i / k * TAU, q = t - 0.03 * Math.cos(a), p = neckAt(q, a, 0.018), o = neckAt(q, a, 0.1).sub(p); bloom(h, p.toArray(), o.toArray(), i % 2 ? r * 0.85 : r * 1.1, HUES[(i + (t > 0.5 ? 0 : 2)) % 6], heart(HUES[(i + (t > 0.5 ? 0 : 2)) % 6])); if (i % 2) { const e = neckAt(q - 0.05, a + 0.25, 0.02); leaf(h, LEAF, p.toArray(), e.sub(p).toArray(), o.toArray(), 0.085, 0.022); } }
      const kn = neckAt(0.79, Math.PI - 0.5, 0.04); for (const [dx, L, dy, p] of [[-0.24, 0.42, -0.08, 0], [-0.03, 0.36, -0.26, 1.7]]) h.sheet(LEAF2, (u, v) => { const w = (v - 0.5) * 0.085 * (0.35 + 0.65 * Math.min(1, u * 3)), q = Math.sin(u * 7 + p) * 0.04 * u; return [kn.x + dx * u + q, kn.y + dy * u + w + q * 0.8, kn.z + 0.01 + L * u]; }, { nu: low ? 6 : 9, nv: 3, thick: 0.005, color: (i, j) => j === 1 ? SNOW : LEAF2 });
      butterfly(h, [0.05, 1.345, -0.01], 0xff9a3c, 0.06);
    },
  },
};
function butterfly(c, [x, y, z], hue, s) { // two folded pairs of wings
  c.ball(0x3a2a2a, s * 0.1, s * 0.1, s * 0.42, x, y, z, { segs: 6, rot: [-0.3, 0, 0] });
  for (const k of [-1, 1]) for (const [L, w, fz, col] of [[1, 0.42, -0.25, hue], [0.72, 0.36, 0.4, 0xffe9a8]]) { const p = [0, 0, 0, 0.55, 0.62, fz - w, 1, 0.75, fz, 0.7, 0.45, fz + w].map((v, i) => [v * s * L * k, v * s * L, v * s * L][i % 3] + [x, y, z][i % 3]); c.add(col, mesh(p, [0, 1, 2, 0, 2, 3])); c.add(col, mesh(p, [0, 2, 1, 0, 3, 2])); }
}

// ------------------------------------------------------------------------------------------------- the astronaut
const HULL = 0xf4f7fc, NAVY = 0x26325c, ORANGE = 0xff7a1c;
const panels = (g, n) => { // plates, seams, rivets and a few yellow service marks
  g.fillStyle = '#f7f9fd'; g.fillRect(0, 0, n, n); for (const [x, y, w, h, c] of [[0, 0, 0.5, 0.5, '#eef2f9'], [0.5, 0.25, 0.5, 0.25, '#dfe6f2'], [0, 0.5, 0.25, 0.5, '#e6ecf6'], [0.5, 0.75, 0.25, 0.25, '#ffc21a'], [0.25, 0.5, 0.25, 0.25, '#cbd5e6']]) { g.fillStyle = c; g.fillRect(x * n, y * n, w * n, h * n); }
  g.strokeStyle = '#7f8ca8'; g.lineWidth = n / 72; for (const [a, b, c, d] of [[0, 0, 1, 0], [0, 0, 0, 1], [0.5, 0, 0.5, 1], [0, 0.5, 1, 0.5], [0.5, 0.25, 1, 0.25], [0.25, 0.5, 0.25, 1], [0.25, 0.75, 1, 0.75], [0.75, 0.75, 0.75, 1]]) { g.beginPath(); g.moveTo(a * n, b * n); g.lineTo(c * n, d * n); g.stroke(); }
  g.fillStyle = '#8b98b5'; for (let i = 0; i < 16; i++) for (const y of [0.04, 0.54]) { g.beginPath(); g.arc((i + 0.5) / 16 * n, y * n, n / 110, 0, 7); g.fill(); }
};
const space = {
  glow: true,
  map: { [TEAL]: NAVY, [CREAM]: 0xe3e9f4, [SILVER]: CHROMED, [GOLD]: 0x39456f, 0xffd93b: 0x11162a },
  parts: { slice: null, seven: null, screen: null, fenders: null, grille: null, basket: null, rack: null, roll: null, cloth: null, lemons: null, plate: null },
  paint: { id: 'zarafa-space', rough: 0.34, coat: 0.9, print: { size: 0.62, draw: panels } },
  wheels: { rim: 0xd9e1ef, hub: YELLOW, well: 0x11162a, spokes: 6, spokeWidth: 0.05, rings: [[0.72, 0.755, YELLOW]] },
  extra(c) {
    const tub = c.shells[0], low = c.quality === 'low', S = low ? 11 : 16, turn = (hex, pts, x, y, z, rx = 0, both = false, n = S) => { const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), n); g.rotateX(Math.PI / 2 + rx); g.translate(x, y, z); if (typeof hex === 'function') lit(c, hex, g, both); else both ? c.both(hex, g) : c.add(hex, g); }; // y of pts runs toward the back
    // nose cone with a probe
    turn(YELLOW, [[0.001, -0.42], [0.04, -0.37], [0.1, -0.25], [0.15, -0.1], [0.168, 0.02]], 0, 0.5, -0.78); turn(NAVY, [[0.168, -0.02], [0.18, 0.0], [0.18, 0.05], [0.16, 0.08]], 0, 0.5, -0.78); turn(CHROMED, [[0.001, -0.07], [0.012, -0.06], [0.012, 0.03]], 0, 0.5, -1.2, 0, false, 6);
    // one booster over the wheels on each side: cone, bands, nozzle and its fire
    const B = [0.655, 0.755, 0.12]; turn(HULL, [[0.1, -0.42], [0.112, -0.36], [0.112, 0.42], [0.1, 0.46]], ...B, 0, true); turn(YELLOW, [[0.001, -0.68], [0.035, -0.63], [0.08, -0.52], [0.1, -0.42]], ...B, 0, true); for (const [a, b, h] of [[-0.4, -0.35, NAVY], [-0.1, 0.03, YELLOW], [0.06, 0.09, NAVY], [0.33, 0.4, NAVY]]) turn(h, [[0.112, a], [0.117, a + 0.005], [0.117, b - 0.005], [0.112, b]], ...B, 0, true);
    turn(CHROMED, [[0.06, 0.44], [0.072, 0.5], [0.1, 0.6], [0.108, 0.615], [0.095, 0.6], [0.06, 0.52]], ...B, 0, true); c.limb(DARK, [0.36, 0.62, -0.12], [0.62, 0.72, -0.1], 0.03, 0.03, { both: true, sides: 6 }); c.limb(DARK, [0.36, 0.6, 0.38], [0.62, 0.72, 0.36], 0.03, 0.03, { both: true, sides: 6 });
    // main engine on the back: bell, rings of light and a core
    const E = [0, 0.75, 0.62]; turn(HULL, [[0.05, -0.2], [0.17, -0.17], [0.215, -0.08], [0.215, 0.08], [0.17, 0.14]], ...E); turn(YELLOW, [[0.216, -0.035], [0.226, -0.03], [0.226, 0.03], [0.216, 0.035]], ...E); turn(NAVY, [[0.216, 0.055], [0.224, 0.06], [0.224, 0.09], [0.18, 0.15], [0.12, 0.16]], ...E);
    turn(CHROMED, [[0.12, 0.13], [0.125, 0.18], [0.16, 0.28], [0.21, 0.385], [0.222, 0.4], [0.205, 0.4]], ...E); turn(0x20263f, [[0.205, 0.4], [0.15, 0.27], [0.1, 0.2], [0.001, 0.2]], ...E);
    const rings = (r, x, y, z, n, both) => { for (let i = 0; i < n; i++) { const g = new THREE.TorusGeometry(r * (1 - i * 0.26), r * 0.085, 4, S); g.translate(x, y, z - i * r * 0.32); glow(c, [0xff7a1c, 0xffb43a, 0xfff0b0][i], g, 0.75 - i * 0.28, both); } const b = new THREE.CircleGeometry(r * 0.3, 8); b.translate(x, y, z - r * 0.8); glow(c, 0xfff6d0, b, null, both); };
    rings(0.17, E[0], E[1], E[2] + 0.375, 3, false); rings(0.078, B[0], B[1], B[2] + 0.59, low ? 1 : 2, true);
    // three fins
    const fin = (x, y, z, rz, both) => { const g = new THREE.ExtrudeGeometry(new THREE.Shape([[-0.2, 0], [-0.04, 0.17], [0.16, 0.36], [0.32, 0.38], [0.22, 0.16], [0.2, 0]].map(p => new THREE.Vector2(...p))), { depth: 0.024, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 1, steps: 1 }); g.translate(0, 0, -0.012); g.rotateY(-Math.PI / 2); g.rotateZ(rz); g.translate(x, y, z); both ? c.both(YELLOW, g) : c.add(YELLOW, g); };
    fin(0, 0.94, 0.62, 0, false); fin(0.17, 0.86, 0.62, -0.95, true); fin(B[0] + 0.02, B[1] + 0.09, 0.36, -0.35, true);
    // portholes, belly lights, badge: a ringed planet
    for (const [z, r] of [[-0.14, 0.062], [0.05, 0.075], [0.24, 0.062]]) { const p = at(c, [0, 0.53, z], [1, 0.05, 0], 0.014, tub); const g = put(new THREE.TorusGeometry(r, 0.016, 5, low ? 9 : 14), p, [1, 0.1, 0]); lit(c, CHROMED, g, true); const w = put(new THREE.CircleGeometry(r, low ? 8 : 12), p, [1, 0.1, 0]); glow(c, 0x7fe3ff, w, null, true); }
    const draw = signs(c, [0, 0.4, 0.755], [0, 0, 1]); draw(NAVY, star(24, 0.1, 0.1).filter((_, i) => i % 2)); draw(YELLOW, star(16, 0.05, 0.05)); draw(ORANGE, [[-0.085, -0.045], [-0.075, -0.058], [0.09, 0.045], [0.08, 0.055]], 0.006); for (const [x, y] of [[-0.05, 0.05], [0.055, -0.05], [0.0, 0.075]]) draw(0xffffff, star(4, 0.018, 0.006, x, y));
    c.tube(DARK, [[-0.2, 0.86, 0.42], [-0.24, 1.0, 0.47], [-0.25, 1.1, 0.48]], 0.008, { segs: 5, sides: 4 }); lit(c, CHROMED, put(new THREE.SphereGeometry(0.09, low ? 8 : 12, 4, 0, TAU, 0, 1.0), [-0.25, 1.12, 0.49], [-0.4, 0.4, 1]).toNonIndexed()); // dish
  },
  body: {
    map: { [TEAL]: HULL, [CORAL]: YELLOW, [WHITE]: NAVY, [COAT]: HULL, [PATCH]: 0xdbe2ef, [HOOF]: NAVY, 0x5d3628: 0x3b4877, [GOLD]: ORANGE }, parts: { tail: { map: { [COAT]: COAT } }, collar: null },
    extra(t) { const low = t.quality === 'low'; t.tube(YELLOW, ring(12, a => [Math.sin(a) * 0.128, 0.315, -0.004 - Math.cos(a) * 0.138]), 0.026, { segs: 22, sides: 6, closed: true }); // helmet ring
      t.box(HULL, 0.25, 0.3, 0.1, 0, 0.2, 0.175, { r: 0.035 }); t.cyl(YELLOW, 0.045, 0.28, 0.068, 0.22, 0.24, { axis: 'y', segs: low ? 7 : 10, both: true }); t.ball(NAVY, 0.045, 0.03, 0.045, 0.068, 0.36, 0.24, { segs: 8, both: true });
      t.box(NAVY, 0.12, 0.075, 0.03, 0, 0.13, -0.15, { r: 0 }); for (const [x, h] of [[-0.035, 0xff4d4d], [0, YELLOW], [0.035, 0x4fe08a]]) t.ball(h, 0.011, 0.011, 0.01, x, 0.14, -0.168, { segs: 6 }); },
  },
  head: {
    parts: { glasses: null, scarf: null, mane: null, forelock: null, rings: null, horns: { map: { [COAT]: HULL, [TIP]: YELLOW } } },
    extra(h) {
      const low = h.quality === 'low', U = low ? 9 : 13, W = low ? 22 : 33, p = [], ix = [], hue = []; // ribbed suit up the neck, a yellow ring at every joint
      for (let j = 0; j <= W; j++) for (let i = 0; i <= U; i++) { const k = j / W, q = neckAt(near(0.0, 0.9, k), i / U * TAU, 0.016 + (j % 2 ? 0.011 : 0)); p.push(q.x, q.y, q.z); hue.push(j % (low ? 6 : 8) === 5 ? YELLOW : j % 2 ? HULL : 0xaeb9d0); }
      for (let j = 0; j < W; j++) for (let i = 0; i < U; i++) { const a = j * (U + 1) + i; ix.push(a, a + U + 1, a + 1, a + 1, a + U + 1, a + U + 2); }
      const g = mesh(p, ix), N = g.attributes.normal, o = neckAt(0.5, 0, 0).sub(neckAt(0.5, 0, 0.1)); if (N.getX(5) * p[15] > 0 === false && U) { for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]]; g.setIndex(ix); g.computeVertexNormals(); } void o; lit(h, v => hue[v.i], g);
      // helmet, open at the face; gold visor pushed up
      const C = [0, 1.1 + 0.022, -0.075 + 0.012], R = [0.225, 0.22, 0.222], tilt = 0.12, dome = (a, e, r = 0) => { const x = Math.sin(e) * Math.cos(a) * (R[0] + r), y = Math.sin(e) * Math.sin(a) * (R[1] + r), z = -Math.cos(e) * (R[2] + r); return [C[0] + x, C[1] + y * Math.cos(tilt) - z * Math.sin(tilt) * 1, C[2] + y * Math.sin(tilt) + z * Math.cos(tilt)]; };
      const open = a => 1.22 + 0.22 * Math.max(0, -Math.sin(a)) - 0.12 * Math.max(0, Math.sin(a)); // wider below, so the chin is free
      h.sheet(HULL, (u, v) => dome(u * TAU, near(open(u * TAU), Math.PI - 0.02, v)), { nu: low ? 14 : 22, nv: low ? 5 : 8, thick: 0.004, color: (i, j) => j === (low ? 2 : 3) ? YELLOW : HULL });
      h.tube(NAVY, ring(16, a => dome(a, open(a), 0.004)), 0.017, { segs: low ? 18 : 30, sides: 6, closed: true });
      const n = h.bins.trim.length; h.sheet(YELLOW, (u, v) => { const a = near(0.35, Math.PI - 0.35, u); return dome(a, near(0.8, 1.26, v) + 0.1 * Math.abs(u * 2 - 1), 0.02 + 0.022 * (1 - v)); }, { nu: low ? 8 : 12, nv: 3, thick: 0.005 }); for (const q of h.bins.trim.splice(n)) lit(h, GOLDEN, q);
      const draw = signs(h, [0, C[1] + 0.03, C[2] + 0.221], [0, 0.12, 1]); draw(NAVY, star(20, 0.085, 0.085).filter((_, i) => i % 2), 0.008); draw(YELLOW, star(14, 0.042, 0.042).filter((_, i) => i % 2), 0.01); draw(ORANGE, [[-0.074, -0.036], [-0.066, -0.05], [0.074, 0.036], [0.066, 0.05]], 0.011); draw(0xffffff, star(4, 0.02, 0.006, -0.045, 0.045), 0.012); draw(0xffffff, star(4, 0.016, 0.005, 0.05, -0.04), 0.012);
      h.ball(NAVY, 0.022, 0.036, 0.036, 0.232, C[1] + 0.02, C[2] + 0.02, { both: true, segs: 9 });
    },
  },
};
export const zarafa = { 1: spring, 2: space };
