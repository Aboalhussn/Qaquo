// Page for trying the paint mode without the island: a room, or ?solo=1 alone against the computer.
// ?map=<id> &w=0..3 weapon &char=0..5 &minutes=2 (any number here) &need=20 (square metres for a special) &size=1..3 &skill=0.5 &team=0|1 &q=low|high &shot=1 &look=3001,3012 (skins this player wears)
import * as THREE from 'three';
import { RULES } from '../../shared/paint/config.js';
import { createNet } from '../net/net.js';
import { createLobby } from '../net/lobby.js';
import { createResults } from '../net/results.js';
import { createPaint } from './index.js';
import { keepInk } from './backlog.js';
const Q = new URLSearchParams(location.search), look = (Q.get('look') || '').split(',').map(Number).filter(Boolean), num = (k, d) => (Q.has(k) ? Number(Q.get(k)) : d), quality = Q.get('q') || (matchMedia('(pointer:coarse)').matches ? 'low' : 'high');
if (Q.has('need')) RULES.special.need = num('need'); if (Q.has('minutes') && !RULES.minutes.includes(num('minutes'))) RULES.minutes.push(num('minutes'));
const r = new THREE.WebGLRenderer({ antialias: quality !== 'low', preserveDrawingBuffer: Q.has('shot') }); r.setPixelRatio(Math.min(devicePixelRatio, quality === 'low' ? 1.5 : 2)); r.toneMapping = THREE.NeutralToneMapping; r.shadowMap.enabled = true; document.body.prepend(r.domElement);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(70, 1, 0.3, 2600), size = () => { r.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }; addEventListener('resize', size); size();
const world = { root: new THREE.Group() }; let net = null, paint = null; scene.add(world.root); scene.background = new THREE.Color(0x7cc8ff);
async function solo(name = 'ضيف') {
  const { createPaintSolo } = await import('./solo.js'); net?.close?.(); paint?.dispose(); net = window.net = createPaintSolo({ name, char: num('char', 0), weapon: num('w', 0), minutes: num('minutes', 3), size: num('size', 3), skill: num('skill', 0.5), team: num('team', 0), look, map: Q.get('map') || undefined }); createResults(net); net.on('left', () => location.assign(location.pathname));
  paint = window.paint = createPaint({ scene, camera, renderer: r, world, net, quality }); await paint.ready; net.start();
}
if (Q.has('solo')) await solo(); else {
  net = window.net = createNet({ look: () => look }); keepInk(net); const lobby = createLobby(net, { onSolo: name => { lobby.root.remove(); solo(name); } }); createResults(net); for (const [k, v] of [['start', 0], ['results', 0], ['left', 1]]) net.on(k, () => lobby.visible(!!v)); net.on('joined', j => lobby.visible(!j.race)); net.on('room', o => o.state === 'lobby' && lobby.visible(true));
  paint = window.paint = createPaint({ scene, camera, renderer: r, world, net, quality }); await paint.ready; net.resume();
}
let last = performance.now(); r.setAnimationLoop(now => { const dt = Math.min(0.1, (now - last) / 1000); last = now; paint?.update(dt); if (!window.noRender) r.render(scene, camera); window.frames_ = (window.frames_ || 0) + 1; });
window.three = { renderer: r, scene, camera }; window.ready = true;
