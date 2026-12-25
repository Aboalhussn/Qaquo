// First person in the paint mode: the arms of the own painter and the six paint weapons, put into the shared rig of src/battle/fp/.
// createFirstPerson(parent, { createArm, calm }) -> { rig, seen, show(painter, team colour, weapon), fire(power), throwBomb(), hit(k), update(dt, camera, s), tip(out, camera), hide(), dispose() }
// s = { speed, air, yaw, pitch, charge 0..1, wind 0..1 (roller lifted), roll (m/s over the floor, 0 = not), tank 0..1, away (hands go down), bomb (held in the left hand) }
// The whole weapon sits in one group, `body`, and both hands ride on it, so every weapon may move as it likes and the hands stay where the grips were baked.
import * as THREE from 'three';
import { WEAPONS } from '../../shared/paint/config.js';
import { createRig, LET } from '../battle/fp/rig.js';
import { lens, glare, SLICE, NEAR } from '../battle/fp/material.js';
import { FINGERS, REST, matrices, HAND, BONES } from '../battle/fp/skeleton.js';
import { PALM } from '../battle/fp/poses.js';
import { model } from './arms/models.js';
import GRIPS from './fp-grips.js';
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, sm = t => { t = clamp(t); return t * t * (3 - 2 * t); }, damp = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt), E = new THREE.Euler(), TAN = Math.tan(26.5 * Math.PI / 180);
const turn = (q, x, y, z) => q.setFromEuler(E.set(x, y, z, 'YXZ'));
// rows [time, a, b, ...]: soft steps between
const along = (rows, t, out) => { let i = 1; while (i < rows.length - 1 && t > rows[i][0]) i++; const a = rows[i - 1], b = rows[i], k = sm((t - a[0]) / (b[0] - a[0])); for (let j = 1; j < a.length; j++) out[j - 1] = mix(a[j], b[j], k); return out; };

