// طنطل and دحّام. 1 = طنطل الثلج (deep snow, ice and white fur), 2 = الماموث (wool, tusks, bones, torches).
import * as THREE from 'three';
import { rope } from '../../drivers/fil.js';
import { ICE, crystal, fluff, glow, lit, mix, near, plume, repaint, ring, row, shag, signs, star } from './wear.js';

const BLUE = 0x28b4ff, WHITE = 0xfdfbf5, ORANGE = 0xff7a1a, DARK = 0x1c2029, SILVER = 0xd3dae6, GREY = 0x5a6172, GOLD = 0xffb81f, IVORY = 0xfff0d2, NAVY = 0x173a6b;
const RED2 = 0xd4202f, ORANGE2 = 0xff7d1c, YELLOW2 = 0xffc930, GREEN2 = 0x159a68, NAVY2 = 0x1d2348, CREAM2 = 0xfff2d8, TEAL2 = 0x18b5b0, HAIR = 0x3a3f5c, TAU = Math.PI * 2;
const SNOW = 0xffffff, DEEP = 0x1c4f9e, FRONT = -0.72, BACK = 0.74, R = 0.53, TRACK = 0.71;

const frost = (g, n) => { // ice flowers on blue
  g.fillStyle = '#2aa9f5'; g.fillRect(0, 0, n, n); const f = (x, y, r, a, w) => { for (const X of [-n, 0, n]) for (const Y of [-n, 0, n]) { g.save(); g.translate(x * n + X, y * n + Y); g.rotate(a); g.strokeStyle = w; g.lineWidth = r * n * 0.1; g.lineCap = 'round'; for (let i = 0; i < 6; i++) { g.rotate(TAU / 6); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, r * n); for (const k of [0.45, 0.72]) for (const s of [-1, 1]) { g.moveTo(0, r * n * k); g.lineTo(s * r * n * 0.24, r * n * (k + 0.2)); } g.stroke(); } g.restore(); } };
  f(0.26, 0.28, 0.2, 0.2, '#e8f8ff'); f(0.74, 0.7, 0.23, 0.5, '#ffffff'); f(0.78, 0.2, 0.13, 0.1, '#a5defc'); f(0.24, 0.77, 0.15, 0.7, '#bfe8ff'); g.fillStyle = '#d5f1ff'; for (const [x, y] of [[0.5, 0.5], [0.52, 0.08], [0.04, 0.52], [0.47, 0.93], [0.95, 0.44]]) { g.beginPath(); g.arc(x * n, y * n, n * 0.014, 0, 7); g.fill(); }
};
const cones = (c, pts) => { for (const [x, y, z, l, r = 0.02] of pts) lit(c, ICE, new THREE.ConeGeometry(r, l, c.quality === 'low' ? 4 : 5, 1, true).rotateX(Math.PI).translate(x, y - l / 2, z)); };

