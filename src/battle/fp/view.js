// Workbench for the first person view. window.sheet([{...}, ...], columns, w, h) draws many states side by side:
// { kind: 'hand', look, yaw, pitch, pose, side, d, at } a hand alone
import * as THREE from 'three';
import { buildSky, buildLights, skyEnv } from '../../world/core/sky.js';
import { createArms } from './arms.js';
import { REST, HAND } from './skeleton.js';
import { lens, closeMaterial } from './material.js';
import { WEAPONS } from '../../../shared/battle/config.js';
import { model } from '../arms/models.js';
import GRIPS from './grips.js';
import { DETAILS } from './details.js';
import { createFirstPerson } from '../firstperson.js';
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setPixelRatio(1); r.toneMapping = THREE.NeutralToneMapping; document.body.append(r.domElement);
const scene = new THREE.Scene(), V = (x, y, z) => new THREE.Vector3(x, y, z); buildSky(scene); const light = buildLights(scene, 'high'); light.focus(V(0, 0, 0)); scene.environment = skyEnv(r); scene.environmentIntensity = 0.35;
const M = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9 }), floor = new THREE.Mesh(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2), M(0xd8c39c)); scene.add(floor);
const block = (w, h, d, x, z, c) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M(c)); m.position.set(x, h / 2, z); scene.add(m); }; block(14, 9, 8, -14, -34, 0xf0c04a); block(10, 13, 8, 2, -44, 0xe9dcc2); block(12, 10, 8, 17, -36, 0x8fd0b8); block(2, 1, 2, 5, -12, 0x2a3160); block(1.2, 0.5, 3, -5, -10, 0x18b7a6);
const cam = new THREE.PerspectiveCamera(70, 1, 0.12, 900), cache = {};
const arms = (look, team) => (cache['a' + look + team] ||= createArms({ look, team }));
const kinds = {
  hand(o) { floor.material.color.set(o.ground ?? 0xd8c39c); const wide = o.wide ?? 0.12, a = arms(o.look || 0, o.team ?? 0xff6b57); scene.add(a.mesh); const at = V(0, 1.5, 0); a.mesh.position.copy(at); const q = new THREE.Quaternion(), p = o.pose || REST; a.place(0, V(o.both ? wide : 0, 0, 0), q, V(o.both ? wide : 0, 0, 1), p); a.place(1, V(o.both ? -wide : 5, 0, 0), q, V(o.both ? -wide : 5, 0, 1), p); const d = o.d || 0.36, yw = o.yaw || 0, pt = o.pitch ?? 0.6, c = at.clone().add(V(...(o.at || [0, 0, -0.07]))); cam.fov = 40; lens.value = 1; cam.position.set(c.x + Math.sin(yw) * Math.cos(pt) * d, c.y + Math.sin(pt) * d, c.z + Math.cos(yw) * Math.cos(pt) * d); cam.lookAt(c); return () => { a.mesh.removeFromParent(); floor.material.color.set(0xd8c39c); }; },
  // both hands on a weapon, seen from any side: { w, look, yaw, pitch, d, at, hold: 'L' | 'mag' ... }
  grip(o) { const a = arms(o.look ?? 0, 0xff6b57), key = WEAPONS[o.w].key, G = GRIPS[key][o.look === 1 ? 'glove' : 'hand'], g = (cache['g' + o.w] ||= gunOf(o.w)), at = V(0, 1.5, 0); scene.add(a.mesh, g); a.mesh.position.copy(at); g.position.copy(at); const put = (side, h, off) => a.place(side, V(...h.p).add(off || V(0, 0, 0)), new THREE.Quaternion(...h.q), V(side ? -0.3 : 0.24, -0.42, side ? 0.12 : 0.36), h.a, HAND);
    put(0, G.R); const n = o.hold || 'L', mv = model(o.w).moves[{ pistol: 1, sniper: 1, launcher: 2, shock: 2, rifle: 1, frost: 1, ricochet: 2, blade: 2, smg: 1 }[key]]; if (G[n]) put(1, G[n], n === 'mag' ? V(...mv.at) : null); const d = o.d || 0.6, yw = o.yaw || 0, pt = o.pitch ?? 0.3, c = at.clone().add(V(...(o.at || [0, 0, -0.1]))); cam.fov = 40; lens.value = 1; cam.position.set(c.x + Math.sin(yw) * Math.cos(pt) * d, c.y + Math.sin(pt) * d, c.z + Math.cos(yw) * Math.cos(pt) * d); cam.lookAt(c); return () => { a.mesh.removeFromParent(); g.removeFromParent(); }; },
  // the view itself: { w, look, do: 'hip' | 'aim' | 'run' | 'walk' | 'fire' | 'reload' | 'swap' | 'toss' | 'land' | 'hit' | 'turn', at: seconds (reload: share), left: share of the clip, to: next weapon, fov }
  rig(o, aspect) {
    const f = createFirstPerson(scene), S = { speed: 0, sprint: false, air: false, zoom: 0, yaw: o.face ?? 0.25, pitch: 0 }, spec = WEAPONS[o.w], dt = 1 / 60; cam.position.set(0, 1.55, 0); cam.rotation.set(0, S.yaw, 0, 'YXZ'); cam.fov = o.fov || (aspect < 1 ? 84 : 70); cam.aspect = aspect; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const act = o.do || 'hip', step = (n, d = dt) => { for (let i = 0; i < n; i++) f.update(d, cam, S); }, during = (time) => { while (time > 1e-6) { const d = Math.min(dt, time); f.update(d, cam, S); time -= d; } };
    f.show(o.look || 0, o.team ?? 0xff6b57, o.w); f.gun.ammo(o.left ?? 0.8); if (act === 'aim' || o.zoom) S.zoom = 1; if (act === 'run') { S.speed = 8.6; S.sprint = true; } if (act === 'walk') S.speed = 6.4; step(70); const at = o.at ?? 0;
    if (act === 'aim' && !o.fov) { cam.fov = spec.zoom || 48; cam.updateProjectionMatrix(); step(1); } if (act === 'run' || act === 'walk') during(at); if (act === 'fire') { f.fire(); during(at); } if (act === 'reload') { if (o.empty !== 0) f.gun.ammo(0); f.reload(spec.reload); during(at * spec.reload / 1000); } if (act === 'swap') { f.show(o.look || 0, o.team ?? 0xff6b57, o.to ?? 5); during(at); }
    if (act === 'toss') { f.toss(); during(at); } if (act === 'land') { S.air = true; step(35); S.air = false; during(at); } if (act === 'hit') { f.hit(0.7, 1); during(at); } if (act === 'turn') { for (let i = 0; i < 14; i++) { S.yaw += 0.06; f.update(dt, cam, S); } }
    return () => f.dispose();
  },
};
function gunOf(w) { const M = model(w), g = new THREE.Group(), add = (geo, at) => { const m = new THREE.Mesh(geo, closeMaterial()); m.position.set(...at); m.frustumCulled = false; g.add(m); }; add(M.body, [0, 0, 0]); M.moves.forEach(m => add(m.geo, m.at)); const s = DETAILS[WEAPONS[w].key]?.solid?.(); if (s) add(s, [0, 0, 0]); return g; }
window.sheet = async (cells, cols = 4, w = 320, h = 240) => {
  const rows = Math.ceil(cells.length / cols); r.setSize(cols * w, rows * h); r.setScissorTest(true); r.autoClear = true; const info = [];
  for (let i = 0; i < cells.length; i++) { const o = cells[i], x = i % cols, y = Math.floor(i / cols), un = await kinds[o.kind](o, w / h); cam.aspect = w / h; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); r.setViewport(x * w, (rows - 1 - y) * h, w, h); r.setScissor(x * w, (rows - 1 - y) * h, w, h); r.render(scene, cam); info.push([r.info.render.calls, r.info.render.triangles]); un?.(); }
  mark(cells, cols, w, h); return info;
};
// numbers in the corner of every picture
function mark() {}
window.tris = () => Object.fromEntries(Object.entries(cache).filter(([k]) => k[0] === 'a').map(([k, a]) => [k, a.mesh.geometry.index.count / 3]));
window.ready = true;
// Looks for faults by numbers: jumps between two frames, broken numbers, arm ends inside the picture. window.probe() -> list
const key0 = (n, s) => s.key === window.dbg;
window.probe = () => {
  const out = [], v = V(0, 0, 0), w = V(0, 0, 0), worst = {};
  for (const [aw, ah] of [[1280, 720], [2560, 1080], [740, 340], [390, 844]]) for (let g = 0; g < 10; g++) for (const look of [0, 1]) {
    const f = createFirstPerson(scene), S = { speed: 0, sprint: false, air: false, zoom: 0, yaw: 0, pitch: 0 }, dt = 1 / 60, aspect = aw / ah, spec = WEAPONS[g]; cam.position.set(0, 1.55, 0); cam.rotation.set(0, 0, 0); cam.fov = aspect < 1 ? 84 : 70; cam.aspect = aspect; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    f.show(look, 0xff0000, g); let last = null, name = '';
    const step = n => { for (let i = 0; i < n; i++) { f.update(dt, cam, S); const b = f.rig.arms.mesh.skeleton.bones, now = [b[1].matrixWorld, b[18].matrixWorld, f.rig.hold.matrix].map(m => V(m.elements[12], m.elements[13], m.elements[14])); f.rig.hold.updateMatrix(); if (last) now.forEach((p, k) => { const d = p.distanceTo(last[k]); if (!(d < 0.13)) { if (window.dbg && key0(name, spec)) console.log(name, spec.key, k, i, d.toFixed(2), JSON.stringify(f.gun.state), last[k].toArray().map(q => q.toFixed(2)).join(), p.toArray().map(q => q.toFixed(2)).join()); const key = `${name} ${spec.key} ${['R', 'L', 'gun'][k]}`; worst[key] = Math.max(worst[key] || 0, d || 99); } }); last = now;
      for (const o of [0, 17]) { const e = b[o].matrixWorld.elements; v.set(e[12] + e[8] * 0.7, e[13] + e[9] * 0.7, e[14] + e[10] * 0.7); if (v.z > -0.005) continue; const tv = Math.tan(cam.fov * Math.PI / 360) / lens.value, r = 0.06 * HAND; if (Math.abs(v.x) - r < -v.z * tv * aspect && Math.abs(v.y) - r < -v.z * tv) out.push(`${name} ${spec.key} ${o ? 'L' : 'R'} ${aw}x${ah} arm end ${v.toArray().map(q => q.toFixed(2))}`); } } };
    const act = (n, fn, k) => { name = n; fn(); step(k); };
    act('up', () => {}, 40); act('fire', () => f.fire(), 70); act('burst', () => { f.fire(); }, 5); act('burst', () => f.fire(), 60); act('reload', () => { f.gun.ammo(0); f.reload(spec.reload); }, Math.ceil(spec.reload * 0.06) + 20); act('cut', () => { f.reload(spec.reload); }, 40); act('swap', () => f.show(look, 0xff0000, (g + 1) % 10), 6); act('swapback', () => f.show(look, 0xff0000, g), 50);
    act('aim', () => { S.zoom = 1; }, 30); act('aimfire', () => f.fire(), 40); act('aimreload', () => { f.reload(spec.reload); }, 40); act('unaim', () => { S.zoom = 0; }, 140); act('run', () => { S.speed = 8.6; S.sprint = true; }, 60); act('runfire', () => { S.sprint = false; f.fire(); }, 20); act('jump', () => { S.air = true; }, 30); act('land', () => { S.air = false; }, 30); act('toss', () => f.toss(), 60); act('hit', () => f.hit(1, 1), 30); act('tossreload', () => { f.reload(spec.reload); f.toss(); }, 60); act('late', () => { f.hide(); f.show(look, 0xff0000, g); last = null; }, 1); f.reload(spec.reload, 0.5); step(60); f.dispose();
  }
  void w; return JSON.stringify([worst, out.length, [...new Set(out.map(o => o.split(' arm')[0]))].slice(0, 60)]);
};
