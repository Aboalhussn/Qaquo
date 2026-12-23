// The five launchers and the balloon, built once and shared by everybody who holds one.
// Each: { body, moves: [{ geo, at }], tank?, muzzle, len }. Grip at the origin, forward -Z.
import * as THREE from 'three';
import { PAL } from '../../world/core/palette.js';
import { P, merge, chunk, turn, pipe, rod, hose, ball, donut, board, cushion, bands, tomatoParts } from './parts.js';
export const TINT = { water: 0x19b4e6, cork: 0xffb52e, tomato: 0xff4f34, confetti: 0xff5fa8, pillow: 0x8a6cff, balloon: 0x2d7ff9, health: 0x39c06b };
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
const make = [water, cork, tomato, confetti, pillow], cache = [];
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
