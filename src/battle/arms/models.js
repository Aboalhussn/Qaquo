// The ten launchers and the balloon, built once and shared by everybody who holds one.
// Each: { body, moves: [{ geo, at }], tank?, glass?, muzzle, len }. glass = clear shell, only on the launcher in the hand.
// Grip at the origin, forward -Z.
import * as THREE from 'three';
import { PAL } from '../../world/core/palette.js';
import { P, merge, chunk, turn, pipe, rod, hose, ball, donut, board, cushion, bands, tomatoParts, star3 } from './parts.js';
export const TINT = { water: 0x19b4e6, cork: 0xffb52e, tomato: 0xff4f34, confetti: 0xff5fa8, pillow: 0x8a6cff, falafel: 0xa8b534, syrup: 0x8a3f1c, ball: 0x4b6bff, slipper: 0x12b0a4, bubble: 0x7fe9d8, balloon: 0x2d7ff9, health: 0x39c06b };
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const HP = Math.PI / 2, brass = { rough: 0.28, metal: 0.2 }, steel = { rough: 0.32, metal: 0.25 }, wood = { rough: 0.75 }, B = 0xffc83f, BD = 0xf09a24;
const handle = (c, low, o = {}) => P(chunk(0.062, 0.17, 0.085, 0.02), c, { y: -0.012, z: 0.02, rx: -0.25, low, rough: 0.6, ...o });
const trigger = c => [P(donut(0.042, 0.01, 3, 9), c, { y: 0.045, z: -0.075, ry: HP, rough: 0.4 }), P(box(0.02, 0.05, 0.018), PAL.navy, { y: 0.045, z: -0.066, rx: 0.3 })];
const bolts = (list, r, c = B) => list.map(([x, y, z, side]) => P(new THREE.CylinderGeometry(r, r * 1.15, 0.016, 6), c, { x, y, z, rz: side ? -HP * side : 0, ...brass }));

