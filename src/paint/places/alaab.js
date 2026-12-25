// The look of "مدينة الألعاب": a funfair at night. Bright yard under floodlights, a turning chair swing in the middle, stalls and tents all round, a big wheel and a roller coaster behind.
import * as THREE from 'three';
import { Build, PLANK, METAL, GLOW } from '../arena/build.js';
import { pieces, STEEL, STEEL2, DARK } from '../arena/pieces.js';
import { skyOf, apron } from '../arena/scene.js';
import { rng } from '../arena/textures.js';
const TAU = Math.PI * 2, CREAM = 0xfdf3e4, PINK = 0xe8578a, TEAL = 0x1fa7a0, NAVY = 0x223052, RED = 0xd8434e, BULB = 0xffe7a8, MINT = 0x9fdcc8, FLAGS = [PINK, CREAM, TEAL, 0xffd34d];
const stars = 'vec2 sp=d.xz/(d.y+.35)*46.;vec2 sc=floor(sp);float sr=fract(sin(dot(sc,vec2(12.99,78.23)))*43758.5);vec2 sf=fract(sp)-.5;c+=vec3(.9,.95,1.)*step(.93,sr)*smoothstep(.16,.02,length(sf-vec2(sr-.96,fract(sr*77.)-.5)*.5))*smoothstep(.06,.4,d.y)*(.6+.4*sin(uTime*2.+sr*90.))*clouds;';
export default {
  sun: [0.42, 0.8, 0.36], fog: 0x24375c, reach: [60, 330], disc: 0xf4f6ff, around: '#24324f', under: 0x9aa7b5, glow: 0.34,
  sky: skyOf({ low: 0x3c5a86, mid: 0x1f3666, high: 0x0b1636, warm: 0x5a7fc0, glow: 0.55, lit: 0x40557f, shade: 0x2a3c63, cover: 0.63, extra: stars }),
  light: { sun: [0xfff6ea, 2.75, 2.7], hemi: [0xc3cfee, 0x9a8c96, 1.2, 1.8], env: 0.85 },
  // 6 two-tone paving, 7 painted boards, 8 upright stripes, 9 rings of the swing
  look: { pit: [0xe2e6dc, 2, 2, 6, 0xc9d6d6, 2, 1, 7], ring: [0xdfe2da, 1.5, 1.5, 6, 0x5fc3b8, 1, 4, 8], side: [0xdfe2da, 1.5, 1.5, 6, 0xf08bac, 1, 4, 8], flank: [0xdde0d9, 1.5, 1.5, 6, 0xc9d6d6, 2, 1, 7], plaza: [0xe3e6e2, 3, 0.4, 7, 0x5fc3b8, 1, 4, 8], stage: [0xe3e6e2, 3, 0.4, 7, 0xf08bac, 0.8, 4, 8], swing: [0xe6e8e4, 3, 0.4, 9, 0xf08bac, 0.625, 4, 8], mast: [0xf3f1ea, 0.625, 0.625, 8], ramp: [0xdde3e1, 3, 0.5, 7, 0xc9d6d6, 2, 1, 7], block: [0xdfe5e3, 2, 0.5, 7, 0xe9ecea, 1, 4, 8], wall: [0xdfe5e3, 2, 0.5, 7, 0x5fc3b8, 0.5, 4, 8], crate: [0xc6d2dc, 0.5, 9, 3], container: [0xe27b9b, 0.36, 9, 2] },
  bare: `if(kind<6.5){float k=mod(c.x+c.y,2.);lines=max(lineAt(w.x,vLook.x,.01),lineAt(w.y,vLook.y,.01));base*=mix(.93,1.03,k)*(.97+.05*tone);}
 else if(kind<7.5){float a=up?g.y:w.y,id=floor(a/vLook.y);lines=lineAt(a,vLook.y,.013);base*=.93+.1*fract(sin(id*37.7)*917.3);}
 else if(kind<8.5){float s=abs(fract(g.x/vLook.x*.5)-.5)*2.,f=fwidth(g.x/vLook.x)+.01;base=mix(base,vec3(.93,.89,.82),smoothstep(.5-f,.5+f,s));base*=1.-.25*smoothstep(.12,.0,abs(g.y-.06));}
 else{float r=length(vW.xz),f=fwidth(r)+.01;base=mix(base,vec3(.93,.62,.72),smoothstep(-f,f,sin(r*4.2))*.38);lines=lineAt(r,1.5,.012);}
 base*=.94+.12*nz.r;base*=.98+.04*fine.b;rough=.7;`,
  line: 'vec3(.30,.52,.60)', second: 'vec3(.86,.95,.97)',
  plan: { draw(g, { star, half, TAU }) {
    for (const [r, w] of [[13.2, 0.18], [12.7, 0.09], [8.4, 0.16]]) { g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); } for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; g.beginPath(); g.moveTo(Math.sin(a) * 8.4, Math.cos(a) * 8.4); g.arc(0, 0, 12.7, Math.PI / 2 - a, Math.PI / 2 - a - TAU / 24, true); g.closePath(); g.fill(); }
    half(() => { g.lineWidth = 0.14; star(g, 0, 36, 4.2); g.fill(); g.stroke(); star(g, 0, 36, 2.2); g.stroke(); for (const [x, z] of [[-19, 21], [20, 10], [-19, 34], [20, 41]]) { star(g, x, z, 2.1, 0.5); g.fill(); g.stroke(); } g.strokeRect(-25.2, 14.8, 50.4, 12.6); });
  } },
  boards: [['مدينة الألعاب', '#1c2b52', '#ffe9b0', 118], ['شعر بنات', '#e8578a', '#fff6ea', 88], ['تذاكر', '#128d87', '#fff6ea', 92]],
  dress, far, ground: (U, low, map) => apron({ x0: -27, x1: 27, z0: -48, z1: 48 }, 1.9, 0x2d4650, low), things,
  move(t, { things: g }) { const [swing, wheelA, wheelB] = g.children; swing.rotation.y = t * 0.55; swing.updateMatrix(); for (const w of [wheelA, wheelB]) { w.rotation.x = t * 0.1; w.updateMatrix(); } },
};

