// The look of "مرسى دجلة": rails, the tower, both houses, promenades, palms, boats and lights, the river and the city behind it. One half is written down and built twice, turned by half a circle.
import * as THREE from 'three';
import { BRICK, PLANK, METAL, GLOW, WOVEN } from '../arena/build.js';
import { pieces, STEEL, STEEL2, DARK } from '../arena/pieces.js';
import { SUN, FOG, SKY, createRiver, skyline } from '../arena/scene.js';
import { marsaPlan } from '../arena/textures.js';
const TAU = Math.PI * 2, STONE = 0xd8d2c6, BUFF = 0xdcc6a2, BUFF2 = 0xcdb38c, TILE = 0x1f8f95, TILE2 = 0x17606d, WOOD = 0x7a4b30, WOOD2 = 0x96643f, GLASSY = 0x9fc4cf;
export default {
  sun: SUN, fog: FOG, sky: SKY, light: { sun: [0xffecc8, 2.55, 2.5], hemi: [0xdfe8f0, 0xd6bf9a, 1.05, 1.9] }, wet: -1.25,
  look: {}, plan: marsaPlan, boards: [['مرسى دجلة', '#0f5a66', '#fff3d6', 128], ['چاي الگمرك', '#7a3f22', '#ffeccb', 78], ['سمك مسگوف', '#1e6a5a', '#fff3d6', 78]],
  dress, far: skyline, ground: (U, low, map) => createRiver(U, low, map.water - 0.05),
  move(t, { boat }) { boat.position.y = Math.sin(t * 0.9) * 0.05; boat.updateMatrix(); },
};