// ---- clothes, the same as in people/cast.js. gloves without finger ends: GLOVE[painter] = [right, left]
const WHITE = 0xf6f2ea, GLOVE = [[0x2a2c38, 0], [0x40465f, 0x40465f], [0x34384a, 0x34384a], [0, 0]];
const strap = (w, c, S) => { for (const s of S) for (let f = 1; f < 5; f++) w.ring(s, f, c); };
const LOOKS = [
  { skin: 0xdfa679, nail: 0xf3cfb2, to: 0.075, size: 1.02, worn: w => { strap(w, 0x23252f, 'R'); w.sleeve(0.046, 'T', { loose: 0.021, fold: 0.04, cuff: WHITE }); w.band(0.51, 0.3, 0.0225, 'T', 0.85); } }, // the wide band lengthens the sleeve for an upright phone
  { skin: 0xc98d62, nail: 0xe4b592, to: 0.07, size: 0.96, worn: w => { strap(w, 0x353a50, 'RL'); w.sleeve(0.04, 0xf2eee6, { loose: 0.018, fold: 0.042, cuff: WHITE, stripe: 'T' }); w.band(0.0605, 0.012, 0.0205, 'T', 0.85); w.band(0.51, 0.3, 0.0195, 0xf2eee6, 0.85); } },
  { skin: 0x8a5a3c, nail: 0xb98465, to: 0.07, size: 1.08, worn: w => { strap(w, 0x2b2f3f, 'RL'); w.sleeve(0.042, 'T', { loose: 0.02, fold: 0.04, cuff: 0x3a3f52, stripe: WHITE }); w.band(0.51, 0.3, 0.0215, 'T', 0.85); } },
  { skin: 0xf2c6a2, nail: 0xfadfcd, to: 0.08, size: 0.94, worn: w => { w.sleeve(0.05, 0xf6f2ea, { loose: 0.015, fold: 0.03, cuff: 0x2c3044 }); w.band(0.51, 0.3, 0.0165, 0xf6f2ea, 0.85); for (let i = 0; i < 12; i++) w.band(0.106 + i * 0.044, 0.022, 0.0212, 0x2c3044, 0.9); } },
];
const REST_IN = matrices(REST).map(m => m.invert());
// Cuts the glove out of the skin of the shared hand: everything up to a little behind the knuckles, and a badge in the team's colour on its back. Triangles on the line are split, so both edges are sharp.
function glove(mesh, colours, team, skinHex) {
  const g = mesh.geometry, A = ['position', 'normal', 'color', 'aMat', 'skinIndex', 'skinWeight'].map(k => [k, g.attributes[k].itemSize, Array.from(g.attributes[k].array)]), [P, N, C, M, J, W] = A.map(a => a[2]); let I = Array.from(g.index.array);
  const v = new THREE.Vector3(), skin = new THREE.Color(skinHex), tone = colours.map(c => new THREE.Color(c || 0)), T = new THREE.Color(team), lum = (r, g, b) => r * 0.35 + g * 0.5 + b * 0.15, base = lum(skin.r, skin.g, skin.b);
  for (let i = 0; i < M.length; i += 2) if (M[i] < 0.23 && M[i + 1] > 0.7) { M[i] = 0.86; M[i + 1] = 0; } // the hems: cloth, not gold
  // the point between two points, with the bones of both
  const between = (a, b, t) => { const n = P.length / 3; for (const [k, s, l] of A) if (k[0] !== 's') for (let q = 0; q < s; q++) l.push(mix(l[a * s + q], l[b * s + q], t)); const m = new Map(); for (const [i, f] of [[a, 1 - t], [b, t]]) for (let q = 0; q < 4; q++) { const w = W[i * 4 + q] * f; if (w > 0) m.set(J[i * 4 + q], (m.get(J[i * 4 + q]) || 0) + w); } const l = [...m].sort((x, y) => y[1] - x[1]).slice(0, 4), sum = l.reduce((x, y) => x + y[1], 0) || 1; for (let q = 0; q < 4; q++) { J.push(l[q]?.[0] || 0); W.push((l[q]?.[1] || 0) / sum); } return n; };
  // field < 0 = inside: gets the new colour
  function carve(field, colour) {
    const F = [], n = P.length / 3, made = new Map(), out = []; for (let i = 0; i < n; i++) F.push(field(i)); const edge = (a, b, side) => { const k = a < b ? `${a},${b},${side}` : `${b},${a},${side}`; let o = made.get(k); if (o === undefined) { const [x, y] = a < b ? [a, b] : [b, a]; made.set(k, o = between(x, y, F[x] / (F[x] - F[y]))); F.push(side); } return o; };
    for (let t = 0; t < I.length; t += 3) { const q = [I[t], I[t + 1], I[t + 2]], s = q.map(i => F[i] < 0), c = s[0] + s[1] + s[2]; if (c === 0 || c === 3) { out.push(...q); continue; } let o = s.findIndex(x => x === (c === 1)); const a = q[o], b = q[(o + 1) % 3], d = q[(o + 2) % 3], one = c === 1 ? -1 : 1; out.push(a, edge(a, b, one), edge(a, d, one), edge(a, b, -one), b, d, edge(a, b, -one), d, edge(a, d, -one)); }
    I = out; for (let i = 0; i < F.length; i++) if (F[i] < 0) colour(i, i < n);
  }
  const bone = i => { let b = 0, w = -1; for (let k = 0; k < 4; k++) if (W[i * 4 + k] > w) { w = W[i * 4 + k]; b = J[i * 4 + k]; } return b; }, isSkin = i => M[i * 2 + 1] < -0.5, inside = new Set();
  carve(i => { if (!isSkin(i)) return 1; let b = bone(i); const left = b >= BONES ? 1 : 0; if (!colours[left]) return 1; b -= left * BONES; if (b < 2) return -0.02; const f = ((b - 2) / 3) | 0, k = (b - 2) % 3; v.set(P[i * 3] * (left ? -1 : 1), P[i * 3 + 1], P[i * 3 + 2]).applyMatrix4(REST_IN[b - 2]); let d = -v.z; for (let q = 0; q < k; q++) d += FINGERS[f].len[q]; return d - (f ? 0.0215 : 0.045) || 1e-6; },
    (i, old) => { inside.add(i); const l = bone(i) >= BONES ? 1 : 0, c = tone[l], k = mix(0.5, 1, clamp(lum(C[i * 3], C[i * 3 + 1], C[i * 3 + 2]) / base, 0.3, 1)); C[i * 3] = c.r * k; C[i * 3 + 1] = c.g * k; C[i * 3 + 2] = c.b * k; M[i * 2] = 0.78; M[i * 2 + 1] = 0; if (old) for (let q = 0; q < 3; q++) P[i * 3 + q] += N[i * 3 + q] * 0.0011; });
  // the badge: a drop, round towards the fingers and pointed towards the wrist
  carve(i => { if (!inside.has(i) || N[i * 3 + 1] < 0.3) return 1; const x = Math.abs(P[i * 3]) < 0.05 ? P[i * 3] * (bone(i) >= BONES ? -1 : 1) - 0.003 : 1, z = P[i * 3 + 2] + 0.05, w = z > 0 ? 1 - z / 0.03 : 1; return w <= 0 ? 1 : (Math.hypot(x / (w ** 0.7 + 1e-3), Math.min(0, z)) - 0.0155) * 40 || 1e-6; }, i => { C[i * 3] = T.r; C[i * 3 + 1] = T.g; C[i * 3 + 2] = T.b; M[i * 2] = 0.5; });
  for (const [k, s, l] of A) g.setAttribute(k, k === 'skinIndex' ? new THREE.Uint16BufferAttribute(l, s) : new THREE.Float32BufferAttribute(l, s)); g.setIndex(I);
}
// ---- the paint material in the near slice of the arms: never in a wall, never cut, steady while the camera zooms
function near(root) {
  root.traverse(o => { if (!o.isMesh) return; o.userData.ownMaterial = true; const m = o.material; if (m.userData.near) return; m.userData.near = true; const old = m.onBeforeCompile, key = m.customProgramCacheKey();
    m.onBeforeCompile = (s, r) => { old(s, r); s.uniforms.uLens = lens; s.vertexShader = 'uniform float uLens;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>\ngl_Position.xy*=uLens; gl_Position.z=-gl_Position.w+${SLICE.toFixed(3)}*(gl_Position.w-${NEAR.toFixed(3)});`); }; m.customProgramCacheKey = () => key + 'near'; m.needsUpdate = true; });
}
// Stocks and cells that reach back towards the eye are pushed together, or they would fill the corner: [from metres behind the grip, how much is left of it, girth]
const SHORT = [[0.1, 0.62], [0.085, 0.55], [0.05, 0.62], [0.1, 0.6], [0.12, 0.35, 0.8], [0.03, 0.75]], cut = new Map();
function shorten(m, w) { const g0 = m.geometry; if (!cut.has(g0)) { const g = g0.clone(), p = g.attributes.position = g0.attributes.position.clone(), [z0, k, r] = SHORT[w]; for (let i = 0; i < p.count; i++) { const z = p.getZ(i); if (z <= z0) continue; p.setZ(i, z0 + (z - z0) * k); if (w === 4) p.setXY(i, p.getX(i) * r, p.getY(i) * r); } cut.set(g0, g); } m.geometry = cut.get(g0); }
// The bomb for the hand: the same shape, smaller, its team colour written into the vertices because the rig gives it the material of the arms.
function handBomb(team) {
  const g = model(8, false).body.clone(), C = g.attributes.color = g.attributes.color.clone(), K = g.attributes.aMat, M = new Float32Array(C.count * 2), T = new THREE.Color(team), c = new THREE.Color();
  for (let i = 0; i < C.count; i++) { const k = K.getZ(i); c.fromBufferAttribute(C, i); if (k === 1) c.multiply(T); if (k === 2) c.copy(T); if (k === 3) c.copy(T).multiplyScalar(K.getW(i) > 0.86 ? 1.25 : 0.75 + 0.25 * K.getW(i)); C.setXYZ(i, c.r, c.g, c.b); M[i * 2] = k === 3 ? 0.08 : K.getX(i); M[i * 2 + 1] = k === 2 ? 2 : k === 3 ? 0 : K.getY(i); }
  g.setAttribute('aMat', new THREE.BufferAttribute(M, 2)); g.rotateX(0.5).scale(0.42, 0.42, 0.42); const o = new THREE.Mesh(g); o.name = 'fp-bomb'; o.visible = false; return o;
}

// The charge for its owner's eyes: three rings on the barrel light up one after the other, then a drop of light swells at the mouth.
function chargeLight(root, team) {
  const g = new THREE.Group(), T = new THREE.Color(team), light = (geo, z, o) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: T, toneMapped: false, ...o })); m.position.set(0, 0.1, z); m.visible = false; g.add(m); return m; }, ringOf = r => new THREE.TorusGeometry(r, 0.0042, 8, 28), rings = [[0.5, 0.037], [0.64, 0.0355], [0.77, 0.033]].map(([f, r]) => light(ringOf(r), -f, {})), ball = light(new THREE.SphereGeometry(1, 16, 12), -0.925, {}), disc = new THREE.CircleGeometry(1, 32), halo = light(disc, -0.92, { transparent: true, opacity: 0.8, depthWrite: false, vertexColors: true }), hot = T.clone().lerp(new THREE.Color(0xffffff), 0.55); disc.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: 34 }, (_, i) => [1, 1, 1, i ? 0 : 1]).flat(), 4)); root.add(g);
  return { set(c, time) { rings.forEach((m, i) => { const k = clamp((c - i * 0.27) / 0.2); m.visible = k > 0.02; m.scale.setScalar(0.96 + 0.06 * k); m.material.color.copy(T).lerp(hot, c > 0.97 ? 0.5 + 0.5 * Math.sin(time * 26) : 0.15); }); ball.visible = halo.visible = c > 0.05; ball.scale.setScalar(0.006 + 0.016 * c); ball.material.color.copy(hot); halo.scale.setScalar((0.02 + 0.075 * c) * (1 + 0.1 * Math.sin(time * 31) * c)); }, dispose() { g.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); } };
}

