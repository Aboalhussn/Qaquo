// Stand-in race for trying the rooms before the real cars are joined: boxes that steer with arrows / A D or by touching a side.
import * as THREE from 'three';
import { createWorld } from '../world/index.js';
import { createNet } from './net.js';
import { createLobby } from './lobby.js';
import { createResults } from './results.js';
import { COLORS } from '../../shared/config.js';
const Q = new URLSearchParams(location.search), quality = Q.get('q') || (matchMedia('(pointer:coarse)').matches ? 'low' : 'high'), r = new THREE.WebGLRenderer({ antialias: quality !== 'low', preserveDrawingBuffer: Q.has('shot') });
r.setPixelRatio(Math.min(devicePixelRatio, quality === 'low' ? 1.5 : 2)); r.toneMapping = THREE.NeutralToneMapping; r.shadowMap.enabled = true; document.body.prepend(r.domElement);
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(65, 1, 0.3, 2600), size = () => { r.setSize(innerWidth, innerHeight); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); }; addEventListener('resize', size); size();
const net = createNet(), lobby = createLobby(net), results = createResults(net); window.net = net; net.resume();
const world = await createWorld(scene, { quality, renderer: r, only: Q.get('only')?.split(',') || null }), T = world.track.data, hud = document.getElementById('hud');
const boxes = new Map(), box = (id, color) => { let m = boxes.get(id); if (!m) { m = new THREE.Group(); const a = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.7, 2.6), new THREE.MeshStandardMaterial({ roughness: 0.4 })), b = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 12), new THREE.MeshStandardMaterial({ color: 0xffffff })), n = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.3, 0.9), new THREE.MeshStandardMaterial({ color: 0x2a3160 })); a.position.y = 0.65; b.position.y = 1.35; n.position.set(0, 0.7, -1.5); a.castShadow = b.castShadow = true; m.add(a, b, n); m.userData.a = a; scene.add(m); boxes.set(id, m); } m.userData.a.material.color.set(COLORS[color] ?? 0xffffff); return m; };
let car = null, steer = 0, keys = {}, msg = ''; for (const e of ['keydown', 'keyup']) addEventListener(e, k => { keys[k.code] = e === 'keydown'; });
const touch = e => { steer = 0; for (const t of e.touches) steer += t.clientX > innerWidth / 2 ? 1 : -1; }; for (const e of ['touchstart', 'touchmove', 'touchend']) r.domElement.addEventListener(e, touch, { passive: true });
const begin = race => { boxes.forEach(b => scene.remove(b)); boxes.clear(); lobby.visible(false); msg = ''; if (race.slot === undefined) { car = null; lobby.visible(true); return; } const s = world.startSlots[race.slot], p = race.me || { x: s.position.x, z: s.position.z, h: s.heading, y: s.position.y }; car = { x: p.x, y: p.y, z: p.z, h: p.h, v: 0, steer: 0, item: 0, flags: 0, i: -1 }; };
net.on('start', begin); net.on('joined', ({ race }) => race && begin(race)); net.on('finish', f => { if (f.id === net.me) msg = `وصلت! المركز ${f.pos}`; }); net.on('fix', f => { if (car) Object.assign(car, { x: f.x, z: f.z, h: f.h, i: -1 }); });
net.on('results', () => { car = null; msg = ''; boxes.forEach(b => scene.remove(b)); boxes.clear(); lobby.visible(false); }); net.on('room', o => { if (o.state === 'lobby' && !car) lobby.visible(true); }); net.on('left', () => { car = null; msg = ''; boxes.forEach(b => scene.remove(b)); boxes.clear(); lobby.visible(true); });
let last = performance.now(), tour = 0; const look = new THREE.Vector3();
function step(dt) {
  if (Q.has('auto')) { const g = world.groundAt(car.x, car.z, car.i), a = T.at(g.s + 14, (net.me - 2) * 1.5); let e = Math.atan2(-(a.x - car.x), -(a.z - car.z)) - car.h; e = Math.atan2(Math.sin(e), Math.cos(e)); car.steer = Math.max(-1, Math.min(1, -e * 3)); } else car.steer = steer || (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0);
  car.v += (Number(Q.get('v') || 32) - car.v) * dt; car.h -= car.steer * 1.7 * dt; car.x -= Math.sin(car.h) * car.v * dt; car.z -= Math.cos(car.h) * car.v * dt; const c = world.confine(car.x, car.z, car.i, 1); if (c) { car.x = c.x; car.z = c.z; car.v *= 1 - dt; } const g = world.groundAt(car.x, car.z, car.i); car.i = g.i; car.y = g.y;
}
r.setAnimationLoop(now => {
  const dt = Math.min(0.1, (now - last) / 1000); last = now; const race = net.race;
  if (race && car) {
    const t = net.raceTime(); if (t > 0 && race.racing) { for (let k = 0; k < 4; k++) step(dt / 4); net.send(car); }
    const me = net.room.players.find(p => p.id === net.me), m = box(net.me, me.color); m.position.set(car.x, car.y, car.z); m.rotation.y = car.h; cam.position.set(car.x + Math.sin(car.h) * 7.5, car.y + 3.4, car.z + Math.cos(car.h) * 7.5); look.set(car.x - Math.sin(car.h) * 6, car.y + 1.2, car.z - Math.cos(car.h) * 6); cam.lookAt(look);
    const pos = net.standings().find(c => c.id === net.me)?.pos; hud.textContent = t < 0 ? Math.ceil(-t / 1000) : msg || `المركز ${pos || '-'} من ${Object.keys(race.grid).length}   ${net.ping}ms`;
  } else { tour += dt * 9; const a = T.at(tour), b = T.at(tour + 30); cam.position.set(a.x, a.y + 11, a.z); cam.lookAt(b.x, b.y + 4, b.z); hud.textContent = msg; }
  if (race) for (const c of net.cars()) { const m = box(c.id, c.player?.color); m.position.set(c.x, c.y, c.z); m.rotation.y = c.h; }
  world.update(dt, cam.position); if (!window.noRender) r.render(scene, cam); window.frames_ = (window.frames_ || 0) + 1;
});
window.ready = true;