function dress(map, low) {
  const K = pieces(map, low, { braces: true }), { near, high, leaf, boat, decal, seg, bev, cyl, C12, C8, C12o, ball, bulb, palm, lamp, lights, awning, hull, half } = K;
  // a pointed Baghdad arch: outline from the left foot over the top to the right foot
  const arch = (w, spring, top, k = 1) => { const p = [], n = seg(8, 5); p.push([-w / 2 * k, 0]); for (let i = 0; i <= n; i++) { const t = i / n; p.push([-w / 2 * k * Math.cos(t * Math.PI / 2 * 0.92) ** 0.9, spring + (top - spring) * Math.sin(t * Math.PI / 2)]); } p[p.length - 1][0] = 0; return [...p, ...p.slice(0, -1).reverse().map(q => [-q[0], q[1]])]; };
  const shape = pts => new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1])));
  const archFrame = (w, spring, top, t, d) => { const s = shape([...arch(w + t * 2, spring, top + t * 1.2)]); s.holes.push(new THREE.Path(arch(w, spring, top).map(p => new THREE.Vector2(p[0], p[1])))); return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); }, archFill = (w, spring, top) => new THREE.ShapeGeometry(shape(arch(w, spring, top)));

  // ---- the middle: the tank on its slim legs stands high above the tower, so nobody is hidden
  for (const x of [-1.12, 1.12]) for (const z of [-1.12, 1.12]) { high.bar([x, 4.6, z], [x * 0.86, 8.1, z * 0.86], 0.07, STEEL, METAL, 6); near.box(x - 0.17, x + 0.17, 1.6, 4.62, z - 0.17, z + 0.17, STEEL2, METAL, 0.04); }
  for (const [y, k] of [[6, 0.94], [8, 0.87]]) for (const s of [-1, 1]) { high.bar([-1.12 * k, y, s * 1.12 * k], [1.12 * k, y, s * 1.12 * k], 0.045, STEEL); high.bar([s * 1.12 * k, y, -1.12 * k], [s * 1.12 * k, y, 1.12 * k], 0.045, STEEL); }
  for (const s of [-1, 1]) for (const k of [-1, 1]) { high.bar([-1.1 * k, 4.7, s * 1.1], [k * 0.97, 7.95, s * 0.97], 0.022, STEEL2, METAL, 4); high.bar([s * 1.1, 4.7, -1.1 * k], [s * 0.97, 7.95, k * 0.97], 0.022, STEEL2, METAL, 4); }
  high.geo(C12, STEEL, 0, 8.14, 0, { sx: 1.75, sy: 0.12, sz: 1.75, stuff: METAL }); high.geo(C12, 0xeaf0ee, 0, 9.35, 0, { sx: 1.5, sy: 2.3, sz: 1.5 }); for (const [y, c, h] of [[8.45, TILE, 0.34], [10.2, TILE, 0.34], [9.32, 0xf2b13c, 0.12]]) high.geo(C12o, c === 0xf2b13c ? STEEL2 : c, 0, y, 0, { sx: 1.525, sy: h, sz: 1.525 });
  high.geo(new THREE.ConeGeometry(1, 1, seg(18, 9)), TILE2, 0, 10.95, 0, { sx: 1.75, sy: 0.9, sz: 1.75 }); high.geo(ball, STEEL2, 0, 11.45, 0, { s: 0.13 }); for (let i = 0; i < 8; i++) { const a = (i + 0.5) * TAU / 8; high.box(Math.sin(a) * 1.7 - 0.02, Math.sin(a) * 1.7 + 0.02, 8.2, 8.75, Math.cos(a) * 1.7 - 0.02, Math.cos(a) * 1.7 + 0.02, STEEL); } high.geo(new THREE.TorusGeometry(1.7, 0.03, 4, 20), STEEL, 0, 8.75, 0, { rx: Math.PI / 2 });

  for (const team of [0, 1]) {
    const side = K.side(team), { T, soft } = side;
    for (const s of half) {
      const { x0, x1, y0, y1, z0, z1 } = s;
      if (s.kind === 'rail') { const t = s.x0 < -20 ? -26.25 : 17.87, up = s.y0 > 0.5 && s.x0 < -20, foot = up ? s.y0 : s.y0 < 0 ? 0 : s.y0;
        if (!up) { near.box(x0, x1, s.y0 < 0 ? -3 : foot, foot + 0.16, z0, z1, STONE, 0, bev(0.04)); }
        for (let z = z0 + 0.1; z <= z1; z += 2.05) near.box(t - 0.045, t + 0.045, foot, y1 + 0.02, z - 0.045, z + 0.045, STEEL2, METAL, bev(0.012)); near.geo(C8, 0xe9eeee, t, y1 + 0.02, (z0 + z1) / 2, { rx: Math.PI / 2, sx: 0.06, sy: z1 - z0, sz: 0.06, stuff: METAL });
        for (const q of up ? [0.14, 0.42, 0.7] : [0.34, 0.66]) near.geo(C8, STEEL2, t, foot + (y1 - foot) * q, (z0 + z1) / 2, { rx: Math.PI / 2, sx: 0.028, sy: z1 - z0, sz: 0.028, stuff: METAL }); } // open bars: paint flies through, people do not
      K.frame(s, side);
    }
    house(T, soft, team); shore(T, soft, team);
  }

  // ---- the house behind a base: arches below, shanasheel bays above, tiles, a roof with wind towers
  function house(T, soft, team) {
    const z = 47, X0 = -30, X1 = 23, back = 60; near.box(X0, X1, -3, 9, z + 0.02, back, BUFF, BRICK); near.box(-26.5, 18.5, 1.9, 2.5, z - 0.1, z + 0.1, 0xb9a88c, 0); near.box(X0, X1, 5.62, 6.0, z - 0.14, z + 0.2, TILE, 0); near.box(X0, X1, 5.54, 5.64, z - 0.2, z + 0.2, 0xf1e6cd); near.box(X0, X1, 5.98, 6.08, z - 0.2, z + 0.2, 0xf1e6cd); near.box(X0, X1, 8.85, 9.12, z - 0.24, z + 0.3, 0xeadcbd, 0, bev(0.04));
    if (!low) for (let x = X0 + 0.3; x < X1; x += 0.6) near.geo(bulb, 0xf6ecd4, x, 5.81, z - 0.14, { s: 0.11, sz: 0.04 });
    for (let x = X0 + 0.35; x < X1; x += 0.95) near.box(x - 0.28, x + 0.28, 9.1, 9.62, z - 0.1, z + 0.16, BUFF2, 0, bev(0.05));
    const B = 5; for (let i = 0; i < 9; i++) { const x = -24 + i * B, mid = Math.abs(x) < 6.4 && i > 3 && i < 7; near.box(x - B / 2 - 0.22, x - B / 2 + 0.22, 2, 8.86, z - 0.16, z + 0.1, BUFF2, BRICK, bev(0.03));
      near.geo(archFrame(2.9, 1.7, 3.0, 0.24, 0.16), 0xf0e2c4, x, 2, z - 0.15, {}); near.geo(archFill(2.9, 1.7, 3.0), i % 3 === 1 ? 0x2e6d74 : 0x4a382d, x, 2.0, z - 0.01, { ry: Math.PI, stuff: PLANK }); near.box(x - 1.45, x + 1.45, 3.62, 3.74, z - 0.09, z, 0xf0e2c4); near.box(x - 0.06, x + 0.06, 2, 3.7, z - 0.07, z, 0xf0e2c4); if (!low) for (const k of [-0.9, 0, 0.9]) near.bar([x + k * 0.1, 3.7, z - 0.06], [x + k, 3.7 + (k ? 0.95 : 1.28), z - 0.06], 0.035, 0xf0e2c4, 0, 4);
      if (i % 2 === 0) bay(x, z, soft, i); else windows(x, z);
      if (!mid && i % 2 === 1) awning(x, 5.45, z - 0.16, 3.6, i % 4 === 1 ? soft : TILE); }
    decal.push({ board: 0, team, x: -19, y: 10.55, z: z - 0.05, w: 9, h: 1.97 }, { board: 1, team, x: 11, y: 5.12, z: z - 0.4, w: 3.3, h: 0.46 });
    near.box(-23.8, -14.2, 9.35, 9.55, z + 0.02, z + 0.2, STEEL, METAL); for (const x of [-22.5, -15.5]) near.box(x - 0.08, x + 0.08, 9, 11.4, z + 0.06, z + 0.2, STEEL, METAL);
    // the second row
    near.box(-28, -8, 9, 12.6, 52, back, BUFF2, BRICK); near.box(-28.2, -7.8, 12.5, 12.85, 51.8, back + 0.2, 0xeadcbd); near.box(-4, 21, 9, 13.8, 53, back, 0xe3d1b0, BRICK); near.box(-4.2, 21.2, 13.7, 14.05, 52.8, back + 0.2, 0xeadcbd); for (let x = -26; x < 20; x += 3.4) if (x < -9 || x > -3) { const zz = x < -8 ? 52 : 53; near.geo(archFrame(1.1, 0.95, 1.6, 0.13, 0.1), 0xf0e2c4, x, 10, zz - 0.09); near.geo(archFill(1.1, 0.95, 1.6), 0x44626b, x, 10, zz - 0.01, { ry: Math.PI }); }
    for (const [x, zz, h] of [[-25, 56, 4.2], [18, 57, 4.6]]) { near.box(x - 1, x + 1, 12.5, 12.6 + h, zz - 1, zz + 1, BUFF, BRICK); near.box(x - 1.15, x + 1.15, 12.6 + h, 12.9 + h, zz - 1.15, zz + 1.15, 0xeadcbd); for (const k of [-0.5, 0, 0.5]) near.box(x + k - 0.13, x + k + 0.13, 13 + h * 0.4, 12.3 + h, zz - 1.03, zz - 0.9, 0x5a4a3c); }
    near.geo(C12, 0xeef1ee, 3, 14.9, 56, { sx: 0.9, sy: 1.7, sz: 0.9 }); near.geo(new THREE.SphereGeometry(1, seg(18, 10), seg(9, 5), 0, TAU, 0, Math.PI / 2), TILE, 10.5, 14, 56.5, { sx: 2.5, sy: 2.7, sz: 2.5 }); near.geo(C12, 0xf1e6cd, 10.5, 14.05, 56.5, { sx: 2.7, sy: 0.5, sz: 2.7 }); near.geo(ball, 0xf1e6cd, 10.5, 16.85, 56.5, { s: 0.16, sy: 0.3 });
    near.box(X0 - 8, X1 + 8, -3, 1.9, z + 1, 74, 0xc9bfa8); for (const [x, zz, h] of [[-34, 52, 9], [-33, 62, 10.5], [27, 51, 8.5], [28.5, 60, 10], [-12, 66, 15.5], [0, 65, 17], [22, 66, 14]]) palm(x, zz, 1.8, h, 0.8, x, 1.25);
  }
  function bay(x, z, soft, i) { // shanasheel: a wooden bay with woven screens and coloured panes
    const w = 1.75, d = 1.05, y0 = 6.35, y1 = 8.75, f = z - d; near.box(x - w, x + w, y0, y0 + 0.3, f, z, WOOD, PLANK, bev(0.03)); near.box(x - w - 0.12, x + w + 0.12, y1, y1 + 0.16, f - 0.14, z, WOOD, 0, bev(0.03)); near.box(x - w - 0.02, x + w + 0.02, y1 + 0.16, y1 + 0.34, f - 0.04, z, WOOD2, 0, bev(0.03)); near.box(x - w + 0.08, x + w - 0.08, y0 + 0.3, y1, f + 0.08, z, 0x2f2a2b);
    for (const k of [-1, 1]) for (const g of [0.9, 0.35]) near.poly([[x + k * (w - 0.3), y0, z], [x + k * (w - 0.3), y0, z - g], [x + k * (w - 0.3), y0 - 0.55, z]], WOOD, [k, 0, 0]), near.box(x + k * (w - 0.3) - 0.07, x + k * (w - 0.3) + 0.07, y0 - 0.5, y0, z - 0.3, z, WOOD);
    const n = 5, step = w * 2 / n; for (let q = 0; q <= n; q++) near.box(x - w + q * step - 0.055, x - w + q * step + 0.055, y0 + 0.3, y1, f, f + 0.12, WOOD2); for (const y of [y0 + 0.95, y0 + 1.75]) near.box(x - w, x + w, y - 0.05, y + 0.05, f - 0.02, f + 0.1, WOOD2);
    const glass = [0x37a9a0, 0xe7b64a, 0x4f86d8, 0xd9694c, 0x57a86a]; for (let q = 0; q < n; q++) { const a = x - w + q * step + 0.055, e = a + step - 0.11; near.box(a, e, y0 + 0.3, y0 + 0.9, f + 0.05, f + 0.08, WOOD2, PLANK); near.box(a, e, y0 + 1, y0 + 1.7, f + 0.05, f + 0.08, 0xb98a5c, WOVEN); near.box(a, e, y0 + 1.8, y1, f + 0.05, f + 0.08, glass[(q + i) % 5]); }
    for (const k of [-1, 1]) { near.box(x + k * w - 0.05, x + k * w + 0.05, y0 + 0.3, y1, z - 0.12, z, WOOD2); near.box(Math.min(x + k * (w - 0.05), x + k * (w - 0.02)), Math.max(x + k * (w - 0.05), x + k * (w - 0.02)), y0 + 0.3, y1, f + 0.1, z, 0xa87a50, WOVEN); }
  }
  function windows(x, z) { for (const k of [-0.95, 0.95]) { near.geo(archFrame(1.05, 1.15, 1.85, 0.15, 0.13), 0xf0e2c4, x + k, 6.55, z - 0.12); near.geo(archFill(1.05, 1.15, 1.85), 0x3f7f86, x + k, 6.55, z - 0.01, { ry: Math.PI, stuff: WOVEN }); near.box(x + k - 0.7, x + k + 0.7, 6.4, 6.54, z - 0.2, z, 0xf0e2c4); } }

  // ---- the water side: promenade, posts, boats, lamps
  function shore(T, soft, team) {
    const P = (x, z, h = 1.4, y = -3) => { near.geo(C8, 0x74553a, x, y + (h - y) / 2, z, { sx: 0.19, sy: h - y, sz: 0.19 }); near.geo(C8, 0xe9e2d2, x, h - 0.12, z, { sx: 0.205, sy: 0.24, sz: 0.205 }); if (!low) near.geo(C8, 0xcbb287, x, -0.9, z, { sx: 0.23, sy: 0.3, sz: 0.23 }); };
    near.box(-33, -26.5, -3, -0.75, 12, 60, 0xd9d1c1, 0, bev(0.06)); near.box(-33.1, -32.6, -0.75, -0.6, 12, 60, 0xefe8d9, 0, bev(0.04)); for (let z = 12.6; z < 47; z += 3) near.box(-32.55, -26.55, -0.752, -0.742, z, z + 0.06, 0xb7ad9a);
    for (const z of [13, 20, 27, 34, 41]) { P(-33.5, z, 0.3); near.geo(C8, DARK, -32.3, -0.4, z + 3, { sx: 0.17, sy: 0.6, sz: 0.17, stuff: METAL }); near.geo(C8, DARK, -32.3, -0.1, z + 3, { sx: 0.25, sy: 0.1, sz: 0.25, stuff: METAL }); }
    for (const [z, h] of [[15, 7.6], [23.5, 8.8], [32, 7.9], [40.5, 9.2]]) { near.box(-31.2, -29.2, -0.75, -0.1, z - 1, z + 1, 0xefe8d9, 0, bev(0.06)); near.box(-31.05, -29.35, -0.12, -0.06, z - 0.85, z + 0.85, 0x6b5138); palm(-30.2, z, -0.2, h, 0.9, 1.2, 1.12); for (let k = 0; k < seg(7, 3); k++) near.geo(ball, [0x5f9a48, 0x77ab55, 0x4f8a40][k % 3], -30.2 + Math.sin(k * 2.4) * 0.6, 0.05, z + Math.cos(k * 2.4) * 0.6, { s: 0.33 }); }
    // two stalls on the promenade
    for (const [z, col] of [[19.2, soft], [36.3, TILE]]) { near.box(-31.4, -29.2, -0.75, 0.25, z - 1.3, z + 1.3, WOOD2, PLANK, bev(0.03)); near.box(-31.5, -29.1, 0.25, 0.35, z - 1.4, z + 1.4, 0xefe3c9, 0, bev(0.03)); for (const a of [-31.3, -29.3]) for (const b of [-1.2, 1.2]) near.geo(C8, WOOD, a, 0.9, z + b, { sx: 0.045, sy: 2.7, sz: 0.045 }); const n = 7; for (let i = 0; i < n; i++) { const a = z - 1.7 + 3.4 * i / n, b = a + 3.4 / n, c = i % 2 ? 0xfaf4e6 : col; leaf.poly([[-30.3, 2.75, a], [-30.3, 2.75, b], [-28.6, 2.1, b], [-28.6, 2.1, a]], c, [0.35, 0.93, 0]); leaf.poly([[-30.3, 2.75, a], [-30.3, 2.75, b], [-32, 2.1, b], [-32, 2.1, a]], c, [-0.35, 0.93, 0]); } for (let i = 0; i < 6; i++) near.geo(ball, [0xd9694c, 0xe7b64a, 0x6da34f][i % 3], -30.3 + (i % 2) * 0.5 - 0.25, 0.45, z - 1 + i * 0.4, { s: 0.16 }); }
    // posts along the open quay, a ladder, life rings
    for (let z = 11.4; z < 47; z += 3.55) P(18.35, z, z < 24 ? 1.7 : 1.35); for (let x = 20; x < 26; x += 2.7) P(x, 10.3, -0.35); for (let z = -8; z < 11; z += 4.5) P(-26.9, z, 0.35);
    for (const z of [26, 40]) { for (const k of [-0.25, 0.25]) near.bar([18.12, -2.6, z + k], [18.12, 2.05, z + k], 0.035, 0xe9eeee); for (let y = -2.2; y < 2; y += 0.4) near.bar([18.12, y, z - 0.25], [18.12, y, z + 0.25], 0.025, 0xe9eeee); }
    for (const [x, y, z] of [[18.16, 1.0, 33], [18.16, 1.2, 15]]) { near.geo(new THREE.TorusGeometry(0.42, 0.11, seg(8, 5), seg(20, 10)), 0xf4f1ea, x, y, z, { ry: Math.PI / 2 }); near.geo(new THREE.TorusGeometry(0.42, 0.115, seg(8, 5), 3, 0.5), 0xd8543f, x, y, z, { ry: Math.PI / 2 }); near.geo(new THREE.TorusGeometry(0.42, 0.115, seg(8, 5), 3, 0.5), 0xd8543f, x, y, z, { ry: Math.PI / 2, rx: 0, rz: Math.PI }); }
    // lamps and strings of light, all outside the walls
    lamp(-27.3, 13, -0.75, 7.2, Math.PI / 2); lamp(-27.3, 27.5, -0.75, 9.4, Math.PI / 2); lamp(18.7, 25, -3, 11.4, -Math.PI / 2); lamp(18.7, 11, -3, 11.4, -Math.PI / 2); lamp(-27.3, -8, -3, 9.4, Math.PI / 2);
    lights([-27.3, 8.6, 27.5], [18.7, 8.4, 25], 1.5); lights([-27.3, 8.6, 27.5], [-14, 9.3, 46.9], 1); lights([18.7, 8.4, 25], [8.6, 9.3, 46.9], 1.1); lights([-27.3, 6.4, 13], [-27.3, 8.6, 27.5], 0.6);
    // boats: the slim mashoof of the marshes and a river boat with a cloth roof
    const mash = (x, z, a, col) => { const at = hull(x, z, a, 7.4, 1.25, 0.42, col, 0xa27a50, 1.15); for (const u of [-1.6, 0, 1.6]) { const p = at(u, -0.5, 0.36), q = at(u, 0.5, 0.36); boat.bar(p, q, 0.06, 0xd9b988, 0, 4); } boat.bar(at(-2.2, 0.15, 0.5), at(2.3, -0.2, 0.55), 0.035, 0xd9b988, 0, 5); };
    mash(20.7, 17, 0.1, 0x3b4b52); mash(23.4, 29, -0.35, 0x6b452c); mash(-35.4, 24, 0.06, 0x3f5a5c);
    const at = hull(21.6, 39, 0.05, 8.6, 2.6, 0.85, team ? 0x2f6f9a : 0xc25a3a, 0xc89c68, 0.7); for (const u of [-2, 0.6, 2.4]) for (const v of [-0.95, 0.95]) boat.bar(at(u, v, 0.7), at(u, v, 2.7), 0.045, 0xf0e4c8, 0, 5); for (let i = 0; i < 8; i++) { const u0 = -2.4 + i * 0.65, u1 = u0 + 0.65, c = i % 2 ? 0xfaf4e6 : 0x2d8f95; for (const s of [-1, 1]) boat.poly([at(u0, 0, 3.05), at(u1, 0, 3.05), at(u1, s * 1.25, 2.62), at(u0, s * 1.25, 2.62)], c, [0, 1, 0]); }
    const b2 = hull(-36.4, 36, -0.04, 8.2, 2.5, 0.85, 0x2f7f86, 0xc89c68, 0.7); boat.bar(b2(1.4, 0, 0.3), b2(1.4, 0, 4.6), 0.06, 0xd9b988, 0, 5); boat.bar(b2(-2, 0, 0.9), b2(1.4, 0, 4.4), 0.02, 0xf0e4c8, 0, 3);
    for (const [x, z] of [[24.8, 20], [22, 33], [-37, 14]]) { boat.geo(ball, 0xd8543f, x, -2.02, z, { s: 0.42 }); boat.geo(C8, 0xf4f1ea, x, -1.92, z, { sx: 0.43, sy: 0.14, sz: 0.43 }); }
  }
  return K;
}
