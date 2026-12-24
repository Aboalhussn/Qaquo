// What you see of yourself in first person: your own two hands, cut out of your character, and the weapon.
// createFirstPerson(parent) -> { gun, show(character mesh, weapon id), hide(), update(dt, camera, s), tip(out), dispose() }
// Everything is built in metres and drawn at a small scale right in front of the eye, so it never sinks into a wall.
import * as THREE from 'three';
import { BONES, GRIP, WR } from './chars/body.js';
import { createWeapon } from './weapons.js';
const SCALE = 0.36, HIP = [0.2, -0.27, -0.42], K = 1.12, IDX = Object.fromEntries(BONES.map((b, i) => [b[0], i])), AT = Object.fromEntries(BONES.map(b => [b[0], b.slice(2)]));
const E = new THREE.Euler(), quat = (x, y, z) => new THREE.Quaternion().setFromEuler(E.set(x, y, z, 'YXZ')), RH = quat(1.25, 0, 0), LH = quat(0, 0, 1.15).multiply(quat(1.4, 0, 0)), DOWN = new THREE.Vector3(0, -1, 0); // the same grips as in chars/anim.js
const damp = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt), mix = (a, b, t) => a + (b - a) * t;
// The triangles of one bone, moved so that the bone lies at the origin.
const cuts = new WeakMap();
function cut(geo, bone) {
  let all = cuts.get(geo); if (!all) cuts.set(geo, all = {}); if (all[bone]) return all[bone];
  const J = geo.attributes.skinIndex, W = geo.attributes.skinWeight, id = IDX[bone], I = geo.index, o = AT[bone], keep = [], map = new Map(), mine = i => { let w = 0; for (let k = 0; k < 4; k++) if (J.getComponent(i, k) === id) w += W.getComponent(i, k); return w > 0.5; };
  const out = new THREE.BufferGeometry(), idx = []; for (let t = 0; t < I.count; t += 3) { const v = [I.getX(t), I.getX(t + 1), I.getX(t + 2)]; if (v.filter(mine).length < 2) continue; for (const i of v) { if (!map.has(i)) { map.set(i, keep.length); keep.push(i); } idx.push(map.get(i)); } }
  for (const n of ['position', 'normal', 'color', 'gloss']) { const a = geo.attributes[n], s = a.itemSize, d = new Float32Array(keep.length * s); keep.forEach((i, j) => { for (let k = 0; k < s; k++) d[j * s + k] = a.getComponent(i, k) - (n === 'position' ? o[k] : 0); }); out.setAttribute(n, new THREE.BufferAttribute(d, s)); }
  out.setIndex(idx); return (all[bone] = out);
}
export function createFirstPerson(parent) {
  const root = new THREE.Group(), rig = new THREE.Group(), arms = []; root.name = 'first-person'; root.visible = false; root.scale.setScalar(SCALE); root.add(rig); parent.add(root);
  for (const S of ['R', 'L']) { const hand = new THREE.Mesh(), fore = new THREE.Mesh(); for (const m of [hand, fore]) { m.frustumCulled = false; rig.add(m); } arms.push({ S, hand, fore }); }
  const guns = {}, wrist = new THREE.Vector3(), dir = new THREE.Vector3(), g = new THREE.Vector3(), q = new THREE.Quaternion(); let gun = null, id = -1, of = null, top = 0.2, up = 0, ph = 0, sx = 0, sy = 0, run = 0, air = 0, re = 0, zoom = 0, lastYaw = null, lastPitch = 0;
  return {
    root, get gun() { return gun; },
    show(body, w, fist = 1) {
      if (of !== body) { of = body; const mesh = body.getObjectByProperty('isSkinnedMesh', true); for (const a of arms) { a.hand.visible = a.fore.visible = !!mesh; if (mesh) { a.hand.geometry = cut(mesh.geometry, 'hand' + a.S); a.fore.geometry = cut(mesh.geometry, 'fore' + a.S); a.hand.material = a.fore.material = mesh.material; } } }
      this.fist = fist; const fresh = id !== w || !root.visible; if (id !== w) { id = w; if (gun) gun.root.visible = false; if (!guns[w]) { guns[w] = createWeapon(w); guns[w].root.traverse(o => { o.castShadow = false; o.frustumCulled = false; }); rig.add(guns[w].root); } gun = guns[w]; gun.root.visible = true; up = 1; const b = gun.root.getObjectByProperty('isMesh', true).geometry; b.boundingBox || b.computeBoundingBox(); top = b.boundingBox.max.y; }
      if (!root.visible) { root.visible = true; lastYaw = null; } return fresh; // true = new in the hands: tell it how full it is
    },
    hide() { root.visible = false; },
    // s = { speed, side, sprint, air, reload, zoom 0..1, yaw, pitch, calm }
    update(dt, camera, s) {
      root.position.copy(camera.position); root.quaternion.copy(camera.quaternion); if (!gun) return; gun.update(dt);
      if (lastYaw === null) { lastYaw = s.yaw; lastPitch = s.pitch; } let dy = s.yaw - lastYaw; dy -= Math.round(dy / (2 * Math.PI)) * 2 * Math.PI; const lag = s.calm ? 0 : 1 / Math.max(dt, 0.004); sx = damp(sx, Math.max(-0.05, Math.min(0.05, dy * lag * 0.012)), 10, dt); sy = damp(sy, Math.max(-0.04, Math.min(0.04, (s.pitch - lastPitch) * lag * 0.012)), 10, dt); lastYaw = s.yaw; lastPitch = s.pitch;
      up = damp(up, 0, 11, dt); run = damp(run, s.sprint ? 1 : 0, 9, dt); air = damp(air, s.air ? 1 : 0, 9, dt); re = damp(re, s.reload ? 1 : 0, 12, dt); zoom = s.zoom; const z = zoom * (1 - re), h = 1 - z, walk = s.air || s.calm ? 0 : Math.min(1, s.speed / 6.4); ph += dt * (5.5 + s.speed * 0.75); const b = walk * (0.25 + 0.75 * h);
      rig.position.set(mix(HIP[0], 0, z) + Math.sin(ph) * 0.011 * b - sx * h - 0.05 * run, mix(HIP[1], -top - 0.035, z) - Math.abs(Math.cos(ph)) * 0.014 * b - 0.4 * up - sy * h + 0.03 * air - 0.05 * run - 0.03 * re, mix(HIP[2], -0.4, z) + 0.04 * run);
      rig.rotation.set(-0.7 * up + 0.05 * run + 0.16 * re + sy * 1.4 * h, 0.035 * h + 0.62 * run + 0.14 * re + sx * 1.6 * h, -0.02 * h + 0.1 * run - sx * 1.5 * h + Math.sin(ph) * 0.008 * b, 'YXZ');
      // hands on the weapon, elbows below the picture
      const inner = gun.root.children[0], fore = gun.root.userData.fore || [0, 0, -0.21], k = K * this.fist;
      for (const a of arms) { const L = a.S === 'L'; q.copy(L ? LH : RH); g.set((L ? -1 : 1) * GRIP[0] * k, GRIP[1] * k, 0).applyQuaternion(q); wrist.set(L ? fore[0] : 0, L ? fore[1] : 0, L ? fore[2] : 0); if (inner) wrist.applyEuler(inner.rotation).add(inner.position); wrist.sub(g);
        if (L && re > 0.01) { const w = re * (0.35 + 0.65 * Math.abs(Math.sin(ph * 0.7))); wrist.x -= 0.03 * w; wrist.y -= 0.16 * w; wrist.z += 0.12 * w; }
        a.hand.quaternion.copy(q); a.hand.position.copy(wrist); dir.set(L ? -0.2 : 0.17, -0.42, L ? 0.3 : 0.34).normalize(); a.fore.quaternion.setFromUnitVectors(DOWN, g.copy(dir).negate()); a.fore.position.copy(wrist).addScaledVector(dir, WR); }
      root.updateMatrixWorld(true);
    },
    // the end of the barrel, as far away as it would be at full size
    tip(out, camera) { gun.muzzle.getWorldPosition(out); return out.sub(camera.position).divideScalar(SCALE).add(camera.position); },
    dispose() { root.removeFromParent(); },
  };
}
