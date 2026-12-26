// First person view of the bomb mode: the camera, two hands, the own legs, the bomb in the hands, the mark where a jump comes down. Knows no rules and no HUD.
// const eyes = createEyes({ scene, camera, renderer, char, look, quality, calm, yard }) ; yard (getYard's) is wanted: hands on walls and edges and the landing mark ask it.
// Every frame, after the walker moved: const { done, step } = eyes.update(dt, v) with v = { w, x, y, z, yaw, pitch, speed, bomb: null | { n, left, since }, flying,
// near: null | { x, y, z, d }, stunned, over, lost, won, t, shape, scared }. x y z = the feet between two steps of the walker, not smoothed (done in here);
// shape = what stepRunner got (null while the map is whole); scared 0..1 = a holder is close behind (may be left out). step = true in the frame a foot comes down.
// eyes.event(name, data): got { from, how }, gave { to, how }, throw, home, jump, land { v }, slide, climb { up }, use { key }, star, box, pushed { x, z }, boom { mine }, tick.
// done = true: my own flight after the bang is over (2.4 s), show another camera and call dispose() or stop calling update().
import * as THREE from 'three';
import { BODY } from '../../../shared/bomb/config.js';
import { rayHit } from '../../../shared/bomb/sim.js';
import { paletteOf } from '../cast/table.js';
import { createBombModel } from '../bomb-model.js';
import { Body, coarse } from './kit.js';
import { buildHand, FAT } from './hands.js';
import { buildLeg, buildTrunk, buildCan, SOLE } from './body.js';
import { createSkin, createLight } from './skin.js';
import { Bones, links, REST_INV, FORE, HAND, UPPER, CUFF, SIDE, THIGH, SHIN, FOOT, TOE, LEG, LEGS, TORSO, TAIL, ARM } from './bones.js';
import { HANDS as H, Pose, Spring, cupOf, facing, joint, along, clamp, mix, sm, ss, damp, wrapA } from './poses.js';
import { createMark, createShade } from './ground.js';
import { createOverlay } from './overlay.js';
import { createDust } from './dust.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), D = Math.PI / 180, TAU = Math.PI * 2, one = V(1, 1, 1);
export const FOV = 74, FOV_FAST = 84, ARMS = Math.tan(29 * D), BALL = 0.60, RB = 0.17 * BALL; // angles of view; size of the bomb in the own hands
const TWO = [0, 1], STRIDE = 2.25, FLY = 2.4, LONG = { got: 0.75, gave: 0.72, throw: 0.55, home: 0.3, push: 0.55, spring: 0.5, smoke: 0.6, star: 0.42, box: 0.38, pushed: 0.5 };
const MX = new THREE.Matrix4().makeScale(-1, 1, 1);

