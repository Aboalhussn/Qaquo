// The first person view: two arms, whatever they hold, and all the ways it moves. Knows no rules, no weapons list and no screen elements.
// createRig(parent, { look, team, calm }) -> see README.md. All sizes in metres in front of the eye: x right, y up, z towards the eye.
import * as THREE from 'three';
import { createArms } from './arms.js';
import { closeMaterial, lens, glare } from './material.js';
import { createBurst } from './burst.js';
import { HAND } from './skeleton.js';
import { FREE, PALM } from './poses.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, sm = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, damp = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt), TAU = Math.PI * 2;
const TAN = Math.tan(26.5 * Math.PI / 180), E = new THREE.Euler(), eul = (q, x, y, z) => q.setFromEuler(E.set(x, y, z, 'YXZ'));
const DOWN = 0.12, UP = 0.27, TOSS = 0.62; // seconds: the old one goes, the new one comes, a throw
// what an item may leave out
const VIEW = { hip: [0.105, -0.15, -0.3], tilt: [0.012, 0.03, 0], eye: [0, 0.2, 0.05], gap: 0.3, back: 0.03, up: 0.05, side: 0.01, roll: 0.03, stiff: 260, brake: 21, weight: 1, burst: 0.12, run: [-0.045, -0.035, 0.03, -0.2, 0.62, 0.2], lift: null };
// Rows [time, a, b, c, ...] with soft steps between, out += share * value
function along(rows, t, out, share = 1) { let i = 1; while (i < rows.length - 1 && t > rows[i][0]) i++; const a = rows[i - 1], b = rows[i], k = sm((t - a[0]) / (b[0] - a[0])); for (let j = 0; j < 6; j++) out[j] += share * mix(a[j + 1], b[j + 1], k); }
const spring = () => ({ x: 0, v: 0 }), pull = (s, k, c, q) => { s.v += (-s.x * k - s.v * c) * q; s.x += s.v * q; };

