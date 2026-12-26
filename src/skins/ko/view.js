// Workbench for the knock-outs: ko.html?of=0&n=3&q=low&char=2. A press on the page plays the next one. For scripts, with a clock of their own:
//   window.strip({ of, n, q, char, skin, from, to, frames, yaw, dist, up, fov, bg }) draws `frames` pictures side by side; window.info = triangles, calls of the effect and seconds.
import * as THREE from 'three';
import { skyEnv } from '../../world/core/sky.js';
import { createCharacter } from '../../battle/characters.js';
import { createKo } from '../ko.js';
const Q = new URLSearchParams(location.search), r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(innerWidth, innerHeight); r.toneMapping = THREE.NeutralToneMapping; r.shadowMap.enabled = true; r.info.autoReset = false; document.body.prepend(r.domElement);
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 0.1, 200); scene.background = new THREE.Color(0xa9cfe8); scene.environment = skyEnv(r); scene.environmentIntensity = 0.45; const sun = new THREE.DirectionalLight(0xfff1dc, 2.6); sun.position.set(-3, 6, -5); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 5, bottom: -4 }); scene.add(sun, new THREE.HemisphereLight(0xdfeaff, 0xb9a99a, 1.1));
const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-HALF()), new THREE.MeshStandardMaterial({ color: 0xcdb68e, roughness: 0.95 })); floor.receiveShadow = true; scene.add(floor); function HALF() { return Math.PI / 2; }
let ch = null, ko = null, quality = null;
function ready(o) { const q = o.q || Q.get('q') || 'high'; if (ko && quality !== q) { ko.dispose(); ko = null; } quality = q; ko ||= createKo(scene, { quality: q }); ko.clear(); if (ch) ch.dispose(); ch = createCharacter(o.char ?? Number(Q.get('char') || 0), { teamColor: 0x18b7a6, quality: q, skin: o.skin || 0 }); scene.add(ch.root); for (let i = 0; i < 30; i++) ch.update(1 / 60, {}); }
const look = (o, w, h) => { const a = o.yaw ?? 0, d = o.dist ?? 6.6; cam.fov = o.fov ?? 30; cam.aspect = w / h; cam.updateProjectionMatrix(); const y = o.mid ?? 1.35; cam.position.set(-Math.sin(a) * d, y + (o.up ?? 0.9), -Math.cos(a) * d); cam.lookAt(0, y, 0); };
window.strip = (o = {}) => {
  ready(o); if (o.bg !== undefined) scene.background.set(o.bg); const { of = 0, n = 2, frames = 8 } = o, len = ko.play({ kind: 'gun', of, n, ch, yaw: 0 }), to = o.to ?? len - 0.04, from = o.from ?? 0.1, cols = o.cols || frames, w = Math.floor(innerWidth / cols), h = Math.floor(innerHeight / Math.ceil(frames / cols)), dt = 1 / (o.fps || 60); let t = 0, tri = 0, calls = 0; r.setScissorTest(true);
  for (let i = 0; i < frames; i++) { const want = from + (to - from) * i / Math.max(1, frames - 1); while (t + dt / 2 < want) { ch.update(dt, { out: true }); ko.update(dt); t += dt; } const x = (i % cols) * w, y = innerHeight - (Math.floor(i / cols) + 1) * h; look(o, w, h); r.setViewport(x, y, w, h); r.setScissor(x, y, w - 2, h - 2); r.info.reset(); r.render(scene, cam); tri = Math.max(tri, r.info.render.triangles); calls = Math.max(calls, r.info.render.calls); }
  return (window.info = { of, n, len, prop: ko.info('gun', of, n), tri, calls, programs: r.info.programs.length });
};
window.stage = { r, scene, cam, get ko() { return ko; }, get ch() { return ch; } };
if (!Q.has('still')) { let i = Number(Q.get('of') || 0) * 2 + Number(Q.get('n') || 2) - 2, last = performance.now(), wait = 0; const next = () => { ready({}); wait = 3.2; ko.play({ kind: 'gun', of: (i / 2) | 0, n: 2 + i % 2, ch }); }; next(); addEventListener('pointerdown', () => { i = (i + 1) % 20; next(); }); r.setAnimationLoop(n => { const dt = Math.min(0.05, (n - last) / 1000); last = n; if ((wait -= dt) <= 0) next(); ch.update(dt, { out: wait > 0.8 }); ko.update(dt); look({}, innerWidth, innerHeight); r.setViewport(0, 0, innerWidth, innerHeight); r.render(scene, cam); }); }
window.ready = true;
