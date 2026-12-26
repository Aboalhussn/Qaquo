// Workbench for the splat effects of the paint weapons (paint-splat.html). The clock stands still; a picture is a strip of moments.
// await window.strip({ list: [2, 12], times: [0.1, 0.4], team: 0, floor: 'own' | 'foe' | null, dist: 7, q: 'low', calm: false, victim: 0, high: 0, foes: [{ x, y, z }] }) -> cost of every effect (triangles and draw calls at each moment). Without a script: ?k=2 plays one again and again.
import * as THREE from 'three';
import { TEAMS } from '../../../shared/paint/config.js';
import { buildLights, skyEnv } from '../../world/core/sky.js';
import { createPainter } from '../../paint/people.js';
import { createPaintFx } from '../../paint/fx.js';
import { createSplat } from '../ko-paint.js';
import { ACTS } from './acts.js';
const Q = new URLSearchParams(location.search), r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(innerWidth, innerHeight); r.toneMapping = THREE.NeutralToneMapping; document.body.prepend(r.domElement); const env = skyEnv(r);
function stage({ team = 0, floor = null, q = 'high', calm = false, victim = 0 }) {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, 1, 0.1, 200); scene.background = new THREE.Color(0xa8d8f2); scene.environment = env; scene.environmentIntensity = 0.45; const sun = new THREE.DirectionalLight(0xfff1dc, 2.6); sun.position.set(-3, 5, 4); scene.add(sun, new THREE.HemisphereLight(0xdfeaff, 0xb9a99a, 1.1));
  const g = new THREE.Mesh(new THREE.PlaneGeometry(200, 200).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: floor === 'own' ? TEAMS[team].color : floor === 'foe' ? TEAMS[1 - team].color : 0xcfc6b4 })); scene.add(g); const ch = victim === null ? null : createPainter(victim, { teamColor: TEAMS[1 - team].color, quality: q }); if (ch) scene.add(ch.root); return { scene, cam, ch, splat: createSplat(scene, { quality: q, calm }), fx: createPaintFx(scene, { quality: q }), team };
}
function play(S, k, { yaw = 0.6, high = 0 } = {}) { const c = TEAMS[S.team].color; S.splat.clear(); S.fx.clear(); if (S.ch) { S.ch.root.position.set(0, high, 0); S.ch.root.rotation.y = yaw; S.ch.root.scale.set(1, 1, 1); S.ch.root.visible = true; } S.fx.out(0, high, 0, c, true); return S.splat.play({ of: (k / 10) | 0, n: k % 10, x: 0, y: 0, z: 0, yaw, color: c, victim: S.ch, high }); }
window.strip = async (o = {}) => {
  if (o.foes && !o.list) o.list = [12, 42]; const list = o.list || Object.keys(ACTS).map(Number), times = o.times || [0.1, 0.25, 0.45, 0.7, 1.0, 1.3, 1.6, 1.8], S = stage(o), W = innerWidth, H = innerHeight, w = Math.floor(W / times.length), h = Math.floor(H / list.length), D = o.dist || 6.5, info = {}; for (const f of o.foes || []) { const c = createPainter(2, { teamColor: TEAMS[1 - S.team].color, quality: o.q || 'high' }); c.root.position.set(f.x, f.y, f.z); c.root.rotation.y = Math.PI; S.scene.add(c.root); } r.setScissorTest(false); r.setClearColor(0); r.clear(); r.setScissorTest(true); S.cam.aspect = w / h; S.cam.fov = o.fov || 50; S.cam.position.set(0, o.up ?? 1.9 + D * 0.08, D); S.cam.lookAt(0, o.look ?? 1.25, 0); S.cam.updateProjectionMatrix(); S.cam.updateMatrixWorld();
  list.forEach((k, j) => { play(S, k, o); let t = 0; info[k] = []; times.forEach((T, i) => { while (t < T - 1e-6) { const d = Math.min(1 / 60, T - t); t += d; S.splat.update(d, o.foes); S.fx.update(d, S.cam); if (t < 0.03) { r.setScissor(0, 0, 1, 1); r.render(S.scene, S.cam); } } const y = H - (j + 1) * h; r.setViewport(i * w, y, w - 1, h - 1); r.setScissor(i * w, y, w - 1, h - 1); r.render(S.scene, S.cam); info[k].push([r.info.render.triangles, r.info.render.calls]); }); }); S.splat.dispose(); S.fx.dispose(); return info;
};
window.stage = stage; window.play = play; window.renderer = r;
if (!Q.has('still')) { const S = stage({ q: Q.get('q') || 'high', team: Number(Q.get('team') || 0) }), k = Number(Q.get('k') || 2); S.cam.aspect = innerWidth / innerHeight; S.cam.position.set(0, 2.4, 7); S.cam.lookAt(0, 1.2, 0); S.cam.updateProjectionMatrix(); let end = 0, last = performance.now(); r.setAnimationLoop(n => { const d = Math.min(0.05, (n - last) / 1000); last = n; if ((end -= d) < 0) end = play(S, k) + 0.8; S.splat.update(d); S.fx.update(d, S.cam); r.render(S.scene, S.cam); }); }
window.ready = true;
