// Racing mode, joined. The page (or the online rooms) only needs this file.
//
//   const race = await createRaceMode({ renderer, scene, camera, world, root, quality, net });
//   race.solo('fil', 3, 'island', 5); // against the CPU: kart, laps, track, how many others. race.menu() is the test page's own menu
//   race.start({ ..., onResults(rows) }); // the cup alone: no results screen, the caller gets [{ id, pos, ms, best }] a moment after the end
//   race.frame(dt);                // every drawn frame; it moves the camera and draws nothing itself
//   world.update(dt, race.focus);  // the place the sharp shadows should follow
//
// Several people on one screen (phones as joysticks, src/couch):
//   race.start({ laps, seed, players, couch: { locals: [ids], read(id) -> input, onFrame(state, events, dt), onFinish(results) } })
//   race.views                   // null, or [{ camera, rect, focus, before(h) }]: what the stage draws instead of the one camera
//   race.pause(true | false);    // race and sound stand still
//
// With a net (src/net/net.js) online races start and stop by themselves through its events.
// race.online says whether one is running. Lobby and results screens belong to src/net.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { PLACES, drawPlace } from '../../shared/places/index.js';
import { STEP, MAX_KARTS, DEFAULT_LAPS } from './sim/config.js';
import { createEnv } from './sim/env.js';
import { createSim } from './sim/index.js';
import { KARTS, kartById } from './karts/index.js';
import { createKartView } from './render/kartView.js';
import { createChaseCamera } from './render/camera.js';
import { createEffects } from './render/effects.js';
import { createMoverViews } from './render/moverViews.js';
import { createItemViews } from './render/itemViews.js';
import { createFeatureViews } from './render/featureViews.js';
import { createInput } from './input/index.js';
import { createHud } from './ui/hud.js';
import { createSplit } from './render/split.js';
import { createNameTags } from './render/nameTags.js';
import { createOnline, KART_BY_COLOR } from './online.js';
import { createRaceSound } from './sound.js';
import { worn } from '../../shared/skins/index.js';
import { boostOf } from '../skins/boost.js';

