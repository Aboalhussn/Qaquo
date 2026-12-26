// شوارب and عنتر. 1 = كلاسيك (a chrome cruiser of the fifties in two colours), 2 = الفارس (plate armour, shield, plume and cape).
import * as THREE from 'three';
import { curve } from '../kit.js';
import { CHROMED, GOLDEN, STEEL, cloth, glow, lit, metal, mix, near, put, ring, row, signs, star } from './wear.js';

const PURPLE = 0x8b4dff, GOLD = 0xffb81f, DARK = 0x1c2029, SILVER = 0xd3dae6, GREY = 0x5a6172, LEATHER = 0x6b3a20, CREAM = 0xfdf0d2, TAU = Math.PI * 2;
const B = { VEST: 0x2b2450, CLOTH: 0xd3243c, CLOTH2: 0xa3162d, LEATHER: 0x7a4425, LEATHER2: 0x55301c, TEAL: 0x18b7a6, PANTS: 0x3a1f5e };
const chop = { flames: null, engine: null, headers: null, blower: null, gear: null, pipes: null }; // the bonnet covers all of this
// The emblem of both: his moustache. pts for signs(), w = half width
const whiskers = (w, y = 0) => { const t = [[0, 0.1], [0.2, 0.2], [0.45, 0.12], [0.7, 0.05], [0.9, 0.25], [0.82, 0.5], [1.0, 0.45], [1.06, 0.12], [0.85, -0.2], [0.5, -0.26], [0.2, -0.16], [0, -0.06]]; return [...t.map(([a, b]) => [a * w, b * w + y]), ...t.slice(1, -1).reverse().map(([a, b]) => [-a * w, b * w + y])]; };
const lathe = (c, f, pts, n, move, both) => lit(c, f, move(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), n)), both);

