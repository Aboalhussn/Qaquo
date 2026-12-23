// Racing mode, joined. The page (or the online rooms) only needs this file.
//
//   const race = await createRaceMode({ renderer, scene, camera, world, root, quality, net });
//   race.menu();                   // the solo menu; or race.solo('fil', 3) to start at once against the CPU
//   race.frame(dt);                // every drawn frame; it moves the camera and draws nothing itself
//   world.update(dt, race.focus);  // the place the sharp shadows should follow
//
// With a net (src/net/net.js) online races start and stop by themselves through its events.
// race.online says whether one is running. Lobby and results screens belong to src/net.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { STEP, MAX_KARTS, DEFAULT_LAPS } from './sim/config.js';
import { createEnv } from './sim/env.js';
import { createSim } from './sim/index.js';
import { KARTS, kartById } from './karts/index.js';
import { createKartView } from './render/kartView.js';
import { createChaseCamera } from './render/camera.js';
import { createEffects } from './render/effects.js';
import { createItemViews } from './render/itemViews.js';
import { createFeatureViews } from './render/featureViews.js';
import { createInput } from './input/index.js';
import { createHud } from './ui/hud.js';
import { createNameTags } from './render/nameTags.js';
import { createOnline } from './online.js';
import { createRaceSound } from './sound.js';

const PICS = import.meta.glob('./karts/pics/*.webp', { eager: true, query: '?url', import: 'default' });
export async function createRaceMode({ renderer, scene, camera, world, root = document.body, quality = 'high', net = null, onQuit = null }) {
  const env = createEnv({ track: world.track.data, groundAt: world.groundAt, confine: world.confine, walls: world.walls, startSlots: world.startSlots, pickupSpots: world.pickupSpots, boosts: world.boosts, ramps: world.ramps, shortcuts: world.shortcuts });
  if (!scene.environment) { const p = new THREE.PMREMGenerator(renderer); scene.environment = p.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.5; p.dispose(); }

  const input = createInput({ root }), chase = createChaseCamera(camera), views = new Map(), sound = createRaceSound();
  const features = env.ownFeatures ? createFeatureViews({ scene, env, quality }) : { update() {}, dispose() {} };
  const kartInfo = Object.fromEntries(KARTS.map(k => [k.meta.id, k.meta]));
  let sim = null, items = null, effects = null, localId = null, setup = null, acc = 0, time = 0, paused = false, pending = [], shownResults = false, tags = null, online = null;
  const thumbs = Object.fromEntries(KARTS.map(k => [k.meta.id, PICS[`./karts/pics/${k.meta.id}.webp`]])); // made once from the karts themselves with pictures()

  const hud = createHud({
    root, track: env.track, karts: kartInfo, thumbs,
    on: {
      start: ({ kart, laps }) => solo(kart, laps),
      rematch: () => setup && !setup.online && mode.start({ ...setup, seed: (setup.seed ?? 1) + 7 }),
      quit: () => { if (online?.active) { online.leave(); onQuit?.(); return; } mode.stop(); hud.show(onQuit ? 'none' : 'menu', {}); onQuit?.(); },
      pause: on => { paused = on; },
      lang: () => {},
      muted: () => sound.muted, mute: on => sound.mute(on),
    },
  });

  function solo(kart, laps = DEFAULT_LAPS) {
    const others = KARTS.filter(k => k.meta.id !== kart).slice(0, MAX_KARTS - 1);
    mode.start({ laps, localId: 'me', seed: (Math.random() * 1e9) | 0, players: [...others.map(k => ({ id: 'cpu-' + k.meta.id, kart: k.meta.id, cpu: true })), { id: 'me', kart }] });
  }

  const mode = {
    env, hud, input, views, sound, get online() { return !!online?.active; }, get focus() { return views.get(localId)?.position ?? camera.position; }, get sim() { return sim; }, get localId() { return localId; },
    pictures: () => renderThumbs(renderer, scene.environment, 'high'), // for drawing the menu's pictures again after a kart changed
    menu() { hud.show('menu', {}); },
    solo,
    start(s) {
      mode.stop(); setup = s; localId = s.localId;
      sim = createSim({ env, laps: s.laps, seed: s.seed, players: s.players, online: !!s.online }); if (s.online) tags = createNameTags({ scene });
      for (const k of sim.state.karts) { const v = createKartView(kartById(k.kart), { quality }); v.capture(k); v.update(0, k, 1); scene.add(v.group); views.set(k.id, v); }
      items = createItemViews({ scene, env, quality }); effects = createEffects({ scene, camera, env, root, quality });
      acc = 0; paused = false; shownResults = false; pending = [];
      chase.snap(sim.state.karts.find(k => k.id === localId)); hud.show('race', {}); input.setTouchVisible(true); sound.start();
    },
    stop() {
      sound.stop();
      for (const v of views.values()) v.dispose(); views.clear(); items?.dispose(); effects?.dispose(); tags?.dispose(); items = effects = sim = tags = null; pending = []; input.setTouchVisible(false);
    },
    // One physics step, with its events handed to everything that shows them.
    step() {
      const ev = sim.step({ [localId]: input.read() });
      for (const k of sim.state.karts) if (!k.remote) views.get(k.id).capture(k);
      ev.forEach(mode.push);
      return ev;
    },
    // One event for everything that shows events.
    push(e) { views.get(e.kart)?.event(e); pending.push(e); },
    removeKart(id) { const l = sim.state.karts, i = l.findIndex(k => k.id === id); if (i >= 0) l.splice(i, 1); views.get(id)?.dispose(); views.delete(id); },
    resnap() { const k = sim.state.karts.find(q => q.id === localId); views.get(localId).capture(k); views.get(localId).capture(k); chase.snap(k); },
    frame(dt) {
      time += dt; features.update(dt, time);
      if (!sim) return;
      const live = online?.active, still = paused && !live; let a;            // an online race never waits
      if (live) a = online.advance(dt);
      else { if (!still) { acc = Math.min(acc + dt, STEP * 6); while (acc >= STEP) { mode.step(); acc -= STEP; } } a = acc / STEP; }
      if (!sim) return;
      const st = sim.state, me = st.karts.find(k => k.id === localId), d = still ? 0 : dt;
      for (const k of st.karts) { const w = views.get(k.id); if (k.remote) w.place(k); w.update(d, k, a); }
      const v = views.get(localId);
      chase.onEvents(pending, me);
      chase.update(d, me, env, { x: v.position.x, y: v.position.y, z: v.position.z, heading: v.heading });
      sound.update(d, st, pending, localId, camera, still);
      items.update(d, st, pending, time); effects.update(d, st, views, pending, localId); hud.update(st, localId, d, pending);
      tags?.update(st, views, camera, k => kartInfo[k.kart].color);
      if (st.phase === 'finished' && !shownResults) { shownResults = true; input.setTouchVisible(false); hud.show('results', { results: st.results, localId, laps: st.laps }); }
      pending.length = 0;
    },
    dispose() { online?.dispose(); mode.stop(); features.dispose(); hud.dispose(); input.dispose(); sound.dispose(); },
  };
  if (net) { online = createOnline(net, mode); net.on('results', () => net.lastKind !== 'war' && sound.results()); }
  return mode;
}