// ---- the six weapons. view: see VIEW in rig.js and the top of battle/fp/guns.js. move(o, s, dt) = own motion: o.body, o.arm (shaft in its joint), o.t seconds since the shot
const LONG = [-0.055, -0.03, 0.03, -0.24, 0.66, 0.24], six = [0, 0, 0, 0, 0, 0];
const body = (o, r) => { o.body.position.set(r[0], r[1], r[2]); turn(o.body.quaternion, r[3], r[4], r[5]); };
const DEF = [
  { // sprayer: short knocks, the nozzle shakes
    view: { hip: [0.15, -0.235, -0.5], tilt: [0.07, 0.1, 0.05], back: 0.02, up: 0.022, side: 0.014, roll: 0.03, stiff: 380, brake: 27, weight: 1, run: LONG },
    move(o, s, dt) { o.buzz = damp(o.buzz || 0, o.t < 0.16 ? 1 : 0, 18, dt); const b = o.buzz * o.k; o.body.position.set(Math.sin(o.time * 83) * 0.0012 * b, Math.sin(o.time * 67) * 0.0012 * b, 0); turn(o.body.quaternion, Math.sin(o.time * 71) * 0.004 * b, 0, Math.sin(o.time * 59) * 0.008 * b); } },
  { // roller: the drum low in front, lifted high, flung down, or rolling on the floor
    view: { hip: [0.155, -0.215, -0.47], tilt: [0.02, 0.04, 0.02], back: 0.02, up: 0.05, side: 0.01, roll: 0.03, stiff: 150, brake: 16, weight: 1.1 },
    move(o, s, dt) {
      const on = s.roll ? 1 : 0; o.down = damp(o.down || 0, on, on ? 15 : 9, dt); o.lift = damp(o.lift || 0, s.wind ? 1 : 0, s.wind ? 13 : 30, dt); const flat = -0.34 - s.pitch * 0.85, rest = clamp(-0.3 - s.pitch * 0.35, -0.42, -0.12);
      let p = mix(rest + 0.012 * Math.sin(o.time * 1.7) * o.k, clamp(flat, -0.44, -0.07), o.down), y = mix(0.09, 0.075, o.down), w = 0; if (o.t < 0.62) { along(FLING, o.t, six); w = six[1]; p = mix(p, six[0], w); }
      p = mix(p, 1.18, o.lift); o.p = w > 0.5 ? p : damp(o.p ?? p, p, 26, dt); turn(o.arm.quaternion, o.p, y + (o.wide - 1) * 0.12, 0); o.arm.scale.x = mix(0.72, 1, o.wide);
      const j = on * o.k * Math.min(1, s.roll / 5); o.body.position.set(-0.012 * o.down, 0.05 * o.lift + (o.t < 0.4 ? -0.03 * Math.sin(o.t / 0.4 * Math.PI) : 0) + Math.sin(o.time * 41) * 0.0012 * j, 0.06 * o.lift - 0.03 * o.down - (o.t < 0.4 ? 0.05 * Math.sin(o.t / 0.4 * Math.PI) : 0)); turn(o.body.quaternion, 0.24 * o.lift - (o.t < 0.4 ? 0.2 * Math.sin(o.t / 0.4 * Math.PI) : 0), 0, Math.sin(o.time * 33) * 0.004 * j);
    } },
  { // charger: comes up to the eye line while the light runs down the barrel, trembles when full
    view: { hip: [0.15, -0.25, -0.48], tilt: [0.045, 0.085, 0.05], eye: [-0.095, 0.288, 0.02], gap: 0.36, back: 0.075, up: 0.1, side: 0.015, roll: 0.05, stiff: 140, brake: 15, weight: 1.15, run: LONG },
    move(o, s) { const c = s.charge, f = clamp((c - 0.9) * 10) * o.k; o.body.position.set(Math.sin(o.time * 61) * 0.0009 * f, Math.sin(o.time * 47) * 0.0009 * f, 0.02 * sm(c)); turn(o.body.quaternion, 0.075 * sm(c * 1.5), 0.085 * sm(c * 1.5), 0.1 * sm(c * 1.5)); } },
  { // blaster: one heavy knock, the front climbs and sinks back
    view: { hip: [0.17, -0.29, -0.53], tilt: [0.06, 0.1, 0.05], back: 0.1, up: 0.105, side: 0.025, roll: 0.09, stiff: 140, brake: 14, weight: 1.3, run: LONG },
    move(o) { if (o.t < 0.7) body(o, along(HEAVE, o.t, six)); else body(o, ZERO); } },
  { // brush: quick cuts from side to side, or laid down on the floor
    view: { hip: [0.16, -0.24, -0.5], tilt: [0.02, 0.03, 0.03], back: 0.004, up: 0.012, side: 0.02, roll: 0.03, stiff: 200, brake: 18, weight: 0.9 },
    move(o, s, dt) {
      const cut = o.t < 0.34, on = s.roll && !cut ? 1 : 0; o.down = damp(o.down || 0, on, on ? 16 : 10, dt); const e = sm(o.t / 0.14), back = sm((o.t - 0.17) / 0.17), side = o.side;
      const flat = clamp(-0.36 - s.pitch * 0.85, -0.46, -0.04), rest = clamp(-0.1 - s.pitch * 0.25, -0.22, 0) + 0.015 * Math.sin(o.time * 1.8) * o.k; let p = mix(rest, flat, o.down), y = mix(mix(0.3, 0.46, o.wide), mix(0.16, 0.24, o.wide), o.down);
      if (cut) { const a = side * (0.72 - 1.4 * e) * mix(0.5, 1, o.wide) + 0.1; y = mix(a, y, back); p = mix(-0.12 - 0.16 * Math.sin(Math.PI * e), p, back); }
      const k = cut ? 60 : 13; o.p = damp(o.p ?? p, p, k, dt); const was = o.y ?? y; o.y = damp(was, y, k, dt); const v = clamp((o.y - was) / Math.max(dt, 0.004) * 0.012, -0.16, 0.16); turn(o.arm.quaternion, o.p, o.y, 0);
      o.bx = damp(o.bx || 0, v, 20, dt); o.by = damp(o.by || 0, on ? 0.13 + 0.012 * Math.sin(o.time * 26) : cut ? 0.05 : -0.01, 14, dt); o.arm2.bend.value.set(o.bx, o.by, Math.abs(o.by) * 0.35 + Math.abs(o.bx) * 0.2);
      const h = cut ? 1 - back : 0; turn(o.body.quaternion, -0.05 * h * Math.sin(Math.PI * e), (o.y - 0.2) * 0.28 * h, (o.y - 0.2) * -0.35 * h); o.body.position.set(-(o.y - 0.2) * 0.05 * h, 0.015 * h, -0.03 * Math.sin(Math.PI * e) * h);
    } },
  { // bucket: dips, heaves the wave out, comes back with the paint still swinging
    view: { hip: [0.205, -0.32, -0.56], tilt: [0.03, 0.1, 0.05], back: 0.01, up: 0.03, side: 0.01, roll: 0.03, stiff: 150, brake: 15, weight: 1.25, run: LONG },
    move(o, s, dt) {
      if (o.t < 0.72) body(o, along(SLOSH, o.t, six)); else body(o, ZERO); if (!o.pool) return; o.sv = (o.sv || 0) + (-(o.sl || 0) * 90 - (o.sv || 0) * 5 + clamp((s.yaw - (o.ly ?? s.yaw)) / Math.max(dt, 0.004), -6, 6) * 6 + (o.t < 0.05 ? 60 : 0)) * dt; o.ly = s.yaw; o.sl = clamp((o.sl || 0) + o.sv * dt, -0.32, 0.32);
      o.pool.rotation.z += o.sl * o.k; o.pool.rotation.x += (0.05 * Math.sin(o.time * 5.2) * Math.min(1, s.speed / 5) + o.sl * 0.35) * o.k;
    } },
];
const ZERO = [0, 0, 0, 0, 0, 0];
const FLING = [[0, 1.1, 1], [0.1, -0.52, 1], [0.2, -0.46, 1], [0.62, -0.3, 0]]; // pitch of the shaft, how much it counts
const HEAVE = [[0, 0, 0, 0, 0, 0, 0], [0.05, 0, 0.012, 0.035, 0.1, 0, -0.05], [0.2, 0, 0.004, 0.02, 0.05, 0, -0.02], [0.38, 0, -0.008, 0, -0.035, 0, 0.01], [0.7, 0, 0, 0, 0, 0, 0]];
const SLOSH = [[0, 0, -0.02, 0.05, -0.16, 0.05, 0.05], [0.1, 0.01, 0.02, -0.1, 0.2, -0.06, -0.12], [0.2, 0.01, 0.022, -0.08, 0.22, -0.06, -0.16], [0.42, 0, -0.012, 0.01, -0.06, 0, 0.03], [0.72, 0, 0, 0, 0, 0, 0]];
const BOMB = { p: [-0.15, -0.105, -0.36], r: [0.35, -0.3, 1.9] }; // where the left hand holds the bomb before the throw