export function createEyes({ scene, camera, char = 0, look = null, quality = 'high', calm = false, yard = null }) {
  const low = quality === 'low', P = paletteOf(char, look), L = createLight(), root = new THREE.Group(); root.name = 'eyes'; scene.add(root); if (P.patina) L.uSecond.value.set(P.patina);
  // ---- the body: one mesh
  const B = new Body(), ends = []; coarse(quality === 'medium' ? 0.66 : 1, () => { // hands, then what is seen only now and then: the smoke can (it has a bone nobody else needs), legs and trunk. `ends` = how much of the list to draw
    buildHand(B, P, low); B.base = SIDE; B.flip = true; buildHand(B, P, low); ends.push(B.idx.length); B.base = 0; for (const s of [0, 1]) { B.flip = !!s; buildCan(B, low, s * LEG + TOE); } ends.push(B.idx.length); B.lens = 0; for (const s of [0, 1]) { B.base = s * LEG; B.flip = !!s; buildLeg(B, P, low); } B.base = 0; B.flip = false; buildTrunk(B, P, low); ends.push(B.idx.length); }); let part = 0;
  const skin = createSkin(L, low), bones = new Bones(), mesh = new THREE.SkinnedMesh(B.build(), skin); mesh.bindMode = 'detached'; mesh.bind(bones, new THREE.Matrix4()); mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; mesh.renderOrder = 4; root.add(mesh);
  const held = new THREE.Group(); held.matrixAutoUpdate = false; root.add(held); let bomb = null, bombs = [null, null]; const ballOf = n => (bombs[n] ||= (() => { const b = createBombModel({ n, quality, close: L }); b.root.scale.setScalar(BALL); b.mesh.renderOrder = 4; b.mesh.frustumCulled = false; b.sparks.renderOrder = 7; b.root.visible = false; held.add(b.root); return b; })()); ballOf(0);
  const mark = createMark(calm), shade = low ? null : createShade(P), over = createOverlay(), dust = createDust(low), lamp = low ? null : new THREE.PointLight(0xffa040, 0, 5.5, 1.6); root.add(mark.mesh, over.mesh, dust.mesh); if (shade) root.add(shade.mesh); if (lamp) { lamp.castShadow = false; root.add(lamp); }
  // light of the place
  let sun = null, hemi = null, lookAt = 0; const findLight = () => { let top = scene; while (top.parent) top = top.parent; top.traverseVisible(o => { if (o.isDirectionalLight && (!sun || o.castShadow)) sun = o; if (o.isHemisphereLight) hemi = o; }); if (sun) L.uSunC.value.copy(sun.color).multiplyScalar(0.8); if (hemi) { L.uSky.value.copy(hemi.color); L.uGround.value.copy(hemi.groundColor); } };
  // ---- state
  const fat = FAT[P.hand.kind] || 1, CUP = cupOf(fat, RB), hands = [new Pose(), new Pose()], now = [new Pose(), new Pose()], tmp = new Pose(), tmp2 = new Pose(), links12 = Array.from({ length: 12 }, () => new THREE.Matrix4());
  const dip = new Spring(190, 17), tipX = new Spring(150, 16), tipZ = new Spring(130, 14), wobX = new Spring(120, 13), wobY = new Spring(120, 13), cuffs = [new Spring(210, 11), new Spring(210, 11)], ballP = V(0.1, -0.2, -0.42), ballQ = Q(), ballTo = V(), ballR = new THREE.Euler(0, 0, 0, 'YXZ');
  let warm = 3, first = true, t = 0, ph = 0, run = 0, air = 0, airT = 0, wasAir = false, sl = 0, crouch = 0, cl = 0, wall = 0, hold = 0, near = 0, wait = 0, lookDown = 0, roll = 0, fov = FOV, feetY = 0, eye = BODY.eye, px = 0, pz = 0, vf = 0, vs = 0, lastYaw = 0, lastPitch = 0, wasBall = null, act = null, actT = 9, actD = null, won = 0, scare = 0, boom = null, flash = 0, hot = 0, sunny = 1, sunAt = 0, slideYaw = 0, footWas = 0, wallD = 1, nBomb = 0, out = { done: false, step: false }, dustAt = 0, tossT = 0, tossing = 0, vy = 0, thump = 0;
  const climb = { on: false, x: 0, y: 0, z: 0, dx: 0, dz: 0, u: 0, h: 1 }, shadeS = { on: false }, headAt = V(), q = Q(), q2 = Q(), e = new THREE.Euler(0, 0, 0, 'YXZ'), a = V(), b = V(), c = V(), up = V(), m = new THREE.Matrix4(), m2 = new THREE.Matrix4(), m3 = new THREE.Matrix4(), view = new THREE.Matrix4(), toBody = Q(), wrist = V(), shoulder = V(), elbow = V(), side = V(), nearAt = V(), fromAt = V(0, -0.1, -1), wallAt = [V(), V()], lensOf = { arms: ARMS, k: 1 };
  const start = (name, data = null) => { act = name; actT = 0; actD = data; };
  // a place of the world as the hands see it: right in the picture, although they have an angle of view of their own
  const seen = (o, x, y, z) => { o.set(x, y, z).applyMatrix4(view); const k = 1 / L.uLens.value; o.x *= k; o.y *= k; return o; };
  const dirOf = (o, x, z) => { const s = Math.sin(lastYaw), k = Math.cos(lastYaw), l = Math.hypot(x, z) || 1; x /= l; z /= l; return o.set(x * k - z * s, 0, x * s + z * k); }; // world direction -> right, -, back (camera without pitch)

  // ---- where the hands want to be. i = 0 right, 1 left; both are said for the right side
  function free(o, i, v, sx) { // no bomb: swinging in the run, balance in the air, fright
    const s = i ? -1 : 1, sw = Math.sin(ph) * s, fw = Math.cos(ph) * s, br = Math.sin(t * 1.7 + i) * 0.0035;
    o.p.set(0.268 * sx, -0.232 + br, -0.42); facing(o.q, -0.42, -0.90, -0.10, -0.16, 0.30, -0.93); o.a.set(H.relax);
    const an = 0.80 + 0.42 * sw; tmp.p.set((0.232 - 0.050 * Math.max(0, sw)) * sx, -0.226 + 0.054 * sw, -0.40 - 0.085 * sw); facing(tmp.q, -0.86, -0.48, 0.05 - 0.2 * sw, -0.22 - 0.16 * Math.max(0, sw), Math.sin(an), -Math.cos(an)); tmp.a.set(H.fist); tmp.bend(H.loose, 0.35); o.to(tmp, run);
    if (air > 0.01) { const fall = ss(1, -9, vy); tmp.set((0.240 + 0.05 * fall) * sx, -0.188 + 0.045 * fall + Math.sin(t * 6 + i * 2.2) * 0.007, -0.47 + 0.05 * i, 0.28 + 0.12 * fall, 0.16 - 0.25 * fall, -0.42, H.open); tmp.bend(H.wide, fall); o.to(tmp, air); }
    if (scare > 0.01) { const g = Math.sin(t * 2.3) > 0.75 ? 1 : 0; o.p.y += 0.02 * scare + 0.004 * Math.sin(t * 31 + i) * scare; o.p.x -= 0.018 * scare * g; o.bend(H.fist, 0.35 * scare); }
    if (wall > 0.01) { tmp.p.copy(wallAt[i]); if (i) tmp.p.x *= -1; tmp.p.z += 0.03; facing(tmp.q, 0, -0.1, -1, 0.10, 1, -0.1); tmp.a.set(H.flat); tmp.p.y -= 0.085; o.to(tmp, wall); }
    if (sl > 0.01) { if (i) tmp.set(0.345 * sx, -0.215 + 0.004 * Math.sin(t * 47), -0.48, -0.10, 0.45, -0.10, H.open); else tmp.set(0.262 * sx, -0.158 + 0.006 * Math.sin(t * 9), -0.47, 0.62, -0.10, -0.45, H.open); o.to(tmp, sl); } // one trails on the ground, one keeps the balance
  }
  function cup(o, x, y, z, nx, ny, nz, fx, fy, fz, loose = 0) { facing(o.q, nx, ny, nz, fx, fy, fz); o.p.copy(CUP.c).applyQuaternion(o.q).negate(); o.p.x += x; o.p.y += y; o.p.z += z; o.a.set(CUP.a); if (loose) o.bend(H.open, loose); }
  function around(o, i, loose = 0) { const s = i ? -1 : 1, x = ballP.x * s; if (i) cup(o, x, ballP.y, ballP.z, -0.95, 0.24, -0.20, 0.02, 0.74, -0.67, loose); else cup(o, x, ballP.y, ballP.z, -0.86, 0.46, -0.22, -0.02, 0.60, -0.80, loose); }
  function carrying(v, sx, dt, left) { // the bomb and both hands on it
    const n = near, j = Math.sin(ph), tw = Math.abs(Math.sin(ph)); ballTo.set(0.092 * sx, -0.178, -0.435); ballR.set(-0.14, Math.PI - 0.20, 0.06);
    ballTo.x += run * 0.020 * j; ballTo.y += run * (0.014 * tw - 0.004) + Math.sin(t * 1.7) * 0.003; ballR.z = run * 0.10 * j; ballTo.y -= 0.02 * run; if (air) { ballTo.y += air * clamp(-vy * 0.006, -0.03, 0.045); } if (sl > 0) { ballTo.x += 0.02 * sl; ballTo.y += 0.035 * sl; ballR.z -= 0.25 * sl; }
    around(hands[0], 0); around(hands[1], 1);
    // nervous: from one hand to the other and back
    const want = left < 15000 && left > 1400 && n < 0.2 && !act && sl < 0.3 && cl < 0.1 ? 1 : 0; tossing = damp(tossing, want, 6, dt); const beat = left < 6000 ? 0.44 : 0.62; tossT = want || tossing > 0.05 ? tossT + dt / beat : 0;
    let u = 0, fl = 0; if (tossing > 0.01) { const k = tossT % 2, go = k < 1 ? k : k - 1, fw = sm(clamp((go - 0.22) / 0.56, 0, 1)), a0 = k < 1 ? 0 : 1; u = a0 ? 1 - fw : fw; fl = Math.sin(clamp((go - 0.22) / 0.56, 0, 1) * Math.PI); ballTo.x += tossing * mix(0.055, -0.150, u) * sx; ballTo.y += tossing * (0.052 * fl - 0.004); ballR.z += tossing * (u - 0.5) * -0.7; }
    if (left < 1000) { const k = ss(1000, 850, left); ballTo.x += k * (0.05 * Math.sin(t * 34)); ballTo.y += k * (0.05 + 0.032 * Math.sin(t * 41)); ballTo.z -= k * 0.02; ballR.z += k * 0.5 * Math.sin(t * 30); } // it sticks: shake it off
    if (n > 0.01) { const s = 1 + 0.02 * Math.sin(t * 9); c.copy(nearAt).multiplyScalar(0.62 / Math.max(0.3, -nearAt.z)); c.x = clamp(c.x + 0.19, 0.06, 0.36); c.y = clamp(c.y - 0.2, -0.29, -0.245); /* beside and below them: one must see whom one is about to press on */ c.z = -0.66 * s; ballTo.lerp(c, n); ballR.x += 0.12 * n; }
    if (tossing > 0.01) { for (const i of TWO) { const s = i ? -1 : 1, own = i ? u : 1 - u, st = mix(0.088, i ? -0.062 : 0.143, 1) * sx; const has = ss(0.62, 1, own); cup(tmp, mix(st, ballTo.x, has) * s, mix(-0.200, ballTo.y, has), -0.43, -0.74, 0.62, -0.24, -0.05, 0.50, -0.86, 0); tmp2.p.set((i ? 0.150 : 0.225) * sx, -0.205, -0.45); facing(tmp2.q, -0.42, 0.72, -0.55, -0.12, 0.60, -0.79); tmp2.a.set(H.wide); tmp.to(tmp2, 1 - has); hands[i].to(tmp, tossing); } }
    if (n > 0.01) { const o = hands[0]; cup(tmp, ballTo.x, ballTo.y, ballTo.z, -0.25, 0.55, -0.8, -0.35, 0.80, 0.45, 0.15); cup(tmp, ballTo.x, ballTo.y, ballTo.z, -0.30, 0.90, -0.30, -0.25, 0.32, -0.92, 0.1); o.to(tmp, n); tmp.set(0.185 * sx, -0.185, -0.42, 0.55, 0.15, -0.55, H.open); hands[1].to(tmp, n); }
  }
  function acting(v, sx, dt) {
    if (!act) return; actT += dt; const d = LONG[act] || 0.4, u = actT / d; if (u >= 1) { act = null; return; }
    const k = Math.min(ss(0, 0.12, u), 1 - ss(0.72, 1, u)), O = hands;
    if (act === 'got') { // it is pushed into the hands, jumps twice, sits
      const f = ss(0, 0.16, actT), hop = actT > 0.16 ? Math.abs(Math.sin((actT - 0.16) / 0.59 * Math.PI * 2.5)) * (1 - ss(0.2, 0.75, actT)) : 0; a.copy(fromAt).multiplyScalar(0.95); a.y = -0.02; a.z = Math.min(a.z, -0.30); if (f < 1) { ballTo.lerpVectors(a, ballTo, f); } ballTo.y += 0.075 * hop; ballTo.x += 0.03 * Math.sin(actT * 21) * hop; ballR.z += 0.8 * hop * Math.sin(actT * 14);
      const w = Math.max(1 - ss(0.10, 0.17, actT), hop * 0.8); for (const i of TWO) { tmp.set((i ? 0.135 : 0.225) * sx, -0.165 - 0.02 * hop, -0.45, 0.65, i ? -0.1 : 0.25, 0.25, H.wide); facing(tmp.q, -0.55, 0.62, -0.35, -0.05, 0.55, -0.83); O[i].to(tmp, w); }
    } else if (act === 'gave') { // a shove, then empty hands shake it off
      const s = 1 - ss(0.10, 0.24, actT), sh = ss(0.22, 0.34, actT) * (1 - ss(0.55, 0.72, actT)); a.copy(actD?.at || c.set(0.05, -0.05, -0.8)).multiplyScalar(0.72 / Math.max(0.35, -(actD?.at?.z ?? -0.8))); a.x = clamp(a.x, -0.25, 0.3); a.y = clamp(a.y, -0.14, 0.02); a.z = -0.70; if (actT < 0.15) { ballTo.lerp(a, ss(0, 0.10, actT)); }
      for (const i of TWO) { const g = i ? -1 : 1; tmp.set(a.x * g + 0.055, a.y - 0.05, -0.60, 0, 0, 0, H.flat); facing(tmp.q, -0.1, 0.12, -1, 0.05, 1, -0.05); O[i].to(tmp, s * ss(0, 0.07, actT)); if (sh > 0) { tmp.set((0.175 + 0.02 * Math.sin(actT * 44 + i)) * sx, -0.15 + 0.022 * Math.sin(actT * 50 + i * 2), -0.42, 0.75 + 0.5 * Math.sin(actT * 50 + i * 2), 0.1, -0.5, H.relax); O[i].to(tmp, sh); } }
    } else if (act === 'throw') { // back over the shoulder and out, under a quarter of a second
      const w = ss(0, 0.085, actT), o = ss(0.09, 0.165, actT); a.set(0.245 * sx, 0.02, -0.26); b.set(0.03, 0.035, -0.72); ballTo.lerp(a, w); if (o) ballTo.lerp(b, o); cup(tmp, ballTo.x, ballTo.y, ballTo.z, -0.12, 0.30 + 0.2 * (1 - o), -1, -0.1, 1, 0.15 - 0.5 * o, 0.1); O[0].to(tmp, w); if (actT > 0.17) { O[0].bend(H.wide, ss(0.17, 0.2, actT)); tmp.set(0.12, -0.12, -0.6, -0.35, 0.35, -0.2, H.open); O[0].to(tmp, ss(0.18, 0.30, actT)); tmp.set(0.205 * sx, -0.2, -0.42, 0.55, 0.1, -0.4, H.open); O[0].to(tmp, ss(0.32, 0.55, actT)); } tmp.set(0.15 * sx, -0.135, -0.52, 0.25, 0.1, -0.5, H.open); O[1].to(tmp, k); tipX.v -= dt * 1.2;
    } else if (act === 'home') { const f = ss(0, 0.13, actT); a.set(0.05, 0.05, -0.95); ballTo.lerpVectors(a, ballTo, f); for (const i of TWO) { tmp.set((i ? 0.07 : 0.16) * sx, -0.14, -0.46, 0, 0, 0, H.wide); facing(tmp.q, -0.35, 0.3, -0.9, 0, 0.9, -0.4); O[i].to(tmp, 1 - ss(0.08, 0.16, actT)); } }
    else if (act === 'push') { const w = 1 - ss(0, 0.10, actT), o = ss(0.09, 0.17, actT); for (const i of TWO) { if (hold > 0.5 && !i) continue; tmp.set((0.13 + 0.03 * o) * sx, -0.11 + 0.03 * o, -0.30 - 0.32 * o + 0.015 * Math.sin(actT * 60) * o, 0, 0, 0, H.wide); facing(tmp.q, -0.05, 0.1, -1, 0.15, 1, 0.1 - 0.2 * o); O[i].to(tmp, Math.min(1, k * 1.6)); } }
    else if (act === 'spring') { const w = 1 - ss(0.05, 0.16, actT); for (const i of TWO) { tmp.set(0.2 * sx, w > 0.5 ? -0.25 : -0.10, -0.44, w > 0.5 ? 0.1 : 1.05, 0.1, -0.5, w > 0.5 ? H.fist : H.open); if (hold < 0.5) O[i].to(tmp, k); } }
    else if (act === 'smoke') { const w = ss(0, 0.12, actT), o = ss(0.15, 0.24, actT); tmp.set(0.25 * sx, mix(-0.045, -0.24, o), mix(-0.42, -0.50, o), mix(1.1, -0.5, o), 0.1, -0.5, H.can); if (actT > 0.24) tmp.bend(H.wide, ss(0.24, 0.3, actT)); O[hold > 0.5 ? 1 : 0].to(tmp, k * w); }
    else if (act === 'star' || act === 'box') { const o = ss(0, 0.35, u) * (1 - ss(0.55, 1, u)); tmp.set((0.20 - 0.10 * o) * sx, -0.20 + 0.13 * o, -0.42 - 0.16 * o, 0.75, 0.35, -0.8, H.open); tmp.bend(H.fist, ss(0.38, 0.55, u)); O[hold > 0.5 ? 1 : 0].to(tmp, k); }
    else if (act === 'pushed') { for (const i of TWO) { const s = i ? -1 : 1; tmp.set((0.25 + 0.03 * Math.sin(actT * 30 + i * 2)) * sx, -0.10 + 0.04 * Math.sin(actT * 26 + i * 3), -0.40, 0.8, -0.35, -0.15, H.wide); if (hold < 0.5) O[i].to(tmp, k * 0.8); } }
  }
  function winning(sx) { // claps four times, then thumbs, and again
    const T = t % 3.2, clap = T < 1.9 ? 1 : 0, w = clap ? 1 : 0, k = Math.abs(Math.sin(T / 0.38 * Math.PI)), bob = Math.sin(t * 9) * 0.012; for (const i of TWO) { if (clap) { tmp.set(0.026 + 0.105 * k, -0.115 + bob, -0.45, 0, 0, 0, H.open); facing(tmp.q, -1, 0.1, -0.12, -0.12, 0.93, -0.5); } else tmp.set((0.16 + 0.012 * Math.sin(t * 9 + i * 3)) * sx, -0.135 + 0.022 * Math.sin(t * 9 + i * Math.PI), -0.44, 0.30, 0.38, -1.42, H.thumb); hands[i].to(tmp, won); }
  }
  function climbing(sx) { // palms on the edge, pull, push down, off
    const u = climb.u, off = ss(0.72, 1, u); for (const i of TWO) { const s = i ? -1 : 1, lat = 0.23; const X0 = climb.x - climb.dz * lat * s * 1, Z0 = climb.z + climb.dx * lat * s; seen(tmp.p, X0, climb.y, Z0); if (i) tmp.p.x *= -1; tmp.p.x = clamp(tmp.p.x, 0.06, 0.34); tmp.p.z = clamp(tmp.p.z, -0.56, -0.24); tmp.p.y = clamp(tmp.p.y, -0.30, 0.16);
      // fingers forward over the top, wrist behind the edge; tips up at the slap
      const sl0 = 1 - ss(0, 0.16, u), pr = ss(0.35, 0.75, u); e.set(0.55 * sl0 + 0.10 + 0.75 * pr - lastPitch * 0.6, 0.12, -0.10); tmp.q.setFromEuler(e); tmp.p.y += 0.03 + 0.05 * sl0 - 0.012; tmp.p.z += 0.07; tmp.a.set(H.hook); tmp.bend(H.flat, Math.max(pr * 0.8, sl0)); hands[i].to(tmp, cl * (1 - off)); }
  }
  function flying(sx) { for (const i of TWO) { const s = i ? -1 : 1, f = Math.sin(t * 17 + i * 2.6), g = Math.cos(t * 13 + i); tmp.set((0.30 + 0.03 * g) * sx, 0.005 + 0.075 * f, -0.46 + 0.04 * g, 0.55 + 0.7 * f, -0.65 + 0.2 * g, 0.15, H.wide); hands[i].copy(tmp); } }

  // ---- bones
  function putArm(i, dt) {
    const o = now[i], base = i ? SIDE : 0, S = (k, x) => { if (i) { m3.multiplyMatrices(MX, x).multiply(MX); bones.set(base + k, m3); } else bones.set(base + k, x); };
    m.compose(o.p, o.q, one); S(HAND, m); links(o.a, links12); for (let k = 0; k < 12; k++) { m2.multiplyMatrices(links12[k], REST_INV[k]).premultiply(m); S(2 + k, m2); }
    shoulder.set(0.17, -0.27, 0.05); shoulder.y -= 0.05 * lookDown; wrist.copy(o.p); up.set(0, 1, 0).applyQuaternion(o.q); side.set(0.62, -1, 0.35); joint(shoulder, wrist, ARM.upper, ARM.fore, side, elbow); // the forearm turns with the hand, but a wrist only bends so far
    along(m2, wrist, elbow, up); S(FORE, m2); const cf = cuffs[i].x; m3.makeRotationFromEuler(e.set(cf * 0.9, 0, cf * 0.4)); m2.multiply(m3); S(CUFF, m2); up.set(0, 1, 0); along(m2, elbow, shoulder, up); S(UPPER, m2);
  }
  const hip = V(), ankle = V(), knee = V(), pole = V(), footQ = Q();
  function putLegs(v, tilt) { // body frame: eye at the origin, only the yaw of the camera taken out; lie = lying in a slide
    const show = boom || sl > 0.02 || v.pitch < -0.45 || (air > 0.05 && v.pitch < -0.2); if (show) part = 2; else { for (let k = THIGH; k <= TAIL; k++) bones.gone(k); return; }
    toBody.copy(camera.quaternion).invert().multiply(q2.setFromEuler(e.set(0, v.yaw + slideYaw * sl, 0))); const g = boom ? -1.45 : -(eye + (headAt.y - eye - feetY)), W = sl;
    for (const i of TWO) {
      const s = i ? -1 : 1, p = ph + (i ? Math.PI : 0), base = i * LEG, st = Math.sin(p), lift = Math.max(0, Math.cos(p)); hip.set(0.095 * s, boom ? -0.36 : Math.min(-0.62, g + 0.84), boom ? 0.30 : 0.12); ankle.set(0.105 * s, g + SOLE + 0.20 * lift * run, -0.05 - 0.36 * st * run); let toe = -0.45 * run * lift + 0.22 * run * Math.max(0, st), out = -0.10 * s, turn = 0;
      if (air > 0 || boom) { const f = boom ? 1 : air, wv = boom ? Math.sin(t * 14 + i * 2.7) : Math.sin(t * 3 + i) * 0.3; ankle.x = mix(ankle.x, 0.13 * s + (boom ? 0.05 * s * wv : 0), f); ankle.y = mix(ankle.y, (boom ? -1.04 : Math.min(g + SOLE + 0.34, -0.92) - 0.12 * i) + 0.10 * wv, f); ankle.z = mix(ankle.z, (boom ? -0.05 : i ? -0.12 : -0.36) + (boom ? 0.20 * Math.cos(t * 14 + i * 2.7) : 0), f); toe = mix(toe, boom ? 0.4 * wv : -0.35, f); }
      if (W > 0) { hip.lerp(c.set(0.10 * s, g + 0.17, -0.26), W); ankle.lerp(i ? c.set(-0.17, g + 0.105, -0.74) : c.set(0.135, g + 0.125 + 0.006 * Math.sin(t * 51), -0.92), W); toe = mix(toe, i ? 0.10 : 0.80, W); out = mix(out, i ? 0.22 : -0.18, W); }
      pole.set(0.12 * s + (i ? -0.25 : 0.05) * W, 0.55 * W, -1 + 0.9 * W); a.subVectors(ankle, hip); const reach = (LEGS.thigh + LEGS.shin) * 0.985, far = a.length(); if (far > reach) ankle.copy(hip).addScaledVector(a, reach / far); joint(hip, ankle, LEGS.thigh, LEGS.shin, pole, knee); for (const o of [hip, ankle, knee]) o.applyQuaternion(toBody);
      // bones run along -Z: from the hip to the knee, from the knee to the ankle
      up.set(0, 0.2, -1).applyQuaternion(toBody); along(m2, hip, a.copy(hip).multiplyScalar(2).sub(knee), up); bones.set(base + THIGH, m2); along(m2, knee, a.copy(knee).multiplyScalar(2).sub(ankle), up); bones.set(base + SHIN, m2);
      footQ.copy(toBody).multiply(q.setFromEuler(e.set(toe, out, 0))); m2.compose(ankle, footQ, one); bones.set(base + FOOT, m2);     }
    if (!boom && v.pitch < -0.7 && sl < 0.3) { a.set(0, -0.14, 0.23).applyQuaternion(toBody); m2.compose(a, toBody, one); bones.set(TORSO, m2); } else bones.gone(TORSO); bones.gone(TAIL);
  }

  function update(dt, v) {
    dt = clamp(dt, 0.0005, 0.1); t += dt; out.step = false; const w = v.w || {}, sx = clamp(camera.aspect / 1.78, 0.62, 1.16); if (lookAt-- <= 0) { findLight(); lookAt = 240; }
    if (first) { first = false; px = v.x; pz = v.z; feetY = v.y; lastYaw = v.yaw; lastPitch = v.pitch; eye = w.low ? BODY.lowEye : BODY.eye; fov = 0; for (const i of TWO) free(now[i], i, v, sx); }
    // ---- how it moves
    const jumped = Math.hypot(v.x - px, v.z - pz) > 3, vx = jumped ? 0 : (v.x - px) / dt, vz = jumped ? 0 : (v.z - pz) / dt; px = v.x; pz = v.z; const cy = Math.cos(v.yaw), sy = Math.sin(v.yaw), speed = v.speed ?? Math.hypot(vx, vz); vf = damp(vf, -sy * vx - cy * vz, 12, dt); vs = damp(vs, cy * vx - sy * vz, 12, dt); vy = w.vy || 0;
    let dy = wrapA(v.yaw - lastYaw), dp = v.pitch - lastPitch; if (Math.abs(dy) > 1) dy = 0; lastYaw = v.yaw; lastPitch = v.pitch; const sliding = w.slide > 0, inAir = !boom && w.ground === false && !w.climb, moving = !inAir && !sliding && !w.climb && !v.stunned && !boom;
    if (w.climb && !climb.on) { const E = w.climb, lx = E.x - E.x0, lz = E.z - E.z0, l = Math.hypot(lx, lz) || 1; climb.on = true; climb.dx = lx / l; climb.dz = lz / l; climb.h = E.up; let far = Math.max(BODY.radius + 0.04, l - 0.5); const hit = yard && rayHit(yard, E.x0, E.y - 0.06, E.z0, climb.dx, 0, climb.dz, 1.4, v.shape || null); if (hit) far = hit.t; climb.x = E.x0 + climb.dx * (far + 0.05); climb.z = E.z0 + climb.dz * (far + 0.05); climb.y = E.y; dip.v -= calm ? 0 : 0.5; for (const s of cuffs) s.v += 5; }
    if (w.climb) climb.u = clamp(w.climb.t / w.climb.d, 0, 1); else if (climb.on) { climb.u += dt * 5; if (climb.u > 1.2) climb.on = false; }
    run = damp(run, moving ? clamp(speed / BODY.run, 0, 1.15) : 0, 11, dt); air = damp(air, inAir ? 1 : 0, inAir ? 9 : 14, dt); sl = damp(sl, sliding ? 1 : 0, sliding ? 15 : 11, dt); cl = damp(cl, climb.on ? 1 : 0, 26, dt); crouch = damp(crouch, w.low ? 1 : 0, w.low ? 15 : 11, dt); lookDown = damp(lookDown, clamp(-v.pitch / 1.2, 0, 1), 12, dt); scare = damp(scare, v.bomb ? 0 : clamp(+v.scared || 0, 0, 1), 5, dt);
    if (sliding) slideYaw = damp(slideYaw, clamp(Math.atan2(-vs, Math.max(0.1, vf)), -0.9, 0.9), 10, dt); ph += dt * (moving ? speed : 0) / STRIDE * Math.PI; if (moving && speed < 0.5) ph = damp(ph, Math.round(ph / Math.PI) * Math.PI, 6, dt); const foot = Math.floor(ph / Math.PI + 0.5); if (foot !== footWas) { footWas = foot; if (moving && speed > 1) { out.step = true; for (const s of cuffs) s.v += 1.6 * run; } } if (ph > 1e4) { ph -= Math.floor(ph / TAU) * TAU; footWas = Math.floor(ph / Math.PI + 0.5); }
    if (inAir) { airT += dt; if (!wasAir && vy > 10) { dip.v -= 1.3; thump = 1; } } else { if (wasAir && !climb.on && w.ground) land(w.landed || Math.min(15, 2 + airT * 14)); airT = 0; } wasAir = inAir; thump = damp(thump, 0, 2.2, dt);
    // ---- the head
    feetY = w.climb ? damp(feetY, v.y, 34, dt) : Math.abs(v.y - feetY) > 1.6 ? v.y : damp(feetY, v.y, w.ground !== false ? 18 : 60, dt); eye = mix(BODY.eye, BODY.lowEye, crouch); if (v.over && !boom) crouch = damp(crouch, 0, 8, dt);
    const big = calm ? 0 : 1; dip.step(dt); tipX.step(dt); tipZ.step(dt); const bobY = big * run * run * (Math.abs(Math.sin(ph)) - 0.6) * 0.036, bobX = big * run * Math.sin(ph) * 0.012 * 1.0, dance = won * big * Math.abs(Math.sin(t * 4.5)) * 0.045;
    let pitch = v.pitch, yaw = v.yaw, rl = 0; const turnRate = clamp(dy / dt, -6, 6); roll = damp(roll, clamp(-vs * 0.17 - (-turnRate) * 0.17 * run, -2, 2), 8, dt); rl = roll * D * (1 - sl) + sl * (5 * D) * (slideYaw > 0.12 ? -1 : 1) + tipZ.x; pitch += tipX.x; if (climb.on) { const u = clamp(climb.u, 0, 1), s = Math.sin(Math.PI * Math.min(1, u * 1.15)); pitch -= 0.12 * s; rl += 0.045 * s; } if (!big) { rl = 0; pitch = v.pitch; }
    if (sl > 0.01) rl += big * sl * 0.0035 * Math.sin(t * 39);
    const topFov = FOV + big * (FOV_FAST - FOV) * Math.max(ss(6.2, 9.6, speed) * (inAir ? 0.8 : 1), sl, thump, boom ? 1 : 0) + big * 2.2 * run; if (!fov) fov = topFov; fov = damp(fov, Math.min(FOV_FAST, topFov), topFov > fov ? 9 : 7, dt);
    headAt.set(v.x + cy * bobX, feetY + eye + bobY + dance + (calm ? dip.x * 0.3 : dip.x), v.z - sy * bobX); if (w.climb) headAt.y += 0.03 * Math.sin(Math.PI * climb.u) * big;
    if (boom) { boom.t += dt; const u = boom.t, k = 1 - Math.exp(-1.35 * u); headAt.set(boom.x + boom.dx * 9 * k, boom.y + 1.5 + 47 * k + 5 * u, boom.z + boom.dz * 9 * k); yaw = boom.yaw + (calm ? 0 : 0.55 * u + 0.10 * Math.sin(u * 3)); pitch = mix(boom.pitch, -1.33, ss(0.05, 0.55, u)); rl = calm ? 0 : 0.10 * Math.sin(u * 2.6) * ss(0.2, 0.8, u); if (u > FLY) out.done = true; }
    // the wide edge of a very wide phone: the height gives, so the sides don't stretch
    const F = clamp(Math.atan(Math.tan(fov * D / 2) * Math.pow(1.78 / Math.max(1.78, camera.aspect), 0.8)) / D * 2, 40, 100); if (Math.abs(camera.fov - F) > 0.01) { camera.fov = F; camera.updateProjectionMatrix(); } camera.rotation.order = 'YXZ'; camera.position.copy(headAt); camera.rotation.set(clamp(pitch, -1.53, 1.53), yaw, rl); camera.updateMatrixWorld(); view.copy(camera.matrixWorldInverse); L.uLens.value = Math.tan(F * D / 2) / ARMS;
    // ---- what the hands do
    const B0 = v.bomb && !boom ? v.bomb : null, left = B0 ? B0.left ?? 60000 : 60000; if (B0) { nBomb = B0.n % 2 || 0; } const inHand = !!B0 && !(v.flying && !(act === 'throw' && actT < 0.165)); hold = damp(hold, inHand ? 1 : 0, inHand ? 16 : 13, dt); wait = damp(wait, B0 && v.flying ? 1 : 0, 12, dt); won = damp(won, v.over && v.won ? 1 : 0, 5, dt);
    near = damp(near, inHand && v.near && left > 1000 && !act && cl < 0.2 ? 1 : 0, v.near ? 14 : 9, dt); if (v.near) { seen(a, v.near.x, v.near.y + 1.05, v.near.z); if (a.z > -0.3) a.z = -0.3; if (near < 0.05) nearAt.copy(a); else nearAt.lerp(a, 1 - Math.exp(-14 * dt)); }
    wallCheck(v, dt, inHand); wobX.step(dt, clamp(dy / dt * 0.016, -0.055, 0.055) * big); wobY.step(dt, clamp(dp / dt * 0.014, -0.04, 0.04) * big);
    if (boom) { flying(sx); held.visible = false; } else {
      for (const i of TWO) free(hands[i], i, v, sx); if (wait > 0.01) for (const i of TWO) { tmp.set((i ? 0.13 : 0.155) * sx, -0.165 + 0.006 * Math.sin(t * 8 + i), -0.45, 0, 0, 0, H.wide); facing(tmp.q, -0.25, 0.70, -0.62, -0.04, 0.72, -0.7); hands[i].to(tmp, wait); }
      if (hold > 0.01) { for (const i of TWO) keep[i].copy(hands[i]); carrying(v, sx, dt, left); if (hold < 0.99 && !act) for (const i of TWO) { tmp2.copy(hands[i]); hands[i].copy(keep[i]).to(tmp2, sm(hold)); } if (cl > 0.05) climbing2(sx); } else ballTo.set(0.09, -0.2, -0.43);
      if (cl > 0.01 && hold < 0.5) climbing(sx); if (won > 0.01) winning(sx); if (v.over && v.lost && !boom) { /* somebody else's bomb went off with me: nothing special */ }
      acting(v, sx, dt);
    }
    // ---- soft: the hands trail a little behind the head and the steps; the bomb leads its hands
    const fast = act || climb.on || left < 1000 ? 46 : 24, kf = 1 - Math.exp(-fast * dt), kb = 1 - Math.exp(-(act ? 55 : 30) * dt), lagX = wobX.x, lagY = wobY.x + clamp(-dip.x * 0.35, -0.05, 0.05) * big; ballP.lerp(ballTo, first ? 1 : kb); ballQ.slerp(q.setFromEuler(ballR), kb);
    for (const i of TWO) { const o = now[i], h = hands[i], s = i ? -1 : 1; if (!boom) { h.p.x += lagX * s * 0.8; h.p.y -= lagY * 0.9; } o.to(h, kf); cuffs[i].v += clamp((h.p.y - o.p.y) * 30 + dy / dt * 0.12 * s, -1.2, 1.2) * dt * 60 * 0.12; cuffs[i].step(dt); cuffs[i].x = clamp(cuffs[i].x, -0.22, 0.22); }
    const showBall = !boom && (inHand || (act === 'gave' && actT < 0.14)); if (hold > 0.95 && showBall && !act && tossing < 0.02 && near < 0.02 && cl < 0.05) { // sits exactly in the hands although everything lags
      for (const i of TWO) { const o = now[i]; around(tmp, i); tmp.p.x += lagX * (i ? -1 : 1) * 0.8; tmp.p.y -= lagY * 0.9; o.p.lerp(tmp.p, 0.5); } }
    putArm(0, dt); putArm(1, dt); part = 0; putLegs(v, rl); bones.gone(TOE); bones.gone(TOE + LEG); if (act === 'smoke' && actT < 0.24) { const i = hold > 0.5 ? 1 : 0; m.compose(now[i].p, now[i].q, one); if (i) m.premultiply(MX).multiply(MX); bones.set(TOE + i * LEG, m); part ||= 1; } mesh.geometry.setDrawRange(0, ends[warm > 0 ? 2 : part]);  mesh.matrix.copy(camera.matrixWorld); mesh.matrixWorld.copy(camera.matrixWorld);
    // ---- the bomb and its light
    held.matrix.copy(camera.matrixWorld); for (const x of bombs) if (x) x.root.visible = false; let glow = 0; held.visible = showBall;
    if (showBall) { bomb = ballOf(nBomb); bomb.root.visible = true; bomb.root.position.set(ballP.x + lagX * 0.8, ballP.y - lagY * 0.9, ballP.z); bomb.root.quaternion.copy(ballQ); bomb.update(dt, B0 ? left : wasBall ?? 30000, HELD); if (B0) wasBall = left; glow = bomb.glow; a.copy(bomb.tip).multiplyScalar(BALL).applyQuaternion(ballQ).add(bomb.root.position); L.uGlow.value.set(a.x, a.y, a.z, glow * 0.62); }
    else L.uGlow.value.w = damp(L.uGlow.value.w, 0, 12, dt); if (lamp) { lamp.intensity = showBall ? glow * 2.6 : 0; a.set(0.1, -0.05, -0.75).applyMatrix4(camera.matrixWorld); lamp.position.copy(a); }
    // ---- sun or shade, twelve times a second
    if ((sunAt -= dt) <= 0) { sunAt = 0.08; if (sun) { sun.getWorldPosition(a); sun.target.getWorldPosition(b); a.sub(b).normalize(); L.uSunDir.value.copy(a); sunny = !yard || boom ? 1 : rayHit(yard, headAt.x, headAt.y - 0.2, headAt.z, a.x, a.y, a.z, 45, v.shape || null) ? 0 : 1; } } L.uSun.value = damp(L.uSun.value, sunny ? 1 : 0.12, 9, dt);
    // ---- dust at the shoes
    if (sliding && speed > 3 && w.ground && !boom) { dustAt -= dt; while (dustAt <= 0) { dustAt += low ? 0.05 : 0.022; const f = v.yaw + slideYaw, dx = -Math.sin(f), dz = -Math.cos(f), r = Math.random(), k = r < 0.5 ? 0.14 : -0.17, far = r < 0.5 ? 1.02 : 0.76, hot = Math.random() < 0.42, x = v.x + dx * far - dz * k, z = v.z + dz * far + dx * k, sd = (Math.random() - 0.5) * 2; dust.add(x, feetY + 0.05, z, vx * (hot ? 0.95 : 0.85) - dz * sd * 2.2, hot ? 0.9 + Math.random() * 1.3 : 0.35 + Math.random() * 0.4, vz * (hot ? 0.95 : 0.85) + dx * sd * 2.2, hot ? 0.016 + 0.010 * Math.random() : 0.07 + 0.07 * Math.random(), hot); } } dust.update(dt);
    // ---- ground and edge of the picture
    if (boom) mark.hide(); else mark.update(dt, yard, v.over ? null : w, v, v.shape || null); if (shade) { shadeS.on = !boom; shadeS.x = v.x; shadeS.y = feetY; shadeS.z = v.z; shadeS.yaw = v.yaw + slideYaw * sl; shadeS.ph = ph; shadeS.run = run; shadeS.air = air; shadeS.slide = sl; shadeS.climb = cl; shadeS.hold = hold; shade.update(shadeS); }
    flash = boom ? (calm ? 0.5 : 0.92) * (1 - ss(0.08, 0.60, boom.t)) * ss(-0.02, 0.05, boom.t) : damp(flash, 0, 5, dt); hot = boom ? 0 : damp(hot, B0 && left < 10000 ? 0.35 + 0.65 * ss(10000, 1500, left) * (0.55 + 0.45 * (bomb?.pulse || 0)) : 0, 8, dt); over.update(dt, big * Math.max(sl * ss(3.5, 8, speed), 0.65 * ss(8.6, 11, speed), 0.8 * thump * ss(6, 12, Math.abs(vy)), boom ? 0.7 * (1 - ss(0.8, 2, boom.t)) : 0), flash, hot * 0.4, camera.aspect);
    if (warm > 0) { warm--; held.visible = mark.mesh.visible = over.mesh.visible = dust.mesh.visible = true; if (!showBall) { const x = ballOf(0); x.root.visible = true; x.root.position.set(0, 0, 9); } } // everything is drawn once while people still wait, so nothing has to be prepared in the middle of a chase
    return out;
  }
  const HELD = { held: true, size: BALL }, keep = [new Pose(), new Pose()];
  function climbing2(sx) { const u = climb.u; ballTo.y += 0.02 * cl; ballTo.x += 0.03 * cl; // with the bomb: the left hand takes the edge, the right one keeps it
    keep[0].copy(hands[0]); const r = keep[0]; climbing(sx); hands[0].copy(r); }
  function wallCheck(v, dt, busy) { // both palms on a wall that is right in front
    let to = 0; if (yard && !busy && !act && !boom && sl < 0.2 && cl < 0.1 && !v.over && air < 0.5) { const fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw), h = rayHit(yard, v.x, headAt.y - 0.22, v.z, fx, 0, fz, 1.0, v.shape || null); if (h && h.t < 0.86) { to = Math.abs(v.pitch) < 0.7 ? 1 : 0; wallD = h.t; for (const i of TWO) { const s = i ? -1 : 1; seen(wallAt[i], h.x - fz * 0.215 * s, headAt.y - 0.24 + 0.02 * i, h.z + fx * 0.215 * s); wallAt[i].x = clamp(wallAt[i].x * s, 0.12, 0.30) * s; wallAt[i].z = clamp(wallAt[i].z, -0.62, -0.30); wallAt[i].y = clamp(wallAt[i].y, -0.17, 0.02); } } } wall = damp(wall, to, to ? 13 : 9, dt); }
  function land(s) { if (calm) { dip.v -= s * 0.03; return; } dip.v -= clamp(s * 0.135, 0.3, 2.1); tipX.v -= clamp(s * 0.018, 0, 0.3); for (const k of cuffs) k.v -= s * 0.22; if (s > 7) for (let i = 0; i < (low ? 4 : 9); i++) { const r = i / 9 * TAU; dust.add(px + Math.cos(r) * 0.3, feetY + 0.06, pz + Math.sin(r) * 0.3, Math.cos(r) * 1.7, 0.35, Math.sin(r) * 1.7, 0.10); } }
  const events = {
    got(d) { start('got'); near = 0; const f = d.from; if (f) dirOf(fromAt, f.x - px, f.z - pz); else fromAt.set(0.1, 0, -1); if (!calm) { tipZ.v += fromAt.x * 1.5; tipX.v += 0.5 * -fromAt.z + 0.35; dip.v -= 0.4; } ballP.copy(fromAt).multiplyScalar(0.9); ballP.y = -0.02; ballP.z = Math.min(ballP.z, -0.3); },
    gave(d) { const at = d.to ? seen(V(), d.to.x, (d.to.y || 0) + 1.05, d.to.z) : null; if (at && at.z > -0.3) at.z = -0.3; start('gave', { at }); if (!calm) { tipX.v -= 0.45; } },
    throw() { start('throw'); if (!calm) tipZ.v -= 0.4; }, home() { start('home'); dip.v -= calm ? 0 : 0.25; },
    jump() { if (!calm) { dip.v += 0.35; tipX.v += 0.12; } for (const k of cuffs) k.v -= 2; }, land(d) { if (d.v) { wasAir = false; land(d.v); } },
    slide() { if (!calm) dip.v -= 0.5; for (const k of cuffs) k.v += 3; }, climb() {}, step() {}, tick() {},
    use(d) { start(d.key === 'push' || d.key === 'spring' || d.key === 'smoke' ? d.key : 'box'); if (!calm) { if (d.key === 'push') tipX.v -= 0.5; if (d.key === 'spring') dip.v -= 1.2; } },
    star() { if (!act) start('star'); }, box() { if (!act) start('box'); },
    pushed(d) { dirOf(a, d.x || 0, d.z || 0); start(hold > 0.5 ? null : 'pushed'); if (!calm) { tipZ.v -= a.x * 1.7; tipX.v += a.z * 1.1; dip.v -= 0.5; } },
    boom(d) { if (!d.mine) { if (!calm) { dip.v -= 0.4; tipX.v += 0.25; } return; } const yaw = lastYaw; act = null; boom = { t: 0, x: headAt.x, y: feetY, z: headAt.z, yaw, pitch: lastPitch, dx: -headAt.x / (Math.hypot(headAt.x, headAt.z) + 6), dz: -headAt.z / (Math.hypot(headAt.x, headAt.z) + 6) }; out.done = false; },
  };
  const api = { root, camera, update, event(name, data = {}) { events[name]?.(data || {}); }, get tris() { return B.tris + (bomb || bombs[0]).mesh.geometry.index.count / 3; }, L,
    // back to the start of a round: everything at rest
    reset() { first = true; boom = null; act = null; out.done = false; for (const s of [dip, tipX, tipZ, wobX, wobY, ...cuffs]) s.rest(); run = air = sl = cl = hold = near = wait = won = crouch = tossing = scare = flash = hot = 0; climb.on = false; mark.hide(); },
    dispose() { for (const x of bombs) x?.dispose(); mark.dispose(); dust.dispose(); shade?.dispose(); over.dispose(); lamp?.dispose(); mesh.geometry.dispose(); skin.dispose(); bones.dispose(); root.removeFromParent(); } };
  return api;
}