const winter = {
  map: { [ORANGE]: DEEP, [GOLD]: SILVER, [GREY]: 0x3f5a86, [IVORY]: 0xe9f8ff, 'lamp:16777194': 0xffffff },
  parts: { sack: null, badge: null, stripes: null, waves: null, fogs: null, tank: null, scoop: null, flaps: null, mirrors: null, brows: null, roll: ICE, bars: ICE, tusks: ICE },
  paint: { id: 'fil-snow', rough: 0.25, coat: 1, env: 0.9, print: { size: 0.5, draw: frost }, ink: 'float s = n.y + 0.16 * sin(p.x * 15.0 + 1.0) * sin(p.z * 13.0) + 0.07 * sin(p.x * 31.0 + p.z * 23.0); col = mix(col, vec3(0.97, 0.985, 1.0), smoothstep(0.62, 0.74, s));' },
  tyre: g => repaint(g, { [ORANGE]: 0xbfe6fb, [GREY]: DEEP, 0x2b2e37: v => (Math.hypot(v.y, v.z) > R - 0.05 ? 0xe6f2fc : 0x33415c), 0x23252c: v => (Math.hypot(v.y, v.z) > R - 0.07 ? 0xb7cfe6 : 0x2b3448) }),
  extra(c) {
    const low = c.quality === 'low'; // snow lying thick on everything that faces up
    for (const z of [FRONT, BACK]) c.fender(SNOW, TRACK, R, z, 0.665, 0.37, { from: z < 0 ? 52 : 46, to: z < 0 ? 134 : 138, thick: 0.048, segs: low ? 4 : 7, taper: 0.75 });
    const pile = (x, y, z, a, b, h, both) => { const g = new THREE.SphereGeometry(1, low ? 8 : 12, low ? 3 : 4, 0, TAU, 0, Math.PI / 2); g.scale(a, h, b); g.translate(x, y, z); const P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setY(i, P.getY(i) + 0.012 * Math.sin(P.getX(i) * 19 + P.getZ(i) * 27)); g.computeVertexNormals(); both ? c.both(SNOW, g) : c.add(SNOW, g); };
    pile(0, 1.265, -0.76, 0.34, 0.3, 0.1); pile(0.12, 1.29, -0.62, 0.17, 0.16, 0.1); pile(0, 1.245, 1.085, 0.47, 0.055, 0.055); pile(0.455, 1.255, 0.83, 0.05, 0.25, 0.045, true); pile(0, 0.855, -1.3, 0.34, 0.035, 0.04); pile(0.335, 1.19, -1.12, 0.12, 0.075, 0.05, true); pile(-0.02, 1.17, 0.83, 0.4, 0.23, 0.07);
    // icicles
    cones(c, [...row(low ? 7 : 11, (k, i) => [near(-0.44, 0.44, k), 0.9, 1.115, [0.15, 0.09, 0.2, 0.11, 0.17][i % 5], 0.024]), ...row(low ? 5 : 8, (k, i) => [near(-0.33, 0.33, k), 0.64, -1.27, [0.12, 0.07, 0.15][i % 3]])]); for (const s of [-1, 1]) cones(c, row(low ? 3 : 5, (k, i) => [s * 0.5, 0.75, near(-0.12, 0.14, k), [0.1, 0.17, 0.08, 0.14, 0.1][i], 0.022]));
    // tailgate: a big snowflake on dark blue
    c.box(DEEP, 0.5, 0.25, 0.02, 0, 1.075, 1.13, { r: 0 }); const d = signs(c, [0, 1.075, 1.1405], [0, 0, 1]), turn = (pts, a) => pts.map(([x, y]) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]);
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; d(SNOW, turn([[-0.009, 0], [0.009, 0], [0.007, 0.105], [0, 0.114], [-0.007, 0.105]], a), 0.004); for (const s of [-1, 1]) d(SNOW, turn(s > 0 ? [[0, 0.05], [0.036, 0.083], [0.028, 0.092], [0, 0.068]] : [[0, 0.068], [-0.028, 0.092], [-0.036, 0.083], [0, 0.05]], a), 0.004); } for (const x of [-0.18, 0.18]) for (const [y, r] of [[0.06, 0.03], [-0.055, 0.04]]) d(0xa9dcf8, star(6, r, r * 0.32, x, y), 0.004);
    // load: ice crystals and a snowman who holds on tight
    for (const [x, z, dx, dz, r, l] of [[0.24, 0.8, 0.15, 0, 0.075, 0.42], [0.36, 0.74, 0.6, -0.1, 0.05, 0.27], [0.15, 0.88, -0.35, 0.3, 0.05, 0.28], [0.32, 0.92, 0.5, 0.35, 0.055, 0.25], [0.2, 0.7, -0.3, -0.3, 0.042, 0.22]]) lit(c, v => mix(0x59b9f2, 0xf4fdff, (v.y - 1.18) * 2.6 + v.nx * 0.35), crystal([x, 1.16, z], [dx, 1, dz], r, l));
    const M = [-0.22, 1.2, 0.82], b = (h, r, y, o = {}) => c.ball(h, r, r * 0.94, r, M[0], M[1] + y, M[2], { segs: low ? 8 : 11, ...o }); b(SNOW, 0.135, 0.09); b(SNOW, 0.095, 0.27);
    const F = (h, x, y, r, z = 0.09) => c.ball(h, r, r, r * 0.6, M[0] + x, M[1] + y, M[2] + z, { segs: 6 }); F(0x20242f, -0.033, 0.3, 0.012); F(0x20242f, 0.033, 0.3, 0.012); for (const y of [0.07, 0.13]) F(DEEP, 0, y, 0.013, 0.135);
    c.add(ORANGE, new THREE.ConeGeometry(0.017, 0.09, 5, 1, true).rotateX(Math.PI / 2).translate(M[0], M[1] + 0.272, M[2] + 0.13)); c.tube(DEEP, ring(8, a => [M[0] + Math.sin(a) * 0.09, M[1] + 0.195, M[2] + Math.cos(a) * 0.09]), 0.022, { segs: 12, sides: 5, closed: true }); c.box(DEEP, 0.045, 0.1, 0.02, M[0] + 0.05, M[1] + 0.14, M[2] + 0.135, { r: 0, rz: 0.15 }); c.cyl(BLUE, 0.075, 0.07, M[0], M[1] + 0.375, M[2], { axis: 'y', segs: 9, r2: 0.082 }); c.cyl(SNOW, 0.09, 0.03, M[0], M[1] + 0.34, M[2], { axis: 'y', segs: 9 });
  },
};
const cold = { SKIN: 0xa5badc, DEEP: 0x6880b4, LIGHT: 0xdce9f8, PINK: 0xf2a2b6, NAIL: 0xf4fbff };
winter.body = {
  tones: cold, map: { [RED2]: 0x2467d1, [ORANGE2]: 0x7fd0fa, [YELLOW2]: SNOW, [GREEN2]: 0x123f86, [TEAL2]: 0xa9e4ff, [CREAM2]: SNOW, [GOLD]: 0xdff2ff, 0x8c1626: DEEP, [HAIR]: 0xf2f8ff }, parts: { fringe: null, clasp: null, cuffs: null },
  extra(t) { // white fur on the neck and the hem of the cape, a bell
    const low = t.quality === 'low', rim = (y, x, z) => row(13, k => { const a = near(0.45, TAU - 0.45, k); return [Math.sin(a) * x, y - 0.02 * Math.cos(a), -Math.cos(a) * z]; }); fluff(t, SNOW, rim(0.665, 0.235, 0.215), 0.068, { segs: low ? 14 : 24, closed: false }); fluff(t, SNOW, rim(0.27, 0.395, 0.362), 0.042, { segs: low ? 20 : 38, closed: false });
    t.ball(0xffc53a, 0.045, 0.048, 0.04, 0, 0.57, -0.29, { segs: 9 }); t.ball(0x7a4a08, 0.012, 0.012, 0.012, 0, 0.53, -0.3, { segs: 6 });
  },
};
winter.head = {
  tones: cold, map: { [GOLD]: SILVER, [HAIR]: 0xf2f8ff, [RED2]: BLUE }, parts: { cap: null, tuft: null, bands: null },
  extra(h) { // fur hat with a bobble
    const low = h.quality === 'low', e = new THREE.SphereGeometry(1, low ? 12 : 18, low ? 5 : 7, 0, TAU, 0, Math.PI / 2); e.scale(0.17, 0.15, 0.165); e.rotateX(0.14); e.rotateZ(-0.08); e.translate(0.01, 0.215, 0.045); lit(h, v => (Math.floor((v.y - 0.2) * 22) % 2 ? 0x2467d1 : 0x9fdcff), e);
    fluff(h, SNOW, ring(14, a => [0.01 + Math.sin(a) * 0.185, 0.208 - Math.cos(a) * -0.02 + Math.sin(a) * 0.012, 0.045 - Math.cos(a) * 0.18]), 0.05, { segs: low ? 18 : 32 }); fluff(h, SNOW, ring(5, a => [0.02 + Math.sin(a) * 0.022, 0.375, 0.06 - Math.cos(a) * 0.022]), 0.045, { segs: low ? 6 : 8 });
  },
};