function dress(map, low) {
  const K = pieces(map, low, { crate: 0x46648c, container: 0xb93b68 }), { near, high, leaf, decal, seg, bev, C12, C8, C12o, ball, bulb, tent, bunting, lamp, half, lights } = K;
  // the foot of the swing and its mast; the turning part is in things()
  for (const k of [-1, 1]) { near.box(-1.32, 1.32, 3.3, 3.5, k > 0 ? 1.25 : -1.32, k > 0 ? 1.32 : -1.25, 0xffd34d, METAL); near.box(k > 0 ? 1.25 : -1.32, k > 0 ? 1.32 : -1.25, 3.3, 3.5, -1.25, 1.25, 0xffd34d, METAL); } high.geo(C12, CREAM, 0, 5.6, 0, { sx: 0.62, sy: 4, sz: 0.62 }); for (let i = 0; i < 4; i++) high.geo(C12o, i % 2 ? PINK : TEAL, 0, 4.2 + i * 0.85, 0, { sx: 0.65, sy: 0.4, sz: 0.65 });
  for (const team of [0, 1]) {
    const side = K.side(team), { T, soft } = side; for (const s of half) K.frame(s, side);
    // bulbs along the edge of the ring, the stage and the plaza
    const row = (x0, z0, x1, z1, y, gap = 0.9) => { const l = Math.hypot(x1 - x0, z1 - z0), n = Math.round(l / (low ? gap * 2 : gap)); for (let i = 0; i <= n; i++) near.geo(bulb, i % 2 ? BULB : 0xfff6dd, x0 + (x1 - x0) * i / n, y, z0 + (z1 - z0) * i / n, { s: 0.085, stuff: GLOW }); };
    row(-7.6, 13.93, 14, 13.93, 1.78); row(13.93, 0.4, 13.93, -13.9, 1.78); row(13.93, 7.4, 13.93, 13.9, 1.78); row(-11.8, 27.93, -4.3, 27.93, 3.2); row(4.3, 27.93, 11.8, 27.93, 3.2); row(18.1, 21.93, 25.9, 21.93, 3.2); row(17.93, 22, 17.93, 31, 3.2);
    row(5.07, 2.9, 3.07, 2.9, 0.92, 0.5); row(3.07, 3.1, 3.07, 5, 0.92, 0.5); row(-2.9, 5.07, 2.9, 5.07, 0.92, 0.5);
    // the wall behind the start: a painted front with towers, arches of bulbs and the name
    const z = 46; near.box(-27, 27, 1.9, 9.4, z + 0.02, 49, 0x2c4270, 0); near.box(-27, 27, 1.9, 3.1, z - 0.06, z + 0.1, 0x1f2f52, PLANK); near.box(-27, 27, 9.2, 9.7, z - 0.25, 49.2, CREAM, 0, bev(0.06)); for (let i = 0; i < 27; i++) near.box(-26.6 + i * 2, -25.8 + i * 2, 3.1, 9.2, z - 0.03, z + 0.1, CREAM); row(-26.6, z - 0.3, 26.6, z - 0.3, 9.45, 0.7);
    for (const x of [-25, -8.6, 8.6, 25]) { near.geo(C12, CREAM, x, 6.9, 47.76, { sx: 1.7, sy: 10, sz: 1.7 }); for (let i = 0; i < 4; i++) near.geo(C12o, i % 2 ? TEAL : PINK, x, 3.4 + i * 2.4, 47.76, { sx: 1.74, sy: 0.7, sz: 1.74 }); tent(leaf, x, 11.9, 47.76, 1.95, 0, 3.6, i2(x), CREAM, 10); high.bar([x, 15.4, 47.76], [x, 16.8, 47.76], 0.05, STEEL2); high.poly([[x, 16.8, 47.76], [x + 1.3, 16.45, 47.76], [x, 16.1, 47.76]], T, [0, 0, -1]); near.geo(C12o, BULB, x, 11.7, 47.76, { sx: 1.78, sy: 0.14, sz: 1.78, stuff: GLOW }); }
    function i2(x) { return Math.abs(x) > 20 ? PINK : TEAL; }
    near.box(-6.3, 6.3, 10, 13, z + 0.3, z + 0.8, NAVY, 0, bev(0.08)); decal.push({ board: 0, team, x: 0, y: 11.5, z: z + 0.27, w: 11.4, h: 2.5 }); row(-6.2, z + 0.2, 6.2, z + 0.2, 13.05, 0.55); row(-6.2, z + 0.2, 6.2, z + 0.2, 9.95, 0.55); for (const x of [-5, 5]) near.box(x - 0.15, x + 0.15, 9.5, 10.2, z + 0.4, z + 0.7, STEEL, METAL);
    // stalls along the side, wall to wall so nobody sees behind them
    const X = 26, stall = (z0, z1, a, b, kind) => { const out = z1 > 16 && z0 < 38 ? 0.2 : 1.1, m = (z0 + z1) / 2, l = z1 - z0; near.box(X + 0.02, X + 5, 1.9, 6.2, z0, z1, a, 0); near.box(X - 0.06, X + 0.1, 1.95, 3.1, z0 + 0.1, z1 - 0.1, b, PLANK); near.box(X - 0.12, X + 0.2, 3.1, 3.25, z0 + 0.06, z1 - 0.06, CREAM, 0, bev(0.03)); near.box(X - 0.02, X + 0.1, 3.3, 5.1, z0 + 0.5, z1 - 0.5, 0x3a2c4a); near.box(X - 0.05, X + 0.02, 5.3, 6.2, z0, z1, CREAM);
      const n = Math.round(l / 0.55); for (let i = 0; i < n; i++) { const p = z0 + l * i / n, q = z0 + l * (i + 1) / n, c = i % 2 ? CREAM : a; leaf.poly([[X, 5.45, p], [X, 5.45, q], [X - out, 4.85, q], [X - out, 4.85, p]], c, [-0.45, 0.88, 0]); leaf.poly([[X - out, 4.85, p], [X - out, 4.85, q], [X - out, 4.5, (p + q) / 2]], c, [-1, 0.1, 0]); }
      row(X - 0.12, z0 + 0.3, X - 0.12, z1 - 0.3, 5.75, 0.6); for (let i = 0; i < 9; i++) { const c = [PINK, 0xffd34d, TEAL, 0x7fd0ff][i % 4], p = z0 + 0.9 + (l - 1.8) * i / 8; near.geo(ball, c, X + 0.02, 3.65 + (i % 3) * 0.55, p, { s: kind ? 0.24 : 0.2, stuff: kind === 2 ? GLOW : 0 }); }
      leaf.poly([[X - 0.1, 6.2, z0], [X - 0.1, 6.2, z1], [X + 2.5, 8.9, m]], a, [-0.7, 0.7, 0]); leaf.poly([[X - 0.1, 6.2, z1], [X + 5, 6.2, z1], [X + 2.5, 8.9, m]], CREAM, [0, 0.7, 0.7]); leaf.poly([[X - 0.1, 6.2, z0], [X + 5, 6.2, z0], [X + 2.5, 8.9, m]], CREAM, [0, 0.7, -0.7]); near.geo(ball, 0xffd34d, X + 2.5, 9, m, { s: 0.24 }); };
    [[-46, -39, PINK, 0x9f3560, 1], [-39, -31.5, TEAL, 0x14706d, 0], [-31.5, -24, 0xf0a7bf, 0xb84d74, 2], [-24, -16, TEAL, 0x14706d, 1], [-16, -8.5, RED, 0x8e2a35, 0], [-8.5, 0, MINT, 0x2f8f86, 2], [0, 8, PINK, 0x9f3560, 1], [8, 16, TEAL, 0x14706d, 0], [16, 23.5, RED, 0x8e2a35, 2], [23.5, 31, MINT, 0x2f8f86, 1], [31, 38.5, PINK, 0x9f3560, 0], [38.5, 46, TEAL, 0x14706d, 2]].forEach(a => stall(...a));
    // tents behind the stalls
    for (const [x, zz, r, h, c] of [[37, 14, 6.5, 6, PINK], [38, -13, 6, 5.5, TEAL], [36, 36, 5, 5, RED], [36, -34, 5.5, 5, PINK]]) { tent(leaf, x, 1.9, zz, r, 5, h, c, CREAM, seg(16, 10)); high.bar([x, 6.9 + h, zz], [x, 8.6 + h, zz], 0.05, STEEL2); }
    // floodlights and strings of light over the yard
    for (const [x, zz] of [[26.6, 14.2], [-26.6, 28.2]]) { near.geo(C8, DARK, x, 9.2, zz, { sx: 0.11, sy: 5.8, sz: 0.11, stuff: METAL }); near.box(x - 0.5, x + 0.5, 11.8, 12.7, zz - 0.8, zz + 0.8, DARK, METAL, bev(0.05)); for (const a of [-0.4, 0.4]) near.geo(ball, 0xf6fbff, x - Math.sign(x) * 0.5, 12.25, zz + a, { s: 0.3, sx: 0.12, stuff: GLOW }); }
    bunting([26.4, 9.4, 14.2], [-26.4, 9.4, 28.2], 1.7, FLAGS); bunting([26.4, 9.2, 14.2], [9, 9.4, 45.7], 1.2, FLAGS); lights([-26.4, 9.6, 28.2], [-9, 9.4, 45.7], 1.1); lights([26.4, 9.8, 14.2], [0.6, 7.4, 0.5], 1.4); lights([-26.4, 9.8, 28.2], [-0.6, 7.4, 0.5], 1.6); lights([26.4, 9.6, 14.2], [26.4, 9.6, -28.2], 0.8);
    // on the stage: the frame of a cup ride's roof; a ticket hut sign; candy
    decal.push({ board: 1, team, x: -13, y: 8.1, z: z - 0.32, w: 6.6, h: 0.95 }, { board: 2, team, x: 17, y: 8.1, z: z - 0.32, w: 6.6, h: 0.95 });
  }
  return K;
}
// What turns: the swing over the middle and two big wheels far outside
function things(U, low) {
  const g = new THREE.Group(), C8 = new THREE.CylinderGeometry(1, 1, 1, low ? 6 : 10), ball = new THREE.IcosahedronGeometry(1, 1), m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), glow = new THREE.MeshBasicMaterial({ vertexColors: true }); g.userData.overhead = true;
  const pair = (a, b) => { const o = new THREE.Group(); o.matrixAutoUpdate = false; o.add(a.mesh(m, { cast: true, receive: false }), b.mesh(glow, { receive: false })); return o; };
  const s = new Build(), l = new Build(), n = 12; for (let k = 0; k < n; k++) { const a = k / n * TAU, b = (k + 1) / n * TAU, A = [Math.sin(a) * 4.3, Math.cos(a) * 4.3], B = [Math.sin(b) * 4.3, Math.cos(b) * 4.3], c = k % 2 ? CREAM : PINK, h = (a + b) / 2; s.poly([[A[0], 7.5, A[1]], [B[0], 7.5, B[1]], [0, 9.6, 0]], c, [Math.sin(h) * 0.4, 0.9, Math.cos(h) * 0.4]); s.poly([[A[0], 7.5, A[1]], [B[0], 7.5, B[1]], [B[0], 6.9, B[1]], [A[0], 6.9, A[1]]], k % 2 ? TEAL : 0xffd34d, [Math.sin(h), 0, Math.cos(h)]); for (const y of [7.5, 6.9]) l.geo(ball, BULB, A[0], y, A[1], { s: 0.1 });
    const X = Math.sin(a) * 5.6, Z = Math.cos(a) * 5.6; for (const w of [-0.22, 0.22]) s.bar([A[0] * 0.93 + Math.cos(a) * w, 6.95, A[1] * 0.93 - Math.sin(a) * w], [X + Math.cos(a) * w, 5.1, Z - Math.sin(a) * w], 0.018, 0xe8edf0, 0, 3); s.geo(new THREE.BoxGeometry(0.5, 0.07, 0.42), k % 2 ? TEAL : RED, X, 5.05, Z, { ry: a }); s.geo(new THREE.BoxGeometry(0.5, 0.42, 0.06), k % 2 ? TEAL : RED, X + Math.sin(a) * 0.2, 5.27, Z + Math.cos(a) * 0.2, { ry: a }); }
  s.geo(ball, 0xffd34d, 0, 9.8, 0, { s: 0.34 }); g.add(pair(s, l));
  for (const side of [1, -1]) { const w = new Build(), q = new Build(), R = 17, N = low ? 16 : 24; for (const x of [-1.1, 1.1]) for (let k = 0; k < N; k++) { const a = k / N * TAU, b = (k + 1) / N * TAU; w.bar([x, Math.sin(a) * R, Math.cos(a) * R], [x, Math.sin(b) * R, Math.cos(b) * R], 0.17, CREAM, 0, 4); w.bar([x, Math.sin(a) * R * 0.62, Math.cos(a) * R * 0.62], [x, Math.sin(b) * R * 0.62, Math.cos(b) * R * 0.62], 0.1, 0x9fdcff, 0, 3); if (k % 2 === 0) w.bar([x, 0, 0], [x, Math.sin(a) * R, Math.cos(a) * R], 0.1, CREAM, 0, 3); q.geo(ball, k % 2 ? 0xff8fb4 : BULB, x * 1.15, Math.sin(a) * R, Math.cos(a) * R, { s: 0.36 }); }
    for (let k = 0; k < 12; k++) { const a = k / 12 * TAU, c = [PINK, TEAL, 0xffd34d, RED][k % 4]; w.geo(ball, c, 0, Math.sin(a) * R, Math.cos(a) * R, { sx: 1.1, sy: 1.25, sz: 1.25 }); } w.geo(C8, 0xffd34d, 0, 0, 0, { rz: Math.PI / 2, sx: 1.2, sy: 3, sz: 1.2 }); const o = pair(w, q); o.position.set(side * 62, 20.5, side * -8); g.add(o); }
  return g;
}
// Dark town with lit windows, the legs of the wheels, and a roller coaster that runs round the fair
function far(low) {
  const b = new Build(), rnd = rng(77), cyl = new THREE.CylinderGeometry(1, 1, 1, 6), F = 0x2c4170, cone = new THREE.ConeGeometry(1, 1, 10);
  for (const side of [1, -1]) for (const x of [-3.4, 3.4]) for (const z of [-9, 9]) b.bar([side * 62 + x * 0.6, 20.5, side * -8], [side * 62 + x, 1.5, side * -8 + z], 0.42, 0xb9c7e6, 0, 5);
  for (const [r0, n, h0] of [[120, low ? 50 : 84, 12], [165, low ? 40 : 66, 24]]) for (let i = 0; i < n; i++) { const a = (i + rnd() * 0.6) / n * TAU, r = r0 + rnd() * 18, w = 7 + rnd() * 9, h = 5 + rnd() * rnd() * h0 + h0 * 0.2, x = Math.sin(a) * r, z = Math.cos(a) * r; b.geo(new THREE.BoxGeometry(w, h, 8), r0 < 150 ? 0x2b3f6b : 0x2f4778, x, h / 2 + 1, z, { ry: a }); const nx = -Math.sin(a), nz = -Math.cos(a), tx = Math.cos(a), tz = -Math.sin(a); for (let f = 0; f < Math.floor(h / 2.6); f++) for (let k = -1; k <= 1; k++) if (rnd() > (low ? 0.75 : 0.5)) b.geo(new THREE.PlaneGeometry(1.1, 1.3), rnd() > 0.3 ? 0xffd98a : 0x9fd8ff, x + nx * 4.1 + tx * k * w * 0.29, f * 2.5 + 2.6, z + nz * 4.1 + tz * k * w * 0.29, { ry: a + Math.PI }); }
  // the coaster: one closed way with hills, sleepers and legs
  const N = low ? 90 : 170, at = t => { const a = t * TAU, r = 78 + 9 * Math.sin(a * 3 + 1); return [Math.sin(a) * r, 12 + 7.5 * Math.sin(a * 5) + 4 * Math.sin(a * 8 + 2), Math.cos(a) * r]; };
  for (let i = 0; i < N; i++) { const p = at(i / N), q = at((i + 1) / N), dx = q[0] - p[0], dz = q[2] - p[2], l = Math.hypot(dx, dz), nx = dz / l * 0.8, nz = -dx / l * 0.8; for (const s of [-1, 1]) b.bar([p[0] + nx * s, p[1], p[2] + nz * s], [q[0] + nx * s, q[1], q[2] + nz * s], 0.2, 0xff7ea6, 0, 4); b.bar([p[0], p[1] - 0.5, p[2]], [q[0], q[1] - 0.5, q[2]], 0.3, 0xe04f80, 0, 4); if (i % 3 === 0) b.geo(cyl, 0xaebbd8, p[0], p[1] / 2, p[2], { sx: 0.24, sy: p[1], sz: 0.24 }); }
  for (let c = 0; c < 5; c++) { const p = at(0.12 + c * 0.0062); b.geo(new THREE.BoxGeometry(2, 1.5, 2.6), c ? 0xffd34d : RED, p[0], p[1] + 0.9, p[2], { ry: 0.12 * TAU + Math.PI / 2 }); }
  for (let i = 0; i < (low ? 14 : 26); i++) { const a = rnd() * TAU, r = 60 + rnd() * 40, c = [PINK, TEAL, RED, MINT][i % 4]; b.geo(cone, c, Math.sin(a) * r, 5.4, Math.cos(a) * r, { sx: 4.2, sy: 4, sz: 4.2 }); b.geo(cyl, CREAM, Math.sin(a) * r, 2.2, Math.cos(a) * r, { sx: 3.6, sy: 3, sz: 3.6 }); }
  return b;
}
