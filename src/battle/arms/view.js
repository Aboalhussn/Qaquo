// Workbench: ?view=weapons|side|front|held|poses|one|crates|fx1|fx2|play  &w=7,8 (which weapons, 10 = grenade)  &yaw=  &still=1
import * as THREE from 'three';
import '@fontsource/cairo/700.css';
import { WEAPONS, BALLOON } from '../../../shared/battle/config.js';
import { buildSky, buildLights, skyEnv } from '../../world/core/sky.js';
import { PAL } from '../../world/core/palette.js';
import { createWeapon, weaponIcon, ICONS } from '../weapons.js';
import { model } from './models.js';
import { createCharacter } from '../characters.js';
const Q = new URLSearchParams(location.search), mode = Q.get('view') || 'play';
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setPixelRatio(Number(Q.get('pr') || Math.min(devicePixelRatio, 2))); r.setSize(innerWidth, innerHeight); document.body.prepend(r.domElement);
r.toneMapping = THREE.NeutralToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.05, 400), V = (x, y, z) => new THREE.Vector3(x, y, z);
scene.fog = new THREE.Fog(PAL.haze, 160, 900); buildSky(scene); const light = buildLights(scene, 'high'); light.focus(V(0, 0, 0)); scene.environment = skyEnv(r); scene.environmentIntensity = 0.35; Object.assign(light.sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14 }); light.sun.shadow.camera.updateProjectionMatrix(); light.sun.shadow.normalBias = 0.03;
const M = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9 }), floor = new THREE.Mesh(new THREE.PlaneGeometry(200, 200).rotateX(-Math.PI / 2), M(0xd8c39c)); floor.receiveShadow = true; scene.add(floor);
const block = (w, h, d, x, y, z, c) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M(c)); m.position.set(x, y + h / 2, z); m.castShadow = m.receiveShadow = true; scene.add(m); return m; };
// arms[id] for the ten weapons, arms[10] = grenade; set = the ones on show
const fresh = false, arms = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, BALLOON.id].map(createWeapon), set = Q.get('w') ? Q.get('w').split(',').map(Number) : [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10], step = (n, dt = 1 / 60) => { for (let i = 0; i < n; i++) arms.forEach(a => a.update(dt)); };
const put = (i, x, y, z, ry, s = 1) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; g.scale.setScalar(s); g.add(arms[i].root); scene.add(g); return g; };
const H = Math.PI / 2; let fx = null, look = V(0, 0.5, 0);
const dummy = (x, z, ry, i, c) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; const add = (geo, col, px, py, pz, rx = 0) => { const m = new THREE.Mesh(geo, M(col)); m.position.set(px, py, pz); m.rotation.x = rx; m.castShadow = true; g.add(m); }; add(new THREE.CapsuleGeometry(0.27, 0.42, 6, 14), c, 0, 0.88, 0); add(new THREE.SphereGeometry(0.29, 18, 12), 0xe8b48c, 0, 1.48, 0); add(new THREE.CapsuleGeometry(0.1, 0.34, 4, 8), PAL.navy, 0.13, 0.27, 0); add(new THREE.CapsuleGeometry(0.1, 0.34, 4, 8), PAL.navy, -0.13, 0.27, 0); add(new THREE.CapsuleGeometry(0.075, 0.32, 4, 8), c, 0.34, 1.0, -0.12, 1.1); const h = new THREE.Group(); h.position.set(0.34, 0.92, -0.32); h.add(arms[i].root); g.add(h); scene.add(g); return g; };
// A real person with a launcher. pose: rest | aim | reload
const people = [], holder = (x, z, ry, a, who, s) => { const c = createCharacter(who); c.root.position.set(x, 0, z); c.root.rotation.y = ry; c.hand.add(a.root); scene.add(c.root); for (let i = 0; i < 40; i++) c.update(1 / 60, s); people.push([c, s]); return c; };
const POSES = [a => a.update(0.016), a => { a.kick(); for (let i = 0; i < 4; i++) a.update(0.01); }, a => { a.ammo(0); a.reload(1000); for (let i = 0; i < 50; i++) a.update(0.01); }, a => { a.ammo(0); for (let i = 0; i < 120; i++) a.update(1 / 60); }];
async function setup() {
  if (mode === 'side' || mode === 'front' || mode === 'weapons') {
    floor.material.color.set(0xf3e2bd);
    set.forEach((id, i) => { const c = i % 4, w = Math.floor(i / 4), bal = id === 10, off = fresh && w ? 0.6 : 0; if (mode === 'side') put(id, (c - 1 + off) * 1.35 + (bal ? 0 : 0.18), 1.15 - w * 0.95 + 0.12, 0, H); if (mode === 'front') put(id, (c - 1 + off) * 1.1, 1.15 - w * 0.95 + 0.12, 0, Math.PI - 0.5); if (mode === 'weapons') put(id, (c - 1 + off) * 1.36 + (bal ? 0 : 0.16), 1.08 - w * 0.86 + 0.12, 0, H + 0.42, bal ? 1.3 : 1.06); });
    step(2); if (mode === 'weapons') { arms[0].ammo(0.7); step(60); }
    cam.fov = 26; cam.position.set(0, 1.25, mode === 'weapons' ? 5.25 : 5.3); look.set(0, mode === 'weapons' ? 0.62 : 0.84, 0);
    const wall = block(12, 6, 0.2, 0, -1, -1.2, 0x86d3d9); wall.receiveShadow = true;
  } else if (mode === 'held') {
    const aim = { aim: true, pitch: Number(Q.get('pitch') || 0) }; set.forEach((id, i) => holder((i - (set.length - 1) / 2) * 1.35, 0, Q.get('yaw') ? Number(Q.get('yaw')) : -Math.PI / 2 - 0.5, arms[id], i, Q.get('pose') === 'reload' ? { reload: true } : Q.get('pose') === 'rest' ? {} : aim)); step(3); cam.fov = 34; cam.position.set(0, 1.9, Number(Q.get('d') || 7)); look.set(0, 0.85, 0);
  } else if (mode === 'poses' || mode === 'one') { // rows = weapons; columns = rest, just fired, reloading, empty. one = four sides
    const ids = (Q.get('w') || set.filter(i => i < 10).join()).split(',').map(Number), n = ids.length; floor.visible = false; scene.background = new THREE.Color(0x86d3d9); scene.fog = null;
    ids.forEach((id, r) => { for (let c = 0; c < 4; c++) { const a = createWeapon(id), g = new THREE.Group(); (mode === 'one' ? POSES[0] : POSES[c])(a); g.add(a.root); g.position.set((c - 1.5) * 1.3, ((n - 1) / 2 - r) * 0.85, 0); g.rotation.y = mode === 'one' ? [H, -H + 0.5, Math.PI - 0.35, 0.3][c] : H + Number(Q.get('yaw') || 0.3); if (mode === 'one') g.rotation.order = 'XYZ', g.rotation.x = 0.25; scene.add(g); } });
    cam.fov = 20; cam.position.set(0, 0.15, Math.max(n * 2.5, 16.5 / (innerWidth / innerHeight))); look.set(0, 0.12, 0);
  } else if (mode === 'crates') { // as they lie in the arena
    const { createFx } = await import('../fx.js'), f = createFx(scene, { quality: 'high', groundAt: () => ({ y: 0 }) }); set.filter(i => i < 10).forEach((id, i) => { const o = f.crate('weapon', id); o.position.set((i - (set.length - 1) / 2) * 1.8, 0, 0); scene.add(o); }); cam.fov = 34; cam.position.set(0, 2.4, 9); look.set(0, 0.7, 0);
  } else { const m = await import('./view-fx.js'); fx = await m.default({ scene, cam, look, mode, arms, put, dummy, block, step, Q, V, light }); }
}
const bar = document.getElementById('bar'); [...WEAPONS, BALLOON].forEach(w => { const d = document.createElement('div'); d.innerHTML = `<button data-w="${w.id}">${weaponIcon(w.id)}<span>${w.name}</span></button>`; bar.append(d); }); { const d = document.createElement('div'); d.innerHTML = ICONS.health; bar.append(d); } if (Q.get('bar') === '0') bar.remove();
try {
  await setup(); cam.updateProjectionMatrix(); cam.lookAt(look); const draw = () => { fx?.pre?.(); r.render(scene, cam); };
  draw(); draw(); window.models = arms.slice(0, 10).map((_, i) => { const m = model(i), n = g => g.index.count / 3; return [WEAPONS[i].key, n(m.body), ...m.moves.map(o => n(o.geo)), n((m.tank || m.glass || { geo: { index: { count: 0 } } }).geo)]; }); window.info = { tri: r.info.render.triangles, calls: r.info.render.calls }; window.info.models = window.models; window.ready = true;
  if (!Q.get('still')) { let last = performance.now(); r.setAnimationLoop(n => { const dt = Math.min(0.05, (n - last) / 1000); last = n; arms.forEach(a => a.update(dt)); people.forEach(([c, s]) => c.update(dt, s)); fx?.tick?.(dt); if (!fx?.tick) { const a = n / 4000; if (mode !== 'held') cam.position.x = Math.sin(a) * 1.5; cam.lookAt(look); } draw(); }); }
} catch (e) { console.error(e); window.failed = String(e.stack || e); }
addEventListener('resize', () => { r.setSize(innerWidth, innerHeight); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); });
