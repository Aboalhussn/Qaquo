// createWeapon(0..4 | 9) -> { root, muzzle, kick(), reload(ms), ammo(share 0..1), update(dt), icon, tint }
import * as THREE from 'three';
import { WEAPONS, BALLOON } from '../../shared/battle/config.js';
import { model, balloonGeo, TINT } from './arms/models.js';
import { toyMaterial, tankMaterial } from './arms/parts.js';
import { ICONS } from './arms/icons.js';
export { ICONS, TINT };
export const weaponIcon = id => ICONS[id === BALLOON.id ? 'balloon' : WEAPONS[id].key];
const RECOIL = [[0.035, 0.03], [0.16, 0.2], [0.2, 0.22], [0.11, 0.12], [0.13, 0.09]]; // [back in metres, up in radians]
const ease = t => 1 - (1 - t) ** 3, hump = t => Math.sin(Math.PI * Math.min(1, Math.max(0, t)));
let tankProto, bg;
// Same vertex data, own draw range: lets one launcher hide its tomatoes without copying geometry.
const view = g => { const v = new THREE.BufferGeometry(); for (const k in g.attributes) v.setAttribute(k, g.attributes[k]); v.setIndex(g.index); v.boundingSphere = g.boundingSphere; return v; };
const mesh = (geo, at) => { const m = new THREE.Mesh(geo, toyMaterial()); m.castShadow = true; m.position.set(...at); return m; };

