// The bomb mode in the browser: first person, own movement, handing over by a press on somebody, throwing, everyone else, and the HUD.
// createBomb({ scene, camera, renderer, world, net, quality, busy }) -> { ready, update(dt), dispose(), state, input, place, hidesWorld }, used like createPaint. Rules are decided by the server (or by solo.js).
import { T } from '../lang/index.js';
import * as THREE from 'three';
import { RULES, THROW, FRONT, BF, levelOf, shape } from '../../shared/bomb/config.js';
import { getYard } from '../../shared/bomb/map.js';
import * as sim from '../../shared/bomb/sim.js';
import { createInput, settings } from './input.js';
import { createHud, itemOf } from './hud.js';
import { createPeople, bodyTop } from './people.js';
import { createSpectate } from './spectate.js';
import { createFx } from './fx.js';
import { loadParts, make as build } from './plain.js';

const STEP = 1 / 60, FOV = 70, TAP_NEAR = 90, HELP = 0.15, HELP_MOUSE = 0.06, SIGHT = 16, SHOW_MS = 1650; // pixels around a finger; radians a throw is helped by; how far names are seen; how long after the bang the picture stays in my head
const damp = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function createBomb({ scene, camera, renderer, world, net, quality = 'high', busy: wait = () => {} }) { // busy(text | null): another map is being built
  const canvas = renderer.domElement, group = new THREE.Group(); group.name = 'bomb'; group.visible = false; scene.add(group);
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, offs = [], on = (k, f) => { const o = net.on(k, (...a) => S && f(...a)); if (o) offs.push(o); };
  const hud = createHud({ onLeave: () => net.leave(), onPlay: () => { sound?.unlock(); input.play(); }, onMenu: () => input.openMenu(), onMute: m => sound?.mute(m), onNext: () => next() });
  const input = createInput({ canvas, layer: hud.touch, press: (x, y) => press(x, y), tap: (x, y) => tap(x, y), click: () => click(), next: () => next() }), st = input.st; let uiState = ''; hud.buttons(input.btn); input.onState = s => { uiState = s; hud.state(s, st.touch); };
  let P = null, sound = null, fx = null, people = null, place = null, yard = null, eyes = null, building = null, match = null, S = null, gone = false; // S = the running round
  const make = (n, ...a) => build(P, n, ...a), view = createSpectate({ camera, calm, people: { launch: (...a) => people.launch(...a) } }), v3 = new THREE.Vector3(), dir = new THREE.Vector3(), a3 = new THREE.Vector3(), b3 = new THREE.Vector3();
  const unlock = () => sound?.unlock(); addEventListener('pointerdown', unlock); addEventListener('keydown', unlock);
  const floor = (x, y, z) => (yard ? sim.floorOf(yard, x, z, y, S?.sh ?? null) : 0), say = (n, o, vol = 1, rate = 1) => sound.play(n, o ? { x: o.x, y: (o.y || 0) + 1, z: o.z, vol, rate, heavy: !!o.holds } : { vol, rate, heavy: !!S?.me?.holds });

  // ---- the map: built for its first round, kept for a rematch
  const yardOf = r => getYard(r?.yard, levelOf(r?.level).layout);
  async function raise(y) { building = y; let o = null; try { o = await make('createPlace', y, { quality, renderer }); } catch (e) { console.warn('the look of this map did not load', e); P.createPlace = null; o = await (await import('./plain.js')).plain.createPlace(y); } if (gone || building !== y) { o.dispose(); return false; } place?.dispose(); place = o; yard = y; building = null; return true; }
  const ready = loadParts().then(async p => {
    if (gone) return; P = p; sound = p.createSound(); sound.mute(settings.mute); fx = createFx(group, { quality, floor, calm }); people = createPeople({ root: group, make, quality, floor, fx, say: (n, q, v) => say(n, q, v) });
    const want = yardOf(match || net.race || net.room); await raise(want); if (!gone && match) begin(match);
  });

  // ---- one round
  let near = 0.3, far = 2600, fov = 65, order = 'XYZ';
  function begin(race) {
    match = race; if (!P || !fx || gone) return; clean(); if (race.kind !== 'bomb') { match = null; return; }
    const y = yardOf(race); if (building === y) return; if (!place || y !== yard) { net.pause?.(true); Promise.resolve(wait(T('نجهّز الساحة'))).then(() => raise(y)).then(up => { if (!up) return; wait(null); net.pause?.(false); if (match) begin(match); }, e => { console.warn(e); wait(null); net.leave(); }); return; }
    const mine = race.states.find(s => s.id === net.me), at = race.me || mine?.spawn || race.spawn, L = levelOf(race.level);
    S = { race, L, me: null, watch: !mine || !!mine.watch || !!race.me?.watch, w: null, prev: { x: 0, y: 0, z: 0 }, acc: 0, yaw: 0, pitch: 0, sh: null, t: 0, left: 0, boomAt: race.boomAt, stunTill: -1e9, rest: -1e9, item: race.me?.item ?? mine?.item ?? 0, stars: mine?.stars || 0, bombs: new Map(), lit: false, over: null, overAt: 0, end: null, lost: false, won: false, off: { x: 0, y: 0, z: 0 }, jump: false, slide: false, step: 0, dust: 0, loops: {}, props: { stars: new Map(), boxes: new Map() }, going: [], clouds: (race.clouds || []).map(c => ({ ...c })), fallen: 0, shaken: 0, count: 99, frame: 0, who: null, plan: null, tipThrow: false, was: { ground: true, slide: false, climb: null } };
    near = camera.near; far = camera.far; fov = camera.fov; order = camera.rotation.order; camera.near = 0.045; camera.far = Math.min(far, 900); camera.fov = FOV; camera.rotation.order = 'YXZ'; camera.updateProjectionMatrix();
    if (world?.root) world.root.visible = false; place.enter(scene); group.visible = true; hud.reset(); hud.show(true); for (const s of race.states) people.add(s, s.id === net.me && !S.watch);
    if (!S.watch) { S.me = people.get(net.me); S.w = sim.newRunner({ x: at.x, y: at.y, z: at.z, yaw: at.yaw ?? at.h ?? 0 }); Object.assign(S.prev, { x: at.x, y: at.y, z: at.z }); S.yaw = S.w.yaw; eyes = make('createEyes', { scene: group, camera, renderer, char: S.me.char, look: S.me.look, quality, calm, yard }); }
    for (const b of race.bombs) lit(b.n, b.id, b.guard, b.guardTill); for (const i of race.stars) lay('stars', i); for (const i of race.boxes) lay('boxes', i); const now = net.raceTime(); for (const c of S.clouds) if (c.till > now) fx.cloud(c.x, c.y, c.z, c.r, c.till - now);
    hud.stars(S.stars); hud.item(S.item, st.touch); input.enable(true, !S.watch); if (race.over) news.over({ lost: race.lost || [], at: now }, true);
  }
  function clean() { // also run after an error, so the island always comes back
    if (S) {
      for (const k in S.loops) S.loops[k]?.stop(); for (const b of S.bombs.values()) { b.model.root.removeFromParent(); b.model.dispose(); b.fuse?.stop(); b.whoosh?.stop(); } for (const k of ['stars', 'boxes']) for (const o of S.props[k].values()) scrap(o); S.going.forEach(scrap); eyes?.dispose(); eyes = null; people.clear(); fx.clear(); view.reset(); place.leave(scene);
      S = null; camera.near = near; camera.far = far; camera.fov = fov; camera.rotation.order = order; camera.up.set(0, 1, 0); camera.updateProjectionMatrix(); input.enable(false); hud.reset(); hud.show(false);
    }
    group.visible = false; if (world?.root) world.root.visible = true;
  }
  function stop() { match = null; clean(); }
  const scrap = o => { o.root.removeFromParent(); o.dispose?.(); };
  function lay(kind, i) { const s = yard[kind][i]; if (!s || S.props[kind].has(i)) return; const o = make(kind === 'stars' ? 'createStar' : 'createBox', { quality }); o.root.position.set(s.x, s.y, s.z); group.add(o.root); S.props[kind].set(i, o); }
  function lift(kind, i, burst) { const o = S.props[kind].get(i); if (!o) return null; S.props[kind].delete(i); if (burst) { o.take?.(); o.bye = 1.2; S.going.push(o); } else scrap(o); return yard[kind][i]; }

  // ---- bombs. b.id = who has it by the rules, b.guess = who has it on my screen because I just gave it away
  function lit(n, id, from = -1, guardTill = 0) { const model = make('createBombModel', { n, quality }); group.add(model.root); const b = { n, id, from, guardTill, since: net.raceTime(), model, guess: null, unseen: -1e9, fly: null, home: null, tick: 0, x: 0, y: 0, z: 0, fuse: sound.loop('fuse', { x: 0, y: 0, z: 0, vol: 0 }), whoosh: null }; S.bombs.set(n, b); S.lit = true; hold(); return b; }
  const owner = b => (b.guess ? b.guess.to : b.id);
  function mine() { for (const b of S.bombs.values()) if (b.id === net.me && !b.guess) return b; return null; }
  function hold() { for (const p of people.list.values()) p.holds = false; for (const b of S.bombs.values()) { const p = people.get(owner(b)); if (p) p.holds = true; } let i = 0; const l = [...S.bombs.values()].sort((a, b) => a.n - b.n); for (; i < 2; i++) { const p = l[i] && people.get(owner(l[i])); hud.holder(i, p || null, p?.me); } }
  const handOf = (p, out) => { if (p.me && !S.end) return out.set(S.w.x - Math.sin(S.yaw) * 0.55 + Math.cos(S.yaw) * 0.2, S.w.y + 1.25, S.w.z - Math.cos(S.yaw) * 0.55 - Math.sin(S.yaw) * 0.2); if (p.toy.root.visible) { p.toy.hand.updateWorldMatrix(true, false); return p.toy.hand.getWorldPosition(out); } return out.set(p.x, p.y + 1.2, p.z); };
  function passed(b, a, q, how) { // what one sees and hears of a bomb that changes hands
    if (a) handOf(a, a3); b3.set(q.x, q.y + 1.15, q.z); if (q.me) b3.set(S.w.x - Math.sin(S.yaw) * 0.5, S.w.y + 1.25, S.w.z - Math.cos(S.yaw) * 0.5); if (!a) a3.copy(b3).setY(b3.y + 1.5); if (how === 'throw' && (b.fly || b.home)) a3.set(b.x, b.y, b.z);
    fx.pass(a3.x, a3.y, a3.z, b3.x, b3.y, b3.z, q.color); say('pass', a?.me || q.me ? null : q, 1); hud.feed(a, q, b.n, how, a?.me || q.me);
    if (a?.me) { hud.hush(); eyes.event('gave', { to: { x: q.x, y: q.y + 1.15, z: q.z }, how }); hud.pop(T`صارت عند ${q.name}`, 'good'); if (st.touch) navigator.vibrate?.(22); }
    if (q.me) { eyes.event('got', { from: a ? { x: a.x, y: a.y + 1.2, z: a.z } : null, how }); say('got'); hud.line(T('القنبلة بإيدك! خلّصها'), 'hot', 1.9); if (st.touch) navigator.vibrate?.([30, 40, 60]); }
  }
  function land(b) { // the flight is over, one way or the other
    if (b.whoosh) { b.whoosh.stop(); b.whoosh = null; } if (b.fly?.mark) fx.untarget(b.fly.mark); b.fly = null; }

  // ---- whom could I give it to
  const inFront = (p, wide) => Math.abs(wrap(Math.atan2(-(p.x - S.w.x), -(p.z - S.w.z)) - S.yaw)) < wide, hidden = p => { for (const c of S.clouds) if (S.t < c.till && Math.hypot(p.x - c.x, p.z - c.z) < c.r && Math.abs(p.y - c.y) < 3) return true; return false; };
  const free = p => p && !p.me && p.seen && !p.holds && !p.out && !p.watch && !p.off && !p.hidden;
  function can(p, b, more = 0) {
    if (!b || b.fly || b.home || !free(p) || S.locked || S.t < S.stunTill || (b.from === p.id && S.t < b.guardTill)) return false; const w = S.w, d = Math.hypot(p.x - w.x, p.z - w.z); if (d > RULES.reach + more || Math.abs(p.y - w.y) > RULES.high || (d > 0.7 && !inFront(p, FRONT))) return false;
    return sim.sees(yard, w.x, w.y + 1.2, w.z, p.x, p.y + 1.1, p.z, S.sh) || sim.sees(yard, w.x, w.y + (w.low ? 0.5 : 1.6), w.z, p.x, p.y + (p.flags & BF.SLIDE ? 0.4 : 1.5), p.z, S.sh);
  }
  const mayThrow = b => b && !b.fly && !b.home && S.left <= RULES.throwMs && !S.locked && S.t > S.rest && S.t > S.stunTill;
  // people on the screen: middle and height in pixels, sure also when they stand so near that head and feet are outside
  function measure(p) { v3.set(p.x, p.y + bodyTop(p) * 0.58, p.z).applyMatrix4(camera.matrixWorldInverse); const z = Math.max(0.3, -v3.z), k = innerHeight / 2 / Math.tan(camera.fov * Math.PI / 360) / z; p.sx = innerWidth / 2 + v3.x * k; p.sy = innerHeight / 2 - v3.y * k; p.sh = bodyTop(p) * k; p.front = v3.z < -0.05; }
  const beside = (p, x, y) => Math.hypot(Math.max(0, Math.abs(x - p.sx) - Math.max(20, p.sh * 0.19)), Math.max(0, Math.abs(y - p.sy) - p.sh * 0.5)); // pixels from a body
  const markY = p => clamp(p.sy, innerHeight * 0.2, innerHeight * 0.8);
  function nearest(x, y, most) { const b = mine(); let best = null, d = most, n = 0, only = null; if (!b) return null; for (const p of people.list.values()) if (can(p, b, 0.12)) { measure(p); if (!p.front) continue; n++; only = p; const e = Math.min(beside(p, x, y), Math.max(0, Math.hypot(x - p.sx, y - markY(p)) - 55)); /* the body or the sign on it */ if (e < d) { d = e; best = p; } } S.few = n === 1 ? only : null; return best; }
  function give(p) {
    const b = mine(); if (!b || !p) return false; b.guess = { to: p.id, at: S.t, from: b.from, guardTill: b.guardTill }; b.unseen = S.t + 110; /* it is still leaving my hands */ S.queue = null; hold(); passed(b, S.me, p, 'tap'); net.bomb.pass(p.id); return true; }
  function takeBack() { for (const b of S.bombs.values()) if (b.guess) { b.guess = null; hold(); say('no'); hud.pop(T('فلت منك'), 'kill'); eyes?.event('got', { from: null, how: 'back' }); } }
  const active = () => S && S.w && !S.over && uiState === '' && S.lit;
  // a finger lands: right on somebody within reach gives it at once
  function press(x, y) { if (!active() || !mine()) return false; const p = nearest(x, y, 14); if (!p) return false; hud.press(x, y, true); return give(p); }
  function tap(x, y) { if (!active() || !mine()) return; const p = nearest(x, y, TAP_NEAR * clamp(innerHeight / 390, 0.9, 1.5)) || (x > innerWidth / 2 ? S.few : null); hud.press(x, y, !!p); if (p) give(p); else if (mayThrow(mine())) toss(x, y, HELP); else S.queue = { x, y, till: S.t + 190, all: false }; } // a little early still counts
  function click() { if (!active() || !mine()) return; const x = innerWidth / 2, y = innerHeight / 2, p = nearest(x, y, 1e5); if (p) give(p); else if (mayThrow(mine())) toss(x, y, HELP_MOUSE); else S.queue = { x, y, till: S.t + 190, all: true }; }

  // ---- throwing. The angles for net.bomb.throw that bring the bomb to a place; the rules add THROW.up to the pitch
  const aim = { yaw: 0, pitch: 0, t: 0, who: null, x: 0, y: 0, z: 0 };
  function solve(x, y, z) { const w = S.w, dx = x - w.x, dy = y - w.y - THROW.eye, dz = z - w.z, D = Math.max(0.2, Math.hypot(dx, dz)), V2 = THROW.speed ** 2, g = THROW.gravity, q = V2 * V2 - g * (g * D * D + 2 * dy * V2), a = q < 0 ? 0.72 : Math.atan((V2 - Math.sqrt(q)) / (g * D)); aim.yaw = Math.atan2(-dx, -dz); aim.pitch = clamp(a - THROW.up, -1.3, 1.1); aim.t = D / (THROW.speed * Math.cos(a)); return q >= 0; }
  function sight(x, y, help) { // through a point of the screen: at somebody close to it (where they will be), or at whatever is there
    dir.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2, 0.5).unproject(camera).sub(camera.position).normalize(); const o = camera.position, b = mine(); let best = null, d = 1e9;
    for (const p of people.list.values()) { if (!free(p) || (b && b.from === p.id && S.t < b.guardTill)) continue; v3.set(p.x - o.x, p.y + bodyTop(p) * 0.6 - o.y, p.z - o.z); const l = v3.length(); if (l > 19) continue; const a = Math.acos(clamp(v3.dot(dir) / l, -1, 1)); if (a < help + 0.42 / Math.max(1, l) && a < d && sim.sees(yard, o.x, o.y, o.z, p.x, p.y + 1.2, p.z, S.sh)) { d = a; best = p; } }
    aim.who = best; if (best) { let t = Math.hypot(best.x - S.w.x, best.z - S.w.z) / THROW.speed; for (let k = 0; k < 3; k++) { const lead = Math.min(0.9, t) * 0.92; aim.x = best.x + best.vx * lead; aim.z = best.z + best.vz * lead; aim.y = Math.max(best.y, sim.floorOf(yard, aim.x, aim.z, best.y + 0.4, S.sh)) + bodyTop(best) * 0.55; if (!solve(aim.x, aim.y, aim.z)) break; t = aim.t; } return aim; }
    const h = sim.rayHit(yard, o.x, o.y, o.z, dir.x, dir.y, dir.z, 17, S.sh), l = h ? h.t : 15; aim.x = o.x + dir.x * l; aim.y = o.y + dir.y * l; aim.z = o.z + dir.z * l; solve(aim.x, aim.y, aim.z); if (!h) { aim.yaw = Math.atan2(-dir.x, -dir.z); aim.pitch = Math.asin(clamp(dir.y, -1, 1)); } return aim;
  }
  function launch(o, yaw, pitch) { const a = clamp(pitch + THROW.up, -1.2, 1.3), c = Math.cos(a); o.x = S.w.x; o.y = S.w.y + THROW.eye; o.z = S.w.z; o.vx = -Math.sin(yaw) * c * THROW.speed; o.vy = Math.sin(a) * THROW.speed; o.vz = -Math.cos(yaw) * c * THROW.speed; o.g = THROW.gravity; return o; }
  const at = (f, t, out) => out.set(f.x + f.vx * t, f.y + f.vy * t - THROW.gravity * t * t / 2, f.z + f.vz * t);
  const fall = { t: 0, hit: null }; function comesDown(f) { at(f, 0, a3); for (let t = 0.07; t <= THROW.life + 0.001; t += 0.07) { at(f, t, b3); dir.subVectors(b3, a3); const l = dir.length(); dir.multiplyScalar(1 / l); const h = sim.rayHit(yard, a3.x, a3.y, a3.z, dir.x, dir.y, dir.z, l, S.sh); if (h) { fall.t = t - 0.07 + 0.07 * h.t / l; fall.hit = h; return fall; } a3.copy(b3); } fall.t = THROW.life; fall.hit = null; return fall; }
  function toss(x, y, help) { const b = mine(), a = sight(x, y, help); hud.press(x, y, !!a.who); take(b, launch({}, a.yaw, a.pitch), S.t, true); S.me.throwN++; eyes.event('throw', { yaw: a.yaw, pitch: a.pitch }); say('throw'); if (st.touch) navigator.vibrate?.(16); net.bomb.throw(a.yaw, a.pitch); }
  function take(b, f, t, guess) { const old = b.fly?.mark; if (old) fx.untarget(old); b.home = null; b.fly = { x: f.x, y: f.y, z: f.z, vx: f.vx, vy: f.vy, vz: f.vz, at: t, guess, real: S.t, end: 0, mark: null, close: 9, px: f.x, py: f.y, pz: f.z }; const c = comesDown(b.fly); b.fly.end = c.t; if (c.hit) b.fly.mark = fx.target(c.hit.x, c.hit.y, c.hit.z, c.hit.nx, c.hit.ny, c.hit.nz, c.t + 0.15); b.whoosh ||= sound.loop('whoosh', { x: f.x, y: f.y, z: f.z, vol: 0.9 }); }

  // ---- news from the match
  const news = {
    bomb(e) { S.boomAt = e.boomAt; const b = S.bombs.get(e.n) ? Object.assign(S.bombs.get(e.n), { id: e.id }) : lit(e.n, e.id), p = people.get(e.id); hold(); b.since = S.t; if (!S.go) { S.go = true; say('go'); } if (!mine()) hud.line(e.n ? T('طلعت قنبلتين!') : T('القنبلة طلعت!'), 'hot', 2); if (p) { fx.pass(p.x, p.y + 3, p.z, p.x, p.y + 1.2, p.z, p.color); if (p.me) { eyes.event('got', { from: null, how: 'lit' }); say('got'); hud.line(T('القنبلة بإيدك! خلّصها'), 'hot', 2.6); if (st.touch) navigator.vibrate?.([40, 50, 90]); } } },
    pass(e) {
      const b = S.bombs.get(e.n), a = people.get(e.from), q = people.get(e.to); if (e.boomAt) S.boomAt = e.boomAt; if (!b || !q) return; const same = b.guess && e.from === net.me && e.to === b.guess.to; if (b.guess && !same) { b.guess = null; hold(); }
      if (!same) { if (e.why) hud.feed(null, q, b.n, '', q.me); passed(b, e.why ? null : a, q, e.how); if (a) a.passes = (a.passes || 0) + 1; } land(b); b.home = null; b.guess = null; b.id = e.to; b.from = e.why ? -1 : e.from; b.guardTill = e.at + RULES.guardMs; b.since = e.at; q.stunTill = e.at + e.stun; if (q.me) { S.stunTill = e.at + e.stun; S.queue = null; } hold();
    },
    no() { takeBack(); },
    throw(e) { const b = S.bombs.get(e.n), p = people.get(e.id); if (!b) return; const own = e.id === net.me; take(b, e, e.at, false); if (!own) { if (p) p.throwN++; say('throw', p); } },
    back(e) { const b = S.bombs.get(e.n); if (!b) return; const close = b.fly?.close ?? 9; if (b.fly) { e.x = b.x; e.y = b.y; e.z = b.z; } land(b); b.home = { x: e.x, y: e.y, z: e.z, at: e.at, ms: e.ms + 50 }; /* the match looks 20 to 30 times a second: never ask before it knows */ if (e.id === net.me) S.rest = e.at + e.ms + THROW.restMs + 80; fx.miss(e.x, e.y, e.z); say('back', e); if (e.id !== net.me && close < 1.5 && S.w) { hud.pop(T('مرّت يمّك!'), 'gold'); eyes.event('miss', {}); } },
    star(e) { lay('stars', e.i); }, box(e) { lay('boxes', e.i); }, starGone(e) { lift('stars', e.i); }, boxGone(e) { lift('boxes', e.i); },
    gotStar(e) { const s = lift('stars', e.i, true), p = people.get(e.id); if (p) p.stars = e.stars; if (s) fx.star(s.x, s.y + 0.7, s.z); if (e.id === net.me) { S.stars = e.stars; hud.stars(e.stars); hud.pop(T('+1 نجمة'), 'gold'); say('star'); eyes?.event('star', {}); if (st.touch) navigator.vibrate?.(14); } else if (s) say('star', s, 0.6); },
    gotBox(e) { const s = lift('boxes', e.i, true); if (s) fx.box(s.x, s.y, s.z); if (e.id === net.me) { S.item = e.item; hud.item(e.item, st.touch); hud.itemNew(); hud.pop(T(itemOf(e.item)?.name || ''), 'good'); say('box'); eyes?.event('box', { item: e.item, key: itemOf(e.item)?.key }); } else if (s) say('box', s, 0.6); },
    use(e) {
      const I = itemOf(e.item), p = people.get(e.id), own = e.id === net.me; if (!I) return; if (own) { S.item = 0; hud.item(0, st.touch); eyes?.event('use', { key: I.key }); } say(I.key, own ? null : e);
      if (I.key === 'push') { fx.push(e.x, e.y, e.z, I.radius); for (const [id, x, y, z] of e.push || []) if (id === net.me && S.w && !S.over) { sim.push(S.w, x, y, z); eyes.event('pushed', { x, z }); say('pushed'); if (st.touch) navigator.vibrate?.(45); } }
      else if (I.key === 'spring') { fx.spring(e.x, e.y, e.z); if (own && S.w) { sim.spring(S.w, I.jump); S.sprung = true; } }
      else { fx.cloud(e.x, e.y, e.z, I.radius, e.till - S.t); S.clouds.push({ x: e.x, y: e.y, z: e.z, r: I.radius, till: e.till }); if (S.clouds.length > 6) S.clouds.shift(); }
    },
    fall(e) { S.fallen = e.wave; say('fall'); if (S.w && Math.hypot(S.w.x, S.w.z) > RULES.small - 1) hud.pop(T('ارجع للنص!'), 'kill'); },
    boom(e) {
      const p = people.get(e.id), b = S.bombs.get(e.n), own = e.id === net.me && S.w; if (b) { land(b); b.gone = true; b.home = b.guess = null; b.model.root.visible = false; b.fuse?.stop(); b.fuse = null; } fx.boom(e.x, e.y, e.z); say('boom', own ? null : e, 1); say('sky', own ? null : e, 0.9); hud.flash(); S.lit = false; if (st.touch) navigator.vibrate?.(own ? [120, 40, 200] : 60);
      if (p) { p.out = true; p.holds = false; p.x = e.x; p.y = e.y; p.z = e.z; const l = Math.hypot(e.x, e.z) || 1; people.launch(p, e.x, e.y, e.z, e.x - e.x / l * 20, e.y + 38, e.z - e.z / l * 20, 3); }
      eyes?.event('boom', { x: e.x, y: e.y + 1, z: e.z, mine: !!own }); if (own) S.lost = true; for (const [id, x, y, z] of e.push || []) if (id === net.me && S.w && !own) { sim.push(S.w, x, y, z); eyes.event('pushed', { x, z }); }
    },
    over(e, late) {
      if (S.over) return; S.over = e; S.overAt = late ? -1e9 : S.t; S.locked = false; S.best = null; const names = e.lost.map(id => people.get(id)?.name || T('لاعب')), own = e.lost.includes(net.me); S.lost = own; S.won = !own && !!S.me && e.lost.length > 0; hud.count(null); hud.hold(false); hud.radar([], 0); hud.marks([], 0, -1); hud.aim(null); hud.tags([], 0); fx.path(null); fx.veil(0); for (const k in S.loops) { S.loops[k]?.stop(); S.loops[k] = null; } for (const b of S.bombs.values()) { b.fuse?.stop(); b.fuse = null; b.whoosh?.stop(); b.whoosh = null; }
      hud.end(!e.lost.length ? { title: T('خلصت الجولة'), text: T('محد خسر') } : own ? { title: T('انفجرت بإيدك!'), text: T('الجولة الجاية إلك'), lost: true } : !S.me ? { title: names.length > 1 ? T('بووم!') : T`انفجرت بيد ${names[0]}`, text: names.length > 1 ? T`انفجرت بيد ${names[0]} و${names[1]}` : '' }
        : { title: T('طلعت منها!'), text: names.length > 1 ? T`انفجرت بيد ${names[0]} و${names[1]}` : T`انفجرت بيد ${names[0]}`, win: S.won });
    },
    spawn(e) { if (e.id === net.me) return; people.add(e, false); hold(); }, gone(e) { if (e.id === net.me) return; if (S.who === e.id) S.who = null; people.drop(e.id); hold(); },
  };
  on('bomb', e => { S.t = net.raceTime(); news[e.k]?.(e); }); on('left', stop); on('results', stop);
  on('fix', f => { const w = S.w; if (!w || S.over) return; const x = w.x - f.x, y = w.y - f.y, z = w.z - f.z, o = S.off; if (Math.hypot(x, y, z) < 3.5) { o.x += x; o.y += y; o.z += z; } else o.x = o.y = o.z = 0; w.x = S.prev.x = f.x; w.y = S.prev.y = f.y; w.z = S.prev.z = f.z; w.vx = w.vy = w.vz = 0; w.climb = null; w.slide = 0; }); // the server puts a lost player back; the picture slides there
  on('room', r => { if (r.state === 'lobby') return stop(); for (const q of r.players || []) { const p = people.get(q.id); if (p && !p.bot) p.name = q.name; } });
  const start = race => { if (race?.kind === 'bomb') begin(race); else stop(); };
  { const a = net.on('start', start), b = net.on('joined', j => start(j.race)); a && offs.push(a); b && offs.push(b); } if (net.race?.kind === 'bomb') match = net.race;

  // ---- my own legs and eyes
  const inp = { mx: 0, mz: 0, yaw: 0, pitch: 0, jump: false, slide: false, haste: 1, still: false }, pack = { x: 0, y: 0, z: 0, h: 0, v: 0, steer: 0, item: 0, flags: 0 };
  const v = { w: null, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, speed: 0, bomb: null, flying: false, near: null, stunned: false, item: 0, over: false, lost: false, won: false, t: 0, shape: null, scared: 0 }, vb = { n: 0, left: 0, since: 0 }, vn = { x: 0, y: 0, z: 0, d: 0 };
  function own(dt) {
    const w = S.w, b = mine(), still = S.t < 0 || S.t < S.stunTill || !!S.over; st.tapping = !!b; if (!S.over || !S.lost) { S.yaw = wrap(S.yaw + st.dyaw); S.pitch = clamp(S.pitch + st.dpitch, -1.45, 1.45); }
    if (st.useTap && !S.over && S.item && S.t > 0) { if (S.t > S.stunTill) net.bomb.use(); }
    inp.mx = st.mx; inp.mz = st.mz; inp.yaw = S.yaw; inp.pitch = S.pitch; inp.haste = b && !S.over ? S.L.haste : 1; inp.still = still; S.acc = Math.min(S.acc + dt, 0.2);
    while (S.acc >= STEP) {
      S.acc -= STEP; const u = S.prev, W = S.was; u.x = w.x; u.y = w.y; u.z = w.z; W.ground = w.ground; W.slide = w.slide > 0; W.climb = w.climb; inp.jump = st.jump || st.jumpTap; inp.slide = st.slide || st.slideTap; st.jumpTap = st.slideTap = false; sim.stepRunner(w, inp, STEP, yard, S.sh); // a press between two pictures counts for one step
      moved(w, W);
    }
    const k = S.acc / STEP, u = S.prev, o = S.off, q = Math.exp(-11 * dt); o.x *= q; o.y *= q; o.z *= q; const x = u.x + (w.x - u.x) * k + o.x, z = u.z + (w.z - u.z) * k + o.z, y = u.y + (w.y - u.y) * k + o.y; S.me.x = x; S.me.y = y; S.me.z = z; S.me.h = S.yaw; S.me.vx = w.vx; S.me.vz = w.vz; S.me.flags = w.flags;
    pack.x = w.x; pack.y = w.y; pack.z = w.z; pack.h = S.yaw; pack.v = S.pitch; pack.flags = w.flags; if (!S.over) net.send(pack);
    // the view: C's part sets the camera and moves hands and legs
    v.w = w; v.x = x; v.y = y; v.z = z; v.yaw = S.yaw; v.pitch = S.pitch; v.speed = Math.hypot(w.vx, w.vz); if (b && !S.over) { vb.n = b.n; vb.left = S.left; vb.since = S.t - b.since; v.bomb = vb; } else v.bomb = null; v.flying = !!(b && (b.fly || b.home)); v.stunned = S.t < S.stunTill; v.item = S.item; v.over = !!S.over; v.lost = S.lost; v.won = S.won; v.t = S.t; v.shape = S.sh;
    const g = S.best; if (g && !S.over) { vn.x = g.x; vn.y = g.y; vn.z = g.z; vn.d = Math.hypot(g.x - x, g.z - z); v.near = vn; } else v.near = null; let danger = 99; if (!b && !S.over) for (const p of people.list.values()) if (p.holds && !p.me && p.seen) danger = Math.min(danger, p.gapD); v.scared = clamp((8 - danger) / 6, 0, 1); S.done = !!eyes.update(dt, v)?.done; camera.updateMatrixWorld(); st.scale = Math.tan(camera.fov * Math.PI / 360) / Math.tan(FOV * Math.PI / 360);
    if (w.slide > 0 && w.ground) { S.loops.slide ||= sound.loop('slide', { x, y, z, vol: 0.7 }); S.loops.slide.set({ x, y, z, vol: clamp(v.speed / 11, 0.2, 1) }); if ((S.dust -= dt) <= 0) { S.dust = 0.06; fx.dust(x + Math.sin(S.yaw) * 0.2, y, z + Math.cos(S.yaw) * 0.2, w.vx, w.vz); } } else if (S.loops.slide) { S.loops.slide.stop(); S.loops.slide = null; }
  }
  function moved(w, W) { // things that happened in this step
    const sp = Math.hypot(w.vx, w.vz); if (S.over && S.lost) return;
    if (w.climb && !W.climb) { eyes.event('climb', { up: w.climb.up }); say('climb'); }
    else if (!w.ground && !w.climb && W.ground && !S.sprung && w.vy > 9.5) { eyes.event('jump', { pad: true }); say('pad'); fx.spring(w.x, w.y, w.z); } else if (!w.ground && W.ground && w.vy > 4 && w.thrown <= 0) { eyes.event('jump', {}); say('jump', null, 0.8); } if (S.sprung) { S.sprung = false; eyes.event('jump', { pad: true }); }
    if (w.land > 2.2) { eyes.event('land', { v: w.land }); say('land', null, clamp(w.land / 13, 0.25, 1)); if (w.land > 5) fx.land(w.x, w.y, w.z, clamp(w.land / 16, 0, 1)); }
    if (w.slide > 0 && !W.slide) eyes.event('slide', {}); if (w.ground && w.slide <= 0 && sp > 1.2) { S.step += sp * STEP; if (S.step > (sp > 5 ? 2.15 : 1.5)) { S.step = 0; eyes.event('step', {}); say('step', null, clamp(sp / 9, 0.3, 0.8)); } }
  }

  // ---- everybody else, the bombs, what lies on the map
  function others(dt) {
    people.cars(net.cars(), dt); const me = S.w; let danger = null, dd = 99;
    for (const p of people.list.values()) {
      if (p.me) { people.draw(p, dt, { t: S.t, show: false }); continue; } if (!p.seen && !p.fly) continue; p.hidden = !S.over && hidden(p); const ex = me ? S.me.x : camera.position.x, ey = me ? S.me.y : camera.position.y, ez = me ? S.me.z : camera.position.z; p.gapD = Math.hypot(p.x - ex, p.y - ey, p.z - ez);
      let scared = false, reach = 0; if (!S.over) for (const b of S.bombs.values()) { const id = owner(b); if (id === p.id) { for (const q of people.list.values()) if (q !== p && !q.holds && !q.out) { const d = Math.hypot(q.x - p.x, q.z - p.z); if (d < 4.2) reach = Math.max(reach, clamp((4.2 - d) / 2, 0, 1)); } } else { const q = people.get(id); if (q && !p.holds && Math.hypot(q.x - p.x, q.z - p.z) < 6.5) scared = true; } }
      if (p.holds && p.gapD < dd) { dd = p.gapD; danger = p; } drawn.t = S.t; drawn.scared = scared; drawn.reach = reach; drawn.win = !!S.over && !p.out && S.over.lost.length > 0; drawn.lost = p.out; drawn.show = true; people.draw(p, dt, drawn);
    }
    S.danger = danger; S.dangerD = dd;
  }
  const drawn = { t: 0, scared: false, reach: 0, win: false, lost: false, show: true };
  function carry(dt) { // the bombs: in a hand, in the air, on the way home; their ticking
    for (const b of S.bombs.values()) {
      if (b.gone) continue; const p = people.get(owner(b)), m = b.model, r = m.root; let show = true, away = false;
      if (b.guess && S.t - b.guess.at > 1800) takeBack(); // no answer: the line is bad
      if (b.fly) { const f = b.fly, t = (S.t - f.at) / 1000; if (f.guess && S.t - f.real > 900) land(b); at(f, clamp(t, 0, f.end), a3); b.x = a3.x; b.y = a3.y; b.z = a3.z; if (t < f.end && S.frame % (quality === 'low' ? 2 : 1) === 0) { fx.trail(f.px, f.py, f.pz, b.x, b.y, b.z); f.px = b.x; f.py = b.y; f.pz = b.z; } r.position.copy(a3); r.rotation.set(t * 11, t * 5, 0); if (S.w) f.close = Math.min(f.close, Math.hypot(b.x - S.me.x, b.y - S.me.y - 1, b.z - S.me.z)); b.whoosh?.set({ x: b.x, y: b.y, z: b.z }); away = true; }
      else if (b.home) { const h = b.home, k = clamp((S.t - h.at) / h.ms, 0, 1), e = k * k * (3 - 2 * k); if (p) handOf(p, b3); a3.set(h.x, h.y, h.z).lerp(b3, e); a3.y += Math.sin(k * Math.PI) * 1.4; b.x = a3.x; b.y = a3.y; b.z = a3.z; r.position.copy(a3); r.rotation.set(-k * 9, 0, 0); away = true; if (k >= 1) { b.home = null; if (p?.me) eyes.event('home', {}); } }
      else if (p) { if (p.me && !S.end) { show = false; b.x = S.me.x; b.y = S.me.y + 1.2; b.z = S.me.z; } else if (!p.toy.root.visible || S.t < b.unseen) show = false; else { p.toy.hand.updateWorldMatrix(true, false); p.toy.hand.matrixWorld.decompose(r.position, r.quaternion, v3); b.x = r.position.x; b.y = r.position.y; b.z = r.position.z; } }
      r.visible = show && (away || !!p); m.update(dt, S.left, { held: !away }); const me = p?.me, s = S.left / 1000; b.fuse?.set({ x: b.x, y: b.y, z: b.z, vol: me ? 0.5 : 0.4, rate: s < 10 ? 1.25 : 1 });
      if (!S.over && S.left > 0 && (b.tick -= dt) <= 0) { b.tick = s <= 3 ? 0.125 : s <= 10 ? 0.25 : s <= 20 ? 0.5 : 1; b.odd = !b.odd; say(s <= 10 ? 'tock' : 'tick', me ? null : b, me ? 0.9 : 0.8, b.odd ? 1 : 0.94); if (me) eyes.event('tick', {}); }
    }
  }
  function lying(dt) { for (const k of ['stars', 'boxes']) for (const o of S.props[k].values()) o.update?.(dt); const g = S.going; for (let i = g.length - 1; i >= 0; i--) { g[i].update?.(dt); if ((g[i].bye -= dt) <= 0) { scrap(g[i]); g[i] = g[g.length - 1]; g.pop(); } } }
  function ends() { // the last twenty seconds: what is about to fall, the line that closes in
    const l = S.left; for (let i = 0; i < 3; i++) if (S.shaken === i && l <= RULES.wavesAt[i] + RULES.warnMs) { S.shaken = i + 1; say('shake'); if (!i) hud.line(T('الأطراف راح توكع، روح للنص!'), 'tip', 2.6); }
    if (S.shaken > S.fallen && S.frame % 7 === 0 && S.left > 0) { const l = shaky(S.shaken); if (l.length) { const b = l[(S.frame * 31) % l.length]; fx.shake(b.x, b.y1, b.z); } }
  }
  const shakes = [null, [], [], []]; let shakeOf = null; const shaky = k => { if (shakeOf !== yard) { shakeOf = yard; for (let i = 1; i < 4; i++) shakes[i] = yard.solids.filter(b => b.wave === i && b.t !== 'under'); } return shakes[k]; };

  // ---- the signs on the screen
  const rad = Array.from({ length: 4 }, () => ({ a: 0, k: 0, back: false, kind: '', css: '' })), mk = Array.from({ length: 5 }, () => ({ x: 0, y: 0, d: 0 })), tg = Array.from({ length: 8 }, () => ({ id: 0, name: '', css: '', x: 0, y: 0, bomb: -1, faint: false })), plan = {};
  function signs(dt) {
    const b = mine(), W = innerWidth, H = innerHeight, cx = S.me ? S.me.x : camera.position.x, cz = S.me ? S.me.z : camera.position.z, cy = S.me ? S.me.y : camera.position.y; let nr = 0, nt = 0, nm = 0, best = null, bd = 1e9, bi = -1, k = 0;
    for (const p of people.list.values()) { if (p.me || p.out || !p.seen || p.watch || p.fly) continue; measure(p); if (k++ === S.frame % 6) p.clear = sim.sees(yard, camera.position.x, camera.position.y, camera.position.z, p.x, p.y + 1.5, p.z, S.sh);
      let n = -1; for (const q of S.bombs.values()) if (owner(q) === p.id && !q.fly && !q.home) n = q.n; const top = p.sy - p.sh * 0.56 - 8, inside = p.front && p.sx > -10 && p.sx < W + 10 && p.sy > -p.sh * 0.4 && p.sy < H + p.sh * 0.4;
      if (inside && nt < 8 && (n >= 0 ? !p.hidden : p.clear && !p.hidden && p.gapD < SIGHT)) { const t = tg[nt++]; t.id = p.id; t.name = p.name; t.css = p.css; t.x = clamp(p.sx, 30, W - 30); t.y = Math.max(Math.abs(p.sx - W / 2) < 215 ? (n >= 0 ? 142 : 116) : n >= 0 ? 60 : 30, top); t.bomb = n; t.faint = n >= 0 && (!p.clear || p.gapD > 26); }
      if (p.holds && S.w && !b && !p.hidden && nr < 4) { const seen = p.front && p.sx > W * 0.04 && p.sx < W * 0.96 && p.sy > 0 && p.sy < H; if (!seen && p.gapD < 24) { const o = rad[nr++]; o.a = wrap(S.yaw - Math.atan2(-(p.x - cx), -(p.z - cz))); o.k = clamp((17 - p.gapD) / 14, 0, 1); o.back = Math.abs(o.a) > 2; o.kind = 'foe'; o.css = p.css; if (o.back && p.gapD < 5.5 && p.clear !== null) hud.once('back', T('وراك!'), 'hot'); } }
      if (b && nm < 5 && can(p, b)) { const o = mk[nm]; o.x = p.sx; o.y = markY(p); o.d = clamp(p.sh * 0.62, 96, H * 0.62); const e = st.touch ? p.gapD * 40 + Math.abs(p.sx - W / 2) * 0.1 : beside(p, W / 2, H / 2) + p.gapD; if (e < bd && p.front) { bd = e; best = p; bi = nm; } nm++; }
    }
    if (b && !S.locked && S.t > S.stunTill - 200) { // small arrows to the two nearest who are not in the picture
      for (let i = 0; i < 2; i++) { let q = null, d = 19; for (const p of people.list.values()) if (free(p) && !p.pointed && p.gapD < d && !(p.front && p.sx > 0 && p.sx < W)) { d = p.gapD; q = p; } if (!q) break; q.pointed = true; const o = rad[nr++]; o.a = wrap(S.yaw - Math.atan2(-(q.x - cx), -(q.z - cz))); o.k = clamp((17 - d) / 14, 0, 1); o.back = false; o.kind = 'prey'; o.css = q.css; } for (const p of people.list.values()) p.pointed = false;
    }
    S.best = best; hud.radar(rad, nr); hud.marks(mk, nm, bi); hud.tags(tg, nt); if (best) hud.once('press', T('اضغط عليه'), 'tip');
    if (S.queue && b) { const q = S.queue; if (S.t > q.till) S.queue = null; else { const p = nearest(q.x, q.y, q.all ? 1e5 : TAP_NEAR * 1.4); if (p) give(p); else if (mayThrow(b)) { S.queue = null; toss(q.x, q.y, q.all ? HELP_MOUSE : HELP); } } }
    // the last ten seconds: where a throw would go
    if (mayThrow(b)) { if (!best && !S.tipThrow) { S.tipThrow = true; hud.line(T('بعيد؟ ارميها'), 'tip', 2.6); } if (best) { S.plan = null; fx.path(null); hud.aim(null); } else { if (S.frame % 2 === 0 || !S.plan) { const a = sight(W / 2, H / 2, st.touch ? 0.5 : HELP_MOUSE); S.plan = launch(plan, a.yaw, a.pitch); plan.end = Math.min(comesDown(plan).t, a.who ? a.t : 9); plan.who = a.who; } launch(S.plan, aim.yaw, aim.pitch); S.plan.x -= -Math.cos(S.yaw) * 0.12; fx.path(plan, plan.end); if (plan.who) hud.aim(plan.who.sx, plan.who.sy); else hud.aim(null); } }
    else if (S.plan !== undefined) { S.plan = undefined; fx.path(null); hud.aim(null); }
    // the heart beats when a holder is close behind me
    const D = S.danger, close = !b && S.w && D && S.dangerD < 8 && !S.over ? clamp((8 - S.dangerD) / 5, 0, 1) * (Math.abs(wrap(S.yaw - Math.atan2(-(D.x - cx), -(D.z - cz)))) > 1.2 ? 1 : 0.45) : 0; if (close > 0.1) { S.loops.near ||= sound.loop('near', { vol: 0 }); S.loops.near.set({ vol: close, rate: 1 + close * 0.35 }); } else if (S.loops.near) { S.loops.near.stop(); S.loops.near = null; }
    hud.hold(!!b, S.left < 10000); hud.lock(!!b && S.locked); if (b && S.locked) hud.once('lock', T('لزكت بإيدك!'), 'hot'); hud.cross(!st.touch && !!S.w, !!best); hud.time(S.lit ? S.left : RULES.fuseMs, S.lit); if (S.touched !== st.touch) { S.touched = st.touch; hud.item(S.item, st.touch); }
  }
  function counting() { const t = S.t, c = t >= 0 && t < RULES.countMs && !S.lit ? Math.ceil((RULES.countMs - t) / 1000) : null; if (c === S.count) return; const was = S.count; S.count = c; hud.count(c, c !== null && c <= 3); if (c !== null) say('count', null, c <= 3 ? 1 : 0.6); if (c === 10 || (was === 99 && c > 4)) hud.line(S.watch ? T('استعدوا') : T('اركض واختل!'), 'good', 3); }

  // ---- late friends watch
  function next() { if (!S?.watch) return; const l = [...people.list.values()].filter(p => p.seen && !p.out && !p.watch); if (!l.length) return; const i = l.findIndex(p => p.id === S.shown?.id); S.who = l[(i + 1) % l.length].id; }
  function watching(dt) { let p = S.who !== null ? people.get(S.who) : null; if (!p || !p.seen || p.out) { S.who = null; p = null; for (const b of S.bombs.values()) { const q = people.get(owner(b)); if (q?.seen) { p = q; break; } } p ||= [...people.list.values()].find(q => q.seen && !q.watch) || null; } if (!p) { S.spin = (S.spin || 0) + dt * 0.1; camera.position.set(Math.sin(S.spin) * yard.r * 0.8, 14, Math.cos(S.spin) * yard.r * 0.8); camera.lookAt(0, 1, 0); camera.updateMatrixWorld(); return; } S.shown = p; view.follow(p, dt, yard, S.sh); hud.watching(p); }

  // ---- after the bang: still in my head for a moment, then the winners dance and the loser crosses the sky
  function finale(dt) {
    const ms = S.t - S.overAt; if (!S.end && (ms > (S.lost ? 3200 : SHOW_MS) || (S.lost && S.done))) {
      S.end = true; hud.dance(); eyes?.dispose(); eyes = null; const all = [...people.list.values()].filter(p => !p.watch), lost = all.filter(p => S.over.lost.includes(p.id)), won = all.filter(p => !S.over.lost.includes(p.id)); for (const p of lost) p.stand = null; view.begin(yard, won, S.over.lost.length ? lost : [], (x, y, z) => sim.floorOf(yard, x, z, y + 0.3, S.sh)); say(S.lost ? 'lose' : 'win'); if (S.over.lost.length) fx.confetti(yard.podium.x, yard.podium.y, yard.podium.z);
    }
    if (!S.end) return false; for (const p of people.list.values()) { if (p.watch) continue; view.place(p); drawn.t = S.t; drawn.scared = false; drawn.reach = 0; drawn.win = !S.over.lost.includes(p.id) && S.over.lost.length > 0; drawn.lost = !drawn.win && S.over.lost.length > 0; drawn.show = true; p.hidden = false; people.draw(p, dt, drawn); } view.scene(dt); return true;
  }

  return {
    ready, camera, input, hidesWorld: true, get people() { return people?.list; }, get place() { return place; }, get state() { return S; }, get eyes() { return eyes; }, get fx() { return fx; }, get sound() { return sound; }, hud,
    update(dt) {
      if (!S) { input.endFrame(); return; } if (net.pause) { const wait = !S.over && (uiState === 'menu' || (uiState === 'play' && net.raceTime() > 0)); net.pause(wait); sound.still?.(wait); if (wait) { input.endFrame(); return; } } // alone, the menu stops the round
      dt = Math.max(0, Math.min(dt, 0.1)); S.frame++; S.t = net.raceTime(); S.left = S.boomAt - S.t; S.sh = shape(S.left, yard.r); S.locked = S.lit && S.left < RULES.lockMs; if (S.clouds.length && S.clouds[0].till < S.t) S.clouds.shift();
      if (S.end) finale(dt); else { others(dt); if (S.w) own(dt); else watching(dt); if (S.over) finale(dt); }
      carry(dt); lying(dt); if (!S.over) { ends(); counting(); signs(dt); let k = 0; for (const c of S.clouds) k = Math.max(k, clamp((c.r + 0.3 - Math.hypot(camera.position.x - c.x, camera.position.z - c.z)) / 0.8, 0, 1) * (Math.abs(camera.position.y - c.y) < 3.4 ? 1 : 0) * clamp((c.till - S.t) / 500, 0, 1)); fx.veil(k); }
      fx.update(dt, camera); placed.t = S.t; placed.left = S.left; placed.shape = S.sh; placed.camera = camera; place.update(dt, placed); sound.listener(camera.position.x, camera.position.y, camera.position.z, S.w && !S.end ? S.yaw : Math.atan2(-camera.matrixWorld.elements[8], -camera.matrixWorld.elements[10]) + Math.PI); hud.update(dt); input.endFrame();
    },
    takePlace() { stop(); if (!place || building) return null; const p = place, id = yard.id; place = yard = null; return { kind: 'bomb', id, root: p.root, sun: p.sun, enter: s => p.enter(s), leave: s => p.leave(s), update: (dt, camera) => p.update?.(dt, { t: 0, left: null, shape: null, camera }), /* everything stands again */ dispose: () => p.dispose?.() }; }, // for the cup's podium
    dispose() { gone = true; stop(); place?.dispose(); place = null; offs.forEach(f => f()); removeEventListener('pointerdown', unlock); removeEventListener('keydown', unlock); input.dispose(); hud.dispose(); people?.dispose(); fx?.dispose(); sound?.mute(true); sound?.dispose?.(); group.removeFromParent(); },
  };
}
const placed = { t: 0, left: 0, shape: null, camera: null };
