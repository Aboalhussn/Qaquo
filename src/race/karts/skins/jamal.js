// هونها and نعسان. 1 = قافلة السدو (woven wool, tassels, a coffee pot), 2 = قافلة الذهب (engraved gold, treasure, lanterns).
import * as THREE from 'three';
import { GOLDEN, at, cloth, glow, lit, mix, near, plume, ring, row, signs, star, tassel } from './wear.js';

const ORANGE = 0xff7a1a, WHITE = 0xfdfbf5, DARK = 0x1c2029, SILVER = 0xd3dae6, GREY = 0x5a6172, GOLD = 0xffb81f, TEAL = 0x14aaa4, PINK = 0xf0407e, SUN = 0xffcb3d, NAVY = 0x243a86, GREEN = 0x3fae55, WOOD = 0xc07c42, WOOD2 = 0x9b5c2c, BURNT = 0xd4520c, TAU = Math.PI * 2;
const D = { TEAL: 0x12a5a0, TEAL2: 0x0c7f80, WHITE: 0xfff6e4 }; // the driver's own shades
const COAL = 0x211a1c, MADDER = 0xb01f22, BONE = 0xfaf0dc, SAND = 0xd9a860;

// Sadu: bands of small geometry. i = across the stripes, j = along them
const band = (k, j) => { const m = j % 4, z = m > 1 ? 3 - m + 1 : m; return [[COAL], [BONE, COAL], [MADDER], [MADDER, BONE, MADDER, COAL], [ORANGE], [COAL, ORANGE, COAL, BONE], [MADDER], [BONE, MADDER], [COAL], [ORANGE]][k % 10][z % [1, 2, 1, 4, 1, 4, 1, 2, 1, 1][k % 10]]; };
const sadu = (g, n) => { // the wide woven band on the paint, between plain orange fields
  const S = 32, u = n / S, box = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x * u, y * u, w * u, h * u); }, K = '#211a1c', M = '#b01f22', B = '#faf0dc', O = '#ff7a1a'; box(0, 0, S, S, O);
  box(0, 8, S, 1, B); box(0, 9, S, 2, K); box(0, 11, S, 10, M); box(0, 21, S, 2, K); box(0, 23, S, 1, B); for (let i = 0; i < 8; i++) { box(i * 4, 9.5, 2, 1, B); box(i * 4 + 2, 21.5, 2, 1, B); }
  for (let q = 0; q < 4; q++) for (let r = 0; r < 5; r++) { const w = r * 2 - 1; if (r) { box(q * 8 + 4 - w / 2 - 0.5, 11 + r, w + 1, 1, r === 4 ? K : B); box(q * 8 + 4 - w / 2 - 0.5, 20 - r, w + 1, 1, r === 4 ? K : B); } } for (let q = 0; q < 4; q++) { box(q * 8 + 3, 15, 2, 2, O); box(q * 8 - 0.5, 13, 1, 6, O); }
  for (let i = 0; i < 16; i++) { box(i * 2, 1 + (i % 2), 1, 1, K); box(i * 2, 29 + (i % 2), 1, 1, M); }
};
const caravan = {
  map: { [SILVER]: 0xc98a3a, [TEAL]: COAL, [PINK]: MADDER, [SUN]: BONE, [NAVY]: COAL, [GREY]: 0x4a3a34, [WOOD]: 0x8a5228, [WOOD2]: 0x5e3519, [BURNT]: 0x7a1a18, [GOLD]: GOLDEN, 0xc8243e: MADDER },
  parts: { paintings: null, basket: null, mirrors: null, lights: null, step: null, gate: { map: { [NAVY]: MADDER } }, plate: { map: { [WHITE]: BONE } }, slats: { map: { paint: MADDER } }, pipes: { map: { [SILVER]: GOLDEN, [GOLD]: GOLDEN } } },
  paint: { id: 'jamal-sadu', rough: 0.8, coat: 0.1, env: 0.3, print: { size: 0.66, draw: sadu } },
  wheels: { rim: MADDER, hub: 0xffc53a, well: COAL, rings: [[0.66, 0.72, BONE]] },
  extra(c) {
    const low = c.quality === 'low', cab = c.shells[0], q = low ? 0.6 : 1, n = v => Math.round(v * q);
    // blankets on the bonnet, the doors and over the tailgate
    cloth(c, (u, v) => at(c, [near(-0.4, 0.4, v), 0, near(-1.12, -0.5, 1 - u)], [0, 1, 0], 0.014 + 0.006 * Math.sin(v * 25), cab), n(10), n(15), (i, j) => band(Math.floor(j / q), i));
    for (let i = 0; i < 7; i++) { const p = at(c, [near(-0.38, 0.38, i / 6), 0, -1.13], [0, 1, 0], 0.012, cab); tassel(c, [p[0], p[1], p[2] - 0.045], [MADDER, BONE, COAL][i % 3], 0.95); }
    cloth(c, (u, v) => [0.758 + 0.02 * Math.sin(u * 3), near(0.87, 0.42, u), near(0.24, -0.33, v)], low ? 6 : 9, low ? 7 : 12, (i, j) => band(Math.floor(i / q) + 1, j), { both: true }); for (let i = 0; i < 6; i++) tassel(c, [0.765, 0.415, near(-0.31, 0.22, i / 5)], [MADDER, BONE, COAL][i % 3], 0.85, 0xffb81f, true);
    const Y = [[1.0, 1.2], [1.2, 1.215], [1.315, 1.2], [1.338, 1.12], [1.335, 1.0], [1.33, 0.86]], L = new THREE.CatmullRomCurve3(Y.map(([z, y]) => new THREE.Vector3(0, y, z)));
    cloth(c, (u, v) => { const p = L.getPoint(u), x = near(-0.56, 0.56, v); return [x, p.y + 0.006 * Math.sin(v * 31) * u, p.z + 0.008 * Math.sin(v * 24)]; }, low ? 8 : 13, low ? 12 : 24, (i, j) => { if (low) return j === 0 || j === 11 ? ORANGE : [COAL, BONE, MADDER, ORANGE, COAL, BONE, MADDER, COAL][(i % 4 === 1 && j % 2) ? 2 : i]; const x = Math.abs(j - 11.5) - 0.5, y = i; if (x > 10) return ORANGE; if (x > 9) return COAL; if (y < 4 || y > 11) return band(y + 5, j); const m = Math.abs((x + 5) % 9 - 4) + Math.abs(y - 7.5); return m < 1.6 ? BONE : m < 2.7 ? COAL : m < 4 ? ORANGE : m < 5 ? BONE : MADDER; });
    for (let i = 0; i < (low ? 9 : 13); i++) tassel(c, [near(-0.53, 0.53, i / (low ? 8 : 12)), 0.85, 1.335], [MADDER, COAL, ORANGE, BONE][i % 4], 1.15);
    // brass coffee pot and two cups on a cushion
    const P = [0.34, 0.885, 0.84], S = low ? 9 : 14, lathe = (pts, x, y, z, f, s = S) => lit(c, f, new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), s).translate(x, y, z)); c.box(MADDER, 0.5, 0.12, 0.42, P[0], P[1] + 0.05, P[2], { r: 0.05 }); c.box(ORANGE, 0.51, 0.03, 0.43, P[0], P[1] + 0.05, P[2], { r: 0 });
    lathe([[0.085, 0.1], [0.12, 0.13], [0.142, 0.2], [0.125, 0.29], [0.06, 0.36], [0.052, 0.42], [0.082, 0.48], [0.088, 0.495]], ...P, GOLDEN); lathe([[0.092, 0.49], [0.075, 0.53], [0.03, 0.57], [0.014, 0.6], [0.022, 0.625], [0.001, 0.655]], ...P, GOLDEN, low ? 7 : 10); lathe([[0.144, 0.19], [0.149, 0.2], [0.149, 0.215], [0.144, 0.225]], ...P, () => MADDER);
    c.sweep(0xffc53a, [[P[0] + 0.05, P[1] + 0.43, P[2] + 0.02], [P[0] + 0.14, P[1] + 0.47, P[2] + 0.05], [P[0] + 0.21, P[1] + 0.44, P[2] + 0.08], [P[0] + 0.235, P[1] + 0.39, P[2] + 0.09]], [0.03, 0.03, 0.02, 0.006], { segs: 6, sides: 5 }); c.tube(0xe39a1c, [[P[0] - 0.06, P[1] + 0.47, P[2]], [P[0] - 0.19, P[1] + 0.46, P[2]], [P[0] - 0.2, P[1] + 0.3, P[2]], [P[0] - 0.12, P[1] + 0.2, P[2]]], 0.016, { segs: low ? 6 : 10, sides: 5 });
    for (const [x, z] of [[0.17, 0.16], [-0.16, 0.17]]) lathe([[0.022, 0.11], [0.042, 0.13], [0.052, 0.18], [0.046, 0.18], [0.03, 0.135]], P[0] + x, P[1], P[2] + z, () => BONE, 8);
  },
  body: {
    map: { [D.TEAL]: v => (v.y > 0.335 ? ORANGE : Math.floor(v.y * 26) % 3 === 0 ? MADDER : COAL), [D.TEAL2]: ORANGE, [SUN]: BONE, [D.WHITE]: BONE, [NAVY]: COAL, [PINK]: MADDER, [GOLD]: ORANGE },
    parts: { flowers: null, beads: null, sleeves: { map: { [D.TEAL]: COAL, [D.WHITE]: BONE, [D.TEAL2]: MADDER, [SUN]: ORANGE, [PINK]: MADDER } }, chain: { map: { [GOLD]: 0xffb81f } } },
    extra(t) { // collar of tassels low on the neck
      const low = t.quality === 'low', a = i => { const q = i * TAU; return [Math.sin(q) * 0.128, 0.47 + 0.062 * Math.cos(q), -0.172 - Math.cos(q) * 0.112]; }; t.tube(MADDER, ring(10, q => a(q / TAU)), 0.024, { segs: low ? 14 : 22, sides: 6, closed: true }); const N = low ? 9 : 13; for (let i = 0; i < N; i++) { const p = a((i + 0.5) / N); tassel(t, [p[0] * 1.12, p[1] - 0.02, p[2] - (p[2] < -0.172 ? 0.02 : -0.02)], [COAL, ORANGE, BONE, MADDER][i % 4], 0.85); } },
  },
  head: {
    parts: { beard: null, curls: { skip: i => i > 3 && i % 4 === 0 } },
    extra(h) { // woven halter with pompoms: round the muzzle, along the cheek, over the brow
      const low = h.quality === 'low', S = low ? 12 : 20, strap = (pts, closed, both) => { h.sweep(MADDER, closed ? [...pts, pts[0]] : pts, [0.017, 0.017], { segs: S, sides: 4, both, color: i => [MADDER, BONE, COAL, ORANGE][Math.floor(i / 1) % 4] }); };
      const pom = (x, y, z, r, c, both) => { for (const k of [0, 1]) { const g = new THREE.IcosahedronGeometry(r, 0); g.rotateX(k * 0.7); g.rotateY(k * 0.9); g.translate(x, y, z); both ? h.both(k ? c : mix(c, 0, 0.35), g) : h.add(k ? c : mix(c, 0, 0.35), g); } };
      strap(ring(12, a => [Math.sin(a) * 0.116, -0.077 + Math.cos(a) * 0.107, -0.25]), true); strap([[0.116, -0.06, -0.25], [0.135, 0.0, -0.17], [0.162, 0.07, -0.07], [0.158, 0.13, 0.02]], false, true); strap(row(9, k => { const a = near(-1.45, 1.45, k); return [Math.sin(a) * 0.165, 0.09 + Math.cos(a) * 0.13, -0.09 + 0.05 * Math.abs(k * 2 - 1)]; }));
      pom(0.118, -0.05, -0.252, 0.034, ORANGE, true); pom(0.166, 0.1, -0.03, 0.04, MADDER, true); pom(0, 0.232, -0.1, 0.038, ORANGE); for (const [z, c, s] of [[-0.03, COAL, 1.1], [0.0, ORANGE, 1.3], [0.03, BONE, 1.1]]) tassel(h, [0.178, 0.06, z], c, s, 0xffb81f, true); for (const [x, c] of [[-0.07, BONE], [0, MADDER], [0.07, BONE]]) tassel(h, [x, -0.185 + Math.abs(x) * 0.2, -0.252], c, 1.3); for (const x of [-0.05, 0.05]) tassel(h, [x, 0.2, -0.135], COAL, 0.6);
    },
  },
};

