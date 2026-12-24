// createArm(weapon, teamColor, { quality }) -> { root, muzzle, fore, kick(), update(dt, { fire, roll, charge, tank }), icon, tint, dispose() }. Grip at the origin, forward is -Z.
// fire: true while shooting · charge: 0..1 (charger: the light runs down the barrel; roller: the wind-up lifts it) · tank: 0..1, shown in the glass cell
// roll: metres per second over the floor (true = 5): the drum lies on the floor and turns. ground (height of the feet) and yaw are read from the character it hangs on; without one pass them in s.
// fore is one living array. Give it to the character once, hand.userData.fore = arm.fore, and the left hand follows the shaft of the roller.
import * as THREE from 'three';
import { WEAPONS } from '../../shared/paint/config.js';
import { model, ROLL } from './arms/models.js';
import { armMaterial } from './arms/kit.js';
import { ICONS } from './arms/icons.js';
export { ICONS };
export const armIcon = id => (id === 8 ? ICONS.bomb : ICONS[WEAPONS[id].key]), bombIcon = () => ICONS.bomb, specialIcon = key => ICONS[key];
const RECOIL = [[0.018, 0.012], [0, 0], [0.1, 0.07], [0.12, 0.13]], share = v => (v === undefined || v === null ? null : Math.max(0, Math.min(1, v > 1.5 ? v / 100 : v)));
const E = new THREE.Euler(0, 0, 0, 'YXZ'), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), v0 = new THREE.Vector3(), v1 = new THREE.Vector3(), s0 = new THREE.Vector3(), k = (r, dt) => 1 - Math.exp(-r * dt);
const mesh = (g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = true; return o; };

