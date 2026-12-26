// podium-view.html: the podium without the rest of the game. ?n=6&q=low&tie=1|2|3&guest&t=5 (seconds, then it stands still)&trophy (only the cup)
import * as THREE from 'three';
import '../../net/lobby.css';
import { createTrophy } from './trophy.js';
const Q = new URLSearchParams(location.search), quality = Q.get('q') || 'high', n = +(Q.get('n') || 3), renderer = new THREE.WebGLRenderer({ antialias: quality !== 'low', preserveDrawingBuffer: true }); renderer.setPixelRatio(+(Q.get('pr') || Math.min(devicePixelRatio, 2))); renderer.toneMapping = THREE.NeutralToneMapping; renderer.shadowMap.enabled = true; document.body.prepend(renderer.domElement);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(62, 1, 0.2, 2600), size = () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }; addEventListener('resize', size); size();
// something that stands for the island and must be back as it was
const world = { root: new THREE.Group() }; world.root.add(new THREE.Mesh(new THREE.BoxGeometry(3, 3, 3), new THREE.MeshNormalMaterial())); scene.add(world.root); scene.background = new THREE.Color(0x7cc8ff); scene.fog = new THREE.Fog(0x123456, 5, 50); camera.position.set(4, 3, 8); camera.lookAt(0, 0, 0);
const NAMES = ['حسوني', 'زهراء', 'Mustafa Alkadhimi'.slice(0, 14), 'علاوي', 'نور', 'كرار'], POINTS = { 1: [21, 21, 15, 11, 8, 5], 2: [24, 17, 17, 11, 8, 5], 3: [20, 20, 20, 9, 7, 5], 6: [15, 15, 15, 15, 15, 15] }[Q.get('tie')] || [27, 20, 17, 11, 8, 5];
window.view = (o = {}) => { const k = o.n ?? n, rows = Array.from({ length: k }, (_, i) => ({ id: i, name: NAMES[i], color: (i * 2 + (i > 2)) % 6, char: i, pchar: [1, 0, 3, 2, 1, 0][i], total: POINTS[i], wins: 0, rounds: [] })); for (const r of rows) r.place = 1 + rows.filter(q => q.total > r.total).length; return { rows, round: 3, over: true, places: {}, me: +(Q.get('me') || 0), host: !Q.has('guest'), solo: !Q.has('room') && !Q.has('guest'), hostName: 'زهراء', nextAt: 0, now: () => performance.now(), last: null, ...o }; };
const draw = () => renderer.render(scene, camera); window.lab = { THREE, renderer, scene, camera, world, draw, log: [] };
if (Q.has('trophy')) {
  world.root.visible = false; scene.fog = null; scene.background = new THREE.Color(+Q.get('trophy') || 0x5b36ff); const t = createTrophy({ quality }); scene.add(t.root); camera.fov = 22; camera.updateProjectionMatrix(); window.look = (a = 0.35, h = 1.1, d = 4.2) => { camera.position.set(Math.sin(a) * d, h, Math.cos(a) * d); camera.lookAt(0, 0.67, 0); draw(); return { height: t.height, width: t.width, triangles: t.triangles }; }; look(); window.ready = true;
} else {
  const { createPodium } = await import('../podium.js'), p = window.pod = createPodium({ stage: { renderer, scene, camera }, quality, on: { again: () => lab.log.push('again'), home: () => lab.log.push('home'), table: () => lab.log.push('table') } }); await p.ready; const go = window.step = (s, f = 1 / 30) => { for (let t = 0; t < s - 1e-6; t += f) p.update(f); draw(); };
  if (!Q.has('idle')) { p.show(view(), { world }); if (Q.has('t')) go(+Q.get('t')); else { let last = 0; renderer.setAnimationLoop(t => { if (p.shown) p.update(Math.min(0.1, (t - (last || t)) / 1000)); last = t; draw(); }); } } window.ready = true;
}
