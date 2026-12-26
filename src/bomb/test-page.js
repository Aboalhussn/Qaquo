// Page for trying the bomb mode alone, without the menus and the island.
// ?level=1..5 &char=0..5 &bots=1..5 &yard=garage &q=low|medium|high &seed=7 (the same round every time) &l=en
// &manual=1: nothing moves by itself. await game.step(ms) plays that much time in steps of 1/60 s and draws once at the end; game.step(ms, { draw: false, fps: 30 }).
// window.game = { client, net, step, draw, three }: client.state = the running round (w = own walker), net.match = the rules (net.match.players, .bombs), game.at(t) goes to race time t (ms).
// Staging: game.put(id, x, z, y) places a computer player there and holds it (game.free(id) lets it go), game.me(x, z, yaw, pitch, y), game.bomb(id) puts the bomb in that hand, game.item(1..3).
import * as THREE from 'three';
import { floorOf } from '../../shared/bomb/sim.js';
import { createBombSolo } from './solo.js';
import { createBomb } from './index.js';
const Q = new URLSearchParams(location.search), num = (k, d) => (Q.has(k) ? Number(Q.get(k)) : d), manual = Q.has('manual'), quality = Q.get('q') || (matchMedia('(pointer:coarse)').matches ? 'low' : 'high');
if (Q.has('seed')) { let a = num('seed', 1) >>> 0; Math.random = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const r = new THREE.WebGLRenderer({ antialias: quality !== 'low', preserveDrawingBuffer: true }); r.setPixelRatio(Math.min(devicePixelRatio, quality === 'low' ? 1.5 : 2)); r.toneMapping = THREE.NeutralToneMapping; r.shadowMap.enabled = true; document.body.prepend(r.domElement);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(70, 1, 0.3, 2600), size = () => { r.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }; addEventListener('resize', size); size();
const world = { root: new THREE.Group(), groundAt: () => ({ y: 0 }) }; scene.add(world.root); scene.background = new THREE.Color(0x7cc8ff);
let clock = 0; const net = createBombSolo({ name: Q.get('name') || 'علي', char: num('char', 0), yard: Q.get('yard') || undefined, bots: num('bots', 5), level: num('level', 1), manual, ...(manual ? { clock: () => clock } : {}) }), client = createBomb({ scene, camera, renderer: r, world, net, quality });
net.on('results', l => { window.lastResults = l; }); net.on('left', () => { window.left = true; });
const draw = () => { r.render(scene, camera); window.frames_ = (window.frames_ || 0) + 1; };
const held = new Map(), hold = () => { for (const [id, s] of held) { const p = net.match?.players.get(id); if (!p?.w) continue; Object.assign(p.w, { x: s.x, y: s.y, z: s.z, vx: 0, vy: 0, vz: 0 }); if (s.yaw !== undefined) p.w.yaw = s.yaw; Object.assign(p, { x: s.x, y: s.y, z: s.z, yaw: p.w.yaw }); } };
let cur = client; const game = window.game = { net, three: { renderer: r, scene, camera }, draw,
  get client() { return cur; }, set client(c) { cur = c; },
  async step(ms, { draw: show = true, fps = 60 } = {}) { const dt = 1000 / fps; for (let n = Math.max(1, Math.round(ms / dt)); n > 0; n--) { clock += dt; hold(); net.tick(); hold(); cur.update(dt / 1000); if (n % 30 === 0) await 0; else await Promise.resolve(); } if (show) draw(); return Math.round(net.raceTime()); },
  async at(t, o) { while (net.race && net.raceTime() < t) await game.step(Math.min(500, Math.max(17, t - net.raceTime())), { ...o, draw: false }); if (o?.draw !== false) draw(); return Math.round(net.raceTime()); },
  put(id, x, z, y, yaw) { const p = net.match.players.get(id); if (p.brain && !p.mind) { p.mind = p.brain; p.brain = { think: () => ({ mx: 0, mz: 0, yaw: p.w.yaw, pitch: 0 }) }; } held.set(id, { x, z, y: y ?? floorOf(net.match.yard, x, z, 0), yaw }); }, free(id) { held.delete(id); const p = net.match.players.get(id); if (p?.mind) { p.brain = p.mind; p.mind = null; } },
  me(x, z, yaw, pitch, y) { const S = client.state, w = S.w, p = net.match.players.get(net.me); w.x = x; w.z = z; w.y = y ?? floorOf(net.match.yard, x, z, 0); w.vx = w.vy = w.vz = 0; Object.assign(S.prev, { x, y: w.y, z }); Object.assign(p, { x, y: w.y, z, slack: 3 }); p.hist = [[match(), x, w.y, z]]; if (yaw !== undefined) S.yaw = yaw; if (pitch !== undefined) S.pitch = pitch; },
  bomb(id, n = 0) { const m = net.match, b = m.bombs[n], from = b.id; m.now = net.raceTime(); b.from = -1; b.fly = null; m.give(b, m.players.get(id)); b.guardTill = 0; m.send({ k: 'pass', n: b.n, from, to: id, at: Math.round(m.now), stun: 0, how: 'tap' }); m.players.get(id).stunTill = 0; setTimeout(() => { const c = client.state?.bombs.get(b.n); if (c) c.from = -1; }); },
  item(k) { net.match.players.get(net.me).item = k; net.match.send({ k: 'gotBox', i: -1, id: net.me, item: k }); },
};
const match = () => net.match.now;
await client.ready; if (manual) client.input.play(true); net.start(); if (manual) await game.step(17); else { let last = performance.now(); r.setAnimationLoop(now => { const dt = Math.min(0.1, (now - last) / 1000); last = now; client.update(dt); if (!window.noRender) draw(); }); }
window.ready = true;