const PICS = import.meta.glob('./karts/pics/*.webp', { eager: true, query: '?url', import: 'default' });
// look(): the skins of whoever plays on this device (shared/skins); online every player brings their own.
// tracks: src/world/tracks.js, when the page has more than the island. onLoad(true | false): a track is being fetched and built. onStart(): a race has begun. onDraw(id): this track came out of the random choice. onOver(results, [ids here], seconds): a race that is not online has ended.
export async function createRaceMode({ renderer, scene, camera, world, tracks = null, onLoad = null, onStart = null, onDraw = null, onOver = null, root = document.body, quality = 'high', net = null, onQuit = null, look: wears = null }) {
  const envOf = world => createEnv({ track: world.track.data, groundAt: world.groundAt, confine: world.confine, walls: world.walls, startSlots: world.startSlots, pickupSpots: world.pickupSpots, boosts: world.boosts, ramps: world.ramps, shortcuts: world.shortcuts, movers: world.movers ?? [] });
  let env = envOf(world);
  if (!scene.environment) { const p = new THREE.PMREMGenerator(renderer); scene.environment = p.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.5; p.dispose(); }

  const input = createInput({ root }), chase = createChaseCamera(camera), views = new Map(), sound = createRaceSound();
  let movers = null, asked = 0, busy = false; const calm = () => { if (busy) onLoad?.(busy = false); }; const features = env.ownFeatures ? createFeatureViews({ scene, env, quality }) : { update() {}, dispose() {} };
  const kartInfo = Object.fromEntries(KARTS.map(k => [k.meta.id, k.meta]));
  let sim = null, items = null, effects = null, localId = null, setup = null, played = null, acc = 0, time = 0, paused = false, pending = [], shownResults = false, tellIn = 0, tags = null, online = null, split = null, couch = null;
  const thumbs = Object.fromEntries(KARTS.map(k => [k.meta.id, PICS[`./karts/pics/${k.meta.id}.webp`]])); // made once from the karts themselves with pictures()

  const hud = createHud({
    root, track: env.track, karts: kartInfo, thumbs,
    on: {
      start: ({ kart, laps }) => solo(kart, laps),
      rematch: () => setup && !setup.online && mode.start({ ...setup, ...drawn(setup.pick ?? setup.track), seed: (setup.seed ?? 1) + 7 }),
      quit: () => { if (online?.active) { online.leave(); onQuit?.(); return; } mode.stop(); hud.show(onQuit ? 'none' : 'menu', {}); onQuit?.(); },
      pause: on => { paused = on; },
      lang: () => {},
      muted: () => sound.muted, mute: on => sound.mute(on),
    },
  });

  const ms = s => (s == null ? null : Math.round(s * 1000));
  // pick: the choice, track: the place it became. onDraw(id): it was drawn just now
  const drawn = pick => { const track = played = drawPlace('race', pick, played); if (pick === 'random') onDraw?.(track); return { pick, track }; };
  function solo(kart, laps = DEFAULT_LAPS, track = PLACES.race[0].id, bots = MAX_KARTS - 1) {
    const others = KARTS.filter(k => k.meta.id !== kart).slice(0, Math.max(1, Math.min(MAX_KARTS - 1, bots)));
    mode.start({ ...drawn(track), laps, localId: 'me', seed: (Math.random() * 1e9) | 0, players: [...others.map(k => ({ id: 'cpu-' + k.meta.id, kart: k.meta.id, cpu: true })), { id: 'me', kart }] });
  }

  // Another world stands now: new rules, new small map. Only between races.
  function move(w) { if (w === world) return; world = w; env = envOf(w); hud.setTrack(env.track); }
  tracks?.onChange(w => { if (!sim) move(w); });
  const mode = {
    get env() { return env; }, get world() { return world; }, hud, input, views, sound, get paused() { return paused; }, get online() { return !!online?.active; }, get focus() { return views.get(localId)?.position ?? camera.position; }, get sim() { return sim; }, get views() { return split?.views ?? null; }, pause(on) { paused = !!on; }, get localId() { return localId; },
    pictures: () => renderThumbs(renderer, scene.environment, 'high'), // for drawing the menu's pictures again after a kart changed
    menu() { hud.show('menu', {}); },
    solo,
    // Is this track standing? If not, load(id) brings it: true, or false when something else was wanted meanwhile.
    has: id => !tracks || !id || tracks.has(id),
    async load(id, quiet = false) { if (mode.has(id)) return true; const no = ++asked; if (!quiet) onLoad?.(busy = true); try { return (await tracks.use(id)) && no === asked; } finally { if (no === asked) calm(); } },
    // Starts at once when the track stands already, otherwise as soon as it does. Gives a promise only in the second case.
    start(s) {
      if (!mode.has(s.track)) { mode.stop(); hud.show('none', {}); return mode.load(s.track).then(ok => { if (ok) mode.start(s); return ok; }); }
      mode.stop(); if (tracks) move(tracks.world); setup = s; couch = s.couch ?? null; localId = couch ? couch.locals[0] : s.localId; const n = couch?.locals.length ?? 0, look = n > 2 ? 'low' : quality; // small views: the lighter karts are enough
      sim = createSim({ env, laps: s.laps, seed: s.seed, players: s.players, online: !!s.online }); if (s.online) tags = createNameTags({ scene }); else if (s.onResults) tags = createNameTags({ scene, who: k => k.cpu && !!k.name }); else if (n > 1) tags = createNameTags({ scene, who: k => couch.locals.includes(k.id) });
      const dress = k => { const p = s.players.find(q => q.id === k.id), of = KART_BY_COLOR.indexOf(k.kart); return [of, worn(p?.look ?? (s.online || p?.cpu ? null : wears?.()), 'racer', of)]; };
      for (const k of sim.state.karts) { const [of, skin] = dress(k), v = createKartView(kartById(k.kart), { quality: look, shadow: quality !== 'low' && n < 2, skin }); v.boost = boostOf(of, skin); v.capture(k); v.update(0, k, 1); scene.add(v.group); views.set(k.id, v); }
      movers = createMoverViews({ scene, env, world, quality: look }); items = createItemViews({ scene, env, quality: look }); if (couch) split = createSplit({ locals: couch.locals, renderer, scene, world, env, root, karts: kartInfo, sim, views, tags, effects: () => effects });
      effects = createEffects({ scene, camera, env, root, quality: look, eyes: n > 1 ? split.eyes : null, skins: [...views.values()].some(v => v.boost) });
      acc = 0; paused = false; shownResults = false; pending = []; tellIn = 0;
      sound.start(); if (couch) return hud.show('none', {});
      chase.snap(sim.state.karts.find(k => k.id === localId)); hud.show('race', {}); input.setTouchVisible(true); onStart?.();
    },
    stop() {
      asked++; calm(); sound.stop();
      for (const v of views.values()) v.dispose(); views.clear(); movers?.dispose(); items?.dispose(); effects?.dispose(); tags?.dispose(); split?.dispose(); movers = items = effects = sim = tags = split = couch = null; pending = []; input.setTouchVisible(false);
    },
    // One physics step, with its events handed to everything that shows them.
    step() {
      const ev = sim.step(couch ? Object.fromEntries(couch.locals.map(id => [id, couch.read(id)])) : { [localId]: input.read() });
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
      movers.update(sim.state.clock - STEP + a * STEP, still ? 0 : dt);
      const st = sim.state, me = st.karts.find(k => k.id === localId), d = still ? 0 : dt;
      for (const k of st.karts) { const w = views.get(k.id); if (k.remote) w.place(k); w.update(d, k, a); }
      if (couch) {
        split.frame(d, st, pending); sound.update(d, st, pending, localId, null, still, split.eyes); items.update(d, st, pending, time); effects.update(d, st, views, pending, localId);
        const c = couch, events = pending, over = st.phase === 'finished' && !shownResults; pending = []; if (over) { shownResults = true; onOver?.(st.results, c.locals, st.clock); }
        c.onFrame?.(st, events, d); if (over) c.onFinish?.(st.results); return; // either may stop the race, so nothing after them
      }
      const v = views.get(localId);
      chase.onEvents(pending, me);
      chase.update(d, me, env, { x: v.position.x, y: v.position.y, z: v.position.z, heading: v.heading });
      sound.update(d, st, pending, localId, camera, still);
      items.update(d, st, pending, time); effects.update(d, st, views, pending, localId); hud.update(st, localId, d, pending);
      if (quality === 'low') for (const w of views.values()) { const far = camera.position.distanceTo(w.position); w.detail(far, 45, 420); w.light(far, 22); }
      tags?.update(st, views, camera, k => kartInfo[k.kart].color);
      if (st.phase === 'finished' && !shownResults) { shownResults = true; input.setTouchVisible(false); if (setup.onResults) tellIn = me.finished ? 0.5 : 2.5; /* the race itself already waited two seconds after our line */ else hud.show('results', { results: st.results, localId, laps: st.laps }); if (!live) onOver?.(st.results, [localId], st.clock); }
      pending.length = 0;
      if (tellIn > 0 && (tellIn -= d) <= 0) setup.onResults(st.results.map(r => ({ id: r.id, pos: r.place, ms: ms(r.time), best: ms(r.bestLap) }))); // it may stop the race, so nothing after it
    },
    dispose() { online?.dispose(); mode.stop(); features.dispose(); hud.dispose(); input.dispose(); sound.dispose(); },
  };
  if (net) { online = createOnline(net, mode); net.on('results', () => net.lastKind === 'race' && sound.results()); }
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