function water() {
  const T = 0x12a7a0, D = 0x0b7f86, tank = [[0.036, 0.03], [0.075, 0.062], [0.118, 0.095], [0.124, 0.17], [0.112, 0.185], [0.124, 0.2], [0.122, 0.285], [0.1, 0.31], [0.0, 0.316]];
  return { len: 1.02, muzzle: [0, 0.15, -0.74],
    body: merge([ handle(PAL.coral, 0xc9402f), ...trigger(PAL.yellow),
      P(chunk(0.15, 0.15, 0.42, 0.035), T, { y: 0.145, z: -0.06, low: D, rough: 0.32 }), P(chunk(0.168, 0.045, 0.3, 0.015), PAL.yellow, { y: 0.135, z: -0.06, rough: 0.35 }),
      P(pipe([[0.0, 0], [0.05, 0.004], [0.068, 0.03], [0.068, 0.08]], 8), PAL.coral, { y: 0.145, z: 0.235, rough: 0.35 }), // end cap
      P(pipe([[0.048, 0], [0.048, 0.37]], 8), 0xdff4f7, { y: 0.15, z: -0.26, rough: 0.25, metal: 0.2 }),
      P(pipe([[0.05, 0], [0.066, 0.008], [0.066, 0.045], [0.05, 0.052]], 8), T, { y: 0.15, z: -0.275 }),
      P(pipe([[0.05, 0], [0.066, 0.01], [0.1, 0.105], [0.106, 0.135], [0.088, 0.142], [0.0, 0.118]], 12), PAL.orange, { y: 0.15, z: -0.6, rough: 0.3, by: bands([PAL.orange, PAL.orange, PAL.yellow, PAL.yellow, 0x1f6fb8]) }),
      P(turn([[0.07, 0], [0.07, 0.036], [0.044, 0.044]], 10), PAL.yellow, { y: 0.215, z: -0.03 }), // collar of the water bottle
      P(donut(0.052, 0.013, 4, 10), PAL.coral, { x: 0.125, y: 0.15, z: -0.17, ry: HP }), P(rod(0.012, [0.07, 0.15, -0.17], [0.14, 0.15, -0.17], 6), B, brass), P(box(0.016, 0.1, 0.018), PAL.coral, { x: 0.125, y: 0.15, z: -0.17 }), P(box(0.016, 0.018, 0.1), PAL.coral, { x: 0.125, y: 0.15, z: -0.17 }), // tap wheel
      P(hose([[-0.07, 0.2, 0.05], [-0.13, 0.2, 0.09], [-0.15, 0.1, 0.02], [-0.13, 0.03, -0.12], [-0.075, 0.09, -0.27], [-0.03, 0.12, -0.32]], 0.018, 12, 5), PAL.green, { rough: 0.45 }) ]),
    moves: [{ at: [0, 0.068, -0.4], geo: merge([P(pipe([[0.0, -0.09], [0.06, -0.07], [0.048, -0.02], [0.06, 0.03], [0.048, 0.07], [0.0, 0.075]], 8), PAL.coral, { low: 0xd4442f, rough: 0.5 }), P(rod(0.013, [0, 0.02, 0.2], [0, 0.02, -0.12], 6), 0xe8eef2, steel)]) }],
    tank: { at: [0, 0.238, -0.03], geo: (() => { const g = turn(tank, 12); g.computeBoundingSphere(); return g; })(), lo: 0.02, hi: 0.27 } };
}
function cork() {
  const W = 0xc27a3c, WD = 0x8a4c26, stock = [[-0.42, 0.105], [-0.44, -0.06], [-0.4, -0.085], [-0.2, 0.0], [0.08, 0.06], [0.52, 0.078], [0.52, 0.135], [0.02, 0.15], [-0.14, 0.09], [-0.36, 0.125]];
  return { len: 1.18, muzzle: [0, 0.165, -0.8],
    body: merge([ P(board(stock, 0.08, 0.016), W, { low: WD, ...wood }), P(chunk(0.09, 0.2, 0.03, 0.01), PAL.coral, { y: 0.02, z: 0.437, rx: 0.12, rough: 0.7 }), handle(W, WD, { s: [0.95, 0.9, 0.85] }), ...trigger(B),
      P(pipe([[0.0, 0], [0.062, 0.01], [0.054, 0.15], [0.043, 0.17], [0.04, 0.62], [0.072, 0.735], [0.08, 0.752], [0.056, 0.766], [0.0, 0.7]], 10), B, { y: 0.165, z: -0.03, low: BD, ...brass }),
      ...[-0.28, -0.42, -0.53].map((z, i) => P(box(0.088, 0.1, 0.035), i === 1 ? PAL.coral : B, { y: 0.128, z, ...(i === 1 ? { rough: 0.6 } : brass) })),
      P(chunk(0.1, 0.1, 0.15, 0.022), B, { y: 0.15, z: -0.03, low: BD, ...brass }),
      P(pipe([[0.0, 0], [0.038, 0.005], [0.028, 0.035], [0.028, 0.13], [0.046, 0.215], [0.036, 0.222], [0.0, 0.2]], 8), PAL.teal, { y: 0.27, z: 0.05, rough: 0.35, by: bands([B, B, PAL.teal, B, B, 0xbfeaff]) }), // spyglass
      P(box(0.022, 0.06, 0.03), BD, { y: 0.225, z: 0.0, ...brass }), P(box(0.022, 0.06, 0.03), BD, { y: 0.225, z: -0.09, ...brass }),
      P(rod(0.014, [-0.04, 0.14, -0.03], [-0.085, 0.14, -0.03], 6), BD, brass),
      ...[0.3, 0.335, 0.37].map(z => P(box(0.092, 0.17, 0.028), z === 0.335 ? PAL.cream : PAL.teal, { y: 0.028, z, rx: 0.08, rough: 0.8 })) ]), // cloth wrap on the stock
    moves: [{ at: [-0.09, 0.14, -0.03], geo: merge([P(donut(0.032, 0.013, 4, 8), PAL.coral, { y: 0.045, ry: HP, rough: 0.35 }), P(donut(0.032, 0.013, 4, 8), PAL.coral, { y: -0.045, ry: HP, rough: 0.35 }), P(box(0.03, 0.03, 0.02), B, brass)]) }, // wind-up key
      { at: [0, 0.165, -0.8], geo: merge([P(pipe([[0.04, -0.043], [0.054, 0.055], [0.0, 0.064]], 10), 0xd9a066, { rough: 0.95, low: 0xb67a45 }), P(donut(0.047, 0.01, 3, 10), PAL.coral, { z: -0.018, rough: 0.6 }), P(donut(0.014, 0.004, 3, 6), B, { z: -0.07, ry: HP, ...brass }), P(hose([[0, -0.0, -0.07], [0.03, -0.09, -0.02], [0.035, -0.17, 0.13], [0.03, -0.1, 0.27], [0.02, -0.06, 0.32]], 0.0065, 9, 3), PAL.white, { rough: 0.9 })]) }] };
}
function tomato() {
  const S = 0xb9c4d2, SD = 0x7f8ba0, slat = 0xe0a45c, sd = 0xb9743a, list = [];
  for (const s of [-1, 1]) for (const y of [0.235, 0.3]) list.push(P(box(0.02, 0.048, 0.35), slat, { x: s * 0.135, y, z: -0.12, low: sd, ...wood }));
  for (const z of [-0.29, 0.05]) for (const y of [0.235, 0.3]) list.push(P(new THREE.BoxGeometry(0.28, 0.048, 0.02), slat, { y, z, low: sd, ...wood }));
  for (const s of [-1, 1]) for (const z of [-0.29, 0.05]) list.push(P(new THREE.BoxGeometry(0.03, 0.145, 0.03), sd, { x: s * 0.128, y: 0.268, z, ...wood }));
  const T = [[-0.062, 0.3, -0.21, 0.3, 0.3], [0.064, 0.3, -0.03, -0.2, -0.3], [-0.06, 0.3, -0.06, 0.1, 0.2], [0.01, 0.372, -0.13, 0.15, -0.1]], one = T.map(t => tomatoParts(0.079, { x: t[0], y: t[1], z: t[2], rx: t[3], rz: t[4] }));
  return { len: 1.0, muzzle: [0, 0.115, -0.68], fat: 1,
    body: merge([ handle(PAL.green, 0x2a8f4e, { y: -0.03 }), ...trigger(PAL.green),
      P(pipe([[0.0, 0], [0.1, 0.012], [0.1, 0.25], [0.114, 0.256], [0.114, 0.284], [0.1, 0.29], [0.1, 0.6], [0.114, 0.606], [0.114, 0.634], [0.104, 0.64], [0.106, 0.74], [0.14, 0.8], [0.132, 0.835], [0.088, 0.78], [0.0, 0.6]], 12), S, { y: 0.115, z: 0.16, ...steel, by: bands([S, S, PAL.yellow, PAL.yellow, PAL.yellow, S, PAL.yellow, PAL.yellow, PAL.yellow, S, PAL.coral, PAL.coral, PAL.coral, 0x343a50])  }),
      P(hose([[0, 0.115, 0.12], [0, 0.115, 0.22], [0, 0.15, 0.285], [0, 0.23, 0.305], [0, 0.34, 0.305]], 0.078, 6, 9), S, { low: SD, ...steel }), // stove elbow and chimney
      P(turn([[0.078, 0], [0.092, 0.012], [0.078, 0.03]], 9), PAL.yellow, { y: 0.3, z: 0.305 }), P(turn([[0.0, 0.0], [0.128, 0.008], [0.0, 0.078]], 10), PAL.coral, { y: 0.375, z: 0.305, rough: 0.35 }), P(rod(0.02, [0, 0.33, 0.305], [0, 0.39, 0.305], 5), 0x3a3f52),
      ...list, P(new THREE.BoxGeometry(0.26, 0.015, 0.33), sd, { y: 0.217, z: -0.12, ...wood }),
      P(rod(0.026, [-0.19, 0.05, -0.36], [-0.19, 0.17, -0.36], 8), PAL.green, { rough: 0.6 }), P(rod(0.014, [-0.09, 0.11, -0.36], [-0.19, 0.11, -0.36], 6), SD, steel) ]), // side grip for the other hand
    moves: [{ at: [0, 0, 0], geo: merge(one.flat()), each: one.map(o => o.reduce((a, g) => a + g.index.count, 0)) }] };
}
function confetti() {
  const petals = [0xff5fa8, 0xffc531, 0x8a6cff, 0x18c7b4, 0xff9130, 0xfff6e6], N = 12;
  const horn = pipe([[0.034, 0], [0.042, 0.12], [0.06, 0.24], [0.1, 0.35], [0.17, 0.43], [0.232, 0.465], [0.24, 0.476], [0.226, 0.48], [0.15, 0.44], [0.085, 0.37], [0.045, 0.27], [0.0, 0.2]], N);
  const drop = [[-0.36, 0.03], [-0.38, 0.0], [-0.36, -0.03], [-0.3, -0.035], [-0.26, -0.12], [-0.12, -0.155], [0.02, -0.11], [0.12, -0.04], [0.12, 0.04], [0.02, 0.11], [-0.12, 0.155], [-0.26, 0.12], [-0.3, 0.035]];
  const leafBoard = (c, y, low) => P(new THREE.ExtrudeGeometry(new THREE.Shape(drop.map(p => new THREE.Vector2(p[0], p[1]))), { depth: 0.014, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 1 }).rotateX(-HP).rotateY(HP), c, { y, z: -0.02, low, ...wood });
  // pleats: wedge that opens towards the back; y runs 0..1 of the opening
  const pl = (() => { const pos = [], idx = [], ring = drop.slice(4, 13).concat([[-0.27, 0.05]]), n = 7; const pts = [[-0.27, -0.06], [-0.24, -0.115], [-0.12, -0.147], [0.02, -0.102], [0.11, -0.036], [0.11, 0.036], [0.02, 0.102], [-0.12, 0.147], [-0.24, 0.115], [-0.27, 0.06]]; void ring;
    for (let j = 0; j < n; j++) for (const [f, x] of pts) { const k = j % 2 ? 0.86 : 1.02, h = 0.03 + (0.12 - f) / 0.4 * 0.17; pos.push(x * k, (j / (n - 1)) * h, -(f + 0.07) * k + 0.05); }
    const M = pts.length; for (let j = 0; j < n - 1; j++) for (let i = 0; i < M; i++) { const a = j * M + i, b = j * M + ((i + 1) % M); idx.push(a, b, a + M, b, b + M, a + M); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); const q = g.toNonIndexed(); q.computeVertexNormals(); return q; })();
  const lid = leafBoard(PAL.pink, 0, 0xd64f86); lid.applyMatrix4(new THREE.Matrix4().makeRotationX(-0.415)); lid.translate(0, 0.066, 0.0);
  const vane = i => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0.085, 0, -0.004, 0.06, 0.06, -0.026, 0, 0, 0, 0.06, 0.06, -0.026, 0.085, 0, -0.004], 3)); g.computeVertexNormals(); return P(g, petals[i], { rz: i * HP, rough: 0.7 }); };
  return { len: 1.02, muzzle: [0, 0.13, -0.66],
    body: merge([ handle(PAL.violet, 0x5a3fe0), ...trigger(PAL.yellow), leafBoard(0xc27a3c, 0.085, 0x9a5a2c), leafBoard(PAL.yellow, 0.108),
      P(chunk(0.1, 0.1, 0.12, 0.02), PAL.violet, { y: 0.13, z: -0.14, rough: 0.4 }), P(donut(0.05, 0.015, 4, 10), PAL.yellow, { y: 0.13, z: -0.205, ...brass }),
      P(horn, 0xffffff, { y: 0.13, z: -0.18, rough: 0.35, by: (x, y, z, i) => { const f = -z, r = Math.hypot(x, y); if (r > 0.222) return PAL.white; const a = Math.floor(((Math.atan2(y, x) + Math.PI) / (2 * Math.PI)) * N + 0.001) % N; return f < 0.12 ? PAL.yellow : petals[a % 6]; } }),
      ...[[0.052, 0.13, -0.11, 1], [0.052, 0.13, -0.17, 1], [-0.052, 0.13, -0.11, -1], [-0.052, 0.13, -0.17, -1]].length ? bolts([[0.052, 0.13, -0.14, 1], [-0.052, 0.13, -0.14, -1]], 0.018) : [],
      P(rod(0.009, [0, 0.17, -0.15], [0, 0.27, -0.15], 5), PAL.white), P(hose([[0.05, 0.1, -0.24], [0.1, 0.02, -0.25], [0.06, -0.04, -0.24], [0.11, -0.1, -0.23], [0.07, -0.15, -0.22]], 0.009, 9, 3), 0x18c7b4, { s: [1, 1, 1], rough: 0.8 }), P(hose([[-0.05, 0.1, -0.26], [-0.1, 0.03, -0.27], [-0.06, -0.02, -0.26], [-0.1, -0.08, -0.26]], 0.009, 8, 3), PAL.yellow, { rough: 0.8 }) ]), // paper ribbons
    moves: [{ at: [0, 0.128, -0.02], geo: merge([P(pl, 0xb0508e, { rough: 0.8, by: (x, y, z, i) => (Math.floor(i / 20) % 2 ? 0x7a3fae : 0x9a5ad6) }), lid]) }, { at: [0, 0.275, -0.165], geo: merge([0, 1, 2, 3].map(vane).concat(P(box(0.02, 0.02, 0.02), B, { z: -0.012, ...brass }))) }] };
}
function pillow() {
  const O = 0xff9a3d, OD = 0xd96a1c, V = 0x8a6cff, spring = new (class extends THREE.Curve { getPoint(t, o = new THREE.Vector3()) { const a = t * Math.PI * 2 * 5; return o.set(Math.cos(a) * 0.072, Math.sin(a) * 0.072, -t); } })();
  const rails = [];
  for (const s of [-1, 1]) rails.push(P(chunk(0.045, 0.055, 0.86, 0.014), O, { x: s * 0.15, y: 0.1, z: -0.12, low: OD, rough: 0.5 }), P(turn([[0.03, 0], [0.02, 0.05], [0.02, 0.18], [0.036, 0.19], [0.026, 0.205], [0.046, 0.245], [0, 0.287]], 6), B, { x: s * 0.15, y: 0.1, z: -0.5, low: BD, ...brass }), P(hose([[s * 0.15, 0.27, -0.5], [s * 0.19, 0.22, -0.3], [s * 0.165, 0.16, -0.08], [s * 0.15, 0.13, 0.08]], 0.012, 6, 3), PAL.coral, { rough: 0.6 }));
  return { len: 0.95, muzzle: [0, 0.23, -0.6], fat: 1,
    body: merge([ handle(PAL.violet, 0x5a3fe0, { y: -0.03 }), ...trigger(B), ...rails, P(chunk(0.34, 0.045, 0.075, 0.012), V, { y: 0.075, z: -0.02, rough: 0.5 }), P(chunk(0.34, 0.045, 0.06, 0.012), V, { y: 0.075, z: -0.42, rough: 0.5 }),
      P(chunk(0.36, 0.25, 0.05, 0.03), O, { y: 0.18, z: 0.3, low: OD, rough: 0.5 }), P(box(0.2, 0.12, 0.03), V, { y: 0.19, z: 0.33, rough: 0.5 }), ...bolts([[0.15, 0.27, 0.3, 0], [-0.15, 0.27, 0.3, 0]], 0.022),
      P(rod(0.016, [0.17, 0.2, 0.3], [0.25, 0.2, 0.3], 6), B, brass), P(box(0.02, 0.13, 0.03), B, { x: 0.245, y: 0.15, z: 0.3, ...brass }), P(rod(0.02, [0.24, 0.1, 0.3], [0.31, 0.1, 0.3], 7), PAL.coral) ]), // crank
    moves: [{ at: [0, 0.2, 0.275], geo: P(new THREE.TubeGeometry(spring, 38, 0.016, 3), 0xdfe6f0, { ...steel }) },
      (() => { const c = [P(chunk(0.27, 0.23, 0.026, 0.02), V, { y: 0.215, z: 0.02, rough: 0.5 }), P(box(0.27, 0.022, 0.36), V, { y: 0.128, z: -0.16, rough: 0.5 })], p = [P(cushion(0.32, 0.135, 0.35, 9, 8), PAL.white, { y: 0.2, z: -0.165, rough: 0.9 }), P(cushion(0.31, 0.135, 0.33, 9, 8), PAL.white, { y: 0.31, z: -0.155, rx: 0.05, rough: 0.9 })]; return { at: [0, 0, 0], geo: merge([...c, ...p]), base: c.reduce((a, g) => a + g.index.count, 0) }; })()] };
}
export function balloonGeo(r = 0.115) { const g = turn([[0.0, -1], [0.45, -0.92], [0.82, -0.62], [1, -0.12], [0.94, 0.32], [0.68, 0.72], [0.34, 0.98], [0.14, 1.12]].map(p => [p[0] * r, p[1] * r]), 14);
  return merge([P(g, 0x2f9bff, { low: 0x1b5fe0, rough: 0.12 }), P(turn([[0.1, 1.1], [0.17, 1.17], [0.11, 1.22], [0.26, 1.42], [0.22, 1.44], [0.0, 1.3]].map(p => [p[0] * r, p[1] * r]), 8), PAL.yellow, { rough: 0.4 }), P(donut(r * 0.985, r * 0.035, 4, 16), 0x9fe0ff, { rx: HP, y: -r * 0.1, rough: 0.2 }), P(donut(r * 0.9, r * 0.035, 4, 16), 0x9fe0ff, { rx: HP, y: r * 0.36, rough: 0.2 })]); }
