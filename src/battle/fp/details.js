// What only the shooter sees: sights, back plates, screws, seams and a light that shows what is left. First person only; other players never load the weight of it.
import * as THREE from 'three';
import { merge, plate, block, box, pipe, rod, P, INK, GRAPH, SLATE, STEEL, PALE, HP, matte, satin, metal, glow } from '../arms/guns/kit.js';
const S = [-1, 1], DARK = 0x10131c, C = { pistol: 0x2fd6ff, sniper: 0xffc531, launcher: 0xff7410, shotgun: 0x8be020, shock: 0x9468ff, rifle: 0xf0301f, frost: 0x58bdf5, ricochet: 0xf02ab4, blade: 0x17e6a4, smg: 0xf2de12 };
// f = forward, y = up, x = to the right
const dot = (x, y, f, c, w = 0.0032, h = 0.0075) => P(box(w, h, 0.002), c, { x, y, z: -f, ...glow });
const screw = (x, y, f, r = 0.0042, c = STEEL) => P(new THREE.CylinderGeometry(r, r * 1.15, 0.0026, 8), c, { x, y, z: -f, rz: HP, ...metal }), slot = (x, y, f, r = 0.0042) => P(box(0.0032, 0.0009, r * 1.5), DARK, { x, y, z: -f, rx: 0.6, ...matte });
const bolts = list => list.flatMap(([x, y, f, r]) => [screw(x, y, f, r), slot(x, y, f, r)]);
const line = (x, y0, f0, y1, f1, c = DARK, w = 0.0016, m = matte) => { const l = Math.hypot(y1 - y0, f1 - f0); return P(box(0.0012, w, l), c, { x, y: (y0 + y1) / 2, z: -(f0 + f1) / 2, rx: Math.atan2(y1 - y0, f1 - f0), ...m }); }; // seam on a flank
const posts = (x, f, y0, y1, c, t = 0.006, w = 0.024) => S.flatMap(s => [plate([[f - w * 0.35, y0], [f - w * 0.1, y1], [f + w * 0.3, y1], [f + w, y0]], t, INK, { x: s * x, ...satin }, 0.0015), dot(s * x, y1 - 0.0075, f - w * 0.1 - 0.0035, c, t * 0.5)]);
const front = (f, y0, y1, c, t = 0.005) => [plate([[f - 0.012, y0], [f - 0.003, y1], [f + 0.006, y1], [f + 0.026, y0]], t, INK, matte, 0.001), dot(0, y1 - 0.0045, f - 0.0045, c, t * 0.72, 0.0065)];
const mark = (x, y, f, c, h = 0.012) => [0, 1, 2].map(i => plate([[f + i * h * 0.55, y], [f + h * 0.28 + i * h * 0.55, y], [f + h * 0.62 + i * h * 0.55, y + h], [f + h * 0.34 + i * h * 0.55, y + h]], 0.0014, c, { x, ...matte }, 0.0003)); // our own little stamp: three strokes
const ribs = (f0, step, n, y, slope, w, c = SLATE) => Array.from({ length: n }, (_, i) => P(box(w, 0.0022, 0.0042), c, { y: y + slope * i, z: -(f0 - i * step), rx: Math.atan2(slope, step) * -1, ...matte }));
const pad = (f0, y0, f1, y1, w) => [plate([[f0, y0 - 0.004], [f0 - 0.006, y0 + 0.0045], [f1 + 0.004, y1 + 0.0045], [f1, y1 - 0.004]], w, GRAPH, matte, 0.002), ...Array.from({ length: 6 }, (_, i) => { const k = (i + 1) / 7; return P(box(w * 0.72, 0.002, 0.0045), INK, { y: y0 + (y1 - y0) * k + 0.0052, z: -(f0 + (f1 - f0) * k), rx: Math.atan2(y1 - y0, f1 - f0) * -1, ...matte }); })]; // soft cheek pad, dark, so that the line of sight stays calm
const slopeBox = (w, h, y, z, tilt, c, m, d = 0.003, out = 0) => P(box(w, h, d), c, { y: y + Math.sin(tilt) * out, z: z + Math.cos(tilt) * out, rx: -tilt, ...m });
const bar = (len, w, c, axis = 'z') => () => P(axis === 'z' ? box(0.0024, w, len).translate(0, 0, -len / 2) : box(len, w, 0.0024).translate(len / 2, 0, 0), c, glow);
const well = (x, y, f, len, w) => [P(box(0.0016, w + 0.006, len + 0.008), DARK, { x, y, z: -(f + len / 2), ...matte }), ...[0.25, 0.5, 0.75].map(q => P(box(0.0036, w + 0.001, 0.0014), DARK, { x, y, z: -(f + len * q), ...matte }))];