export function createArm(id, teamColor = 0xffa114, { quality = 'high' } = {}) {
  const low = quality === 'low', M = model(id, low), mat = armMaterial(teamColor, { low }), u = mat.userData.u, root = new THREE.Group(), rig = new THREE.Group(), muzzle = new THREE.Object3D(), fore = [...M.fore]; root.name = 'paintarm:' + WEAPONS[id].key; root.add(rig); rig.add(mesh(M.body, mat)); muzzle.position.set(...M.muzzle);
  let arm = null, drum = null; if (M.arm) { arm = new THREE.Group(); arm.position.set(0, ROLL.pivot[1], -ROLL.pivot[0]); drum = mesh(M.drum, mat); drum.position.z = -ROLL.len; arm.add(mesh(M.arm, mat), drum, muzzle); rig.add(arm); } else rig.add(muzzle);
  let back = 0, bv = 0, t = 0, fill = 1, want = 1, heat = 0, charge = 0, shot = 9, down = 0, pitch = 0.05, spin = 0, sv = 0;
  const api = {
    root, muzzle, fore, icon: armIcon(id), tint: teamColor, triangles: [M.body, M.arm, M.drum].reduce((n, g) => n + (g ? g.attributes.position.count / 3 : 0), 0),
    kick(power = 1) { shot = 0; bv = 9 * power; heat = 1; },
    setColor(c) { u.uTeam.value.set(c); api.tint = c; },
    update(dt, s = {}) {
      dt = Math.min(0.1, dt || 0); t += dt; shot += dt; const f = share(s.tank); if (f !== null) want = f; fill += (want - fill) * k(12, dt); u.uFill.value = fill; u.uT.value = t;
      bv += (-back * 300 - bv * 24) * dt; back += bv * dt; const r = RECOIL[id], b = back * 4.2; rig.position.z = r[0] * b; rig.rotation.x = r[1] * b; heat = Math.max(0, heat - dt * (s.fire ? 1 : 2.2)); charge += ((s.charge || 0) - charge) * k(30, dt);
      if (id === 2) u.uGlow.value = shot < 0.12 ? 1.1 : 0.06 + charge * 1.04; else if (id === 3) u.uGlow.value = shot < 0.55 ? Math.min(1.1, shot * 2) : 1.1; else u.uGlow.value = 1.1; // blaster: the line fills again after each shot
      if (id === 0 && s.fire) { rig.position.x = Math.sin(t * 87) * 0.0016; rig.position.y = Math.sin(t * 71) * 0.0014; }
      if (arm) swing(dt, s);
    },
    dispose() { root.removeFromParent(); mat.dispose(); }, // shapes are shared
  };
  // The shaft turns in its joint: flat on the floor while rolling, carried in front otherwise, up over the shoulder for a throw.
  function swing(dt, s) {
    const sp = s.roll === true ? 5 : Number(s.roll) || 0, on = s.roll ? 1 : 0; root.updateWorldMatrix(true, false); root.matrixWorld.decompose(v0, q0, s0); v1.set(0, 0, -1).applyQuaternion(q0); const handYaw = Math.atan2(-v1.x, -v1.z), scale = s0.x || 1;
    let yaw = s.yaw, ground = s.ground; const person = root.parent?.userData.fore === fore ? root.parent.parent?.parent : null; if (person && (yaw === undefined || ground === undefined)) { const e = person.matrixWorld.elements; yaw ??= Math.atan2(e[8], e[0] ) ; ground ??= e[13]; }
    down += ((on ? 1 : 0) - down) * k(on ? 16 : 11, dt); v1.set(0, ROLL.pivot[1], -ROLL.pivot[0]).applyQuaternion(q0).multiplyScalar(scale).add(v0);
    const floor = ground ?? v1.y - 1.12, low = -Math.asin(Math.max(-0.2, Math.min(0.96, (v1.y - floor - ROLL.r * scale - 0.01) / (ROLL.len * scale))));
    let aim = 0.04 + 0.03 * Math.sin(t * 1.7), fast = 11; const w = charge > 0.02 ? charge : 0; if (w) { aim = 0.04 + 1.6 * w; fast = 18; } if (shot < 0.42) { aim = shot < 0.04 ? 1.45 : -0.62; fast = shot < 0.04 ? 40 : 30; } // up, then the fling
    pitch += (aim - pitch) * k(fast, dt); const p = pitch + (low - pitch) * down, y = yaw === undefined ? 0 : Math.atan2(Math.sin(yaw - handYaw), Math.cos(yaw - handYaw)) * Math.max(down, 0.6);
    q1.setFromEuler(E.set(p, handYaw + y, 0)); arm.quaternion.copy(q0).invert().multiply(q1); if (shot < 0.3) sv = Math.max(sv, 16); sv += ((on ? sp / (ROLL.r * scale) : 0) - sv) * k(on ? 20 : 2.5, dt); spin = (spin + sv * dt) % (Math.PI * 2); drum.rotation.x = -spin;
    v1.set(0, -0.026, -0.27).applyQuaternion(arm.quaternion); fore[0] = v1.x; fore[1] = v1.y + ROLL.pivot[1]; fore[2] = v1.z - ROLL.pivot[0]; q2.copy(q0);
  }
  api.update(0); return api;
}
// The bomb as it is held before the throw. In flight it is drawn by fx.js.
export function createBomb(teamColor = 0xffa114, { quality = 'high' } = {}) { const low = quality === 'low', mat = armMaterial(teamColor, { low }), root = new THREE.Group(); root.name = 'paintarm:bomb'; root.add(mesh(model(8, low).body, mat)); return { root, icon: ICONS.bomb, setColor(c) { mat.userData.u.uTeam.value.set(c); }, dispose() { root.removeFromParent(); mat.dispose(); } }; }
// The tank for the back. Origin on the back of the person, +Z away from them.
export function createTank(teamColor = 0xffa114, { quality = 'high' } = {}) {
  const low = quality === 'low', M = model(9, low), mat = armMaterial(teamColor, { low }), u = mat.userData.u, root = new THREE.Group(); root.name = 'painttank'; root.add(mesh(M.body, mat));
  return { root, triangles: M.body.attributes.position.count / 3, level(v) { u.uFill.value = share(v) ?? 1; }, setColor(c) { u.uTeam.value.set(c); }, dispose() { root.removeFromParent(); mat.dispose(); } };
}
// Hang a tank on a person from createCharacter: it follows the chest.
export function wearTank(character, tank) { const c = character.root.getObjectByName('chest'); if (!c) return false; const own = character.root.getObjectByName('prop'); if (own) own.scale.setScalar(0.001); /* what they carry on their back in the other modes stays at home */ c.add(tank.root); tank.root.position.set(0, 0.03, 0.155); return true; }