// A held clip in the frying pan on top, six barrels turning under it.
function falafel() {
  const G = 0x5fa83c, GD = 0x3c7a2a, N = 6, R = 0.062, IR = 0x3a4058, one = [], barrels = [];
  for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2; barrels.push(P(pipe([[0.024, 0], [0.024, 0.41], [0.038, 0.425], [0.037, 0.465], [0.02, 0.47], [0, 0.45]], 5), 0xe2e8f0, { x: Math.cos(a) * R, y: Math.sin(a) * R, ...steel, by: bands([0xd5dde8, B, B, PAL.coral, 0x9a5826]) })); }
  // falafel piled in the pan: five round the edge, two and one on top
  const heap = [[0.082, 0], [0.025, 0.078], [-0.066, 0.048], [-0.066, -0.048], [0.025, -0.078]].map(([x, z]) => [x, 0.345, z]).concat([[0.032, 0.405, 0.02], [-0.03, 0.412, -0.01]]);
  heap.forEach(([x, y, z], i) => one.push(falafelPart(0.054, { x, y, z: z - 0.06, ry: i * 1.7, rx: i * 0.9 })));
  return { len: 1.0, muzzle: [0, 0.135, -0.74], fat: 1,
    body: merge([ handle(PAL.coral, 0xc9402f, { y: -0.03 }), ...trigger(PAL.yellow),
      P(pipe([[0.0, 0], [0.05, 0.004], [0.088, 0.035], [0.105, 0.09], [0.105, 0.36], [0.118, 0.366], [0.118, 0.402], [0.1, 0.408], [0.0, 0.4]], 12), G, { y: 0.135, z: 0.18, rough: 0.35, by: bands([PAL.coral, PAL.coral, G, G, PAL.yellow, PAL.yellow, PAL.yellow, 0x343a50]) }), // motor
      P(donut(0.105, 0.009, 3, 10), PAL.cream, { y: 0.135, z: 0.055, rough: 0.4 }), P(donut(0.105, 0.009, 3, 10), PAL.cream, { y: 0.135, z: -0.16, rough: 0.4 }),
      ...[-1, 1].flatMap(s => [-0.01, -0.052, -0.094].map(z => P(box(0.012, 0.075, 0.018), GD, { x: s * 0.102, y: 0.135, z }))), // cooling slots
      P(turn([[0.05, 0.225], [0.042, 0.25], [0.072, 0.296]], 10), PAL.yellow, { z: -0.06, rough: 0.35 }), // funnel under the pan
      P(turn([[0.0, 0.29], [0.128, 0.292], [0.165, 0.352], [0.176, 0.354], [0.174, 0.362], [0.158, 0.36], [0.124, 0.306], [0.0, 0.304]], 13), IR, { z: -0.06, rough: 0.3, metal: 0.2, by: bands([IR, IR, 0x59617e, 0x59617e, IR, 0xb8863a, 0xd9a23f]) }), // pan with hot oil
      P(rod(0.013, [0, 0.34, 0.1], [0, 0.372, 0.18], 6), 0x9aa3b8, steel), P(chunk(0.045, 0.034, 0.2, 0.012), 0xc27a3c, { y: 0.395, z: 0.265, rx: -0.2, low: 0x8a4c26, ...wood }), P(donut(0.014, 0.005, 3, 7), B, { y: 0.42, z: 0.372, ry: HP, ...brass }), // pan handle, points at the player
      P(rod(0.012, [0.09, 0.135, 0.11], [0.19, 0.135, 0.11], 6), B, brass), P(box(0.018, 0.1, 0.026), B, { x: 0.185, y: 0.1, z: 0.11, ...brass }), P(ball(0.028, 7, 5), PAL.coral, { x: 0.198, y: 0.052, z: 0.11, rough: 0.35 }), // mincer crank
      ...[[-0.095, 0.02, 0.5], [-0.12, -0.05, -0.4], [-0.08, -0.12, 0.1]].map(([x, z, r]) => P(star3(0.05, 0.022, 0.012), 0x57b53a, { x, y: 0.385, z: z - 0.06, ry: r, rz: 0.35, rough: 0.8 })) ]), // parsley
    moves: [{ at: [0, 0.135, -0.225], geo: merge([...barrels, P(pipe([[0, 0], [0.094, 0], [0.094, 0.028], [0, 0.028]], 12), PAL.yellow, { z: -0.13, rough: 0.35 }), P(pipe([[0, 0], [0.094, 0], [0.094, 0.028], [0, 0.028]], 12), PAL.coral, { z: -0.36, rough: 0.35 })]) },
      { at: [0, 0, 0], geo: merge(one), each: one.map(g => g.index.count) }] };
}
function falafelPart(r, o = {}) { const g = ball(r, 7, 5), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / r, y = p.getY(i) / r, z = p.getZ(i) / r, k = 1 + 0.07 * Math.sin(x * 7 + y * 5) * Math.cos(z * 8 - y * 3); p.setXYZ(i, x * r * k, y * r * k * 0.88, z * r * k); } g.computeVertexNormals();
  return P(g, 0xa9672a, { ...o, rough: 0.8, by: (x, y, z, i) => [0xb8732f, 0xa5602a, 0xc4823a, 0x9a5826, 0xb8732f, 0xad6a2c, 0x86a33a][(i * 5 + (i >> 2)) % 13 % 7] }); }