export const DETAILS = {
  pistol: { solid: () => merge([
    ...S.map(s => dot(s * 0.0125, 0.1655, -0.0562, C.pistol, 0.0046, 0.0052)), plate([[0.246, 0.15], [0.252, 0.1682], [0.262, 0.1682], [0.28, 0.15]], 0.006, INK, matte, 0.001), dot(0, 0.1645, 0.2478, C.pistol, 0.0042, 0.006),
    slopeBox(0.034, 0.0115, 0.138, 0.0835, 0, DARK, matte), slopeBox(0.03, 0.0022, 0.1475, 0.0835, 0, SLATE, metal), slopeBox(0.026, 0.0016, 0.1285, 0.0825, 0, SLATE, metal), P(new THREE.CylinderGeometry(0.0062, 0.0074, 0.005, 6), SLATE, { y: 0.1155, z: 0.0795, rx: HP, ...metal }), P(new THREE.CylinderGeometry(0.0026, 0.0026, 0.0056, 6), DARK, { y: 0.1155, z: 0.0800, rx: HP, ...matte }),
    ...S.flatMap(s => [line(s * 0.0302, 0.0935, -0.05, 0.0935, 0.18), line(s * 0.0268, 0.0525, -0.03, 0.0595, 0.1, SLATE, 0.0022)]), ...bolts(S.flatMap(s => [[s * 0.0294, 0.0065, -0.0335, 0.0036], [s * 0.0294, -0.082, -0.05, 0.0036]])), ...S.flatMap(s => mark(s * 0.0327, 0.133, 0.045, SLATE, 0.012)),
    ...S.flatMap(s => plate([[-0.004, 0.0795], [-0.034, 0.083], [-0.036, 0.0875], [0.004, 0.0855]], 0.006, STEEL, { x: s * 0.0285, ...metal }, 0.0012)), // thumb lever
    ...[0, 1, 2, 3, 4].map(i => P(box(0.03, 0.0016, 0.003), SLATE, { y: 0.054 - i * 0.012, z: 0.0605 - 0.0008 * i * i * 0.4, ...matte })), // back strap
  ]) },
  sniper: { solid: () => merge([
    ...Array.from({ length: 8 }, (_, i) => { const a = i / 8 * Math.PI * 2 + Math.PI / 8; return P(box(0.012, 0.0035, 0.03), DARK, { x: Math.sin(a) * 0.0368, y: 0.236 + Math.cos(a) * 0.0368, z: 0.079, rz: -a, ...matte }); }),
    P(new THREE.RingGeometry(0.0245, 0.0335, 12, 1, 0.7, 1.25), 0x3f77ad, { y: 0.236, z: 0.1072, ...satin }), P(new THREE.RingGeometry(0.004, 0.0065, 10, 1, 0, Math.PI * 2), 0x3a2c0c, { x: 0.0, y: 0.236, z: 0.1074, ...glow }),
    P(new THREE.CylinderGeometry(0.0125, 0.0125, 0.0022, 10), C.sniper, { y: 0.2895, z: -0.115, ...glow }), P(box(0.002, 0.003, 0.012), DARK, { y: 0.2905, z: -0.115, ...matte }),
    ...S.flatMap(s => [line(s * 0.0313, 0.157, -0.01, 0.157, 0.27, SLATE, 0.0022), line(s * 0.0287, 0.05, 0.0, 0.05, 0.13, SLATE, 0.0022)]), ...bolts(S.flatMap(s => [[s * 0.0312, 0.102, -0.034, 0.0042], [s * 0.0288, 0.0755, 0.075, 0.004], [s * 0.0235, 0.112, -0.258, 0.0042]])), ...S.flatMap(s => mark(s * 0.0382, 0.109, 0.2, SLATE, 0.017)),
    ...well(-0.0314, 0.13, -0.01, 0.075, 0.008), ...pad(-0.13, 0.171, -0.215, 0.176, 0.036),
  ]), gauge: { geo: bar(0.075, 0.0075, C.sniper), at: [-0.0326, 0.13, 0.01], axis: 'z' } },
  launcher: { solid: () => merge([
    ...S.map(s => dot(s * 0.018, 0.236, -0.0115, C.launcher, 0.0046, 0.011)), dot(0, 0.2345, 0.3615, C.launcher, 0.006, 0.009),
    slopeBox(0.058, 0.014, 0.1665, 0.0925, 0.55, DARK, matte, 0.004, 0.0085), ...S.map(s => P(box(0.004, 0.02, 0.004), STEEL, { x: s * 0.0315, y: 0.1709, z: 0.0997, rx: -0.55, ...metal })),
    ...bolts(S.flatMap(s => [[s * 0.0452, 0.108, -0.07, 0.0048], [s * 0.0452, 0.158, 0.09, 0.0048], [s * 0.0372, 0.045, -0.07, 0.0048]])), ...S.flatMap(s => [line(s * 0.0453, 0.146, -0.055, 0.146, 0.01, SLATE, 0.002), ...mark(s * 0.0448, 0.106, 0.012, SLATE, 0.017)]),
    ...pad(-0.12, 0.164, -0.245, 0.164, 0.032), P(box(0.02, 0.0018, 0.18), INK, { y: 0.2248, z: -0.18, ...matte }), ...S.map(s => line(s * 0.0332, 0.09, -0.225, 0.09, -0.27, SLATE, 0.003)),
  ]), gauge: { geo: bar(0.05, 0.0085, C.launcher, 'x'), at: [-0.025, 0.1726, 0.1018], axis: 'x', tilt: -0.55 } },
  shotgun: { solid: () => merge([
    ...posts(0.0165, -0.005, 0.188, 0.2345, C.shotgun), plate([[-0.022, 0.19], [-0.018, 0.2], [0.024, 0.2], [0.03, 0.19]], 0.04, GRAPH, satin, 0.002), plate([[0.462, 0.176], [0.474, 0.2262], [0.482, 0.2262], [0.506, 0.174]], 0.008, INK, matte, 0.0015), dot(0, 0.221, 0.47, C.shotgun, 0.0052, 0.009),
    slopeBox(0.05, 0.013, 0.1555, 0.0635, 0.5, DARK, matte, 0.004, 0.0095), ...bolts(S.flatMap(s => [[s * 0.0412, 0.127, -0.05, 0.0048], [s * 0.0412, 0.15, 0.158, 0.0048], [s * 0.0345, 0.056, -0.045, 0.0045]])), ...S.flatMap(s => [line(s * 0.0412, 0.152, -0.03, 0.152, 0.02, SLATE, 0.002), ...mark(s * 0.0408, 0.128, -0.02, SLATE, 0.015)]),
    ...pad(-0.118, 0.1655, -0.234, 0.149, 0.03), ...S.map(s => line(s * 0.0256, 0.112, -0.12, 0.099, -0.22, SLATE, 0.002)),
  ]), gauge: { geo: bar(0.042, 0.0078, C.shotgun, 'x'), at: [-0.021, 0.1616, 0.0745], axis: 'x', tilt: -0.5 } },
  shock: { solid: () => merge([
    ...posts(0.0135, -0.068, 0.256, 0.2855, C.shock, 0.0055, 0.02), plate([[-0.082, 0.258], [-0.078, 0.266], [-0.05, 0.266], [-0.044, 0.258]], 0.034, INK, satin, 0.002), ...front(0.075, 0.256, 0.2775, C.shock, 0.0048),
    P(box(0.058, 0.004, 0.017), DARK, { y: 0.1772, z: 0.1485, rx: -0.17, ...matte }), ...bolts(S.flatMap(s => [[s * 0.0514, 0.09, -0.145, 0.0052], [s * 0.0514, 0.15, -0.05, 0.0046], [s * 0.0514, 0.122, 0.155, 0.0046]])), ...S.flatMap(s => [line(s * 0.0514, 0.118, -0.03, 0.118, 0.1, SLATE, 0.002), ...mark(s * 0.0512, 0.121, -0.02, SLATE, 0.017)]),
    ...[0, 1, 2, 3].map(i => P(box(0.05, 0.006, 0.004), DARK, { y: 0.07 + i * 0.02, z: 0.2425 + (i < 2 ? 0.0035 * i : 0.0035 * (3 - i)), ...matte })), ...S.map(s => line(s * 0.0175, 0.241, -0.08, 0.241, 0.085, SLATE, 0.002)),
  ]), gauge: { geo: bar(0.05, 0.009, C.shock, 'x'), at: [-0.025, 0.1802, 0.1485], axis: 'x', tilt: -HP - 0.17 } },
  rifle: { solid: () => merge([
    plate([[0.044, 0.04], [0.058, 0.04], [0.052, 0.018], [0.058, -0.002], [0.047, -0.002], [0.041, 0.018]], 0.011, STEEL, metal, 0.002),
    ...S.map(s => P(box(0.0042, 0.0085, 0.002), C.rifle, { x: s * 0.017, y: 0.1835, z: 0.0165, rx: 0.52, ...glow })), P(box(0.03, 0.0022, 0.05), GRAPH, { y: 0.2018, z: -0.028, ...metal }), dot(0, 0.1795, 0.4555, C.rifle, 0.0058, 0.0075), ...S.map(s => line(s * 0.0208, 0.19, 0.0, 0.1875, 0.058, SLATE, 0.002)),
    ...well(-0.0366, 0.119, -0.07, 0.072, 0.0075), ...bolts(S.flatMap(s => [[s * 0.0364, 0.104, -0.083, 0.0038], [s * 0.0364, 0.129, 0.226, 0.0044], [s * 0.0364, 0.081, 0.1, 0.0044]])), ...S.flatMap(s => [line(s * 0.0288, 0.1465, -0.07, 0.1465, 0.24, SLATE, 0.002), line(s * 0.0254, 0.076, -0.055, 0.076, 0.04, INK, 0.002), ...mark(s * 0.0362, 0.075, 0.115, SLATE, 0.017)]),
    ...pad(-0.153, 0.162, -0.258, 0.1658, 0.028), P(box(0.036, 0.018, 0.0024), DARK, { y: 0.139, z: 0.1105, rx: -0.98, ...matte }),
    ...S.map(s => plate([[-0.02, 0.05], [-0.002, 0.052], [0.004, 0.058], [-0.022, 0.0575]], 0.004, STEEL, { x: s * 0.0268, ...metal }, 0.001)), // selector
  ]), gauge: { geo: bar(0.072, 0.007, C.rifle), at: [-0.0378, 0.119, 0.07], axis: 'z' } },
  frost: { solid: () => merge([
    ...posts(0.0155, -0.002, 0.164, 0.223, C.frost, 0.006, 0.026), plate([[-0.016, 0.166], [-0.01, 0.177], [0.026, 0.177], [0.034, 0.166]], 0.037, GRAPH, satin, 0.002), plate([[0.55, 0.12], [0.56, 0.2145], [0.567, 0.2145], [0.6, 0.12]], 0.0065, INK, matte, 0.0015), dot(0, 0.2095, 0.557, C.frost, 0.0056, 0.0085),
    ...well(-0.0374, 0.099, -0.024, 0.082, 0.0075), ...bolts(S.flatMap(s => [[s * 0.0364, 0.134, -0.035, 0.0045], [s * 0.0364, 0.085, 0.2, 0.0045], [s * 0.0364, 0.14, 0.245, 0.0042]])), ...S.flatMap(s => [line(s * 0.0364, 0.118, 0.02, 0.118, 0.105, SLATE, 0.002), ...mark(s * 0.0362, 0.085, 0.11, SLATE, 0.018), line(s * 0.0236, 0.062, -0.06, 0.062, 0.07, SLATE, 0.002)]),
    ...pad(-0.12, 0.171, -0.265, 0.171, 0.034),
  ]), gauge: { geo: bar(0.082, 0.007, C.frost), at: [-0.0386, 0.099, 0.024], axis: 'z' } },
  ricochet: { solid: () => merge([
    P(new THREE.TorusGeometry(0.0165, 0.0026, 6, 20), INK, { y: 0.2045, z: 0.03, ...satin }), P(new THREE.TorusGeometry(0.0132, 0.0011, 4, 20), C.ricochet, { y: 0.2045, z: 0.0305, ...glow }), plate([[-0.046, 0.166], [-0.034, 0.19], [-0.026, 0.19], [-0.004, 0.166]], 0.016, INK, satin, 0.002), ...[0, 2.0944, 4.18879].map(a => P(box(0.0018, 0.0062, 0.0018), PALE, { x: Math.sin(a) * 0.0102, y: 0.2045 - Math.cos(a) * 0.0102, z: 0.03, rz: a, ...satin })),
    slopeBox(0.04, 0.013, 0.1582, 0.0812, 1.05, DARK, matte, 0.004, 0.008), ...bolts(S.flatMap(s => [[s * 0.0368, 0.142, -0.05, 0.0042], [s * 0.0368, 0.148, 0.095, 0.0044], [s * 0.0296, 0.0575, -0.022, 0.0044]])), ...S.flatMap(s => [line(s * 0.0296, 0.0535, 0.0, 0.0535, 0.13, SLATE, 0.002), line(s * 0.0242, 0.02, -0.026, -0.085, -0.0535, INK, 0.0024)]),
    ...S.map(s => P(rod(0.0028, [s * 0.021, 0.128, 0.105], [s * 0.021, 0.088, 0.111], 6), STEEL, metal)), ...[0, 1, 2].map(i => P(box(0.03, 0.0022, 0.003), DARK, { y: 0.0735 - i * 0.007, z: 0.096 - i * 0.008, rx: 0.8, ...matte })),
  ]), gauge: { geo: bar(0.032, 0.0072, C.ricochet, 'x'), at: [-0.016, 0.1673, 0.0864], axis: 'x', tilt: -1.05 } },
  blade: { solid: () => merge([
    ...S.map(s => dot(s * 0.018, 0.1965, -0.0133, C.blade, 0.0046, 0.011)), ...S.map(s => P(box(0.0026, 0.024, 0.007), STEEL, { x: s * 0.0216, y: 0.182, z: 0.002, ...metal })), plate([[0.535, 0.165], [0.548, 0.1965], [0.554, 0.1965], [0.566, 0.165]], 0.006, INK, matte, 0.001), dot(0, 0.1915, 0.5455, C.blade, 0.0052, 0.008),
    ...well(-0.0336, 0.1265, -0.055, 0.075, 0.0068), ...bolts(S.flatMap(s => [[s * 0.0334, 0.1, -0.078, 0.004], [s * 0.0334, 0.079, 0.045, 0.0042], [s * 0.0334, 0.08, 0.155, 0.0038]])), ...S.flatMap(s => mark(s * 0.0332, 0.072, 0.066, SLATE, 0.014)),
    ...pad(-0.134, 0.167, -0.223, 0.174, 0.028), ...S.map(s => line(s * 0.0132, 0.02, -0.12, 0.062, -0.095, STEEL, 0.002)), P(new THREE.CylinderGeometry(0.009, 0.0105, 0.0535, 8), STEEL, { y: 0.112, z: -0.115, rz: HP, ...metal }),
  ]), gauge: { geo: bar(0.075, 0.0062, C.blade), at: [-0.0348, 0.1265, 0.055], axis: 'z' } },
  smg: { tune: m => m.moves[2].geo.scale(0.8, 0.62, 0.6), solid: () => merge([
    ...posts(0.0125, -0.006, 0.166, 0.1925, C.smg, 0.0055, 0.02), plate([[-0.02, 0.166], [-0.016, 0.174], [0.016, 0.174], [0.022, 0.166]], 0.031, INK, satin, 0.002), plate([[0.162, 0.146], [0.169, 0.1842], [0.177, 0.1842], [0.198, 0.142]], 0.0072, INK, matte, 0.0015), dot(0, 0.1798, 0.1652, C.smg, 0.0052, 0.007),
    slopeBox(0.044, 0.012, 0.147, 0.0785, 0.72, DARK, matte, 0.004, 0.008), ...bolts(S.flatMap(s => [[s * 0.0346, 0.112, 0.045, 0.0038], [s * 0.0346, 0.137, 0.135, 0.004], [s * 0.0288, 0.018, 0.115, 0.004]])), ...S.flatMap(s => [line(s * 0.0288, 0.094, -0.06, 0.094, 0.2, SLATE, 0.002), ...mark(s * 0.0344, 0.112, 0.06, SLATE, 0.018)]),
    ...[0, 1, 2, 3].map(i => P(box(0.03, 0.0048, 0.004), i % 2 ? SLATE : STEEL, { y: 0.07 + i * 0.0135, z: 0.1438 - i * 0.0026, rx: 0.19, ...satin })), P(box(0.0052, 0.028, 0.0016), C.smg, { y: 0.042, z: 0.0675, s: [0.4, 1, 1], ...glow }),
  ]), gauge: { geo: bar(0.036, 0.0072, C.smg, 'x'), at: [-0.018, 0.1541, 0.0866], axis: 'x', tilt: -0.72 } },
};
// The strip that shrinks towards its start with every shot and fills up at the end of a reload.
export function gauge(gun, { geo, at, axis = 'x', tilt = 0 }) { const m = new THREE.Mesh(geo()); m.position.set(...at); m.rotation.x = tilt; gun.inner.add(m); const up = gun.update; let v = 1; gun.update = dt => { up(dt); const { re, left } = gun.state, k = re < 1 ? Math.max(0, (re - 0.7) / 0.25) : left; v += (Math.min(1, k) - v) * (1 - Math.exp(-16 * dt)); m.visible = v > 0.01; m.scale[axis] = Math.max(0.01, v); }; }