// ------------------------------------------------------------------------------------------------- the cruiser
const LILAC = 0xa277ff;
const cruiser = {
  map: { [GOLD]: CHROMED, [LEATHER]: CREAM, [GREY]: SILVER },
  parts: { ...chop, grille: null, exhaust: null, tail: { skip: i => i > 5 }, frame: { map: { [GOLD]: 0x39435a } } },
  paint: { id: 'antar-classic', color: 0x8b4dff, rough: 0.22, coat: 1, env: 0.9, ink: 'float edge = mix(0.475 + 0.035 * sin(p.z * 3.2 + 0.6), 0.66 - 0.22 * step(p.z, -0.2), step(0.5, abs(p.x))), k = smoothstep(edge - 0.004, edge + 0.004, p.y); col = mix(vec3(0.98, 0.86, 0.62), col * mix(1.35, 0.95, k), k);' }, // cream below, violet above
  wheels: { rim: 0xe6ecf7, hub: PURPLE, well: 0x39435a, spokes: 8, rings: [[0.665, 0.77, 0xfffaf0]] },
  extra(c) {
    const low = c.quality === 'low', S = v => (low ? Math.max(6, Math.round(v * 0.6)) : v);
    // long rounded nose over the engine
    c.shell({ z0: -1.17, z1: -0.3, n: 2.5, tuck: 0.08, step: 0.17, sideSegs: 3, crownSegs: 6, w: curve([-1.17, 0.3], [-0.8, 0.375], [-0.3, 0.41]), top: curve([-1.17, 0.66], [-0.85, 0.755], [-0.3, 0.76]), belt: curve([-1.17, 0.53], [-0.3, 0.56]), bottom: 0.23, round: { front: 0.15, back: 0.03 }, bow: { front: 0.1 } });
    // grille: a wide smile with chrome teeth
    const oval = (a, b, z) => ring(16, q => [Math.cos(q) * a, 0.42 + Math.sin(q) * b * (Math.sin(q) > 0 ? 0.7 : 1), z + Math.abs(Math.cos(q)) ** 2 * 0.06]); metal(c, CHROMED, () => { c.tube(0, oval(0.275, 0.135, -1.19), 0.03, { segs: S(24), sides: 6, closed: true }); for (let i = -2; i <= 2; i++) c.ball(0, 0.036, 0.095 - Math.abs(i) * 0.014, 0.03, i * 0.086, 0.4, -1.18 + (i * 0.086) ** 2 * 0.9, { segs: 7 }); });
    c.add(DARK, put(new THREE.CircleGeometry(1, S(16)).scale(0.265, 0.115, 1), [0, 0.415, -1.176], [0, 0, -1]));
    // mudguards: one flowing line, fins behind with rocket lamps
    c.fender('paint', 0.66, 0.3, -0.9, 0.345, 0.3, { from: 8, to: 158, thick: 0.05, segs: low ? 7 : 9, taper: 0.45 });
    c.fender('paint', 0.71, 0.46, 0.68, 0.505, 0.46, { from: 22, to: 172, thick: 0.05, segs: low ? 7 : 10, taper: 0.3 });
    const fin = new THREE.ExtrudeGeometry(new THREE.Shape(new THREE.SplineCurve([[-0.35, -0.05], [-0.1, 0.09], [0.2, 0.21], [0.55, 0.315], [0.6, 0.25], [0.52, 0.02], [0.4, -0.25], [0.2, -0.12], [0, -0.05]].map(p => new THREE.Vector2(...p))).getPoints(low ? 11 : 15)), { depth: 0.045, bevelEnabled: true, bevelThickness: 0.016, bevelSize: 0.016, bevelSegments: 1, steps: 1 }); fin.translate(0, 0, -0.022); fin.rotateY(-Math.PI / 2); fin.rotateZ(-0.12); fin.translate(0.8, 0.95, 0.68); c.both('paint', fin);
    metal(c, CHROMED, () => { c.tube(0, [[0.805, 0.93, 0.34], [0.825, 1.09, 0.62], [0.845, 1.2, 0.92], [0.857, 1.288, 1.24]], 0.014, { segs: S(12), sides: 5, both: true }); });
    const back = g => g.rotateX(Math.PI / 2); for (const [y, r] of [[0.99, 0.062], [0.855, 0.05]]) { lathe(c, CHROMED, [[r * 0.4, -0.12], [r * 1.1, -0.05], [r * 1.28, 0.0], [r * 1.05, 0.02]], S(14), g => back(g).translate(0.8, y, 1.2), true); c.both('brake:0xff2b2b', new THREE.ConeGeometry(r, 0.11, S(12), 1, true).rotateX(Math.PI / 2).translate(0.8, y, 1.255)); }
    lathe(c, CHROMED, [[0.068, -0.33], [0.07, -0.1], [0.09, 0.0], [0.09, 0.03], [0.068, 0.03]], S(12), g => back(g).rotateX(-0.15).translate(0.12, 0.332, 1.235), true); c.both(DARK, new THREE.CircleGeometry(0.075, S(12)).rotateX(-0.15).translate(0.12, 0.334, 1.25));
    // chrome: side spear, ornament with wings, windscreen frame
    metal(c, CHROMED, () => {
      c.sweep(0, [[0.36, 0.555, -0.95], [0.425, 0.5, -0.4], [0.455, 0.45, 0.1], [0.45, 0.5, 0.5]], [0.006, 0.022, 0.026, 0.006], { segs: S(12), sides: 5, both: true }); c.sweep(0, [[0, 0.735, -1.08], [0, 0.785, -0.98], [0, 0.8, -0.82], [0, 0.78, -0.62]], [0.012, 0.034, 0.024, 0.004], { segs: S(8), sides: 6 }); c.sweep(0, [[0.015, 0.8, -0.98], [0.1, 0.835, -0.86], [0.15, 0.85, -0.74]], [0.024, 0.02, 0.002], { segs: 4, sides: 4, flat: 0.35, both: true });
      c.tube(0, row(9, k => { const a = near(-1.2, 1.2, k); return [Math.sin(a) * 0.4, 0.93 - 0.17 * Math.abs(k * 2 - 1) ** 4, -0.22 - Math.cos(a) * 0.2]; }), 0.015, { segs: S(20), sides: 5 });
      for (const y of [0.29, 0.335]) c.box(0, 0.012, 0.012, 0.5, 0.46, y, 0.02, { r: 0, both: true });
    });
    c.sheet(0x9fdcf5, (u, v) => { const a = near(-1.2, 1.2, u); return [Math.sin(a) * 0.4, near(0.72, 0.93 - 0.17 * Math.abs(u * 2 - 1) ** 4, v), -0.26 - Math.cos(a) * 0.2 + 0.04 * v]; }, { nu: low ? 7 : 11, nv: 1, thick: 0.006, color: i => (i === 3 || i === 4 ? 0xe6faff : 0x8fd2ee) });
    // spare wheel in its case on the tail, his moustache on the lid
    const tilt = g => g.rotateX(Math.PI / 2 - 0.42).translate(0, 0.72, 0.99), n = S(20); lathe(c, () => 0xfffaf0, [[0.15, -0.07], [0.215, -0.055], [0.232, 0.0], [0.215, 0.05], [0.18, 0.06]], n, tilt); lathe(c, CHROMED, [[0.182, 0.058], [0.188, 0.072], [0.17, 0.08], [0.16, 0.07]], n, tilt); c.add(PURPLE, tilt(new THREE.LatheGeometry([[0.165, 0.071], [0.09, 0.082], [0.001, 0.086]].map(p => new THREE.Vector2(...p)), n)));
    const N = [0, Math.sin(0.42), Math.cos(0.42)], d = signs(c, [0, 0.72 + N[1] * 0.088, 0.99 + N[2] * 0.088], N); d(CREAM, star(10, 0.13, 0.112), 0.003); d(0x2a1a4a, whiskers(0.1, 0.0), 0.005);
  },
  body: { map: { [B.LEATHER]: 0x5b2fc0, [B.LEATHER2]: 0x47229c, [B.CLOTH]: PURPLE, [B.TEAL]: 0xffffff, [B.PANTS]: 0x2a2f45, [GOLD]: CHROMED }, parts: { vest: v => (Math.abs(v.x) > 0.155 ? LILAC : mix(0xf0dcb0, 0xfff8e8, v.k * 1.3)), edge: PURPLE, star: { map: { [GOLD]: PURPLE, [B.VEST]: CREAM, [B.CLOTH]: PURPLE } } } },
  head: {
    parts: { band: { map: { [B.CLOTH]: 0x2e1b13, [B.CLOTH2]: 0x2e1b13, [GOLD]: 0x3a2318 }, to: ({ x, y, z }) => [x * 0.968, y, z * 0.968] }, knot: null },
    extra(h) { // dark browline glasses and one loose curl
      h.ball(0x2e1b13, 0.178, 0.212, 0.189, 0, 0.004, 0, { segs: 8 }); // closes the parting where the headband was
      const low = h.quality === 'low', K = 0.92, e = (s, x, y) => [K * s * (0.079 + x), K * (0.018 + y), K * (-0.232 + (0.079 + x) ** 2 * 0.9)]; for (const s of [-1, 1]) { h.sheet(0x161a2c, (u, v) => { const a = u * TAU, r = near(0.001, 1, v), q = e(s, Math.cos(a) * 0.052 * r, Math.sin(a) * 0.04 * r - 0.003); return [q[0], q[1], q[2] - 0.004 * (1 - r)]; }, { nu: low ? 8 : 12, nv: 1, thick: 0.004 }); h.sheet(0x6f86d8, (u, v) => { const q = e(s, near(-0.032, 0.0, u) + v * 0.012, near(-0.012, 0.018, v)); q[2] -= 0.011; return q; }, { nu: 1, nv: 1, thick: 0.001 }); metal(h, CHROMED, () => { h.tube(0, ring(10, a => { const q = e(s, Math.cos(a) * 0.053, Math.sin(a) * 0.041 - 0.003); return q; }), 0.0055, { segs: low ? 12 : 20, sides: 4, closed: true }); }); h.sweep(PURPLE, [e(s, -0.055, 0.03), e(s, 0.0, 0.043), e(s, 0.062, 0.034)], [0.009, 0.014, 0.009], { segs: 6, sides: 5 }); h.tube(PURPLE, [e(s, 0.06, 0.03), [s * 0.187, 0.03, -0.09], [s * 0.19, 0.015, 0.03]], 0.0075, { segs: 5, sides: 4 }); }
      h.tube(0xe6ecf7, [e(-1, -0.052, 0.012), [0, 0.03, -0.236], e(1, -0.052, 0.012)], 0.007, { segs: 5, sides: 4 }); h.sweep(0x3d261a, [[0.05, 0.205, -0.16], [0.045, 0.19, -0.215], [0.015, 0.155, -0.225], [0.0, 0.135, -0.212], [0.022, 0.125, -0.21]], [0.016, 0.02, 0.014, 0.003], { segs: 8, sides: 5 });
    },
  },
};