// Date syrup: glass jar in a palm-green cradle, copper spout with a lazy drip.
function syrup() {
  const CU = 0xe08a4a, CD = 0xa85426, G = 0x3fa35a, GD = 0x24713f, DS = 0x4a1c0c, jar = [[0.0, 0], [0.095, 0.004], [0.121, 0.03], [0.124, 0.12], [0.108, 0.158], [0.08, 0.176], [0.08, 0.19]];
  const date = (x, y, z, rz, c) => P(ball(0.033, 6, 4), c, { x, y, z, rz, s: [0.8, 1.35, 0.8], rough: 0.25 });
  const frond = (ry, rx) => P(board([[-0.06, -0.012], [0.1, -0.034], [0.25, 0.0], [0.1, 0.034], [-0.06, 0.012]], 0.012, 0.003), 0x6cc540, { x: 0, y: 0.17, z: 0.13, ry, rx, rough: 0.7, low: 0x2f8a3a });
  const flow = turn([[0.0, 0], [0.088, 0.004], [0.113, 0.03], [0.116, 0.118], [0.1, 0.152], [0.0, 0.156]], 12);
  return { len: 1.0, muzzle: [0, 0.14, -0.67], fat: 1,
    body: merge([ handle(0xc27a3c, 0x8a4c26, { y: -0.03 }), ...trigger(B),
      P(pipe([[0.0, 0], [0.07, 0.01], [0.1, 0.05], [0.104, 0.12], [0.104, 0.32], [0.09, 0.37], [0.06, 0.42], [0.052, 0.47], [0.052, 0.66], [0.07, 0.71], [0.118, 0.79], [0.126, 0.812], [0.112, 0.816], [0, 0.72]], 11), CU, { y: 0.14, z: 0.14, rough: 0.25, metal: 0.25, by: bands([CD, CU, CU, CU, CU, CU, CD, CU, CU, CU, B, B, DS]) }), // copper still
      ...[0.0, -0.17].map(z => P(donut(0.106, 0.013, 3, 10), B, { y: 0.14, z, ...brass })), P(donut(0.056, 0.012, 3, 8), B, { y: 0.14, z: -0.38, ...brass }), ...bolts([[0.106, 0.14, -0.085, 1], [-0.106, 0.14, -0.085, -1]], 0.022),
      P(chunk(0.085, 0.045, 0.2, 0.016), G, { y: 0.075, z: -0.36, low: GD, rough: 0.5 }), P(box(0.03, 0.05, 0.03), GD, { y: 0.1, z: -0.36 }), // hold for the other hand
      P(turn([[0.07, 0.225], [0.128, 0.242], [0.134, 0.266], [0.12, 0.27], [0.0, 0.258]], 12), G, { z: -0.075, rough: 0.45, by: bands([GD, G, G, GD]) }), // cradle
      P(turn([[0.082, 0.448], [0.094, 0.452], [0.094, 0.482], [0.06, 0.5], [0.0, 0.504]], 10), PAL.coral, { z: -0.075, rough: 0.35, by: bands([0xd4442f, PAL.coral, PAL.coral, 0xff8a76]) }), P(ball(0.022, 6, 5), B, { y: 0.514, z: -0.075, ...brass }), // lid
      ...[0, 1, 2, 3].map(i => { const a = i * HP + HP / 2; return P(box(0.014, 0.185, 0.014), B, { x: Math.cos(a) * 0.128, y: 0.35, z: -0.075 + Math.sin(a) * 0.128, ry: -a, ...brass }); }), P(donut(0.128, 0.008, 3, 12), B, { rx: HP, y: 0.442, z: -0.075, ...brass }),
      ...[[0.75, 0.35], [-0.75, 0.35], [0.4, 0.8], [-0.4, 0.8]].map(([y, x]) => frond(Math.PI + y, x)), // palm leaves as a tail
      P(rod(0.007, [-0.1, 0.2, -0.02], [-0.135, 0.12, -0.02], 5), 0xc89a3c), date(-0.135, 0.095, -0.02, 0.1, 0x8a3a18), date(-0.13, 0.07, 0.03, -0.25, 0x6b2811), date(-0.13, 0.06, -0.06, 0.3, 0xa34a1e), // a bunch of dates
      ...[[0.4, 0.075], [-0.7, 0.05], [0.0, 0.1]].map(([a, l]) => P(ball(0.02, 5, 4), DS, { x: Math.sin(a) * 0.112, y: 0.14 - Math.cos(a) * 0.112 - l * 0.3, z: -0.655, s: [1, l / 0.03, 0.75], rough: 0.08 })) ]), // drips on the lip
    moves: [{ at: [0, 0.27, -0.075], geo: merge([P(flow, 0x6b2a10, { low: 0x3a1408, rough: 0.06, by: bands([0x3a1408, 0x46190a, 0x5a220d, 0x6b2a10, 0xa5562a]) })]) },
      { at: [0, 0.14, -0.625], geo: merge([P(ball(0.078, 8, 6), DS, { s: [1, 1, 0.75], low: 0x2c0f06, rough: 0.05 }), P(ball(0.016, 6, 4), 0xf2c9a0, { x: -0.03, y: 0.036, z: -0.04, rough: 0.2 })]) }],
    glass: { at: [0, 0.265, -0.075], geo: turn(jar.map(([r, y]) => [r, y * 1.02]), 12), tint: 'mix(vec3(.85,.45,.15),vec3(1.,.93,.8),f)' } };
}
// A football with coloured patches: corners of the solid are the pentagons.
export const KIT = [0xff5a4d, 0x2d7ff9, 0xffc531, 0x18b7a6, 0x8a6cff, 0xff7fb0];
export function footballParts(r, o = {}) { const base = new THREE.IcosahedronGeometry(1, 0).attributes.position, tips = []; for (let i = 0; i < base.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(base, i); if (!tips.some(q => q.distanceTo(v) < 0.1)) tips.push(v); }
  const v = new THREE.Vector3(); return P(new THREE.IcosahedronGeometry(r, 2), 0xffffff, { rough: 0.32, ...o, by: (x, y, z) => { v.set(x, y, z).normalize(); const i = tips.findIndex(q => q.dot(v) > 0.93); return i < 0 ? 0xfffdf6 : KIT[i % 6]; } }); }
