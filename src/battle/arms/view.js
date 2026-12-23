// Workbench: ?view=weapons|side|front|held|fx1|fx2|play  &t=seconds  &still=1
import * as THREE from 'three';
import '@fontsource/cairo/700.css';
import { WEAPONS, BALLOON } from '../../../shared/battle/config.js';
import { buildSky, buildLights, skyEnv } from '../../world/core/sky.js';
import { PAL } from '../../world/core/palette.js';
import { createWeapon, weaponIcon, ICONS } from '../weapons.js';
const Q = new URLSearchParams(location.search), mode = Q.get('view') || 'play';
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setPixelRatio(Number(Q.get('pr') || Math.min(devicePixelRatio, 2))); r.setSize(innerWidth, innerHeight); document.body.prepend(r.domElement);
r.toneMapping = THREE.NeutralToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.05, 400), V = (x, y, z) => new THREE.Vector3(x, y, z);
scene.fog = new THREE.Fog(PAL.haze, 160, 900); buildSky(scene); const light = buildLights(scene, 'high'); light.focus(V(0, 0, 0)); scene.environment = skyEnv(r); scene.environmentIntensity = 0.35; Object.assign(light.sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14 }); light.sun.shadow.camera.updateProjectionMatrix(); light.sun.shadow.normalBias = 0.03;
const M = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9 }), floor = new THREE.Mesh(new THREE.PlaneGeometry(200, 200).rotateX(-Math.PI / 2), M(0xd8c39c)); floor.receiveShadow = true; scene.add(floor);
const block = (w, h, d, x, y, z, c) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M(c)); m.position.set(x, y + h / 2, z); m.castShadow = m.receiveShadow = true; scene.add(m); return m; };
const arms = [0, 1, 2, 3, 4, 9].map(createWeapon), step = (n, dt = 1 / 60) => { for (let i = 0; i < n; i++) arms.forEach(a => a.update(dt)); };
const put = (i, x, y, z, ry, s = 1) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; g.scale.setScalar(s); g.add(arms[i].root); scene.add(g); return g; };
const H = Math.PI / 2; let fx = null, look = V(0, 0.5, 0);
const dummy = (x, z, ry, i, c) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; const add = (geo, col, px, py, pz, rx = 0) => { const m = new THREE.Mesh(geo, M(col)); m.position.set(px, py, pz); m.rotation.x = rx; m.castShadow = true; g.add(m); }; add(new THREE.CapsuleGeometry(0.27, 0.42, 6, 14), c, 0, 0.88, 0); add(new THREE.SphereGeometry(0.29, 18, 12), 0xe8b48c, 0, 1.48, 0); add(new THREE.CapsuleGeometry(0.1, 0.34, 4, 8), PAL.navy, 0.13, 0.27, 0); add(new THREE.CapsuleGeometry(0.1, 0.34, 4, 8), PAL.navy, -0.13, 0.27, 0); add(new THREE.CapsuleGeometry(0.075, 0.32, 4, 8), c, 0.34, 1.0, -0.12, 1.1); const h = new THREE.Group(); h.position.set(0.34, 0.92, -0.32); h.add(arms[i].root); g.add(h); scene.add(g); return g; };
async function setup() {
  if (mode === 'side' || mode === 'front' || mode === 'weapons') {
    floor.material.color.set(0xf3e2bd);
    for (let i = 0; i < 6; i++) { const c = i % 3, w = i < 3 ? 0 : 1; if (mode === 'side') put(i, (c - 1) * 1.35 + (i === 5 ? 0 : 0.18), 1.15 - w * 0.95 + 0.12, 0, H + 0.0); if (mode === 'front') put(i, (c - 1) * 1.1, 1.15 - w * 0.95 + 0.12, 0, Math.PI - 0.5); if (mode === 'weapons') put(i, (c - 1) * 1.36 + (i === 5 ? 0 : 0.16), 1.08 - w * 0.86 + 0.12, 0, H + 0.42, i === 5 ? 1.3 : 1.06); }
    step(2); if (mode === 'weapons') { arms[0].ammo(0.7); step(60); }
    cam.fov = 26; cam.position.set(0, 1.25, mode === 'weapons' ? 5.25 : 5.3); look.set(0, mode === 'weapons' ? 0.62 : 0.84, 0);
    const wall = block(12, 6, 0.2, 0, -1, -1.2, 0x86d3d9); wall.receiveShadow = true;
  } else if (mode === 'held') {
    [0, 1, 2, 3, 4, 9].forEach((_, i) => dummy((i - 2.5) * 1.35, 0, -Math.PI / 2 - 0.5, i, [PAL.coral, PAL.teal, PAL.blue, PAL.yellow, PAL.violet, PAL.green][i])); step(3); cam.fov = 34; cam.position.set(0, 1.9, Number(Q.get('d') || 8)); look.set(0, 0.85, 0);
  } else { const m = await import('./view-fx.js'); fx = await m.default({ scene, cam, look, mode, arms, put, dummy, block, step, Q, V, light }); }
}
const bar = document.getElementById('bar'); [...WEAPONS, BALLOON].forEach(w => { const d = document.createElement('div'); d.innerHTML = `<button data-w="${w.id}">${weaponIcon(w.id)}<span>${w.name}</span></button>`; bar.append(d); }); { const d = document.createElement('div'); d.innerHTML = ICONS.health; bar.append(d); } if (Q.get('bar') === '0') bar.remove();
try {
  await setup(); cam.updateProjectionMatrix(); cam.lookAt(look); const draw = () => { fx?.pre?.(); r.render(scene, cam); };
  draw(); draw(); window.info = { tri: r.info.render.triangles, calls: r.info.render.calls }; window.ready = true;
  if (!Q.get('still')) { let last = performance.now(); r.setAnimationLoop(n => { const dt = Math.min(0.05, (n - last) / 1000); last = n; arms.forEach(a => a.update(dt)); fx?.tick?.(dt); if (!fx?.tick) { const a = n / 4000; if (mode !== 'held') cam.position.x = Math.sin(a) * 1.5; cam.lookAt(look); } draw(); }); }
} catch (e) { console.error(e); window.failed = String(e.stack || e); }
addEventListener('resize', () => { r.setSize(innerWidth, innerHeight); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); });
