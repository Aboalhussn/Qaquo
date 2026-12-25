// The look of "محطة الثلج": a ski station on a clear winter morning. Snow and blue ice, timber, pines on the banks, a lodge behind each start, cable cars overhead, high peaks all round.
import * as THREE from 'three';
import { Build, PLANK, METAL, GLOW } from '../arena/build.js';
import { pieces, STEEL, STEEL2, DARK } from '../arena/pieces.js';
import { skyOf, apron } from '../arena/scene.js';
import { rng } from '../arena/textures.js';
import { topAt } from '../../../shared/paint/shape.js';
const TAU = Math.PI * 2, SNOW = 0xf4f8fb, SHADE = 0xd3e0ec, WOOD = 0x8a5a3a, WOOD2 = 0xa8734a, WOOD3 = 0x6a4329, PINE = 0x2f6b57, PINE2 = 0x3b7d62, RED = 0xc9413f, TEAL = 0x1c8a8f, GLASS = 0x5f9fb8;
export default {
  sun: [-0.52, 0.66, 0.4], fog: 0xd3e4f2, reach: [50, 420], around: '#a9c3d6', under: 0xc4d3e0, second: 'vec3(.80,.90,.97)', line: 'vec3(.52,.68,.80)',
  sky: skyOf({ low: 0xdcecf8, mid: 0x8cc4ee, high: 0x3f86cf, warm: 0xfff4dc, cover: 0.6 }),
  light: { sun: [0xfff3e2, 2.35, 2.3], hemi: [0xd9e9fa, 0xc3cfdd, 1.05, 1.75], env: 0.5 },
  // 6 snow, 7 ice, 8 timber, 9 rock and ice cliff
  look: { lake: [0xc3dbe6, 1, 1, 7, 0xb9d3e2, 1, 1, 9], field: [0xe6edf2, 1, 1, 6, 0xb9d3e2, 1, 1, 9], terrace: [0xe9eff3, 1, 1, 6, 0xb07c54, 3, 0.42, 8], shelf: [0xe6edf2, 1, 1, 6, 0xb9cbd8, 1, 1, 9], top: [0xeaf0f4, 1, 1, 6, 0xb07c54, 3, 0.42, 8], cliff: [0xe6edf2, 1, 1, 6, 0xb9cbd8, 1, 1, 9], slope: [0xe4ecf2, 1, 1, 6, 0xb9d3e2, 1, 1, 9], ridge: [0xcfe5ef, 1, 1, 7, 0xa9d2e6, 1, 1, 9], rock: [0xe6edf2, 1, 1, 6, 0xb3bfca, 1, 1, 9], ice: [0xcfe5ef, 1, 1, 7, 0xa9d2e6, 1, 1, 9], block: [0xe6edf2, 1, 1, 6, 0xb3bfca, 1, 1, 9], wall: [0xe9eff3, 1, 1, 6, 0xb07c54, 3, 0.42, 8], crate: [0xd9c9b4, 0.5, 9, 3], container: [0xd05a55, 0.36, 9, 2] },
  bare: `vec4 big=texture2D(uNoise,w*.045),mid=texture2D(uNoise,w*.23+.3);
 if(kind<6.5){float drift=.5+.5*sin(w.x*.9+w.y*1.7+big.r*9.);base*=mix(vec3(.93,.955,.985),vec3(1.02),smoothstep(.25,.75,big.g*.6+drift*.25+mid.r*.2));base*=.985+.03*fine.b;float sp=step(.985,texture2D(uNoise,w*1.7).b);base+=sp*.05;wear=0.;rough=.8;}
 else if(kind<7.5){float cr=abs(big.r-.5),cw=fwidth(big.r)+.002,cr2=abs(mid.g-.52),c2=fwidth(mid.g)+.002;base*=mix(vec3(.90,.95,.97),vec3(1.05),mid.r);base=mix(base,vec3(.93,.98,1.),(1.-smoothstep(.004,.004+cw,cr))*.8);base=mix(base,vec3(.90,.96,.99),(1.-smoothstep(.003,.003+c2,cr2))*.4);base=mix(base,vec3(.9,.94,.97),smoothstep(.58,.7,big.g)*.8);wear=.4;rough=.35;}
 else if(kind<8.5){float r=fract(g.y/vLook.y)-.5,id=floor(g.y/vLook.y),fd=1.-smoothstep(.25,.7,fwidth(g.y/vLook.y));base*=mix(1.,.72+.38*sqrt(max(0.,1.-r*r*3.4)),fd)*(.9+.2*fract(sin(id*37.7)*917.3));base*=.9+.2*texture2D(uNoise,vec2(g.x*.1,g.y*1.6)).r;wear=0.;}
 else{vec4 st=texture2D(uNoise,vec2(g.x*.13,g.y*.05)+.2),s2=texture2D(uNoise,vec2(g.x*.4,g.y*.11));base*=.80+.24*st.r+.16*s2.g;base=mix(base,vec3(.97,.99,1.),smoothstep(.62,.8,s2.r)*.5);wear=.5;rough=.5;}
 if(up){float cap=vRect.w-g.y+(mid.r-.5)*.5;base=mix(base,vec3(.90,.935,.965),(1.-smoothstep(.12,.2,cap))*step(5.5,kind));}`,
  plan: { draw(g, { half, star }) {
    g.lineWidth = 0.35; g.beginPath(); g.ellipse(0, 0, 21, 8.6, 0.12, 0, 7); g.fill(); // the darker, clear ice
    half(() => { g.lineWidth = 0.13; for (const k of [0, 0.5]) for (const s of [0, 1]) { g.beginPath(); for (let i = 0; i <= 40; i++) { const t = i / 40, z = 30 - t * 26, x = 12 + Math.sin(t * 9 + s * 1.6) * 3.4 * (0.4 + t * 0.6) + k; g[i ? 'lineTo' : 'moveTo'](x, z); } g.stroke(); } // ski tracks down the slope
      for (const [x, z] of [[-20, 38], [-3, 25]]) { g.lineWidth = 0.14; star(g, x, z, 1.9, 0.45); g.stroke(); } });
  } },
  boards: [['محطة الثلج', '#8a2f2e', '#fff6e6', 124], ['چاي حار', '#1c7a80', '#fff6e6', 88], ['تأجير زلاجات', '#6a4329', '#ffeccb', 78]],
  dress, far, ground: (U, low, map) => apron({ x0: -30, x1: 30, z0: -48, z1: 48 }, -2.5, 0xe9f1f7, low), things,
  move(t, { things: g }) { for (const c of g.children) { const u = ((t * 0.012 + c.userData.at) % 1 + 1) % 1, k = c.userData.way, s = k * (u * 2 - 1), [x, y, z] = line(s, k); c.position.set(x, y - 2.9, z); c.rotation.z = Math.sin(t * 0.9 + c.userData.at * 20) * 0.05; c.updateMatrix(); } },
};
// The two cables: from the lodge of one start to the other's, side by side, hanging a little
const line = (s, k) => [9 * s + k * 1.7, 15.2 - 3.4 * (1 - s * s), 52 * s];