// ------------------------------------------------------------------------------------------------- the golden one
const EMERALD = 0x0f9a78, SILK = 0xff7a1a, WALNUT = 0x5a2f17, WALNUT2 = 0x7c4522, AMBER = 0xffa62e;
const engraved = (g, n) => { // eight-pointed stars cut into gold, orange enamel in the middle
  g.fillStyle = '#ffd772'; g.fillRect(0, 0, n, n); g.lineJoin = 'round';
  const s8 = (x, y, r, fill, line, w) => { for (const X of [-n, 0, n]) for (const Y of [-n, 0, n]) { g.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, k = r * n * (i % 2 ? 0.765 : 1); g.lineTo(x * n + X + Math.cos(a) * k, y * n + Y + Math.sin(a) * k); } g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } g.strokeStyle = line; g.lineWidth = n * w; g.stroke(); } };
  for (const [x, y] of [[0, 0], [0.5, 0.5]]) { s8(x, y, 0.35, null, '#b26a10', 0.018); s8(x, y, 0.33, null, '#fff0b8', 0.007); s8(x, y, 0.2, '#ffc23f', '#b26a10', 0.014); s8(x, y, 0.115, '#ff6a10', '#8a4708', 0.012); } for (const [x, y] of [[0.5, 0], [0, 0.5]]) { s8(x, y, 0.1, '#0f9a78', '#8a4708', 0.012); }
};
const lamp = (c, [x, y, z], s, f, low, both = true) => { // a hanging lantern: cap, glowing glass, ribs, foot
  const N = 6, L = (pts, fn) => lit(c, fn, new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0] * s, p[1] * s)), N).toNonIndexed().translate(x, y, z), both);
  L([[0.058, 0.0], [0.07, 0.02], [0.045, 0.06], [0.014, 0.09], [0.012, 0.115], [0.001, 0.125]], GOLDEN); L([[0.001, -0.19], [0.03, -0.17], [0.05, -0.15], [0.055, -0.135]], GOLDEN);
  glow(c, AMBER, new THREE.LatheGeometry([[0.045, -0.14], [0.06, -0.07], [0.05, 0.005]].map(p => new THREE.Vector2(p[0] * s, p[1] * s)), N).translate(x, y, z), f, both); glow(c, 0xfff0b0, new THREE.OctahedronGeometry(0.03 * s, 0).scale(1, 1.7, 1).translate(x, y - 0.065 * s, z + 0.045 * s), null, both);
  if (!low) for (let i = 0; i < N; i++) { const a = i / N * TAU, g = new THREE.BoxGeometry(0.009 * s, 0.15 * s, 0.009 * s).translate(x + Math.sin(a) * 0.06 * s, y - 0.068 * s, z + Math.cos(a) * 0.06 * s); both ? c.both(0xe39a1c, g) : c.add(0xe39a1c, g); }
};
const treasure = {
  glow: true,
  map: { [SILVER]: GOLDEN, [GOLD]: GOLDEN, [TEAL]: EMERALD, [PINK]: SILK, [SUN]: 0xffd45c, [NAVY]: 0x5c1f0c, [WHITE]: 0xfff0cc, [GREY]: WALNUT, [WOOD]: WALNUT2, [WOOD2]: WALNUT, [BURNT]: GOLDEN, [DARK]: 0x2a130a },
  parts: { rugs: null, basket: null, mirrors: null, lights: null, step: null, fringe: { map: { [TEAL]: EMERALD } }, slats: { map: { paint: GOLDEN } } },
  paint: { id: 'jamal-gold', color: 0xffffff, rough: 0.3, metal: 0.35, coat: 1, env: 1.1, print: { size: 0.4, draw: engraved }, shine: 'float s = p.z + p.x * 0.35 - (fract(t * 0.2) * 8.0 - 3.0); glow += vec3(1.0, 0.75, 0.3) * 0.5 * smoothstep(0.22, 0.0, abs(s));' },
  wheels: { rim: 0xffc53a, hub: SILK, well: 0x5c1f0c, spokes: 8, spokeWidth: 0.045, rings: [[0.66, 0.72, 0xffd45c]] },
  extra(c) {
    const low = c.quality === 'low'; // carved chest, open to the back, full to the brim
    const X = 0.43, Z0 = 0.55, Z1 = 1.08, Y0 = 0.87, Y1 = 1.13; c.box(WALNUT2, X * 2, Y1 - Y0, Z1 - Z0, 0, (Y0 + Y1) / 2, (Z0 + Z1) / 2, { r: 0 }); for (const x of [-0.3, 0, 0.3]) c.box(GOLD, 0.05, Y1 - Y0 + 0.012, Z1 - Z0 + 0.024, x, (Y0 + Y1) / 2, (Z0 + Z1) / 2, { r: 0 }); c.box(GOLD, X * 2 + 0.03, 0.045, Z1 - Z0 + 0.03, 0, Y1 - 0.01, (Z0 + Z1) / 2, { r: 0 });
    { const g = new THREE.CylinderGeometry(0.25, 0.25, X * 2, low ? 9 : 14, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(Math.PI); g.scale(1, 1, 0.62); const G = g.toNonIndexed(); G.rotateX(-0.22); G.scale(1, 0.62, 1); G.translate(0, Y1 + 0.155, Z0 - 0.03); c.add(WALNUT2, G); c.box(SILK, X * 2 - 0.03, 0.3, 0.02, 0, Y1 + 0.155, Z0 - 0.018, { r: 0, rx: -0.2 }); for (const x of [-0.3, 0.3]) c.box(GOLD, 0.05, 0.32, 0.026, x, Y1 + 0.155, Z0 - 0.018, { r: 0, rx: -0.2 }); c.box(GOLD, X * 2 + 0.02, 0.045, 0.04, 0, Y1 + 0.315, Z0 - 0.05, { r: 0, rx: -0.2 }); c.box(GOLD, X * 2 + 0.02, 0.04, 0.04, 0, Y1 + 0.01, Z0 + 0.03, { r: 0 }); }
    const heap = new THREE.SphereGeometry(1, low ? 10 : 15, low ? 4 : 6, 0, TAU, 0, Math.PI / 2).toNonIndexed(); heap.scale(X - 0.03, 0.13, 0.235); heap.translate(0, Y1, (Z0 + Z1) / 2 + 0.01); heap.computeVertexNormals(); lit(c, v => [0xffc53a, 0xffe07a, 0xe39a1c, 0xffd45c][Math.floor(v.i / 3) * 7 % 4], heap);
    for (let i = 0; i < (low ? 7 : 13); i++) { const a = i * 2.4, q = Math.sqrt((i + 0.5) / 19), x = Math.sin(a) * q * 0.36, z = Math.cos(a) * q * 0.2; lit(c, GOLDEN, new THREE.CylinderGeometry(0.042, 0.042, 0.014, low ? 6 : 8).rotateX(0.9 + Math.sin(i * 3)).rotateY(i * 1.7).translate(x, Y1 + 0.145 - q * q * 0.1, 0.825 + z)); }
    for (const [x, y, z, h, f, r] of [[-0.13, 0.15, 0.93, 0xff4a1c, 0, 0.05], [0.15, 0.14, 0.9, 0x2dffb8, 0.33, 0.055], [0.02, 0.175, 0.82, 0xffa62e, 0.66, 0.045], [-0.27, 0.1, 0.84, 0x4fd2ff, 0.5, 0.042], [0.29, 0.09, 0.95, 0xff4a1c, 0.2, 0.038]]) glow(c, h, new THREE.OctahedronGeometry(r, 0).rotateY(x * 9).translate(x, Y1 + y, z), f);
    // lanterns on the corners of the bed and under the mirrors; orange silk pennants on the pipes
    c.tube(GOLD, [[0.775, 1.18, 1.2], [0.8, 1.42, 1.2], [0.79, 1.545, 1.22], [0.745, 1.53, 1.25]], 0.015, { segs: low ? 5 : 9, sides: 5, both: true }); lamp(c, [0.745, 1.4, 1.25], 1.35, 0, low);
    for (const s of [-1, 1]) cloth(c, (u, v) => [s * 0.67 + 0.035 * Math.sin(u * 6 + s) * u, 1.36 - 0.02 * u + (v - 0.5) * 0.3 * (1 - u * 0.82), 0.4 + 0.38 * u], low ? 4 : 7, 3, (i, j) => j === 1 ? 0xffd45c : SILK, { two: true });
    // silk thrown over the tailgate, a gold sun on it
    cloth(c, (u, v) => { const x = near(-0.3, 0.3, v) * (1 + 0.15 * u); return [x, near(1.175, 0.81, u), 1.335 + 0.012 * Math.sin(v * 19)]; }, 4, low ? 8 : 12, (i, j) => i === 3 || j === 0 || j === (low ? 7 : 11) ? 0xffd45c : SILK); const d = signs(c, [0, 1.0, 1.352], [0, 0, 1]); d(0xffd45c, star(12, 0.125, 0.09)); d(0x5c1f0c, star(12, 0.092, 0.074)); d(EMERALD, star(8, 0.076, 0.045)); d(0xffe9a8, star(8, 0.036, 0.02)); for (let i = 0; i < 7; i++) tassel(c, [near(-0.32, 0.32, i / 6), 0.805, 1.335], i % 2 ? SILK : EMERALD, 1);
  },
  body: {
    map: { [D.TEAL]: v => (Math.floor(v.y * 19) % 4 === 1 ? 0x0b7a60 : EMERALD), [D.TEAL2]: 0xffc53a, [SUN]: 0xffd45c, [D.WHITE]: 0xffd45c, [NAVY]: 0x5c1f0c, [PINK]: SILK, [GOLD]: GOLDEN }, parts: { beads: null },
    extra(t) { const low = t.quality === 'low'; for (const [r, y, k] of [[0.15, 0.31, 0.013], [0.17, 0.27, 0.011]]) t.tube(0xffc53a, row(9, q => { const a = near(-1.3, 1.3, q); return [Math.sin(a) * r, y - 0.07 * Math.cos(a), -0.11 - Math.cos(a) * 0.125]; }), k, { segs: low ? 10 : 16, sides: 4 }); t.ball(0xffc53a, 0.052, 0.058, 0.016, 0, 0.185, -0.235, { segs: 9 }); t.ball(SILK, 0.03, 0.036, 0.016, 0, 0.185, -0.247, { segs: 8 }); },
  },
  head: {
    map: { 0x12141f: 0x07382d, 0x3d4a78: 0x18a884 }, parts: { curls: null, nape: null },
    extra(h) { // silk turban, a jewel and a plume
      const low = h.quality === 'low', C = [0, 0.2, 0.03]; h.ball(SILK, 0.13, 0.115, 0.13, C[0], C[1] + 0.055, C[2], { segs: 12 });
      for (const [y, r, k, tilt, o] of [[0.0, 0.142, 0.043, 0.24, 0], [0.038, 0.134, 0.045, -0.3, 1], [0.082, 0.112, 0.043, 0.2, 2.2], [0.118, 0.078, 0.038, -0.22, 0.6]]) h.sweep(SILK, row(13, q => { const a = q * TAU + o; return [C[0] + Math.sin(a) * r, C[1] + y + Math.sin(a) * tilt * 0.13 + Math.cos(a) * 0.012, C[2] - Math.cos(a) * r]; }), [k * 0.9, k, k * 0.9], { segs: low ? 12 : 20, sides: 6, color: (i, j) => (low ? i % 4 === 0 : j === 1) ? 0xffd45c : low || j % 3 ? SILK : 0xe85f0c });
      h.ball(0xffc53a, 0.044, 0.052, 0.02, 0, 0.255, -0.155, { segs: 10 }); h.ball(EMERALD, 0.027, 0.034, 0.02, 0, 0.255, -0.17, { segs: 8 }); for (const [x, l, hue] of [[0, 0.24, 0xfff6e0], [-0.035, 0.18, 0xffd45c], [0.035, 0.19, EMERALD]]) plume(h, [[x * 0.4, 0.28, -0.15], [x, 0.28 + l * 0.6, -0.17], [x * 1.7, 0.28 + l, -0.1 + l * 0.2]], 0.034, [hue, hue, mix(hue, 0xffffff, 0.4)], { segs: 5, up: [0, 0, 1] });
      cloth(h, (u, v) => { const w = (v - 0.5) * (0.12 + 0.06 * u); return [w + 0.02 * Math.sin(u * 5), 0.2 - 0.3 * u, 0.155 + 0.05 * Math.sin(u * 2.6) + 0.02 * u]; }, low ? 5 : 8, 5, (i, j) => j === 0 || j === 4 || i === (low ? 4 : 7) ? 0xffd45c : SILK, { two: true });
    },
  },
};
export const jamal = { 1: caravan, 2: treasure };