// A boot on a swing arm kicks the ball out of a short fat pipe.
function football() {
  const O = 0x2f6fe0, OD = 0x1f48a8, W = PAL.white, boot = [[-0.11, 0.0], [0.13, 0.0], [0.165, 0.025], [0.16, 0.06], [0.115, 0.085], [0.045, 0.1], [0.004, 0.14], [-0.006, 0.175], [-0.095, 0.175], [-0.1, 0.09], [-0.125, 0.05]];
  return { len: 1.0, muzzle: [0, 0.19, -0.7], fat: 1,
    body: merge([ handle(PAL.coral, 0xc9402f, { y: -0.03 }), ...trigger(PAL.yellow), P(chunk(0.1, 0.06, 0.66, 0.02), 0x343a50, { y: 0.07, z: -0.1, rough: 0.5 }),
      P(pipe([[0.112, 0.02], [0.135, 0.0], [0.142, 0.03], [0.138, 0.16], [0.146, 0.165], [0.146, 0.225], [0.138, 0.23], [0.142, 0.36], [0.168, 0.41], [0.172, 0.45], [0.15, 0.452], [0.126, 0.36], [0.112, 0.02]], 14), O, { y: 0.19, z: -0.16, rough: 0.35, by: bands([W, W, O, W, W, W, O, PAL.yellow, PAL.yellow, PAL.yellow, 0x223a78, 0x223a78]) }),
      ...[-1, 1].map(s => P(star3(0.05, 0.022, 0.006), PAL.yellow, { x: s * 0.143, y: 0.19, z: -0.24, rz: -s * HP, rx: 0, rough: 0.4 })),
      P(chunk(0.05, 0.05, 0.12, 0.015), 0x343a50, { y: 0.095, z: 0.23 }), P(chunk(0.17, 0.13, 0.04, 0.02), PAL.yellow, { y: 0.06, z: 0.3, low: BD, rough: 0.7 }), // shoulder pad
      ...[-1, 1].map(s => P(rod(0.017, [s * 0.1, 0.08, -0.02], [s * 0.1, 0.38, 0.03], 6), PAL.yellow, { rough: 0.35 })), P(rod(0.02, [-0.12, 0.38, 0.03], [0.12, 0.38, 0.03], 8), 0xd5dde8, steel), ...[-1, 1].map(s => P(ball(0.03, 7, 5), PAL.coral, { x: s * 0.12, y: 0.38, z: 0.03, rough: 0.35 })), // goal posts with the axle
      P(hose([[0.105, 0.35, 0.03], [0.13, 0.32, -0.03], [0.145, 0.29, -0.1], [0.143, 0.22, -0.17]], 0.011, 6, 4), PAL.coral, { rough: 0.6 }), // spring band
      P(rod(0.03, [-0.075, 0.03, -0.3], [0.075, 0.03, -0.3], 8), PAL.coral, { rough: 0.6 }) ]),
    moves: [{ at: [0, 0.19, -0.575], geo: footballParts(0.132) },
      { at: [0, 0.38, 0.03], geo: merge([P(rod(0.017, [0, 0, 0], [0, -0.1, 0.09], 6), 0xd5dde8, steel), P(rod(0.03, [-0.05, 0, 0], [0.05, 0, 0], 8), PAL.yellow, { rough: 0.35 }), P(pipe([[0.0, 0], [0.048, 0.0], [0.05, 0.075], [0.0, 0.08]], 9), W, { rx: HP, y: -0.13, z: 0.1, rough: 0.8, by: bands([PAL.coral, W, W]) }),
        P(board(boot, 0.085, 0.014), 0xff5a4d, { y: -0.285, z: 0.05, low: 0xc93a2c, rough: 0.4 }), P(board([[-0.128, -0.014], [0.12, -0.014], [0.148, 0.016], [-0.13, 0.014]], 0.094, 0.006), W, { y: -0.285, z: 0.05, rough: 0.5 }), ...[-0.09, -0.04, 0.05, 0.095].map(f => P(new THREE.CylinderGeometry(0.016, 0.011, 0.024, 6), 0x343a50, { y: -0.31, z: 0.05 - f })), ...[0, 1, 2].map(i => P(box(0.066, 0.012, 0.016), W, { y: -0.187 + i * 0.018, z: -0.01 + i * 0.019, rx: 0.75 })) ]) }] };
}
// The flip-flop: sole along z (toe forward), straps on top. Shared with whoever wants to throw it.
export function slipperParts(o = {}, k = 1) { const sole = [[0.145, 0.005], [0.13, 0.045], [0.08, 0.062], [-0.03, 0.042], [-0.09, 0.045], [-0.135, 0.022], [-0.135, -0.022], [-0.09, -0.042], [-0.03, -0.034], [0.08, -0.052], [0.13, -0.038]];
  const up = q => { const e = new THREE.Vector3(0, q * k, 0).applyEuler(new THREE.Euler(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ')); return { ...o, x: (o.x || 0) + e.x, y: (o.y || 0) + e.y, z: (o.z || 0) + e.z }; };
  const slab = (c, y, s) => P(board(sole.map(p => [p[0] * s * k, p[1] * s * k * 1.12]), 0.02 * k, 0.005 * k).rotateZ(HP), c, { ...up(y), rough: 0.55 }), strap = side => P(hose([[0, 0.012, -0.088], [side * 0.014, 0.046, -0.062], [side * 0.042, 0.05, -0.012], [side * 0.052, 0.01, 0.045]].map(q => q.map(v => v * k)), 0.0115 * k, 6, 4), 0xffc531, { ...o, rough: 0.4 });
  return [slab(0x2d7ff9, -0.012, 1.03), slab(0xff6b57, 0.005, 1), strap(1), strap(-1)]; }
// Big slingshot on a wooden stock. The bands are one mesh that only stretches along z.
const FORK = -0.44, POUCH = -0.03;
function slipper() {
  const W = 0xd08a48, WD = 0x8f5328, tip = 0.19, up = 0.375, cy = 0.235, D = POUCH - FORK, stock = [[-0.3, 0.13], [-0.34, 0.11], [-0.34, -0.03], [-0.29, -0.045], [-0.12, 0.03], [0.1, 0.045], [0.34, 0.05], [0.47, 0.06], [0.5, 0.09], [0.47, 0.125], [0.02, 0.125], [-0.12, 0.12]], bands2 = [];
  for (const s of [-1, 1]) for (const y of [0.0, 0.03]) bands2.push(P(rod(0.0095, [s * tip, up - 0.03 + y, 0], [s * 0.045, cy + (y - 0.015) * 1.1, D], 5), y ? 0xff5a4d : 0xe03f34, { rough: 0.45 }));
  return { len: 1.0, muzzle: [0, 0.26, -0.5], fat: 1, pull: D,
    body: merge([ P(board(stock, 0.085, 0.016), W, { low: WD, ...wood }), handle(W, WD, { y: -0.02, s: [0.95, 0.95, 0.9] }), ...trigger(PAL.teal), P(chunk(0.09, 0.17, 0.035, 0.012), PAL.teal, { y: 0.04, z: 0.342, rough: 0.7 }),
      ...[-1, 1].map(s => P(hose([[0, 0.06, FORK], [s * 0.03, 0.13, FORK], [s * 0.12, 0.2, FORK], [s * 0.18, 0.28, FORK], [s * tip, 0.415, FORK]], 0.036, 7, 6), W, { low: WD, ...wood })), P(ball(0.05, 8, 6), W, { y: 0.09, z: FORK, low: WD, ...wood }), // the fork
      ...[-1, 1].flatMap(s => [P(ball(0.042, 8, 5), 0xe6a763, { x: s * tip, y: 0.415, z: FORK, s: [1, 0.6, 1], ...wood }), P(new THREE.CylinderGeometry(0.043, 0.043, 0.058, 9), PAL.teal, { x: s * tip, y: up - 0.015, z: FORK, rough: 0.7 }), P(new THREE.CylinderGeometry(0.0435, 0.0435, 0.014, 9), PAL.yellow, { x: s * tip, y: up - 0.055, z: FORK, rough: 0.7 })]),
      ...[-0.25, -0.28, -0.31].map((z, i) => P(chunk(0.1, 0.098, 0.03, 0.01), i === 1 ? PAL.yellow : PAL.teal, { y: 0.085, z, rough: 0.8 })), // cloth where the left hand holds
      P(chunk(0.091, 0.026, 0.2, 0.01), PAL.teal, { y: 0.088, z: -0.06, rough: 0.6 }), ...[-0.12, -0.06, 0].map(z => P(box(0.094, 0.018, 0.018), PAL.yellow, { y: 0.088, z, rx: HP / 2 })), ...bolts([[0.043, 0.09, -0.4, 1], [-0.043, 0.09, -0.4, -1]], 0.018), P(hose([[0.042, 0.1, 0.24], [0.07, 0.03, 0.25], [0.06, -0.06, 0.24]], 0.006, 5, 4), PAL.white), P(star3(0.035, 0.016, 0.01), PAL.yellow, { x: 0.06, y: -0.075, z: 0.24, rz: -HP, rough: 0.4 }) ]),
    moves: [{ at: [0, 0, FORK], geo: merge(bands2) },
      (() => { const c = [P(cushion(0.13, 0.05, 0.085, 4, 7, [0x8a4c26, 0x8a4c26]), 0x8a4c26, { y: cy, z: 0.012, rx: 1.1, rough: 0.85 })], p = slipperParts({ y: cy + 0.03, z: -0.13, rx: 0.2, rz: 0.75 }, 1.15); return { at: [0, 0, POUCH], geo: merge([...c, ...p]), base: c[0].index.count }; })()] };
}
// A surprised fish: foam tub on its back, bubbles out of its mouth, tail that wags.
function bubble() {
  const M = 0x6fe0cf, MD = 0x2fb5ad, C = 0xfff3d8, F = 0xff7fb0, FD = 0xe0558f, N = 12, foam = [[0, 0.01, 0, 0.085], [0.066, -0.004, 0.034, 0.062], [-0.064, 0.0, 0.03, 0.066], [0.05, 0.004, -0.056, 0.06], [-0.045, -0.004, -0.062, 0.058], [0.012, 0.075, 0.012, 0.055]];
  const fin = (pts, c, low, o) => P(board(pts, 0.024, 0.007), c, { low, rough: 0.5, ...o });
  const skin = pipe([[0.0, 0], [0.035, 0.01], [0.075, 0.07], [0.125, 0.16], [0.152, 0.26], [0.156, 0.36], [0.138, 0.46], [0.102, 0.53], [0.086, 0.56], [0.07, 0.56], [0.045, 0.5], [0, 0.46]], N);
  return { len: 0.95, muzzle: [0, 0.2, -0.56], fat: 1,
    body: merge([ handle(F, FD, { y: -0.03 }), ...trigger(PAL.yellow), P(chunk(0.07, 0.05, 0.2, 0.016), FD, { y: 0.058, z: -0.05, rough: 0.5 }),
      P(skin, M, { y: 0.2, z: 0.16, rough: 0.25, by: (x, y, z, i) => { const row = Math.floor(i / 2) % 11; if (row > 8) return 0x8f2f55; if (row > 6) return F; return y < -0.052 ? C : Math.abs(z + 0.17) < 0.055 || Math.abs(z + 0.06) < 0.04 ? 0x4accc0 : M; } }),
      P(donut(0.092, 0.03, 5, 12), PAL.coral, { y: 0.2, z: -0.4, rough: 0.2 }), // lips
      ...[-1, 1].flatMap(s => [P(ball(0.055, 8, 6), 0xffffff, { x: s * 0.112, y: 0.285, z: -0.26, rough: 0.15 }), P(ball(0.032, 6, 4), PAL.navy, { x: s * 0.142, y: 0.292, z: -0.288, rough: 0.08 }), P(ball(0.011, 4, 3), 0xffffff, { x: s * 0.162, y: 0.309, z: -0.306, rough: 0.1 }), P(ball(0.026, 6, 3), 0xff9fb8, { x: s * 0.13, y: 0.185, z: -0.285, s: [0.4, 0.8, 1], rough: 0.8 }), // eyes and cheeks
        fin([[0.06, 0.0], [0.03, 0.05], [-0.06, 0.055], [-0.13, 0.02], [-0.09, -0.005], [-0.12, -0.05], [-0.04, -0.04]], F, FD, { x: s * 0.165, y: 0.15, z: -0.09, ry: -s * 0.35, rz: s * 0.45 })]),
      P(turn([[0.0, 0.325], [0.09, 0.33], [0.128, 0.36], [0.142, 0.405], [0.15, 0.408], [0.15, 0.42], [0.134, 0.42], [0.118, 0.385], [0, 0.375]], 12), PAL.yellow, { z: -0.055, rough: 0.3, by: bands([BD, B, B, PAL.coral, PAL.coral, PAL.coral, B, 0xbfeaff]) }), // tub
      ]),
    moves: [{ at: [0, 0.2, 0.14], geo: merge([fin([[0.03, 0.026], [-0.05, 0.06], [-0.15, 0.17], [-0.2, 0.17], [-0.165, 0.05], [-0.13, 0.0], [-0.165, -0.05], [-0.2, -0.14], [-0.15, -0.14], [-0.05, -0.055], [0.03, -0.026]], F, FD, {}), P(donut(0.034, 0.014, 5, 9), B, { z: -0.0, ...brass })]) },
      { at: [0, 0.4, -0.055], geo: merge(foam.map(([x, y, z, r], i) => P(ball(r, i ? 6 : 8, i ? 4 : 5), i % 3 === 1 ? 0xe2f8ff : 0xffffff, { x, y, z, rough: 0.35, low: 0xc4ecff }))) }],
    glass: { at: [0, 0.2, -0.47], geo: ball(0.1, 12, 8), tint: 'mix(vec3(.85,1.,1.),.55+.45*cos(vec3(0.,2.1,4.2)+f*7.+p.y*22.),.15+.7*f)' } };
}
const make = [water, cork, tomato, confetti, pillow, falafel, syrup, football, slipper, bubble], cache = [];
export const model = i => (cache[i] ||= make[i]());
// Things that fly.
let fly; const flat = g => { g.computeBoundingSphere(); return g; };
export function flying() {
  if (fly) return fly;
  const drop = turn([[0, -0.1], [0.036, -0.075], [0.052, -0.02], [0.046, 0.03], [0.022, 0.12], [0, 0.2]], 8); drop.rotateX(HP); // head forward (-Z), tail behind
  const roll = new THREE.PlaneGeometry(0.16, 0.1, 4, 1); { const p = roll.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 24) * 0.022); roll.computeVertexNormals(); } const back = roll.clone(); back.index.array.reverse(); { const n = back.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i)); }
  return fly = [P(drop, 0x35c4f5, { rough: 0.08, by: bands([0xffffff, 0x9fe8ff, 0x4fcfff, 0x35bdf7, 0x8fe2ff]) }), merge([P(pipe([[0.0, -0.07], [0.055, -0.065], [0.07, 0.06], [0.06, 0.078], [0.0, 0.08]], 10), 0xe0a76c, { rough: 0.95, low: 0xb67a45 }), P(donut(0.063, 0.013, 5, 12), PAL.coral, { rough: 0.6 }), P(hose([[0, 0, 0.07], [0.03, 0.02, 0.16], [-0.03, -0.02, 0.26], [0.03, 0.01, 0.36], [-0.01, 0.0, 0.46]], 0.009, 12, 4), PAL.white, { rough: 0.9 })]),
    flat(merge(tomatoParts(0.15, {}, 14, 9))), merge([P(roll, 0xffffff, { rough: 0.8 }), P(back, 0xffffff, { rough: 0.8 })]), merge([P(cushion(0.52, 0.22, 0.4, 11, 12), 0xfffdf6, { rough: 0.95 })]), balloonGeo(0.15)];
}