export function createFirstPerson(parent, { createArm, calm = false } = {}) {
  let rig = null, worn = '', id = -1, team = 0, away = 1, bomb = null, bombK = 0, thrown = 9, tint = 0; const items = {}, use = { charge: 0, tank: 1, roll: false, fire: false, yaw: 0, ground: 0 }, S = { speed: 0, air: false, zoom: 0, yaw: 0, pitch: 0, charge: 0, wind: 0, roll: 0, tank: 1 };
  const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), va = new THREE.Vector3(), vb = new THREE.Vector3(), mi = new THREE.Matrix4(), OFF = new THREE.Vector3(0, -0.052, -0.098).multiplyScalar(HAND);
  function make(w) {
    const G = GRIPS[WEAPONS[w].key].hand, D = DEF[w], a = createArm(w, team, { quality: 'high' }), root = new THREE.Group(), body = new THREE.Group(); root.add(body); body.add(a.root); const lit = w === 2 ? chargeLight(a.root, team) : null; near(a.root);
    const inside = a.root.children[0], arm = inside.children.find(o => o.isGroup) || null, pool = w === 5 ? inside.children.find(o => o.isMesh && o !== inside.children[0]) : null; shorten((w === 4 ? arm : inside).children.find(q => q.isMesh), w); let mat = null; a.root.traverse(o => { if (o.isMesh) mat ||= o.material; });
    const o = { arm2: { bend: mat.userData.u?.uBend || { value: new THREE.Vector3() } }, body, arm, pool, time: 0, t: 9, k: calm ? 0 : 1, wide: 1, side: 1 }, L = { p: [...G.L.p], q: [...G.L.q], a: [...G.L.a] };
    // the right hand rides on the body, the left on the shaft or the body, and leaves it for a bomb
    const hold = () => { va.fromArray(G.L.p); qa.fromArray(G.L.q); if (arm) { va.applyQuaternion(arm.quaternion).add(arm.position); qa.premultiply(arm.quaternion); } va.applyQuaternion(body.quaternion).add(body.position); qa.premultiply(body.quaternion); const e = sm(bombK);
      if (e > 0) { const h = rig.root.children.find(c => c.isGroup && c.children.includes(root)); if (h) { mi.compose(h.position, h.quaternion, vb.set(1, 1, 1)).invert(); vb.set(BOMB.p[0] * mix(0.95, 1, o.wide), BOMB.p[1] - 0.03 * (1 - o.wide) - 0.12 * Math.sin(e * Math.PI) * (1 - e), BOMB.p[2]).applyMatrix4(mi); turn(qb, ...BOMB.r).premultiply(h.quaternion.clone().invert()); va.lerp(vb, e); qa.slerp(qb, e); } }
      va.toArray(L.p); qa.toArray(L.q); for (let i = 0; i < 20; i++) L.a[i] = mix(G.L.a[i], PALM[i], e); };
    const item = { id: w, o, root, muzzle: a.muzzle, moves: [body], state: { shot: 9, re: 1, left: 1 }, holds: { R: { ...G.R, on: 0 }, L }, view: D.view, trigger: true, tint: team, paint: a, lit,
      update(dt) { o.time += dt; o.t += dt; item.state.shot = o.t; use.charge = S.charge; use.tank = S.tank; use.roll = S.roll || false; use.yaw = S.yaw; a.update(dt, use); D.move(o, S, dt); lit?.set(S.charge, o.time); hold(); }, rest() {} };
    return item;
  }
  const dress = (char, color) => { const k = char + '|' + color; if (worn === k) return; if (worn && color !== team) for (const w in items) { items[w].root.removeFromParent(); items[w].paint.dispose(); items[w].lit?.dispose(); delete items[w]; } if (color !== team) id = -1; worn = k; team = color; const L = LOOKS[char % LOOKS.length]; if (rig) rig.dress(L, color); else rig = createRig(parent, { look: L, team: color, calm }); glove(rig.arms.mesh, GLOVE[char % GLOVE.length], color, L.skin); };
  const api = {
    get rig() { return rig; }, get seen() { return !!rig?.root.visible; }, get on() { return id >= 0; }, get item() { return rig?.item; },
    show(char, color, w) { dress(char, color); if (id === w) return false; if (id < 0) away = 0.6; id = w; rig.show(items[w] ||= make(w)); return true; },
    fire(power = 1) { const i = rig?.item; if (!i) return; i.paint.kick(0); i.o.t = 0; i.o.side = -i.o.side; i.state.shot = 0; rig.fire(); if (power > 0.9 && i.id === 2) rig.hit(-0.25, 0); },
    throwBomb() { if (!rig) return; hand(); thrown = 0; bombK = Math.min(bombK, 0.4); rig.toss(bomb); },
    hit(k = 0.5, side = 0) { rig?.hit(k, side); },
    hide() { rig?.hide(); if (bomb) bomb.visible = false; away = 1; bombK = 0; id = -1; },
    update(dt, camera, s) {
      if (!rig?.item) return; Object.assign(S, s); S.roll = s.roll || 0; const o = rig.item.o, tv = Math.max(TAN, 0.4 / camera.aspect); o.wide = clamp((tv * camera.aspect / (TAN * 1.78) - 0.45) / 0.55); S.zoom = rig.item.id === 2 && S.charge > 0 ? sm(S.charge * 1.6) * 0.98 : 0; S.speed = s.speed;
      away = damp(away, s.away ? 1 : 0, s.away ? 15 : 11, dt); if (s.away && away > 0.985) { if (rig.root.visible) { rig.root.visible = false; } return; } if (!rig.root.visible) { rig.root.visible = true; away = 1; }
      thrown += dt; bombK = damp(bombK, s.bomb && thrown > 0.4 ? 1 : 0, s.bomb ? 13 : 16, dt); if (bombK < 0.002) bombK = 0; rig.update(dt, camera, S);
      if (S.charge > 0.05 && !calm) { rig.item.muzzle.getWorldPosition(va).applyMatrix4(camera.matrixWorldInverse); glare.value.set(va.x, va.y, va.z, Math.max(glare.value.w, S.charge * 0.55)); glare.color.value.set(team); }
      if (!bomb) { if (s.bomb) hand(); } else { if (thrown > LET) bomb.visible = bombK > 0.2 && thrown > 0.4; if (bomb.visible) { rig.arms.mesh.skeleton.bones[BONES + 1].matrixWorld.decompose(va, qa, vb); bomb.quaternion.copy(qa); bomb.position.copy(OFF).applyQuaternion(qa).add(va); bomb.scale.setScalar(0.8); } } // it sits in the hand, wherever the rig has put that
      if (away > 0.002) { const d = away; va.set(0.03 * d, -0.42 * d, 0.04 * d).applyQuaternion(camera.quaternion); rig.root.position.add(va); rig.root.quaternion.multiply(turn(qa, -0.35 * d, 0, -0.12 * d)); rig.root.updateMatrixWorld(true); }
    },
    // where the muzzle is seen, for shots that start before the hands are drawn again: the rig is first put where the camera is now
    tip(out, camera) { rig.root.position.copy(camera.position); rig.root.quaternion.copy(camera.quaternion); rig.root.updateMatrixWorld(true); return rig.tip(out, camera); },
    dispose() { rig?.dispose(); for (const w in items) { items[w].paint.dispose(); items[w].lit?.dispose(); delete items[w]; } bomb?.geometry.dispose(); bomb = null; rig = null; worn = ''; id = -1; away = 1; },
  };
  function hand() { if (bomb && tint === team) return; if (bomb) { bomb.removeFromParent(); bomb.geometry.dispose(); } tint = team; bomb = handBomb(team); rig.root.add(bomb); bomb.material = rig.arms.mesh.material; bomb.frustumCulled = false; }
  return api;
}