// ------------------------------------------------------------------------------------------------- the knight
const IRON = 0x39414f, ROYAL = 0x6a2fe0, mail = v => (Math.floor(v.x * 31) + Math.floor(v.y * 31) + Math.floor(v.z * 31)) % 2 ? 0x6b7688 : 0x929db0;
const plates = (g, n) => { // forged plates with rivets and a hammered shine
  let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; g.fillStyle = '#a9b4c6'; g.fillRect(0, 0, n, n); for (let i = 0; i < 160; i++) { const x = r() * n, y = r() * n, k = n * (0.02 + r() * 0.035); g.fillStyle = i % 2 ? '#c2ccdb66' : '#8591a666'; for (const X of [-n, 0, n]) for (const Y of [-n, 0, n]) { g.beginPath(); g.ellipse(x + X, y + Y, k, k * 0.7, r() * 3, 0, 7); g.fill(); } }
  g.lineWidth = n / 60; for (const [o, c] of [[0, '#4b5567'], [n / 60, '#e3eaf4']]) { g.strokeStyle = c; for (const y of [0, 0.5]) { g.beginPath(); g.moveTo(0, y * n + o + 2); g.lineTo(n, y * n + o + 2); g.stroke(); } for (const [x, y] of [[0.25, 0], [0.75, 0.5]]) { g.beginPath(); g.moveTo(x * n + o, y * n); g.lineTo(x * n + o, (y + 0.5) * n); g.stroke(); } }
  for (const y of [0.075, 0.425, 0.575, 0.925]) for (let i = 0; i < 6; i++) { const x = (i + 0.5) / 6 * n; g.fillStyle = '#566176'; g.beginPath(); g.arc(x + 1.5, y * n + 1.5, n / 52, 0, 7); g.fill(); g.fillStyle = '#ffd36a'; g.beginPath(); g.arc(x, y * n, n / 60, 0, 7); g.fill(); }
};
const knight = {
  glow: true,
  map: { [SILVER]: STEEL, [GOLD]: GOLDEN, [LEATHER]: 0x4a2218, [GREY]: IRON, [CREAM]: GOLDEN },
  parts: { ...chop, grille: null, whiskers: GOLDEN, bar: STEEL, exhaust: { map: { [GOLD]: GOLDEN } } },
  // plate armour with a royal stripe down the middle, and light that slides over it
  paint: { id: 'antar-knight', rough: 0.32, metal: 0.45, coat: 0.5, env: 1.2, print: { size: 0.44, draw: plates }, ink: 'float up = smoothstep(0.3, 0.4, n.y), x = abs(p.x); vec3 violet = vec3(0.18, 0.035, 0.85), gold = vec3(1.0, 0.5, 0.05); float s = 1.0 - smoothstep(0.115, 0.12, x), w = 1.0 - smoothstep(0.075, 0.08, abs(x - 0.71)); col = mix(col, violet * (0.75 + col.g * 0.5), max(s, w) * up); col = mix(col, gold, max(line(x - 0.125, 0.012), line(abs(x - 0.71) - 0.088, 0.01)) * up);',
    shine: 'float s = p.z * 0.9 + p.y * 0.5 - (fract(t * 0.21) * 8.0 - 3.0); glow += vec3(0.75, 0.8, 1.0) * 0.42 * smoothstep(0.18, 0.0, abs(s));' },
  wheels: { rim: 0x8d99ad, hub: 0xffc53a, well: 0x262c38, spokes: 8, spokeWidth: 0.05, rings: [[0.69, 0.76, 0xffc53a]] },
  extra(c) {
    const low = c.quality === 'low', S = v => (low ? Math.max(6, Math.round(v * 0.6)) : v);
    c.shell({ z0: -1.14, z1: -0.3, n: 2.2, tuck: 0.1, step: 0.18, sideSegs: 3, crownSegs: 6, w: curve([-1.14, 0.27], [-0.7, 0.37], [-0.3, 0.41]), top: curve([-1.14, 0.7], [-0.8, 0.79], [-0.3, 0.77]), belt: curve([-1.14, 0.48], [-0.3, 0.53]), bottom: 0.23, round: { front: 0.12, back: 0.03 }, bow: { front: 0.16 } });
    // the face is a closed helm: dark slits with an ember behind, a gold keel
    for (const [y, w] of [[0.585, 0.21], [0.5, 0.19], [0.415, 0.16]]) c.stick(0x10131a, new THREE.PlaneGeometry(w * 2, 0.036, S(9), 1), 'front', 0, y, { lift: 0.012 }); for (const x of [-0.13, 0.13]) { const e = new THREE.OctahedronGeometry(1, 0).scale(0.045, 0.017, 0.012).translate(x, 0.585, -1.128 + x * x * 1.6); glow(c, 0xffa62e, e, x > 0 ? 0 : 0.12); }
    metal(c, GOLDEN, () => { c.sweep(0, [[0, 0.33, -1.145], [0, 0.55, -1.17], [0, 0.72, -1.12], [0, 0.82, -0.95], [0, 0.845, -0.7], [0, 0.8, -0.4]], [0.012, 0.028, 0.03, 0.026, 0.02, 0.006], { segs: S(14), sides: 5 }); });
    // layered plates over the wheels, a row of spikes
    c.fender('paint', 0.66, 0.3, -0.9, 0.335, 0.3, { from: 18, to: 150, thick: 0.035, segs: low ? 6 : 9, taper: 0.2 }); c.fender('paint', 0.71, 0.46, 0.68, 0.5, 0.47, { from: 26, to: 160, thick: 0.035, segs: low ? 7 : 11, taper: 0.2 });
    metal(c, GOLDEN, () => { for (const [x, y, z, r, w, a] of [[0.66, 0.3, -0.9, 0.35, 0.315, 18], [0.66, 0.3, -0.9, 0.35, 0.315, 146], [0.71, 0.46, 0.68, 0.515, 0.485, 156], [0.71, 0.46, 0.68, 0.515, 0.485, 108], [0.71, 0.46, 0.68, 0.515, 0.485, 60]]) c.fender(0, x, y, z, r, w, { from: a, to: a + 7, thick: 0.037, segs: 1, taper: 0 }); });
    for (const [x, y, z, r, L] of [[0.66, 0.3, -0.9, 0.38, [58, 84, 110]], [0.71, 0.46, 0.68, 0.545, [42, 84, 132]]]) for (const a of L) { const q = a * Math.PI / 180, g = new THREE.ConeGeometry(0.032, 0.12, S(8), 1, true).translate(0, 0.055, 0).rotateX(q - Math.PI / 2).translate(x, y + Math.sin(q) * r, z - Math.cos(q) * r); lit(c, STEEL, g, true); }
    // shield on the tail: violet field, gold moustache, a stone that breathes; two swords behind it
    const T = 0.36, N = [0, Math.sin(T), Math.cos(T)], C = [0, 0.76, 1.0], on = (g, l = 0) => put(g, C.map((v, i) => v + N[i] * l), N), shape = k => ring(24, a => { const x = Math.sin(a), y = Math.cos(a), top = y > 0.55; return [x * 0.27 * k * (y < 0 ? 1 - 0.55 * y * y * y * y : 1), (top ? 0.17 + 0.03 * Math.abs(x) - 0.02 : y * (y < 0 ? 0.34 : 0.27)) * k]; }), field = (hex, k, l, f) => { const g = new THREE.ShapeGeometry(new THREE.Shape(shape(k).map(p => new THREE.Vector2(...p)))); f ? lit(c, f, on(g, l)) : c.add(hex, on(g, l)); };
    const slab = new THREE.ExtrudeGeometry(new THREE.Shape(shape(1).map(p => new THREE.Vector2(...p))), { depth: 0.03, bevelEnabled: true, bevelThickness: 0.014, bevelSize: 0.014, bevelSegments: 1, steps: 1, curveSegments: 1 }); lit(c, GOLDEN, on(slab, -0.02)); field(ROYAL, 0.88, 0.028); const d = signs(c, C.map((v, i) => v + N[i] * 0.03), N); d(0x8d5bff, shape(0.88).filter(p => p[0] >= -1e-6), 0.002); d(0x5a3200, whiskers(0.19, -0.018), 0.004); d(0xffc53a, whiskers(0.18, -0.01), 0.006); for (const [x, y] of [[-0.12, 0.1], [0.12, 0.1], [0, -0.19]]) d(0xffc53a, star(5, 0.034, 0.015, x, y), 0.005);
    glow(c, 0xc79bff, on(new THREE.OctahedronGeometry(1, 0).scale(0.034, 0.034, 0.02), 0.045).translate(0, 0.095, -0.035), (x, y) => 0.2 + y * 0.1);
    for (const s of [-1, 1]) { const M = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-T, 0, s * 0.92)).setPosition(C[0], C[1] + 0.02, C[2] - 0.05), P = (geo, f) => lit(c, f, geo.applyMatrix4(M)); P(new THREE.CylinderGeometry(0.034, 0.012, 0.66, 4, 1).scale(1, 1, 0.35).translate(0, -0.06, 0).toNonIndexed(), STEEL); P(new THREE.BoxGeometry(0.17, 0.034, 0.04).translate(0, 0.285, 0), GOLDEN); P(new THREE.CylinderGeometry(0.017, 0.017, 0.11, 6, 1, true).translate(0, 0.35, 0), () => 0x4a2218); P(new THREE.OctahedronGeometry(0.032, 0).translate(0, 0.425, 0), GOLDEN); }
    // pennants at the back corners
    for (const s of [-1, 1]) { metal(c, STEEL, () => c.limb(0, [s * 0.37, 0.5, 0.86], [s * 0.4, 1.42, 0.9], 0.012, 0.01, { sides: 5 })); lit(c, GOLDEN, new THREE.OctahedronGeometry(0.03, 0).scale(1, 1.8, 1).translate(s * 0.402, 1.455, 0.902)); cloth(c, (u, v) => { const y = 1.37 - v * 0.2 * (1 - 0.25 * u), cut = 0.1 * Math.abs(v - 0.5) * 2; return [s * 0.4 + 0.03 * Math.sin(u * 6 + s) * u, y - 0.03 * u, 0.905 + (0.26 + cut) * u]; }, low ? 4 : 6, 4, (i, j) => j === 0 || j === 3 ? 0xffc53a : i === 1 ? 0xffc53a : PURPLE, { two: true }); }
  },
  body: {
    map: { [B.LEATHER]: STEEL, [B.LEATHER2]: STEEL, [B.CLOTH]: ROYAL, [B.TEAL]: ROYAL, [GOLD]: GOLDEN, [CREAM]: 0xffc53a, [B.PANTS]: 0x4a5363 }, parts: { vest: STEEL, edge: GOLDEN, arms: mail, fists: STEEL, star: null, belt: { map: { [B.LEATHER]: 0x4a2218 } } },
    extra(t) {
      const low = t.quality === 'low', S = v => (low ? Math.max(6, Math.round(v * 0.6)) : v); // shoulder plates in three steps, a violet cape with his emblem
      for (const [k, y, x] of [[1, 0.0, 0], [0.98, -0.075, 0.03], [0.9, -0.14, 0.055]]) { const g = new THREE.SphereGeometry(1, S(14), S(5), 0, TAU, 0, 1.45); g.scale(0.158 * k, 0.15 * k, 0.18 * k); g.rotateZ(-0.5); g.translate(0.425 + x, 0.535 + y, -0.005); lit(t, STEEL, g, true); if (k === 1 || !low) lit(t, GOLDEN, new THREE.TorusGeometry(1, 0.075, 4, S(16)).rotateX(Math.PI / 2).scale(0.157 * k, 0.15, 0.179 * k).translate(0, 0.02, 0).rotateZ(-0.5).translate(0.425 + x, 0.535 + y, -0.005), true); }
      const nu = low ? 6 : 10, nv = low ? 9 : 15; cloth(t, (u, v) => { const x = (v - 0.5) * (0.56 + 0.24 * u); return [x, 0.67 - 0.36 * u - 0.05 * Math.abs(v - 0.5) * (1 - u) + 0.045 * Math.sin(u * 5) * u, 0.2 + 0.31 * u * (1 + 0.25 * u) + 0.022 * Math.sin(v * 21 + u * 2) * (0.3 + u) - 0.09 * (v * 2 - 1) ** 2]; }, nu, nv, (i, j) => (j === 0 || j === nv - 1 || i === nu - 1 ? 0xffc53a : (j + i) % 5 === 0 ? 0x5a25c9 : ROYAL), { two: true });
      lit(t, GOLDEN, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ring(10, a => new THREE.Vector3(Math.sin(a) * 0.17, 0.7 - 0.02 * Math.cos(a), 0.0 - Math.cos(a) * 0.165)), true), S(20), 0.028, 5, true));
    },
  },
  head: {
    parts: { ears: null, hair: null, band: null, knot: null },
    extra(h) { // open helmet, so the moustache stays free; tall plume
      const low = h.quality === 'low', K = 0.92, on = (a, e, r) => [Math.sin(a) * Math.cos(e) * (0.235 + r) * K, Math.sin(e) * (0.25 + r) * K, -Math.cos(a) * Math.cos(e) * (0.235 + r) * K]; metal(h, STEEL, () => h.capShell(0, { grow: 0.034, faceY: 0.115, sideY: -0.17, backY: -0.2, bulk: K }));
      metal(h, GOLDEN, () => { h.sweep(0, row(9, k => on(near(-1.18, 1.18, k), 0.5 - 0.95 * Math.max(0, Math.abs(k * 2 - 1) - 0.62) * 1.0, 0.042)), [0.012, 0.02, 0.022, 0.02, 0.012], { segs: low ? 9 : 16, sides: 5 }); h.sweep(0, row(8, k => on(0, near(0.42, Math.PI - 0.1, k), 0.044)), [0.012, 0.02, 0.02, 0.012], { segs: low ? 8 : 14, sides: 5 }); h.tube(0, ring(12, a => { const f = Math.cos(a); return on(a, f > 0.45 ? -0.78 : -0.82, 0.04); }).filter(p => p[2] > -0.08), 0.013, { segs: low ? 8 : 14, sides: 4 }); h.ball(0, 0.034, 0.044, 0.044, 0.256 * K, 0.07, -0.05, { both: true, segs: 8 }); });
      metal(h, STEEL, () => h.sheet(0, (u, v) => on(near(-1.05, 1.05, u), near(0.62, 1.12, v), 0.052 + 0.035 * (1 - v)), { nu: low ? 7 : 12, nv: 2, thick: 0.006 })); for (const y of [0.72, 0.84]) h.sheet(0x10131a, (u, v) => on(near(0.12, 0.75, u), y + (v - 0.5) * 0.045, 0.092 - (y - 0.62) * 0.07), { nu: 3, nv: 1, thick: 0.004, both: true }); // visor, pushed up
      const P = (k, x) => { const a = near(0.95, 3.55, k); return [x, Math.sin(a) * 0.29 + 0.03 + 0.05 * Math.sin(k * 3), -Math.cos(a) * 0.27 + 0.1 * k * k]; }; for (const [x, r, hue, tip] of [[0, 0.07, PURPLE, 0xb58cff], [-0.032, 0.05, ROYAL, PURPLE], [0.032, 0.05, ROYAL, PURPLE]]) h.sweep(hue, row(7, k => P(k, x * (1 + k * 1.4))).map(([a, b, d], i) => [a, b + (x ? 0 : 0.03), d + (x ? i * 0.006 : i * 0.014)]), [0.02, r, r * 1.05, r * 0.9, 0.004], { segs: low ? 9 : 16, sides: 6, flat: 1.3, up: [1, 0, 0], color: (i, j) => (i + j) % 3 === 0 ? tip : hue });
    },
  },
};
export const antar = { 1: cruiser, 2: knight };
