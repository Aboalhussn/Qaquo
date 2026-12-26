// Page for trying the war mode: rooms as in src/net/test-page.js, or ?solo=1 alone against bots.
// ?arena=city|oldtown|meadow|forest|mountain|ziggurat|marsh|station|funfair &mode=ffa|teams &minutes=3 &bots=5 &char=0 &skill=0.5 &q=low|high
import * as THREE from 'three';
import { createWorld } from '../world/index.js';
import { createNet } from '../net/net.js';
import { createLobby } from '../net/lobby.js';
import { createResults } from '../net/results.js';
import { ARENAS } from '../../shared/battle/config.js';
import { createBattle } from './index.js';
const Q = new URLSearchParams(location.search), num = (k, d) => (Q.has(k) ? Number(Q.get(k)) : d), quality = Q.get('q') || (matchMedia('(pointer:coarse)').matches ? 'low' : 'high'), solos = import.meta.glob('./solo.js');
const r = new THREE.WebGLRenderer({ antialias: quality !== 'low', preserveDrawingBuffer: Q.has('shot') }); r.setPixelRatio(Math.min(devicePixelRatio, quality === 'low' ? 1.5 : 2)); r.toneMapping = THREE.NeutralToneMapping; r.shadowMap.enabled = true; document.body.prepend(r.domElement);
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(70, 1, 0.3, 2600), size = () => { r.setSize(innerWidth, innerHeight); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); }; addEventListener('resize', size); size();
let net = null, world = null, battle = null, area = null, lobby = null, results = null, busy = null;
// The world holds only the area of the match, so another arena needs another world.
async function load(id) { if (id !== area) { battle?.dispose(); battle = null; world?.dispose(); area = id; world = ARENAS[id].own ? { root: null, update() {}, dispose() {}, groundAt: () => ({ y: 0 }) } : await createWorld(scene, { quality, renderer: r, only: [id] }); } battle?.dispose(); battle = createBattle({ scene, camera: cam, renderer: r, world, net, quality }); await battle.ready; window.battle = battle; }
const ready = id => (busy = (busy || Promise.resolve()).then(() => load(id)));
function room() { // friends in a room
  net = window.net = createNet(); lobby = createLobby(net, { onSolo: name => solo(name) }); results = createResults(net);
  net.on('start', race => { lobby.visible(false); if (race.kind === 'war' && race.arena !== area) ready(race.arena); }); net.on('joined', ({ race }) => { lobby.visible(!race); if (race?.kind === 'war' && race.arena !== area) ready(race.arena); });
  net.on('results', () => lobby.visible(false)); net.on('room', o => o.state === 'lobby' && lobby.visible(true)); net.on('left', () => lobby.visible(true)); net.resume();
}
async function solo(name = 'ضيف') {
  const { createSolo } = await Object.values(solos)[0](), id = ARENAS[Q.get('arena')] ? Q.get('arena') : 'city'; lobby?.root.remove(); results?.root.remove(); net?.close?.();
  await ready(id); net = window.net = createSolo({ name, char: num('char', 0), mode: Q.get('mode') || 'ffa', arena: id, minutes: num('minutes', 3), bots: num('bots', 5), skill: num('skill', 0.5) }); results = createResults(net); net.on('left', () => location.assign(location.pathname)); await load(id); net.start();
}
if (Q.has('solo')) { net = { on: () => () => {}, leave() {}, race: null, room: null, me: -1 }; await solo(); } else { room(); await ready(net.race?.arena || (ARENAS[Q.get('arena')] ? Q.get('arena') : 'city')); }
let last = performance.now(), spin = 0;
r.setAnimationLoop(now => {
  const dt = Math.min(0.1, (now - last) / 1000); last = now; if (!world) return; battle?.update(dt);
  if (!battle?.state) { const a = ARENAS[area], y = world.groundAt(a.x, a.z).y; spin += dt * 0.05; cam.position.set(a.x + Math.sin(spin) * 40, y + 17, a.z + Math.cos(spin) * 40); cam.lookAt(a.x, y + 2, a.z); }
  world.update(dt, battle?.state?.w ? battle.state.w : cam.position); if (!window.noRender) r.render(scene, cam); window.frames_ = (window.frames_ || 0) + 1;
});
window.sim_ = await import('../../shared/battle/sim.js'); window.ready = true;