function pine(b, x, y, z, h, low, snow = true) { const n = low ? 6 : 9, cone = CONES[n] ||= new THREE.ConeGeometry(1, 1, n), cyl = CYLS[6] ||= new THREE.CylinderGeometry(1, 1, 1, 6); b.geo(cyl, 0x6b4a34, x, y + h * 0.08, z, { sx: h * 0.035, sy: h * 0.16, sz: h * 0.035 }); const T = low ? 3 : 4; for (let i = 0; i < T; i++) { const t = i / T, r = h * 0.27 * (1 - t * 0.72), hh = h * 0.36, yy = y + h * (0.12 + t * 0.62); b.geo(cone, i % 2 ? PINE2 : PINE, x, yy + hh / 2, z, { sx: r, sy: hh, sz: r, ry: i * 0.7 + x }); if (snow) b.geo(cone, SNOW, x, yy + hh * 0.66 + 0.02, z, { sx: r * 0.74, sy: hh * 0.72, sz: r * 0.74, ry: i * 0.7 + x + 0.35 }); } }
const CONES = {}, CYLS = {};

function dress(map, low) {
  const K = pieces(map, low, { crate: 0x6a4d38, container: 0x7f2f30 }), { near, high, leaf, decal, seg, bev, rnd, C12, C8, ball, bulb, bunting, half } = K, ico = new THREE.IcosahedronGeometry(1, low ? 1 : 2);
  // the banks: one ring of snow and rock round the whole place, as high as the floor beside it asks for
  { const { x0, x1, z0, z1 } = map.box, n = low ? 96 : 144 /* a point on each corner */, D = [0, 0.9, 3, 7, 13, 22, 36], ground = (x, z) => { let y = 0; for (const s of map.solids) if (s.kind !== 'gate' && s.kind !== 'back' && s.kind !== 'deck' && s.paint && x >= s.x0 && x <= s.x1 && z >= s.z0 && z <= s.z1 && s.tag !== 'wall' && s.kind !== 'crate' && s.kind !== 'container') y = Math.max(y, topAt(s, x, z)); return y; };
    const pt = []; const L = 2 * (x1 - x0 + z1 - z0); for (let i = 0; i < n; i++) { let u = i / n * L; const w = x1 - x0, d = z1 - z0; let x, z, nx, nz; if (u < w) { x = x0 + u; z = z1; nx = 0; nz = 1; } else if ((u -= w) < d) { x = x1; z = z1 - u; nx = 1; nz = 0; } else if ((u -= d) < w) { x = x1 - u; z = z0; nx = 0; nz = -1; } else { u -= w; x = x0; z = z0 + u; nx = -1; nz = 0; } const c = Math.hypot(x / x1, z / z1), rx = x / x1 / c, rz = z / z1 / c, l = Math.hypot(nx + rx * 0.7, nz + rz * 0.7); pt.push({ x, z, nx: (nx + rx * 0.7) / l, nz: (nz + rz * 0.7) / l, g: ground(Math.max(x0 + 0.5, Math.min(x1 - 0.5, x)), Math.max(z0 + 0.5, Math.min(z1 - 0.5, z))) }); }
    const wob = (x, z, f) => Math.sin(x * 0.31 * f + z * 0.17 * f) * 0.5 + Math.sin(z * 0.43 * f - x * 0.23 * f + 1.3) * 0.5, P = (p, j) => { const d = D[j], x = p.x + p.nx * d, z = p.z + p.nz * d, s = Math.sign(z || 1), q = wob(x * s, z * s, 1), base = p.g + 4.6 + q * 0.9; return [x, j === 0 ? base - 0.9 : base + d * 0.34 + wob(x * s, z * s, 0.6) * d * 0.13 - (j === D.length - 1 ? 16 : 0), z]; };
    const tri = (a, b, c, col) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; let m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(...m) || 1; m = m.map(k => k / l); leaf.poly([a, b, c], col, m, 0); };
    K.turn(0); for (let i = 0; i < n; i++) { const a = pt[i], b = pt[(i + 1) % n]; { const A = P(a, 0), B = P(b, 0), lo = Math.min(a.g, b.g) - 0.5, k = (i * 7) % 3; tri([a.x, lo, a.z], A, B, [0x8f9aa8, 0x858f9e, 0x99a3af][k]); tri([a.x, lo, a.z], B, [b.x, lo, b.z], [0x959fac, 0x8a95a3, 0x808b9a][k]); } for (let j = 0; j + 1 < D.length; j++) { const A = P(a, j), B = P(b, j), C = P(b, j + 1), E = P(a, j + 1); tri(A, C, B, (i + j) % 3 ? SNOW : 0xe9f1f7); tri(A, E, C, (i + j) % 2 ? SNOW : 0xeef4f9); } }
    for (let i = 0; i < n; i++) if (rnd() < (low ? 0.4 : 0.62)) { const p = pt[i]; if (p.nz * p.z > 0 && Math.abs(p.z) > 44 && Math.abs(p.x - 9 * Math.sign(p.z)) < 19) continue; for (let k = 0; k < (low ? 1 : 2); k++) { const j = 2 + Math.floor(rnd() * 3.4), a = P(p, j), h = 5 + rnd() * 5.5; pine(near, a[0], a[1] - 0.5, a[2], h, low); } } }
  for (const team of [0, 1]) {
    const side = K.side(team), { T, soft } = side; for (const s of half) K.frame(s, side);
    // the lodge behind the start: timber, large windows, a steep roof under snow, a balcony with skis
    const z = 45, X0 = -3, X1 = 21, m = 9; near.box(X0, X1, 3.5, 9.6, z - 0.03, z + 9, WOOD2, PLANK); near.box(X0 - 0.2, X1 + 0.2, 3.5, 4.9, z - 0.07, z + 9, 0x8d979f, 1); near.box(X0 - 0.5, X1 + 0.5, 9.5, 9.85, z - 0.7, z + 0.5, WOOD3, PLANK, bev(0.05));
    const roof = (x0, x1, y, h, z0, z1) => { const c = (x0 + x1) / 2, r = (a, b, col, dy, o) => { leaf.poly([[a, y + dy, z0 - o], [a, y + dy, z1], [c, y + h + dy, z1], [c, y + h + dy, z0 - o]], col, [a < c ? -h : h, c - x0, 0].map(k => k / Math.hypot(h, c - x0))); }; r(x0, 0, WOOD3, 0, 0.9); r(x1, 0, WOOD3, 0, 0.9); r(x0, 0, SNOW, 0.45, 1.1); r(x1, 0, SNOW, 0.45, 1.1); for (const [a, s] of [[x0, 1], [x1, -1]]) leaf.poly([[a, y, z0 - 1.1], [a, y + 0.45, z0 - 1.1], [c, y + h + 0.45, z0 - 1.1], [c, y + h, z0 - 1.1]], 0xffffff, [0, 0, -1]); near.poly([[x0 + 0.6, y, z0], [c, y + h - 0.3, z0], [x1 - 0.6, y, z0]], WOOD2, [0, 0, -1], PLANK); };
    roof(X0 - 1, X1 + 1, 9.7, 7.4, z + 0.02, z + 10); roof(-14, -3.4, 7.3, 3.8, z + 0.6, z + 8); near.box(-13, -3.2, 2, 7.3, z + 0.4, z + 7, WOOD, PLANK); near.geo(C12, 0xb9c1c8, 16.5, 15.4, z + 5, { sx: 0.9, sy: 5, sz: 0.9 }); near.geo(C12, SNOW, 16.5, 18, z + 5, { sx: 1.05, sy: 0.4, sz: 1.05 });
    const win = (x, y, w, h, d = 0) => { near.box(x - w / 2 - 0.14, x + w / 2 + 0.14, y - 0.14, y + h + 0.14, z - 0.06 + d, z + 0.1 + d, 0xfaf2e2); near.box(x - w / 2, x + w / 2, y, y + h, z - 0.08 + d, z + 0.1 + d, 0xffd98f, GLOW); near.box(x - 0.05, x + 0.05, y, y + h, z - 0.1 + d, z + d, 0xfaf2e2); near.box(x - w / 2, x + w / 2, y + h * 0.55, y + h * 0.55 + 0.08, z - 0.1 + d, z + d, 0xfaf2e2); };
    for (const x of [-1, 1.4, 16.6, 19]) win(x, 5.5, 1.5, 2.2); for (const x of [3.6, 14.4]) win(x, 10.3, 1.7, 2); near.box(5.7, 12.3, 10.8, 14.5, z - 0.1, z + 0.2, 0xfaf2e2); near.box(5.95, 12.05, 11.05, 14.25, z - 0.14, z + 0.1, 0x2b2f3a); // the gate of the cable cars
    near.box(X0, X1, 9, 9.12, z - 0.65, z, WOOD, PLANK); decal.push({ board: 0, team, x: 9, y: 8.5, z: z - 0.3, w: 8, h: 1.75 }, { board: 1, team, x: -0.2, y: 8.55, z: z - 0.1, w: 4.4, h: 0.63 }, { board: 2, team, x: 18, y: 8.55, z: z - 0.1, w: 4.4, h: 0.63 }); near.box(4.9, 13.1, 7.55, 9.45, z - 0.27, z - 0.05, WOOD3, 0);
    if (!low) for (let x = X0; x < X1; x += 0.7) { const h = 0.25 + rnd() * 0.55; near.geo(CONES.ice ||= new THREE.ConeGeometry(1, 1, 5), 0xd9f0fb, x, 9.5 - h / 2, z - 0.72, { rx: Math.PI, sx: 0.06, sy: h, sz: 0.06 }); }
    for (let i = 0; i < 6; i++) { const c = [RED, TEAL, 0xf0c14b][i % 3]; for (const k of [0, 0.16]) near.box(22.2 + i * 0.7 + k, 22.3 + i * 0.7 + k, 4, 6.1 + (i % 2) * 0.2, z - 0.16, z - 0.1, c); } near.box(21.9, 26.6, 5, 5.12, z - 0.12, z - 0.02, WOOD3);
    // the head of the cable line stands on the lodge
    for (const x of [7.3, 10.7]) near.bar([x, 9, z + 4], [x, 17.6, z + 5], 0.24, 0xd2dae0, METAL, 6); near.box(6.4, 11.6, 16.6, 17.1, z + 3.6, z + 6, RED, METAL, bev(0.06)); for (const k of [-1, 1]) near.geo(C12, STEEL, 9 + k * 1.7, 16.4, z + 5, { rx: 0, sx: 1.1, sy: 0.24, sz: 1.1, stuff: METAL });
    for (const k of [-1, 1]) for (let i = 0; i < 12; i++) high.bar(line(i / 12, k * 1), line((i + 1) / 12, k * 1), 0.05, DARK, 0, 4);
    // poles with flags down the slope, all beside the way; fairy lights on the lodge
    for (const [x, y, zz] of [[27.2, 4, 28], [27.2, 4, 18], [-27.2, 2.4, 30], [-27.2, 2.4, 43]]) { near.geo(C8, 0xf2f5f7, x, y + 5.2, zz, { sx: 0.06, sy: 5, sz: 0.06 }); leaf.poly([[x, y + 7.6, zz], [x - Math.sign(x) * 0.06, y + 7.6, zz - 1.5], [x, y + 6.7, zz]], T, [Math.sign(-x), 0, 0]); }
    if (!low) for (let x = X0 - 0.4; x < X1 + 0.6; x += 0.55) near.geo(bulb, [0xffe2a0, 0xff9f8f, 0xa8e6ff][Math.round(x * 2) % 3 & 3] || 0xffe2a0, x, 9.38, z - 0.78, { s: 0.08, stuff: GLOW });
    bunting([-13.5, 9, z - 0.2], [-27, 7.6, 30], 1, [RED, 0xffffff, TEAL]); bunting([21.6, 10.6, z - 0.3], [27, 8.6, 28], 0.9, [RED, 0xffffff, TEAL]);
    // a snowman and a sledge on the bank, looking on
    const sx = -27.6, sy = 6.6, sz = 20; near.geo(ico, SNOW, sx - 1.6, sy + 0.9, sz, { s: 1.15 }); near.geo(ico, SNOW, sx - 1.6, sy + 2.4, sz, { s: 0.85 }); near.geo(ico, SNOW, sx - 1.6, sy + 3.6, sz, { s: 0.62 }); near.geo(CONES.ice ||= new THREE.ConeGeometry(1, 1, 5), 0xf0813a, sx - 0.75, sy + 3.6, sz, { rz: -Math.PI / 2, sx: 0.1, sy: 0.6, sz: 0.1 }); near.geo(C12, RED, sx - 1.6, sy + 3.08, sz, { sx: 0.66, sy: 0.24, sz: 0.66 }); near.geo(C12, DARK, sx - 1.6, sy + 4.35, sz, { sx: 0.48, sy: 0.55, sz: 0.48 }); near.geo(C12, DARK, sx - 1.6, sy + 4.1, sz, { sx: 0.78, sy: 0.08, sz: 0.78 }); for (const k of [-0.22, 0.22]) near.geo(ball, 0x222a33, sx - 1.04, sy + 3.78, sz + k, { s: 0.08 });
  }
  return K;
}
// The cable cars
function things(U, low) {
  const g = new THREE.Group(), m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); g.userData.overhead = true;
  const car = c => { const b = new Build(), B = (x0, x1, y0, y1, z0, z1, col, s = 0, v = 0) => b.box(x0, x1, y0, y1, z0, z1, col, s, v); B(-0.95, 0.95, 0, 0.95, -1.2, 1.2, c, 0, low ? 0 : 0.12); B(-0.9, 0.9, 0.95, 1.75, -1.14, 1.14, GLASS); B(-1, 1, 1.75, 2.05, -1.26, 1.26, 0xf7f3ea, 0, low ? 0 : 0.1); for (const x of [-0.92, 0.92]) for (const z of [-1.16, 0, 1.16]) B(x - 0.05, x + 0.05, 0.9, 1.8, z - 0.05, z + 0.05, 0xf7f3ea); b.bar([0, 2, 0], [0, 2.9, 0], 0.07, DARK); B(-0.12, 0.12, 2.8, 3, -0.5, 0.5, DARK); const o = b.mesh(m, { cast: true, receive: false }); return o; };
  for (let i = 0; i < 6; i++) { const o = car([RED, TEAL, 0xf0c14b][i % 3]); o.userData = { at: i / 6, way: i % 2 ? 1 : -1 }; g.add(o); } return g;
}
// Peaks round the valley, with snow above and forest below
function far(low) {
  const b = new Build(), rnd = rng(515), peak = (a, r, w, h, col) => { const x = Math.sin(a) * r, z = Math.cos(a) * r, n = low ? 7 : 9, R = [], M = []; for (let i = 0; i < n; i++) { const t = i / n * TAU, k = 0.8 + rnd() * 0.45, q = 0.36 + rnd() * 0.16; R.push([x + Math.sin(t) * w * k, -4, z + Math.cos(t) * w * k]); M.push([x + Math.sin(t) * w * k * q, h * (0.6 + rnd() * 0.12) - 4, z + Math.cos(t) * w * k * q]); } const T = [x + (rnd() - 0.5) * w * 0.2, h, z + (rnd() - 0.5) * w * 0.2], tri = (A, B, C, c) => { const u = B.map((v, i) => v - A[i]), v = C.map((q, i) => q - A[i]), m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...m) || 1; b.poly([A, B, C], c, m.map(k => k / l)); };
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; tri(R[i], R[j], M[j], col[0]); tri(R[i], M[j], M[i], col[1]); tri(M[i], M[j], T, i % 2 ? 0xffffff : 0xe6eff7); } };
  for (let i = 0; i < 16; i++) peak((i + rnd() * 0.5) / 16 * TAU, 250 + rnd() * 60, 58 + rnd() * 30, 66 + rnd() * 62, [0x9fb4c9, 0xb3c5d6]); for (let i = 0; i < 13; i++) peak((i + rnd() * 0.6) / 13 * TAU, 158 + rnd() * 26, 34 + rnd() * 18, 24 + rnd() * 24, [0xcddbe7, 0xdfe9f1]);
  for (let i = 0; i < (low ? 90 : 230); i++) { const a = rnd() * TAU, r = 84 + rnd() * 50; pine(b, Math.sin(a) * r, -3, Math.cos(a) * r, 8 + rnd() * 9, true, i % 2 === 0); }
  return b;
}