// Small pictures of the karts for the menu. The game uses the saved ones in karts/pics.
function renderThumbs(renderer, environment, quality) {
  const W = 440, H = 420, out = {}, scene = new THREE.Scene(); scene.environment = environment; scene.environmentIntensity = 0.55;
  const sun = new THREE.DirectionalLight(0xfff0d8, 2.4); sun.position.set(-3, 6, -4); scene.add(sun, new THREE.HemisphereLight(0xcfeaff, 0xb9a88a, 0.8));
  const cam = new THREE.PerspectiveCamera(26, W / H, 0.1, 40), size = renderer.getSize(new THREE.Vector2()), ratio = renderer.getPixelRatio();
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'), box = new THREE.Box3(), c = new THREE.Vector3(), q = new THREE.Vector3();
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  const back = document.createElement('canvas'); back.width = W; back.height = H; const bg = back.getContext('2d', { willReadFrequently: true });
  for (const k of KARTS) {
    const m = k.build({ quality }); m.setSteer(0.35); m.setBrake(false); scene.add(m.group); box.setFromObject(m.group); box.getCenter(c); box.getSize(q);
    const far = Math.max(q.y * 1.02, (q.x * 0.72 + q.z * 0.6) * H / W * 0.98) / (2 * Math.tan(13 * Math.PI / 180)) + 0.45;
    cam.position.set(c.x - 0.58 * far, c.y + 0.27 * far, c.z - 0.77 * far); cam.lookAt(c);
    // two backgrounds give clean see-through edges whatever the canvas settings are
    const shot = v => { scene.background = new THREE.Color(v, v, v); renderer.render(scene, cam); bg.drawImage(renderer.domElement, 0, 0, W, H); return bg.getImageData(0, 0, W, H); };
    const A = shot(0), B = shot(1), D = A.data, E = B.data;
    for (let i = 0; i < D.length; i += 4) { const a = Math.min(1, Math.max(0, 1 - (E[i + 1] - D[i + 1]) / 255)); if (a > 0) for (let j = 0; j < 3; j++) D[i + j] = Math.min(255, D[i + j] / a); D[i + 3] = a * 255; }
    g.putImageData(A, 0, 0); out[k.meta.id] = cv.toDataURL('image/png'); m.group.removeFromParent(); m.dispose();
  }
  renderer.setPixelRatio(ratio); renderer.setSize(size.x, size.y, false); return out;
}
