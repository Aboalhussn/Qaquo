// createWeapon(0..9 | BALLOON.id) -> { root, muzzle, kick(), reload(ms), ammo(share 0..1), update(dt), icon, tint }
import * as THREE from 'three';
import { WEAPONS, BALLOON } from '../../shared/battle/config.js';
import { model, grenadeModel, TINT } from './arms/models.js';
import { toyMaterial } from './arms/parts.js';
import { ICONS } from './arms/icons.js';
export { ICONS, TINT };
export const weaponIcon = id => ICONS[id === BALLOON.id ? 'balloon' : WEAPONS[id].key];
const ease = t => 1 - (1 - t) ** 3, hump = t => Math.sin(Math.PI * Math.min(1, Math.max(0, t)));
const mesh = (geo, at) => { const m = new THREE.Mesh(geo, toyMaterial()); m.castShadow = true; m.position.set(...at); return m; };

function createBalloon() {
  const root = new THREE.Group(), rig = new THREE.Group(), muzzle = new THREE.Object3D(); root.name = 'arm:balloon'; root.add(rig);
  const b = mesh(grenadeModel().body, [0, 0.02, 0]); rig.add(b, muzzle); muzzle.position.set(0, 0.12, -0.1);
  let away = 0;
  return { root, muzzle, icon: ICONS.balloon, tint: TINT.balloon, kick() { away = 0.75; }, reload() {}, ammo(n) { b.visible = n > 0; },
    rest() { away = 0; }, inner: rig, moves: [], state: { shot: 9, re: 1, left: 1 }, body: b, update(dt) { away = Math.max(0, away - dt); b.scale.setScalar(Math.max(0.001, ease(away > 0.3 ? 0 : 1 - away / 0.3))); } };
}
export const createGrenade = () => new THREE.Mesh(grenadeModel().body, toyMaterial()); // just the thing, for the hand that throws it
export function createWeapon(id, close = null) { // close = the model from closeModel(), for the first person view
  if (id === BALLOON.id) return createBalloon();
  const spec = WEAPONS[id], M = close || model(id), root = new THREE.Group(), rig = new THREE.Group(), muzzle = new THREE.Object3D(); root.name = 'arm:' + spec.key; root.userData.fore = M.fore; root.userData.one = spec.key === 'pistol'; /* held in one hand */ root.add(rig); rig.add(mesh(M.body, [0, 0, 0]), muzzle); muzzle.position.set(...M.muzzle);
  const mv = M.moves.map(o => { const m = mesh(o.geo, o.at); if (o.geo.index.count < 200) m.castShadow = false; rig.add(m); return m; });
  // time since the last shot; reload progress 0..1 (1 = done); share of the clip left; recoil spring
  let shot = 9, re = 1, reT = 1, left = 1, back = 0, bv = 0, t = 0;
  const load = n => { left = Math.min(1, Math.max(0, n)); };
  const state = { shot, re, left }; // for whoever draws hands on it
  return {
    root, muzzle, inner: rig, moves: mv, state, icon: ICONS[spec.key], tint: TINT[spec.key],
    kick() { shot = 0; bv = 9; re = 1; load((left < 0.001 ? 1 : left) - 1 / spec.clip); },
    reload(ms = spec.reload, done = 0) { re = Math.min(0.999, done); reT = ms / 1000; }, // done = share that is already behind
    rest() { re = 1; shot = 9; back = bv = 0; }, // put away: nothing goes on by itself
    dispose() {}, // everything is shared
    ammo(share) { load(share); }, // call when the server or the HUD knows better
    update(dt) {
      if (dt > 0.1) dt = 0.1; t += dt; shot += dt;
      if (re < 1) { re = Math.min(1, re + dt / reT); if (re === 1) left = 1; }
      for (let n = Math.ceil(dt * 90), q = dt / n; n-- > 0;) { bv += (-back * 260 - bv * 22) * q; back += bv * q; } const r = M.recoil, k = back * 4.2, h = re < 1 ? hump(re) : 0;
      rig.position.set(0, -0.05 * h, r[0] * k); rig.rotation.set(r[1] * k - 0.42 * h, 0, 0.35 * h);
      M.act?.(mv, { t, dt, shot, re, left, ease, hump, back }); state.shot = shot; state.re = re; state.left = left;
    },
  };
}