// ------------------------------------------------------------------------------------------------- the mammoth
const BONE = 0xf3e2bd, BONE2 = 0xd3b27c, HIDE = 0xc98f57, WOOL = [0x6b3d22, 0x7d4a2a, 0x8f5932, 0x5a321c], bony = v => mix(BONE2, 0xfff4d8, v.k * 1.3 - 0.1);
const pelt = (g, n) => { let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; g.fillStyle = '#74452a'; g.fillRect(0, 0, n, n); g.lineCap = 'round'; for (let i = 0; i < 420; i++) { const x = r() * n, y = r() * n, l = n * (0.07 + r() * 0.09), b = (r() - 0.5) * n * 0.05; g.strokeStyle = ['#5a3320', '#8a5733', '#6b3f26', '#9c663d', '#4a2918'][i % 5]; g.lineWidth = n / (70 + r() * 60); for (const X of [-n, 0, n]) for (const Y of [-n, 0]) { g.beginPath(); g.moveTo(x + X, y + Y); g.quadraticCurveTo(x + X + b, y + Y + l * 0.6, x + X + b * 0.4, y + Y + l); g.stroke(); } } };
const lock = (i, p, n, d, l, w = 0.075) => [p, n, d, l * (0.85 + 0.3 * Math.abs(Math.sin(i * 7.3))), w, WOOL[i % 4]];
const mammoth = {
  glow: true,
  map: { [ORANGE]: bony, [SILVER]: 0x8a6a4a, [GOLD]: bony, [WHITE]: BONE, [DARK]: 0x2a1a12, [GREY]: 0x4a3222 },
  parts: { stripes: null, waves: null, scoop: null, mirrors: null, fogs: null, sack: null, tank: null, flaps: null, brows: null, tusks: null, fenders: { map: { [WHITE]: BLUE } }, badge: { map: { [WHITE]: 0xe9c795, [ORANGE]: 0x9c3a1a, [GOLD]: 0xc9622a, [NAVY]: 0x2a1408 } } },
  // wool, with bands of blue war paint
  paint: { id: 'fil-mammoth', rough: 0.95, coat: 0, env: 0.2, print: { size: 0.4, draw: pelt }, ink: `float z1 = abs(fract(p.z * 5.0) - 0.5) * 0.13, r = abs(p.z) - 0.73; vec3 blue = vec3(0.02, 0.45, 1.0) * (0.8 + 0.5 * col.r);
    float a = max(line(p.y - 0.95 - z1, 0.017), line(p.y - 0.88 - z1, 0.009)) * step(0.6, abs(n.x)) * step(abs(p.x), 0.62), b = max(line(abs(p.x) - 0.12 - abs(fract(p.z * 6.0) - 0.5) * 0.1, 0.02), line(p.x, 0.014)) * step(0.5, n.y) * step(p.z, -0.3), f = max(line(r - 0.03, 0.022), line(r + 0.07, 0.012)) * step(0.3, n.y) * step(0.5, abs(p.x)); col = mix(col, blue, max(a, max(b, f)));` },
  tyre: g => repaint(g, { [ORANGE]: bony, [WHITE]: BLUE, 0x14161c: 0x1a120d, 0x2b2e37: 0x3a2a20, 0x23252c: 0x2c1f17, [GREY]: 0x5a321c }),
  extra(c) {
    const low = c.quality === 'low', q = low ? 0.6 : 1, N = n => Math.round(n * q), W = low ? 0.13 : 0.082;
    // wool skirts: under the doors, behind, along the mudguards, over the bonnet's edge
    const side = [], arcs = []; for (let r = 0; r < 2; r++) for (let i = 0; i < N(9); i++) { const k = (i + 0.5 * r) / N(9); side.push(lock(i + r, [0.535 + r * 0.008, 0.8 + r * 0.075, near(-0.27, 0.3, k)], [1, 0.1, 0], [0.12, -1, 0.05], 0.23, W)); }
    for (const z of [FRONT, BACK]) for (let i = 0; i < N(15); i++) { const a = near(36, 142, i / (N(15) - 1)) * Math.PI / 180, r = 0.665; arcs.push(lock(i, [TRACK + (low ? 0.13 : 0.155), R + Math.sin(a) * r, z - Math.cos(a) * r], [1, 0.5, 0], [0.3, -0.8, -Math.cos(a) * 0.45], 0.13, W * 1.25)); }
    shag(c, side, true); shag(c, arcs, true); const back = []; for (let r = 0; r < 2; r++) for (let i = 0; i < N(14); i++) back.push(lock(i + r, [near(-0.47, 0.47, (i + 0.5 * r) / (N(14) - 0.5)), 0.91 + r * 0.04, 1.125 + r * 0.006], [0, 0.1, 1], [0, -1, 0.1], 0.19, W)); for (let i = 0; i < N(14); i++) back.push(lock(i, [near(-0.48, 0.48, i / (N(14) - 1)), 1.265, 1.1], [0, 0.6, 1], [0, -0.55, 1], 0.085, W)); shag(c, back);
    const brow = []; for (let r = 0; r < 2; r++) for (let i = 0; i < N(11); i++) { const x = near(-0.36, 0.36, (i + 0.5 * r) / (N(11) - 0.5)); brow.push(lock(i + r, [x, 1.215 + r * 0.05, -1.1 + r * 0.1 + x * x * 0.2], [0, 0.6, -1], [x * 0.3, -0.75, -0.7], 0.19, W * 1.1)); } shag(c, brow);
    // tusks on the nose, ribs round the load, knuckles on the bars
    for (const s of [-1, 1]) rope(c, BONE, [[0.27, 0.72, -1.06], [0.39, 0.56, -1.2], [0.46, 0.62, -1.27], [0.44, 0.86, -1.3], [0.36, 1.03, -1.28], [0.27, 1.1, -1.24]].map(p => [p[0] * s, p[1], p[2]]), [0.075, 0.08, 0.07, 0.056, 0.038, 0.004], { segs: 14, sides: 9 });
    for (const [z, h] of [[0.68, 0], [0.86, 0.03], [1.03, -0.02]]) for (const s of [-1, 1]) rope(c, BONE, [[0.46, 1.16, z], [0.545, 1.34 + h, z + 0.02], [0.49, 1.52 + h, z + 0.05], [0.36, 1.6 + h, z + 0.08]].map(p => [p[0] * s, p[1], p[2]]), [0.04, 0.034, 0.028, 0.008], { segs: 7, sides: 6 });
    for (const [x, y, z] of [[0.44, 1.12, 0.56], [0.37, 0.84, -1.28]]) for (const d of [-0.03, 0.03]) c.ball(BONE, 0.048, 0.043, 0.048, x + d, y + 0.02, z, { segs: 7, both: true });
    // blue hand prints beside the painted elephant, stitches round the hide
    const d = signs(c, [0, 1.08, 1.1395], [0, 0, 1]), hand = (x, y, s) => { d(BLUE, star(9, 0.021, 0.021, x, y).filter((_, i) => i % 2), 0.007); for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.42 * s, u = [Math.sin(a), Math.cos(a)], w = 0.0062, l = i === (s > 0 ? 0 : 4) ? 0.036 : 0.05; d(BLUE, [[x + u[0] * 0.012 - u[1] * w, y + u[1] * 0.012 + u[0] * w], [x + u[0] * 0.012 + u[1] * w, y + u[1] * 0.012 - u[0] * w], [x + u[0] * l + u[1] * w, y + u[1] * l - u[0] * w], [x + u[0] * l - u[1] * w, y + u[1] * l + u[0] * w]], 0.006); } }; hand(-0.2, -0.035, 1); hand(0.2, 0.0, -1);
    for (const y of [-0.105, 0.105]) for (let i = 0; i < 9; i++) d(0x5a321c, [[-0.226 + i * 0.054, y - 0.005], [-0.2 + i * 0.054, y - 0.005], [-0.2 + i * 0.054, y + 0.005], [-0.226 + i * 0.054, y + 0.005]], 0.003);
    // load: blue ice that glows, a torch at each corner of the bed
    for (const [x, z, dx, dz, r, l, f] of [[0.0, 0.8, 0.05, 0.05, 0.08, 0.36, 0], [0.16, 0.86, 0.5, 0.2, 0.06, 0.28, 0.35], [-0.15, 0.86, -0.5, 0.15, 0.062, 0.3, 0.6], [0.06, 0.95, 0.15, 0.6, 0.045, 0.2, 0.8]]) { const g = crystal([x, 1.15, z], [dx, 1, dz], r, l), nn = g.attributes.normal; c.add('lamp:0xffffff', g); const m = c.bins.lamp.at(-1), n = nn.count; m.setAttribute('flow', new THREE.BufferAttribute(new Float32Array(n).fill(f), 1)); const C = m.attributes.color, k = new THREE.Color(); for (let i = 0; i < n; i++) { k.set(mix(0x0f7fe0, 0xa8ecff, 0.45 + nn.getX(i) * 0.4 + nn.getY(i) * 0.4)); C.setXYZ(i, k.r, k.g, k.b); } }
    for (const s of [-1, 1]) { const T = [s * 0.44, 1.32, 0.57]; rope(c, WOOL[3], [[T[0], 1.3, T[2]], [T[0] + s * 0.05, 1.55, T[2] + 0.02]], [0.022, 0.03], { segs: 3, sides: 6 }); rope(c, HIDE, [[T[0] + s * 0.044, 1.52, T[2] + 0.018], [T[0] + s * 0.056, 1.6, T[2] + 0.022]], [0.045, 0.055], { segs: 2, sides: 7 }); for (const [r, h, x, col, f] of [[0.062, 0.21, 0, 0xff6a14, 0], [0.042, 0.15, 0.012, 0xffb52e, 0.4], [0.024, 0.09, 0.02, 0xfff3b0, 0.7]]) { const g = new THREE.LatheGeometry([[0.001, 0], [r, h * 0.28], [r * 0.7, h * 0.6], [0.001, h]].map(p => new THREE.Vector2(...p)), low ? 6 : 8); g.translate(T[0] + s * 0.058, 1.6, T[2] + 0.022 + x * 2.2); glow(c, col, g, (X, Y) => f + (Y - 1.6) * 3); } }
  },
};
const brown = { SKIN: 0x8b5b3d, DEEP: 0x543220, LIGHT: 0xc08a5e, PINK: 0xd58a72, NAIL: 0xf0dcb4 };
mammoth.body = {
  tones: brown, map: { [GOLD]: BONE, [RED2]: BLUE, [HAIR]: WOOL[3] }, parts: { cape: null, fringe: null, clasp: null },
  extra(t) {
    const low = t.quality === 'low', B = { y: 0.34, rx: 0.335, ry: 0.375, rz: 0.3 }, L = []; // long wool in rows, open at the belly
    for (const [y, n, l] of low ? [[0.24, 12, 0.24], [0.42, 12, 0.26], [0.6, 11, 0.26]] : [[0.18, 19, 0.2], [0.3, 19, 0.22], [0.42, 18, 0.22], [0.54, 16, 0.22], [0.65, 14, 0.2]]) for (let i = 0; i < n; i++) { const a = near(0.72, TAU - 0.72, (i + (n % 2 ? 0 : 0.35)) / (n - 0.6)), e = Math.min(0.95, Math.abs(y - B.y) / B.ry), k = Math.sqrt(1 - e * e) * 1.03 + 0.02, s = Math.sin(a), z = -Math.cos(a); L.push([[s * B.rx * k, y, z * B.rz * k], [s, y > 0.5 ? 0.7 : 0.15, z], [s * 0.25 * (y > 0.4 ? 1.8 : 0.5), -1, z * 0.25 * (y > 0.4 ? 1.8 : 0.5)], l * (0.9 + 0.25 * Math.sin(i * 5)), low ? 0.2 : 0.125, WOOL[(i * 3 + Math.round(y * 50)) % 4]]); }
    shag(t, L); const at = k => { const a = near(-1.15, 1.15, k); return [Math.sin(a) * 0.23, 0.63 - 0.13 * Math.cos(a), -0.02 - Math.cos(a) * 0.255]; }; t.tube(WOOL[3], row(9, at), 0.009, { segs: 14, sides: 4 }); // necklace: teeth and blue stones
    for (let i = 0; i < 9; i++) { const [x, y, z] = at((i + 0.5) / 9); i % 2 ? t.ball(BLUE, 0.024, 0.024, 0.02, x, y, z - 0.008, { segs: 7 }) : t.add(BONE, new THREE.ConeGeometry(0.019, 0.085, 5, 1, true).rotateX(Math.PI).translate(x, y - 0.042, z - 0.012)); }
  },
};
mammoth.head = {
  tones: brown, map: { [GOLD]: BLUE, [RED2]: BLUE }, parts: { cap: null, tuft: null, tusks: null, bands: null, ears: { to: ({ x, y, z }) => { const s = Math.sign(x); return [s * (0.19 + (Math.abs(x) - 0.19) * 0.62), 0.05 + (y - 0.05) * 0.68, 0.045 + (z - 0.045) * 0.7]; } } },
  extra(h) {
    const low = h.quality === 'low', L = [], S = [0.262, 0.272, 0.245], on = (a, e) => [Math.sin(a) * Math.cos(e) * S[0], Math.sin(e) * S[1], -Math.cos(a) * Math.cos(e) * S[2]];
    for (const [e, n, l, from] of low ? [[-0.1, 8, 0.26, 1.7], [0.45, 11, 0.24, 1.15], [0.95, 11, 0.24, 0]] : [[-0.25, 11, 0.24, 1.75], [0.1, 12, 0.22, 1.6], [0.45, 14, 0.2, 1.1], [0.82, 16, 0.2, 0], [1.12, 11, 0.18, 0]]) for (let i = 0; i < n; i++) { const a = from ? near(from, TAU - from, i / (n - 1)) : (i + 0.3) / n * TAU, p = on(a, e), f = from ? 0 : Math.max(0, Math.cos(a)); L.push([p, [p[0], p[1] + 0.08, p[2]], [Math.sin(a) * Math.cos(e) * 0.7 + (f ? Math.sin(a) * 0.5 : 0), -0.75 + 0.35 * f, -Math.cos(a) * 0.55], l * (1 - 0.35 * f), low ? 0.17 : 0.115, WOOL[(i * 3 + Math.round(e * 9)) % 4 & 3]]); }
    shag(h, L); for (let i = 0; i < (low ? 4 : 9); i++) { const a = i * 2.4, k = 0.03 + (i % 3) * 0.045, x = Math.sin(a), z = Math.cos(a); plume(h, [[x * 0.03, 0.25, 0.02 + z * 0.03], [x * (0.04 + k * 0.4), 0.32, 0.02 + z * (0.04 + k * 0.4)], [x * k * 1.6, 0.4 - k * 0.5, 0.03 + z * k * 1.6]], 0.034, [WOOL[2], 0xa86c40, 0xc08550], { segs: 4, thin: 0.6, up: [0, 0, 1] }); } // topknot
    h.tube(BLUE, ring(8, a => [Math.sin(a) * 0.066, 0.278, 0.02 - Math.cos(a) * 0.066]), 0.014, { segs: 12, sides: 5, closed: true });
    for (const s of [-1, 1]) { const p = [[0.1, -0.15, -0.13], [0.19, -0.27, -0.23], [0.33, -0.32, -0.36], [0.42, -0.22, -0.5], [0.4, -0.06, -0.57], [0.32, 0.03, -0.58]].map(q => [q[0] * s, q[1], q[2]]); rope(h, BONE, p, [0.05, 0.056, 0.05, 0.041, 0.028, 0.004], { segs: low ? 11 : 15, sides: 9 }); rope(h, brown.SKIN, [[s * 0.09, -0.12, -0.12], [s * 0.125, -0.19, -0.165], [s * 0.155, -0.235, -0.198]], [0.075, 0.069, 0.06], { segs: 3, sides: 8 }); rope(h, BLUE, [p[2].map((v, i) => near(v, p[1][i], 0.13)), p[2]], [0.055, 0.053], { segs: 2, sides: 8 }); }
  },
};
export const fil = { 1: winter, 2: mammoth };