function createBalloon() {
  const root = new THREE.Group(), rig = new THREE.Group(), muzzle = new THREE.Object3D(); root.name = 'arm:balloon'; root.add(rig);
  bg ||= balloonGeo(); const b = mesh(bg, [0, 0.1, 0]); rig.add(b, muzzle); muzzle.position.set(0, 0.12, -0.1);
  let away = 0, t = 0, wob = 0;
  return { root, muzzle, icon: ICONS.balloon, tint: TINT.balloon, kick() { away = 0.75; }, reload() {}, ammo(n) { b.visible = n > 0; },
    update(dt) { t += dt; away = Math.max(0, away - dt); const g = away > 0.3 ? 0 : 1 - away / 0.3; if (away > 0) wob = 1; wob *= Math.exp(-3 * dt); const s = Math.max(0.001, ease(g)), w = Math.sin(t * 16) * (0.02 + wob * 0.09); b.scale.set(s * (1 + w), s * (1 - w), s * (1 + w)); } };
}
export function createWeapon(id) {
  if (id === BALLOON.id) return createBalloon();
  const spec = WEAPONS[id], M = model(id), root = new THREE.Group(), rig = new THREE.Group(), muzzle = new THREE.Object3D(); root.name = 'arm:' + spec.key; root.add(rig); rig.add(mesh(M.body, [0, 0, 0]), muzzle); muzzle.position.set(...M.muzzle);
  const mv = M.moves.map(o => { const m = mesh(o.each || o.base ? view(o.geo) : o.geo, o.at); if (id === 0 || o.geo.index.count < 200) m.castShadow = false; rig.add(m); return m; });
  let tank = null; if (M.tank) { tankProto ||= tankMaterial(); const m = tankProto.clone(); m.uniforms.lo.value = M.tank.lo; m.uniforms.hi.value = M.tank.hi; tank = new THREE.Mesh(M.tank.geo, m); tank.position.set(...M.tank.at); tank.renderOrder = 2; rig.add(tank); }
  // time since the last shot; reload progress 0..1 (1 = done); share of the clip left; recoil spring
  let shot = 9, re = 1, reT = 1, left = 1, shown = 1, back = 0, bv = 0, spin = 0, t = 0, sx = 0, sz = 0, vx = 0, vz = 0, px = 0, pz = 0, seen = false;
  const load = n => { left = Math.min(1, Math.max(0, n)); };
  return {
    root, muzzle, icon: ICONS[spec.key], tint: TINT[spec.key],
    kick() { shot = 0; bv = 9; re = 1; load((left < 0.001 ? 1 : left) - 1 / spec.clip); },
    reload(ms = spec.reload) { re = 0; reT = ms / 1000; },
    dispose() { tank?.material.dispose(); }, // everything else is shared
    ammo(share) { load(share); }, // call when the server or the HUD knows better
    update(dt) {
      if (dt > 0.1) dt = 0.1; t += dt; shot += dt;
      if (re < 1) { re = Math.min(1, re + dt / reT); if (re === 1) left = 1; }
      bv += (-back * 260 - bv * 22) * dt; back += bv * dt; const r = RECOIL[id], k = back * 4.2, h = re < 1 ? hump(re) : 0;
      rig.position.set(0, -0.05 * h, r[0] * k); rig.rotation.set(r[1] * k - 0.42 * h, 0, 0.35 * h);
      if (id === 0) { // pump slides, water drops and sways with the hand
        mv[0].position.z = M.moves[0].at[2] + (re < 1 ? 0.075 * (0.5 - 0.5 * Math.cos(re * Math.PI * 8)) : 0.05 * Math.max(0, 1 - shot * 9));
        const e = root.matrixWorld.elements, dx = seen ? (e[12] - px) / Math.max(dt, 1e-3) : 0, dz = seen ? (e[14] - pz) / Math.max(dt, 1e-3) : 0; px = e[12]; pz = e[14]; seen = true;
        const fx = Math.max(-9, Math.min(9, dx)), fz = Math.max(-9, Math.min(9, dz)), lx = fx * e[0] + fz * e[2], lz = fx * e[8] + fz * e[10];
        vx += ((lx * 0.05 - sx) * 90 - vx * 5) * dt; vz += ((lz * 0.05 + (shot < 0.06 ? 0.5 : 0) - sz) * 90 - vz * 5) * dt; sx += vx * dt; sz += vz * dt;
        shown += ((re < 1 ? Math.max(left, re) : left) - shown) * Math.min(1, dt * 12); const u = tank.material.uniforms; u.lvl.value = shown; u.tilt.value.set(sx + rig.rotation.z, sz - rig.rotation.x); u.tm.value = t;
      } else if (id === 1) { // cork flies out, its string pulls the next one in; the key winds back up
        const m = mv[1], q = re < 1 ? re : Math.min(1, shot / 0.75), empty = left <= 0.001 && re === 1; m.visible = q > 0.35 && !empty; m.position.z = M.moves[1].at[2] - 0.3 * (1 - ease(Math.min(1, Math.max(0, (q - 0.35) / 0.5))));
        spin += dt * (re < 1 ? 14 : shot < 0.35 ? -18 : 0); mv[0].rotation.x = spin;
      } else if (id === 2) { // tomatoes leave the crate one by one and drop back in
        const n = M.moves[0].each, have = Math.round((re < 1 ? re : left) * n.length); let c = 0; for (let i = 0; i < have && i < n.length; i++) c += n[i]; mv[0].geometry.setDrawRange(0, c); mv[0].visible = c > 0;
        mv[0].position.y = (re < 1 ? 0.05 * Math.abs(Math.sin(re * Math.PI * 4)) : 0) + 0.05 * hump(shot / 0.25);
      } else if (id === 3) { // bellows clap shut, open again; the paper wheel spins
        const c = re < 1 ? 0.5 - 0.5 * Math.cos(re * Math.PI * 6) : shot < 0.07 ? shot / 0.07 : 1 - ease(Math.min(1, (shot - 0.07) / 0.4)); mv[0].scale.y = 1 - 0.72 * c;
        spin += dt * (1.5 + 38 * Math.exp(-shot * 3.5)); mv[1].rotation.z = spin;
      } else { // cradle runs down the rails on its spring, then is cranked back with a new pillow
        const c = shot < 0.06 ? shot / 0.06 : 1 - ease(Math.min(1, (shot - 0.06) / 0.42)), w = shot > 0.06 && shot < 0.3 ? Math.sin(shot * 70) * 0.012 : 0, z = 0.26 * c + w + (re < 1 ? 0.2 * hump(re) : 0);
        mv[1].position.z = -z; mv[0].scale.z = 0.27 + z; const gone = shot < 0.4 || (left <= 0.001 && re > 0.99) || re < 0.55; mv[1].geometry.setDrawRange(0, gone ? M.moves[1].base : M.moves[1].geo.index.count);
      }
    },
  };
}