export function createRig(parent, { look = 0, team = 0xff6b57, calm = false } = {}) {
  const root = new THREE.Group(), hold = new THREE.Group(); root.name = 'first-person'; root.visible = false; root.add(hold); parent?.add(root); const burst = createBurst(); root.add(burst.mesh);
  let arms = null, wear = ''; const dress = (l, t) => { const k = `${typeof l === 'number' ? l : 'own'}|${t}`; if (arms && wear === k && typeof l === 'number') return; if (arms) { arms.mesh.removeFromParent(); arms.dispose(); } wear = k; arms = createArms({ look: l, team: t }); root.add(arms.mesh); };
  const dressed = new WeakSet(), coat = item => { if (dressed.has(item)) return; dressed.add(item); item.root.traverse(o => { if (o.isMesh) { if (!o.userData.ownMaterial) o.material = closeMaterial(); o.castShadow = false; o.receiveShadow = false; o.frustumCulled = false; } }); };
  let item = null, shown = null, low = 1, going = false, view = VIEW; // item = what the game says is in the hands, shown = what is still to be seen
  let t = 0, ph = 0, sx = 0, sy = 0, run = 0, walk = 0, air = 0, airT = 0, wasAir = false, lastYaw = null, lastPitch = 0, zoom = 0, load = 0, wasRe = 1, toss = 9, tossed = null, narrow = 1, flash = 0;
  const B = spring(), U = spring(), S = spring(), R = spring(), Y = spring(); let turn = 1; // back, up, side, roll, height
  const p = V(), q = Q(), q1 = Q(), q2 = Q(), aimP = V(), off = [0, 0, 0, 0, 0, 0], tmp = V(), eR = V(), eL = V();
  // one hand: where it is, in the space of the root
  const grip = () => ({ p: V(), q: Q(), a: new Float32Array(20) }), hR = grip(), hL = grip(), ga = grip(), gb = grip(), was = [grip(), grip()], now = [grip(), grip()], soft = [0, 0], mode = [0, 0], offWas = [0, 0, 0, 0, 0, 0], offNow = [0, 0, 0, 0, 0, 0]; let softOff = 0, lastRe = 1, lastShot = 9;
  const keep = (a, b) => { a.p.copy(b.p); a.q.copy(b.q); a.a.set(b.a); };
  // whenever one act cuts into another, the hand slides over from where it was
  function ease(i, o, m, cut, dt) { if (m !== mode[i] || cut) { mode[i] = m; keep(was[i], now[i]); soft[i] = 1; } if (soft[i] > 0) { soft[i] = Math.max(0, soft[i] - dt / 0.17); blend(o, was[i], sm(soft[i])); } keep(now[i], o); }
  // a named hold in the space of the item, now. on = number of the moving part it rides on
  function at(name, o) {
    const h = shown.holds[name] || (name === 'L' || name === 'R' ? FREE : shown.holds.L || FREE), mv = h.on !== undefined ? shown.moves[h.on] : null; o.p.set(h.p[0], h.p[1], h.p[2]); o.q.set(h.q[0], h.q[1], h.q[2], h.q[3]); for (let i = 0; i < 20; i++) o.a[i] = h.a[i];
    if (mv) { if (!h.still) { o.p.applyQuaternion(mv.quaternion); o.q.premultiply(mv.quaternion); } o.p.add(mv.position); if (h.from) o.p.sub(tmp.set(h.from[0], h.from[1], h.from[2])); } return o;
  }
  const blend = (o, b, k, arc = 0) => { o.p.lerp(b.p, k); if (arc) o.p.y -= arc * Math.sin(k * Math.PI); o.q.slerp(b.q, k); for (let i = 0; i < 20; i++) o.a[i] += (b.a[i] - o.a[i]) * k; };
  // rows [time, hold]: the hand goes from one to the next, riding on both while it does
  function track(rows, time, o) { if (time <= rows[0][0]) return at(rows[0][1], o); for (let i = 1; i < rows.length; i++) if (time < rows[i][0]) { const a = rows[i - 1], b = rows[i]; at(a[1], o); if (a[1] !== b[1]) { at(b[1], gb); blend(o, gb, sm((time - a[0]) / (b[0] - a[0])), b[2] || 0); } return o; } return at(rows[rows.length - 1][1], o); }
  const kick = (b, u, s, r, y = 0) => { B.v += b; U.v += u; S.v += s; R.v += r; Y.v += y; };
  const settle = () => { for (const s of [B, U, S, R, Y]) s.x = s.v = 0; };
  const api = {
    root, hold, get item() { return item; }, get arms() { return arms; },
    // colours and clothes: a number of the war characters or an own look, see arms.js
    dress,
    // item: { root, moves, muzzle, state, holds, view, reload, bolt, update(dt) }. The old one goes down first.
    show(next) {
      if (!root.visible) { root.visible = true; lastYaw = null; settle(); low = 1; toss = 9; if (shown && shown !== next) shown.root.visible = false; shown = null; item = null; run = walk = air = zoom = load = 0; wasAir = false; }
      if (next === item) return false; item = next; coat(next); if (next.root.parent !== hold) hold.add(next.root); if (!shown) swapNow(); else if (next === shown) going = false; else { next.root.visible = false; going = true; } return true;
    },
    hide() { root.visible = false; burst.out(); if (tossed) tossed.visible = false; },
    fire() { if (!item) return; if (item !== shown) { swapNow(); low = Math.min(low, 0.35); } const k = calm ? 0.4 : 1, a = 1 - 0.5 * zoom; turn = -turn; const j = 0.6 + 0.4 * Math.abs(Math.sin(t * 91)); low *= 0.4;
      kick(view.back * 34 * k * (1 - 0.35 * zoom), view.up * 34 * k * a, view.side * 34 * k * a * turn * j, view.roll * 34 * k * a * turn * j); flash = 1; if (!calm) burst.light(view.burst * 1.2 * (1 - 0.35 * zoom), item.tint ?? 0xffc070); },
    // the weapon got hit or the owner did: k 0..1, side -1..1 = from where
    hit(k = 0.5, side = 0) { if (!calm) kick(0.5 * k, -1.6 * k, 1.1 * k * (side || turn), 2.2 * k * (side || turn), -0.45 * k); },
    // a throw with the left hand; thing = Object3D to be seen in it until let go. The hand is at the top after LET seconds.
    toss(thing) { toss = 0; if (tossed && tossed !== thing) tossed.visible = false; tossed = thing; if (thing) { thing.traverse(o => { if (o.isMesh) { o.material = closeMaterial(); o.castShadow = false; o.frustumCulled = false; } }); if (thing.parent !== root) root.add(thing); thing.visible = true; } },
    // s = { speed, sprint, air, zoom 0..1, yaw, pitch, veil: true = nothing to be seen, a scope covers it }
    update(dt, camera, s) {
      dt = Math.min(dt, 0.1); t += dt; root.position.copy(camera.position); root.quaternion.copy(camera.quaternion); if (!item) return;
      // the angle of view of the arms: steady while the camera zooms, wider on an upright phone
      const tv = Math.max(TAN, 0.4 / camera.aspect), tan = Math.tan(camera.fov * Math.PI / 360) / (camera.zoom || 1); lens.value = tan / tv; narrow = clamp(tv * camera.aspect / (TAN * 1.78), 0.42, 1.12);
      // away with the old, up with the new
      if (going) { low += dt / DOWN; if (low >= 1) { low = 1; swapNow(); } } else low = Math.max(0, low - dt / UP); item.update?.(dt); if (shown !== item) shown.update?.(dt); if (shown.inner) { shown.inner.position.set(0, 0, 0); shown.inner.quaternion.identity(); }
      const st = shown.state || NONE, re = st.re, w = view.weight, k1 = calm ? 0 : 1;
      // steps, breath, turning, jumping
      const v = s.speed || 0; walk = damp(walk, s.air ? 0 : clamp(v / 6.4, 0, 1.25), 10, dt); run = damp(run, s.sprint && re === 1 ? 1 : 0, 10, dt); zoom = damp(zoom, re < 1 ? 0 : s.zoom, re < 1 ? 14 : 40, dt); load = damp(load, re < 1 ? 1 : 0, re < 1 ? 18 : 30, dt); ph = (ph + dt * v / 2.3 * Math.PI) % TAU;
      if (lastYaw === null) { lastYaw = s.yaw; lastPitch = s.pitch; } let dy = s.yaw - lastYaw; dy -= Math.round(dy / TAU) * TAU; const rate = k1 / Math.max(dt, 0.004); sx = damp(sx, clamp(dy * rate * 0.011, -0.05, 0.05), 11, dt); sy = damp(sy, clamp((s.pitch - lastPitch) * rate * 0.011, -0.04, 0.04), 11, dt); lastYaw = s.yaw; lastPitch = s.pitch;
      if (s.air) { airT += dt; if (!wasAir && k1) Y.v -= 0.28; } else { if (wasAir && k1) { Y.v -= Math.min(1.1, 0.35 + airT * 0.9); U.v -= Math.min(2.4, 0.8 + airT * 1.8); } airT = 0; } wasAir = !!s.air; air = damp(air, s.air ? 1 : 0, 8, dt);
      for (let n = Math.ceil(dt * 120), h = dt / n; n-- > 0;) { pull(B, view.stiff, view.brake, h); pull(U, view.stiff * 0.72, view.brake * 0.8, h); pull(S, 210, 19, h); pull(R, 190, 17, h); pull(Y, 170, 17, h); }
      const upright = sm((0.85 - narrow) / 0.2), z = sm(zoom), h = 1 - z, free = h * 0.86 + 0.14, b = k1 * walk * (0.2 + 0.8 * h) * w, br = k1 * (0.25 + 0.75 * h) * (1 - 0.6 * Math.min(1, walk)), sn = Math.sin(ph), cs = Math.cos(ph * 2), r = run * (1 - load) * h;
      // hip or sights: with the sights up, the line through them runs exactly through the middle of the picture
      p.set(view.hip[0] * narrow, view.hip[1] + (view.long ? -0.02 : 0.02) * upright, view.hip[2] + (view.long ? 0.07 : -0.06) * upright); eul(q, view.tilt[0], view.tilt[1] * narrow, view.tilt[2]); aimP.set(-view.eye[0], -view.eye[1], -view.gap - view.eye[2]); eul(q1, 0, 0, 0); p.lerp(aimP, z); if (z > 0 && z < 1) p.y -= 0.012 * Math.sin(z * Math.PI); q.slerp(q1, z);
      off.fill(0); if (r > 0.001) { const a = view.run; for (let i = 0; i < 6; i++) off[i] += r * a[i] * (i === 0 ? narrow : 1); off[0] += r * k1 * sn * 0.02; off[1] += r * k1 * -cs * 0.013; off[5] += r * k1 * sn * 0.05; }
      if (re < 1 && shown.reload?.body) along(shown.reload.body, re, off); if (st.shot < 3 && shown.bolt?.body && re === 1) along(shown.bolt.body, st.shot, off, 1 - 0.75 * z);
      if (re < 1) for (const e of shown.reload?.events || NIL) if (wasRe < e[0] && re >= e[0] && re - wasRe < 0.5) kick(e[1], e[2], e[3], e[4], e[5] || 0); wasRe = re === 1 ? 0 : re;
      const cut = re < lastRe - 1e-6 || (st.shot < lastShot && lastShot < 2.9 && !!shown.bolt) || (re === 1 && lastRe < 0.95); lastRe = re; lastShot = st.shot;
      if (cut) { for (let i = 0; i < 6; i++) offWas[i] = offNow[i]; softOff = 1; } if (softOff > 0) { softOff = Math.max(0, softOff - dt / 0.18); const k = sm(softOff); for (let i = 0; i < 6; i++) off[i] += (offWas[i] - off[i]) * k; } for (let i = 0; i < 6; i++) offNow[i] = off[i];
      const d = sm(low);
      p.x += off[0] + (sn * 0.0085 * b) + sx * free * 0.9 + S.x * 0.25; p.y += off[1] + (cs * 0.0065 * b) + Math.sin(t * 1.55) * 0.0022 * br - sy * free * 0.8 - 0.3 * d + Y.x + air * 0.012 * h * k1; p.z += off[2] + B.x + 0.05 * d;
      eul(q1, off[3] + U.x + sy * 1.1 * free - 0.75 * d + Math.sin(t * 1.55 + 0.9) * 0.0035 * br + cs * 0.006 * b + air * 0.05 * h * k1, off[4] - sx * 1.5 * free + S.x + Math.sin(t * 0.83) * 0.003 * br + 0.35 * d, off[5] + sx * 1.1 * free + R.x + sn * 0.014 * b - 0.25 * d); q.multiply(q1);
      hold.position.copy(p); hold.quaternion.copy(q);
      // hands: on the item, following its moving parts; then into the picture
      if (re < 1 && shown.reload?.left) track(shown.reload.left, re, hL); else at('L', hL); if (re < 1 && shown.reload?.right) track(shown.reload.right, re, hR); else if (shown.bolt?.right && st.shot < 3 && re === 1) track(shown.bolt.right, st.shot, hR); else at('R', hR);
      ease(1, hL, re < 1 && shown.reload?.left ? 1 : 0, cut, dt); ease(0, hR, re < 1 && shown.reload?.right ? 1 : shown.bolt?.right && st.shot < 3 && re === 1 ? 2 : 0, cut, dt);
      if (shown.trigger && st.shot < 0.16) { const f = Math.max(0, 1 - st.shot / 0.14); hR.a[6] += 9 * f; hR.a[7] += 7 * f; } // the finger pulls
      for (const o of [hR, hL]) { o.p.applyQuaternion(q).add(p); o.q.premultiply(q); }
      eR.set(0.25 * Math.max(narrow, 0.7), -0.4, 0.1); eL.set(-0.25 * Math.max(narrow, 0.7), -0.42 - (tv - TAN) * 0.5, 0.02); if (toss < TOSS) { toss += dt; throwing(); }
      arms.place(0, hR.p, hR.q, eR, hR.a, HAND); arms.place(1, hL.p, hL.q, eL, hL.a, HAND);
      flash = Math.max(0, flash - dt * 14); glare.value.w = calm ? 0 : flash * flash; if (flash && shown.muzzle) { shown.muzzle.getWorldPosition(tmp); tmp.applyMatrix4(camera.matrixWorldInverse); glare.value.x = tmp.x; glare.value.y = tmp.y; glare.value.z = tmp.z; glare.color.value.set(shown.tint ?? 0xffc070); }
      hold.visible = arms.mesh.visible = !s.veil; root.updateMatrixWorld(true);
      if (shown.muzzle) { shown.muzzle.getWorldPosition(tmp); root.worldToLocal(tmp); tmp.z -= 0.01; burst.update(dt, tmp, s.veil ? 0 : 1); burst.mesh.updateMatrixWorld(true); }
    },
    // where the barrel ends for the world: on the same line of sight, at its true distance
    tip(out, camera) { shown.muzzle.getWorldPosition(out); return far(out, camera); },
    // the same for the hand that throws
    palm(out, camera) { out.set(-0.1 * narrow, 0.045, -0.46).applyMatrix4(root.matrixWorld); return far(out, camera); },
    dispose() { arms?.mesh.removeFromParent(); arms?.dispose(); burst.dispose(); root.removeFromParent(); },
  };
  const far = (out, camera) => { out.applyMatrix4(camera.matrixWorldInverse); out.x *= lens.value; out.y *= lens.value; return out.applyMatrix4(camera.matrixWorld); };
  function swapNow() { if (shown && shown !== item) { shown.root.visible = false; shown.rest?.(); } shown = item; shown.root.visible = true; going = false; view = item.full ||= { ...VIEW, ...item.view }; settle(); wasRe = 0; load = 0; soft[0] = soft[1] = softOff = 0; mode[0] = mode[1] = 0; lastRe = 1; lastShot = 9; at('L', now[1]); at('R', now[0]); offNow.fill(0); }
  // up from below with the thing, over the shoulder line, let go in front, and back to the weapon
  const LINE = [[0, -0.16, -0.3, -0.3], [0.07, -0.17, -0.02, -0.27], [0.12, -0.1, 0.045, -0.46], [0.22, -0.045, -0.08, -0.52], [0.4, -0.12, -0.3, -0.36], [TOSS, -0.14, -0.34, -0.3]];
  function throwing() {
    let i = 1; while (i < LINE.length - 1 && toss > LINE[i][0]) i++; const a = LINE[i - 1], b = LINE[i], c = LINE[Math.max(0, i - 2)], e = LINE[Math.min(LINE.length - 1, i + 1)], u = clamp((toss - a[0]) / (b[0] - a[0]), 0, 1), cr = j => { const p0 = c[j], p1 = a[j], p2 = b[j], p3 = e[j]; return 0.5 * (2 * p1 + (p2 - p0) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (3 * p1 - p0 - 3 * p2 + p3) * u * u * u); };
    ga.p.set(cr(1) * Math.max(0.75, narrow), cr(2), cr(3)); const f = sm((toss - 0.06) / 0.14); eul(ga.q, mix(1.25, -0.55, f), mix(-0.2, -0.45, f), mix(0.35, 0.1, f)); const o = sm((toss - LET) / 0.05); for (let j = 0; j < 20; j++) ga.a[j] = mix(PALM[j], FREE.a[j], o);
    const k = Math.min(sm(toss / 0.068), 1 - sm((toss - 0.36) / (TOSS - 0.36))); blend(hL, ga, k); if (tossed) { tossed.visible = toss > 0.03 && toss < LET; if (tossed.visible) { tossed.position.set(0, -0.052, -0.098).multiplyScalar(HAND).applyQuaternion(hL.q).add(hL.p); tossed.quaternion.copy(hL.q); tossed.scale.setScalar(0.8); } }
  }
  dress(look, team); return api;
}
export const LET = 0.12;
const NONE = { re: 1, shot: 9, left: 1 }, NIL = [];
