// Paint mode in the browser: camera over the shoulder, own movement, diving, shots, everyone else, the painted arena and the HUD.
// createPaint({ scene, camera, renderer, world, net, quality, busy }) -> { ready, update(dt), dispose(), state, input }, used like createBattle. Paint, hits and shares are decided by the server (or by solo.js).
import { T } from '../lang/index.js';
import { worn } from '../../shared/skins/index.js';
import * as THREE from 'three';
import { BODY, WEAPONS, BOMB, SPECIALS, TEAMS, RULES, PAINTERS, PF } from '../../shared/paint/config.js';
import * as sim from '../../shared/paint/sim.js';
import { mapOf } from '../../shared/paint/map.js';
import { createInput, settings } from './input.js';
import { createHud } from './hud.js';
import { createMinimap } from './minimap.js';
import { loadParts, plain } from './plain.js';

const STEP = 1 / 60, FOV = 70, CAM = { side: 0.74, up: 0.24, back: 3.25, diveBack: 4.3, diveSide: 0.15, outBack: 6, busyBack: 6.5, diveFov: 8 }, SWIM_EYE = 0.72;
// When a wall pushes the camera close, the own body is only a shadow: its shapes draw nothing on the picture, but the sun still sees them.
const ghostly = (root, get) => root.traverse(m => { if (!m.isMesh || m.userData.ghost) return; m.userData.ghost = true; const a = m.onBeforeRender, b = m.onAfterRender; let n = -1; m.onBeforeRender = function (r, s, c, g, t, k) { a.call(this, r, s, c, g, t, k); if (get()) { n = g.drawRange.count; g.drawRange.count = 0; } }; m.onAfterRender = function (r, s, c, g, t, k) { if (n >= 0) { g.drawRange.count = n; n = -1; } b.call(this, r, s, c, g, t, k); }; });
const css = n => '#' + (n ?? 0xa7a9bd).toString(16).padStart(6, '0'), damp = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = k => k * k * (3 - 2 * k);
const SHOT = ['spray', 'fling', 'snipe', 'blast', 'swish', 'slosh'], KICK = [0.003, 0.012, 0.022, 0.017, 0.004, 0.013], JOLT = [0, 0.1, 0.2, 0.22, 0, 0.14], BUZZ = [5, 14, 22, 20, 7, 16], WAYS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

const BUBBLE = new THREE.SphereGeometry(1.15, 24, 16);
export function createPaint({ scene, camera, renderer, world, net, quality = 'high', busy: wait = () => {} }) { // busy(text | null): a new map is being built
  const canvas = renderer.domElement, group = new THREE.Group(); group.name = 'paint'; group.visible = false; scene.add(group);
  const hud = createHud({ onLeave: () => net.leave(), onPlay: () => { sound?.unlock(); input.play(); }, onMenu: () => input.openMenu(), onMute: m => sound?.mute(m), onMap: () => openMap(!S?.map), onLeap: leapTo, onWeapon: choose });
  const input = createInput({ canvas, layer: hud.touch }), st = input.st, map2d = createMinimap(); let uiState = ''; input.onState = s => { uiState = s; if (s === 'menu') openMap(false); hud.state(s, st.touch); }; hud.buttons(input.btn);
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, offs = [], on = (k, f) => { const o = net.on(k, (...a) => S && f(...a)); if (o) offs.push(o); };
  let P = null, MAP = mapOf(net.race?.map ?? net.room?.map), fx, sound, building = null, arena = null, grid = null, match = null, S = null, gone = false; // S = the running match
  let splat = null, splats = null; // splat effects of weapon skins, loaded when somebody has one
  const people = new Map(), shots = [], v3 = new THREE.Vector3(), fwd = new THREE.Vector3(), right = new THREE.Vector3(), head = new THREE.Vector3(), shoulder = new THREE.Vector3(), aimAt = new THREE.Vector3(), camPos = new THREE.Vector3(), log = net.inkLog;
  const unlock = () => sound?.unlock(); addEventListener('pointerdown', unlock); addEventListener('keydown', unlock);
  // The arena of one map; the one before it goes away first. A look that cannot be loaded is replaced by plain boxes, so the match runs.
  async function raise(p, map) {
    let look = null; splat?.dispose(); splat = splats = null; try { look = await p.loadPlace?.(map.id); } catch (e) { console.warn('the look of this map did not load', e); } if (gone || building !== map) return false;
    if (log) log.live = false; arena?.dispose(); arena?.root.removeFromParent(); fx?.dispose(); fx?.root?.removeFromParent(); MAP = map; arena = (look ? p : plain).createArena({ quality, renderer, map, look }); grid = arena.grid; group.add(arena.root); fx = p.createPaintFx(group, { quality, grid, sun: arena.sunDir }); return true;
  }
  const ready = loadParts().then(async p => {
    if (gone || !await raise(p, building = mapOf((match || net.race)?.map ?? net.room?.map))) return; building = null; P = p; sound = p.createPaintSound(); sound.mute(settings.mute);
    hud.icons({ arm: p.armIcon, ...(p.bombIcon ? { bomb: p.bombIcon } : {}), ...(p.specialIcon ? { special: p.specialIcon } : {}) }); if (match) begin(match); if (log) log.live = !building;
  });
  const say = (n, x, y, z, vol = 1) => sound.play(n, x === undefined ? { vol } : { x, y, z, vol });

  // ---- people
  function person(id) {
    let p = people.get(id); if (p) return p; const s = S.race.states?.find(q => q.id === id), r = net.room?.players?.find(q => q.id === id), team = s?.team ?? r?.team ?? 0, char = s?.char ?? r?.char ?? id % PAINTERS.length, color = TEAMS[team].color, ch = (P.createPainter || P.createCharacter)(char, { teamColor: color, quality, skin: worn(r?.look, 'painter', char) }), diver = P.createDiver(color, { quality }), tank = P.createTank(color, { quality });
    p = { id, name: (s?.bot ? T(s.name) : s?.name) || r?.name || T('لاعب'), team, char, key: PAINTERS[char]?.key, color, css: css(color), look: r?.look, ch, diver, tank, arms: {}, arm: null, item: -1, hp: s?.hp ?? RULES.hp, special: pct(s?.special), points: s?.points || 0, out: !!s?.back, outT: s?.back ? 9 : 0, wasDive: false, pop: 9, off: false, safe: false, seen: id === net.me, bot: !!s?.bot,
      x: 0, y: 0, z: 0, px: 0, py: 0, pz: 0, vx: 0, vy: 0, vz: 0, hurt: 0, fireT: 0, flags: 0, charge: 0, shieldTill: 0, bubble: null, tag: 0, trailT: 0, stepT: 0, dive: false, inPaint: false, nx: 0, nz: 0,
      anim: { speed: 0, forward: 0, side: 0, air: false, aim: false, fire: false, reload: false, out: false, safe: false, pitch: 0, hurt: 0, cheer: false, roll: false, charge: 0 }, swim: { speed: 0, inPaint: false, climb: false, nx: 0, nz: 0, own: false }, use: { fire: false, roll: false, charge: 0, tank: 1 } };
    if (ch.wear) ch.wear(tank); else if (!P.wearTank?.(ch, tank)) { ch.root.add(tank.root); tank.root.position.set(0, 1.15, 0.26); }
    ch.root.visible = diver.root.visible = false; group.add(ch.root, diver.root); people.set(id, p); hold(p, s?.weapon ?? 0); return p;
  }
  // The skin's own splat is made ready as soon as somebody holds the weapon, so nothing stutters at the first hit.
  function ownSplat(of, n) { if (!n) return; const mine = splats ||= import('../skins/ko-paint.js').then(m => { if (!gone && splats === mine) splat = m.createSplat(group, { quality, sun: arena.sunDir, calm }); }, e => console.warn('splat effects did not load', e)); mine.then(() => { if (splats === mine) splat?.warm(of, n); }); }
  function hold(p, w) { if (p.item === w || !WEAPONS[w]) return; p.item = w; if (p.arm) p.arm.root.visible = false; if (!p.arms[w]) { const n = worn(p.look, 'arm', w); p.arms[w] = P.createArm(w, p.color, { quality, skin: n }); ownSplat(w, n); } p.arm = p.arms[w]; if (!p.arm.root.parent) p.ch.hand.add(p.arm.root); p.ch.hand.userData.fore = p.arm.fore; p.arm.root.visible = true; if (p.id === net.me) ghostly(p.ch.root, () => !!S?.close); }
  function drop(p) { splat?.release(p.ch); p.ch.root.removeFromParent(); p.diver.root.removeFromParent(); if (p.bubble) { p.bubble.removeFromParent(); p.bubble.material.dispose(); } p.ch.dispose?.(); p.diver.dispose?.(); p.tank.dispose?.(); for (const a of Object.values(p.arms)) a.dispose?.(); people.delete(p.id); }
  const pct = v => clamp((v || 0) / 100, 0, 1), mate = p => p.id !== net.me && p.team === S.team;

  // ---- match
  let near = 0.3, fov = 65, order = 'XYZ';
  function begin(race) {
    match = race; if (!P || gone) return; clean(); if (race.kind !== 'paint') { match = null; return; }
    const map = mapOf(race.map); if (building === map) return; if (building || map !== MAP) { building = map; if (log) log.live = false; Promise.resolve(wait(T('نجهّز الساحة'))).then(() => raise(P, map)).then(up => { if (!up) return; building = null; wait(null); if (match) begin(match); if (log) log.live = !building; }); return; }
    const mine = race.states?.find(s => s.id === net.me);
    S = { race, team: mine?.team ?? 0, me: null, w: null, prev: { x: 0, y: 0, z: 0 }, acc: 0, yaw: 0, pitch: 0, dip: 0, dipV: 0, bombHeld: 0, arc: null, arcAt: 0, boomAt: null, hp: RULES.hp, ink: RULES.tank, special: 0, shown: 0, weapon: mine?.weapon ?? 0, next: mine?.weapon ?? 0, nextAt: 0, laid: 0, keep: 0, rollT: 0, rest: 0, spins: 0, bombAt: 0, wind: 0, charge: 0, roll: false, holdFire: false, quiet: 0, dryAt: 0, back: 0, by: null, byIcon: '', busy: null, share: race.share ? [...race.share] : [0, 0],
      camBack: CAM.back, camSide: CAM.side, eye: BODY.eye, eyeY: 0, kick: 0, shake: 0, wide: 0, zoom: 0, jump: false, fire: false, enemy: null, far: false, frame: 0, markAt: 0, safeTo: 0, beep: 99, lastGround: true, lastDive: false, map: false, cx: 0, cy: 0, end: null, tick: 0, spin: 0, loops: {}, mates: [], faces: [] };
    near = camera.near; fov = camera.fov; order = camera.rotation.order; camera.near = 0.12; camera.rotation.order = 'YXZ'; camera.updateProjectionMatrix();
    if (world.root) world.root.visible = false; group.visible = true; arena.apply?.(scene); arena.setOwn?.(S.team); arena.clear(); for (const e of log?.take() || []) e.sheet ? arena.setSheet(e.sheet) : arena.addDrops(e.ink);
    map2d.bind(grid, S.team); hud.ground(arena.look?.around); hud.reset(S.team); hud.show(true); for (const s of race.states || []) person(s.id);
    const at = race.me || mine?.spawn || race.spawn; if (mine && at) { S.me = person(net.me); spawn({ x: at.x, y: at.y, z: at.z, yaw: at.yaw ?? at.h ?? 0, weapon: mine.weapon }); S.ink = mine.ink ?? RULES.tank; S.special = pct(mine.special); if (mine.back) goOut(null, '', mine.back); }
    for (const e of race.storms || []) fx.storm(e, TEAMS[e.team].color); for (const e of race.busy || []) if (net.raceTime() < (e.land ?? e.at + 900)) news[e.k](e);
    input.enable(!!S.me); faces(); hud.lead(S.share[S.team] - S.share[1 - S.team]); if (race.over) news.whistle(race);
  }
  function clean() { // also run after an error, so the island always comes back
    if (S) { for (const p of [...people.values()]) drop(p); shots.length = 0; for (const k in S.loops) sound.loop(k, false); fx.clear(); splat?.clear(); arena.restore?.(scene); camera.near = near; camera.fov = fov; camera.rotation.order = order; camera.updateProjectionMatrix(); input.enable(false); hud.reset(S.team); hud.show(false); S = null; }
    group.visible = false; if (world.root) world.root.visible = true;
  }
  function stop() { match = null; clean(); }
  function spawn(at, high = 0) { // high: comes back from that far above the deck and lands
    const w = S.w = sim.newWalker(at, S.team); w.map = MAP; if (high) { w.y += high; w.vy = -2; w.ground = false; S.lastGround = false; } Object.assign(S.prev, { x: w.x, y: w.y, z: w.z }); S.yaw = w.yaw; S.pitch = -0.06; S.acc = 0; S.eyeY = w.y; S.back = 0; S.busy = null; S.me.out = false; S.me.outT = 0; S.hp = S.me.hp = RULES.hp; S.ink = RULES.tank; S.nextAt = S.wind = S.charge = 0; S.safeTo = Math.max(0, net.raceTime()) + RULES.safeMs;
    if (WEAPONS[at.weapon]) S.weapon = S.next = at.weapon; hold(S.me, S.weapon); hud.weapon(S.weapon); hud.out(null, null, null);
  }
  function goOut(by, icon, back) { if (!S.w) return; S.back = back; S.hp = 0; S.busy = S.boost = null; S.me.out = true; S.me.outT = 0; S.by = by; S.byIcon = icon; S.charge = S.wind = 0; S.w.vx = S.w.vz = 0; S.w.dive = false; openMap(false); }
  function choose(w) { const early = net.raceTime() < 0; if (!S?.w || !WEAPONS[w] || !(S.back || early)) return; S.next = w; net.paint.weapon(w); say('count'); if (early) { S.weapon = w; hold(S.me, w); hud.weapon(w); } } // for the next return, or at once before the start
  function openMap(v) { if (!S?.me || S.map === v || (v && (S.back || S.end || input.menu))) return; S.map = v; input.map(v); hud.map(v); if (v) { S.cx = innerWidth / 2; S.cy = innerHeight / 2; drawMap(); } }
  function leapTo(id) { if (!S?.w || S.back || S.busy || net.raceTime() < 0) return; const p = people.get(id); if (id >= 0 && (!p || p.out)) return; net.paint.leap(id); openMap(false); }

  // ---- news from the server
  const what = w => (typeof w === 'number' ? (w === BOMB.id ? icons().bomb : icons().arm(w)) : w === 'storm' || w === 'slam' ? icons().special(w) : ''), icons = () => ({ arm: P.armIcon, bomb: P.bombIcon?.() || '', special: k => P.specialIcon?.(k) || '' });
  const news = {
    shot(e) { if (e.from === net.me) return; const p = people.get(e.from); launch(e, e.id, p?.team ?? 0, false); if (p) { p.fireT = 0.2; if (e.w !== BOMB.id) p.arm?.kick(); else p.ch.toss?.(); } say(e.w === BOMB.id ? 'bomb' : SHOT[e.w], e.x, e.y, e.z); },
    boom(e) { S.boomAt = { x: e.x, z: e.z, t: performance.now() }; for (let i = shots.length - 1; i >= 0; i--) if (shots[i].shot === e.shot && (shots[i].w === BOMB.id || WEAPONS[shots[i].w].kind === 'burst')) { boom(shots[i], e.x, e.y, e.z); cut(i); return; } },
    hurt(e) { const p = people.get(e.id); if (!p) return; p.hp = e.hp; if (e.from >= 0) p.hurt = 0.35;
      if (e.id === net.me) { S.hp = e.hp; if (e.from >= 0) { const f = people.get(e.from); hud.damage(f ? Math.atan2(-(f.x - p.x), -(f.z - p.z)) : S.yaw); S.shake = Math.min(1, S.shake + (e.dmg || 20) / 60); say('hurt'); if (st.touch) navigator.vibrate?.(25); push(e, f); } }
      else if (e.from === net.me) { fx.number(e.x ?? p.x, (e.y ?? p.y + 1.2) + 0.35, e.z ?? p.z, e.dmg); if (performance.now() - S.markAt > 350) mark('body'); } },
    out(e) { const p = people.get(e.id); if (!p) return; p.out = true; p.outT = 0; p.hp = 0; p.shieldTill = 0; const by = e.by >= 0 && e.by !== e.id ? people.get(e.by) : null; fx.out(p.x, p.y, p.z, by ? by.color : TEAMS[1 - p.team].color, !!by && leaves(p, by, e.w)); say('out', p.x, p.y, p.z); hud.feed(by, p, what(e.w), e.id === net.me || e.by === net.me);
      if (e.id === net.me) goOut(by, by ? what(e.w) : e.w === 'river' ? T(arena.look?.fell || 'وكعت بالنهر') : '', e.back); else if (by && e.by === net.me) { mark('out'); hud.pop(T`طشّيت ${p.name}`, 'kill'); say('win1'); } faces(); },
    spawn(e) { const p = person(e.id); splat?.release(p.ch); p.out = false; p.outT = 0; p.hp = RULES.hp; p.px = p.x = e.x; p.py = p.y = e.y; p.pz = p.z = e.z; p.seen = e.id === net.me; hold(p, e.weapon); if (e.id === net.me) spawn(e, net.raceTime() > 0 ? 2.6 : 0); fx.spawn(e.x, e.y, e.z, p.color); say('spawn', e.x, e.y, e.z); faces(); },
    heal(e) { const p = people.get(e.id); if (p) p.hp = e.hp; if (e.id === net.me) S.hp = e.hp; }, gone(e) { const p = people.get(e.id); if (p && p !== S.me) { drop(p); faces(); } },
    storm(e) { fx.storm(e, TEAMS[e.team].color); say('storm', e.x, e.y, e.z); if (e.from === net.me) S.special = 0; },
    slam(e) { const p = people.get(e.id); say('slam', e.x, e.y, e.z); if (e.id !== net.me || !S.w) { if (p) p.special = 0; return; } S.special = 0; S.busy = { kind: 'slam', at: e.at, x: e.x, y: S.w.y, z: e.z, down: e.y, h: e.y + SPECIALS.slam.height - S.w.y }; S.charge = S.wind = 0; },
    boost(e) { const p = people.get(e.id); if (!p) return; say('ready', p.x, p.y, p.z); if (e.kind === 'shield') p.shieldTill = e.until; if (e.id !== net.me) { p.special = 0; return; } S.special = 0; S.boost = e; S.bombAt = 0; hud.pop(SPECIALS[e.kind].name, 'good'); },
    spin(e) { const p = people.get(e.id); if (p && p !== S.me) whirl(p); },
    slammed(e) { const p = people.get(e.id); fx.slam(e.x, e.y, e.z, SPECIALS.slam.radius, TEAMS[p?.team ?? 0].color); say('boom', e.x, e.y, e.z); if (S.w) S.shake = Math.min(1, S.shake + Math.max(0, 1 - Math.hypot(e.x - S.w.x, e.z - S.w.z) / 16)); },
    leap(e) { const p = people.get(e.id), ms = e.land - net.raceTime(); if (!p) return; fx.landing(e.tx, e.ty, e.tz, p.color, ms); say('leap', e.x, e.y, e.z); if (e.id === net.me && S.w) { S.busy = { kind: 'leap', at: e.at, land: e.land, x: e.x, y: e.y, z: e.z, tx: e.tx, ty: e.ty, tz: e.tz }; S.charge = S.wind = 0; S.yaw = Math.atan2(-(e.tx - e.x), -(e.tz - e.z)); } },
    stat(e) { if (e.share) S.share = e.share; for (const [id, points, splats, outs, special] of e.list || []) { const p = people.get(id); if (!p) continue; Object.assign(p, { points, splats, outs, special: pct(special) }); if (id === net.me) S.special = p.special; } hud.lead(S.share[S.team] - S.share[1 - S.team]); },
    tank(e) { if (e.ink !== undefined) S.ink = e.ink; if (e.special !== undefined) S.special = pct(e.special); },
    ready() { if (S.special < 1) S.special = 1; if (S.back) return; hud.pop(T('ضربتك جاهزة'), 'good'); say('ready'); }, last() { hud.news(T('باقي دقيقة')); say('last'); },
    whistle(e) { S.result = e; if (e.share) S.share = e.share; finish(); },
  };
  // Somebody hit with a skinned weapon leaves in that skin's way; a bomb or a special counts for the weapon in the hand. true = it plays, the usual splash stays open for it
  function leaves(p, by, w) { const of = WEAPONS[w] ? w : by.item, n = splat && p.seen && by.team !== p.team ? worn(by.look, 'arm', of) : 0; if (!n) return false; const fl = fx.floor?.(p.x, p.y + 0.2, p.z) ?? p.y, y = p.y - fl < 2.5 ? Math.min(fl, p.y + 0.35) : p.y; return splat.play({ of, n, x: p.x, y, z: p.z, yaw: p === S.me ? S.yaw : p.yaw || 0, color: by.color, victim: p.ch, high: p.y - y }) > 0; }
  // Foes that can be seen now: no splat effect may hide them. Who is hidden in paint or behind a wall is not told.
  const open = []; function alive() { open.length = 0; for (const p of people.values()) if (p.team !== S.team && p.seen && !p.out && !(p.dive && p.inPaint)) open.push(p); return open; }
  function inSight(p) { v3.set(p.x - camera.position.x, p.y + 1.1 - camera.position.y, p.z - camera.position.z); const d = v3.length(); return !ray(camera.position, v3.divideScalar(d || 1), d - 0.3); }
  function push(e, from) { // a hit moves the one who is hit a little, a blast throws them
    const w = S.w, b = S.boomAt; if (!w || S.back || S.busy || e.hp <= 0) return; const blast = b && performance.now() - b.t < 120 && (e.w === BOMB.id || WEAPONS[e.w]?.splash); if (blast) sim.knock(w, w.x - b.x, w.z - b.z, 5.5, w.ground && !w.dive ? 3.4 : 0); else if (from) sim.knock(w, w.x - from.x, w.z - from.z, Math.min(3.6, 1.6 + (e.dmg || 0) * 0.03)); }
  function whirl(p) { fx.burst(p.x, p.y + 0.05, p.z, 0, 1, 0, p.color, 0.9); fx.burst(p.x, p.y + 0.7, p.z, 0, 1, 0, 0xffffff, 0.45); p.spin = 0.45; say('fling', p.x, p.y, p.z, 0.45); } // turned round in one leap
  function mark(k) { S.markAt = performance.now(); hud.hit(k); say('hit'); }
  function faces() { const l = S.faces; l.length = 0; for (const p of people.values()) l.push(p); l.sort((a, b) => a.id - b.id); hud.team(l); }
  on('paint', e => news[e.k]?.(e)); on('ink', d => arena.addDrops(d)); on('sheet', b => arena.setSheet(b)); on('left', stop); on('results', stop);
  on('fix', f => { const w = S.w; if (!w || S.back || S.busy) return; w.x = S.prev.x = f.x; w.y = S.prev.y = f.y; w.z = S.prev.z = f.z; w.vx = w.vy = w.vz = 0; w.fell = false; }); // the server puts a lost player back
  on('room', r => { if (r.state === 'lobby') return stop(); for (const q of r.players) { const p = people.get(q.id); if (p) p.name = q.name; } });
  const start = race => { if (race?.kind === 'paint') begin(race); else stop(); };
  { const a = net.on('start', start), b = net.on('joined', j => start(j.race)); a && offs.push(a); b && offs.push(b); } if (net.race?.kind === 'paint') match = net.race;

  // ---- shots
  let bits = 1; const targets = [], barrel = new THREE.Vector3(); // barrel: where the own weapon is seen
  function launch(e, shot, team, mine) { // e = { w, x, y, z, yaw, pitch, charge, air, seed }
    const color = TEAMS[team].color, bomb = e.w === BOMB.id, seen = mine && !bomb && S.me && !S.w.dive ? S.me.arm?.muzzle : null; if (seen) { seen.getWorldPosition(barrel); if (Math.hypot(barrel.x - e.x, barrel.y - e.y, barrel.z - e.z) > 1.6) barrel.set(e.x, e.y, e.z); } const spec = bomb ? BOMB : WEAPONS[e.w]; for (const d of sim.aimDirs(e.w, e.yaw, e.pitch, e.seed, e.air)) { const f = sim.flight(MAP, e.w, e.x, e.y, e.z, d, team, e.charge ?? 1), s = { key: bits++, shot, w: e.w, f, t: 0, from: e.from ?? net.me, team, mine, color, through: !bomb && spec.kind === 'charge' && (e.charge ?? 1) > 0.96, took: null }; if (bomb) fx.bomb(s.key, f, color, 0, team !== S.team); else fx.shot(s.key, f, spec, color, 0, seen ? barrel : null); shots.push(s); }
  }
  function cut(i) { fx.stop(shots[i].key); shots[i] = shots[shots.length - 1]; shots.pop(); }
  function boom(s, x, y, z) { const bomb = s.w === BOMB.id, r = bomb ? BOMB.kill : WEAPONS[s.w].splash * 0.62; fx.boom(x, y, z, r, s.color); say(bomb ? 'boom' : 'pop', x, y, z); if (bomb && S.w) S.shake = Math.min(1, S.shake + 0.85 * Math.max(0, 1 - Math.hypot(x - S.w.x, z - S.w.z) / 9)); }
  function flyShots(dt) {
    targets.length = 0; for (const p of people.values()) if (!p.out && p.seen) targets.push(p); let splats = 0;
    for (let i = shots.length - 1; i >= 0; i--) {
      const s = shots[i], t0 = s.t, t1 = s.t = t0 + (s.left || dt), bomb = s.w === BOMB.id, burst = !bomb && WEAPONS[s.w].kind === 'burst'; let hit = null, who = null; s.left = 0;
      if (!bomb) for (const p of targets) if (p.team !== s.team && !(p.flags & PF.BUSY) && !s.took?.has(p.id)) { const h = sim.bodyHit(s.f, t0, Math.min(t1, s.f.end.t), p); if (h && (!hit || h.t < hit.t)) { hit = h; who = p; } }
      if (hit) { if (s.mine) { net.paint.hit({ shot: s.shot, target: who.id, x: hit.x, y: hit.y, z: hit.z }); if (!who.safe) mark('body'); } if (burst) boom(s, hit.x, hit.y, hit.z); else fx.burst(hit.x, hit.y, hit.z, 0, 1, 0, s.color, 0.7); if (s.through) { (s.took ||= new Set()).add(who.id); s.left = t1 - hit.t; s.t = hit.t; i++; } else cut(i); continue; } // a full charge goes on through; look again from here
      const e = s.f.end; if (t1 < e.t) continue; if (bomb) { if (e.faded || t1 > e.t + 0.6) cut(i); else if (t1 > e.t + 0.12 && !s.done) { s.done = true; boom(s, e.x, e.y, e.z); cut(i); } continue; }
      if (burst && !e.faded) boom(s, e.x, e.y, e.z); else if (!e.faded) { fx.burst(e.x, e.y, e.z, e.nx, e.ny, e.nz, s.color, WEAPONS[s.w].r); if (splats++ < 2 && Math.random() < 0.6) say('splat', e.x, e.y, e.z, 0.5); } cut(i);
    }
  }
  // Angles that bring a shot from m to the point under the crosshair.
  const aimed = { yaw: 0, pitch: 0 }; function solve(m) { const x = aimAt.x - m.x, y = aimAt.y - m.y, z = aimAt.z - m.z, d = Math.hypot(x, z); if (d < 0.7) { aimed.yaw = S.yaw; aimed.pitch = S.pitch; } else { aimed.yaw = Math.atan2(-x, -z); aimed.pitch = Math.atan2(y, d); } return aimed; }
  function shoot(charge = 1) {
    const w = S.w, id = S.weapon, s = WEAPONS[id], m = sim.muzzle(w, MAP), a = solve(m), e = { w: id, x: m.x, y: m.y, z: m.z, yaw: a.yaw, pitch: a.pitch, charge, air: !w.ground, seed: (Math.random() * 0x7fffffff) | 0 };
    launch(e, net.paint.shoot(e), S.team, true); S.safeTo = 0; S.quiet = 0; S.me.fireT = 0.2; S.me.arm?.kick(); say(SHOT[id], undefined, 0, 0, id === 0 ? 0.8 : 1); if (!calm) { S.kick += KICK[id] * (0.35 + 0.65 * charge); if (charge > 0.5) S.shake = Math.min(1, S.shake + JOLT[id]); } if (st.touch) navigator.vibrate?.(BUZZ[id]);
  }
  const rushing = () => S.boost?.kind === 'rush' && net.raceTime() < S.boost.until;
  function dry(now) { if (now < S.dryAt) return; S.dryAt = now + 900; hud.dry(T('انزل بالصبغ حتى تعبّي')); say('empty'); }
  // What the weapon does this frame. The server keeps the real tank and says so when it disagrees.
  function weapon(dt, now, can, dist) {
    const w = S.w, s = WEAPONS[S.weapon], held = can && (st.fire || S.fire) && !S.map && !w.dive; S.roll = S.holdFire = false; if (w.dive) { S.nextAt = Math.max(S.nextAt, now + 90); if (S.charge < 1) S.charge = S.keep = 0; else { S.keep ||= now + (s.keepMs || 0); if (now > S.keep) S.charge = 0; } /* a full charge stays ready under the paint for a moment */ if (S.wind) S.wind = 0; }
    if (!can) { S.charge = S.wind = S.keep = S.rollT = 0; S.fire = false; return; }
    if (s.kind === 'auto' || s.kind === 'burst' || s.kind === 'slosh') { if (held) { S.holdFire = true; if (now >= S.nextAt) { S.fire = false; if (S.ink >= s.ink) { shoot(); S.ink -= s.ink; const gap = 1000 / s.rate; S.nextAt = now - S.nextAt < gap ? S.nextAt + gap : now + gap; } else dry(now); } } }
    else if (s.kind === 'roll') {
      const quick = !s.windupMs, stay = quick && Math.hypot(st.mx, st.mz) < 0.2; // the brush: every press a cut at once, held while standing goes on cutting, held on the run lays it down
      if (quick && held && (S.fire || stay || now < S.laid)) { S.holdFire = true; if (now >= S.nextAt && (S.fire || stay)) { S.fire = false; if (S.ink >= s.ink) { shoot(); S.ink -= s.ink; S.nextAt = now + 1000 / s.rate; S.laid = now + 230; } else dry(now); } }
      else if (S.wind) { S.holdFire = true; if (now >= S.wind) { S.wind = 0; if (S.ink >= s.ink) { shoot(); S.ink -= s.ink; } } }
      else if (S.fire && held && now >= S.nextAt) { S.fire = false; if (S.ink >= s.ink) { const wait = w.ground ? s.windupMs : s.airWindupMs || s.windupMs; S.wind = now + wait; S.nextAt = now + Math.max(wait + 120, 1000 / s.rate); S.holdFire = true; } else dry(now); }
      else if (st.fire && held) { S.fire = false; if (S.ink > 0.5) { S.roll = w.ground; if (w.ground) S.ink = Math.max(0, S.ink - s.rollInk * dist); } else dry(now); }
    } else if (s.kind === 'charge') {
      if (!w.dive && S.keep) { S.keep = 0; if (!held) S.charge = 0; else S.nextAt = now; }
      if (w.dive) { /* kept above */ } else if (held && now >= S.nextAt) { S.fire = false; if (S.ink < s.inkMin) dry(now); else { S.holdFire = true; const most = clamp((S.ink - s.inkMin) / (s.ink - s.inkMin), 0.001, 1); if (!S.charge) say('charge'); S.charge = Math.min(most, S.charge + dt * 1000 / s.chargeMs * (w.ground ? 1 : s.airCharge)); } }
      else if (S.charge > 0) { const c = S.charge; S.charge = 0; shoot(c); S.ink = Math.max(0, S.ink - (s.inkMin + (s.ink - s.inkMin) * c)); S.nextAt = now + 1000 / s.rate; }
    }
    if (st.bombTap && !S.map && now > S.bombAt) { const rush = rushing(); if (rush || S.ink >= BOMB.ink) { S.bombAt = now + (rush ? SPECIALS.rush.gapMs : BOMB.cooldownMs); S.nextAt = Math.max(S.nextAt, now + 250); S.charge = 0; const m = sim.muzzle(w, MAP), e = { w: BOMB.id, x: m.x, y: m.y, z: m.z, yaw: S.yaw, pitch: S.pitch, seed: 0, air: !w.ground }; launch(e, net.paint.bomb(e), S.team, true); if (!rush) { S.ink -= BOMB.ink; S.rest = now + BOMB.restMs; } S.me.fireT = 0.2; S.me.ch.toss?.(); S.quiet = 0; say('bomb'); } else { hud.dry(T('القنبلة تحتاج صبغ أكثر')); say('empty'); } }
    if (st.specialTap && !S.map) { if (S.special >= 1) net.paint.special({ yaw: S.yaw }); else { hud.pop(T('اصبغ أكثر حتى تجهز')); } }
    const using = S.holdFire || S.roll; if (using) S.quiet = 0; else S.quiet += dt; S.rollT = S.roll && dist > 0.01 ? S.rollT + dt * 1000 : 0; if (now < S.rest) { /* right after a bomb nothing comes in */ } else if (w.dive && w.own || w.climb) S.ink += RULES.refillDive * dt; else if (S.quiet > 0.42) S.ink += RULES.refillStand * dt; S.ink = Math.min(RULES.tank, S.ink);
  }

  // ---- camera, crosshair
  const ray = (o, d, max, team = S.team) => sim.rayHit(MAP, o.x, o.y, o.z, d.x, d.y, d.z, max, team);
  function body(ox, oy, oz, d, p, grow) { // where a ray enters the upright cylinder around a person, or Infinity
    const r = BODY.radius + grow, x = ox - p.x, z = oz - p.z, a = d.x * d.x + d.z * d.z, b = x * d.x + z * d.z, q = b * b - a * (x * x + z * z - r * r); if (a < 1e-6 || q < 0) return Infinity; const t = (-b - Math.sqrt(q)) / a, y = oy + d.y * t; return t > 0 && y > p.y - grow && y < p.y + (p.dive ? BODY.diveHeight : BODY.height) + grow ? t : Infinity;
  }
  function placeCamera(dt, alpha) {
    const w = S.w, u = S.prev, x = u.x + (w.x - u.x) * alpha, y = u.y + (w.y - u.y) * alpha, z = u.z + (w.z - u.z) * alpha, dive = w.dive && !S.back; S.eyeY = Math.abs(y - S.eyeY) > 1.5 ? y : damp(S.eyeY, y, w.ground ? 13 : 7, dt); S.eyeY = clamp(S.eyeY, y - 0.7, y + 0.45); // soft over steps, never far behind
    S.dipV += (-S.dip * 190 - S.dipV * 17) * dt; S.dip = clamp(S.dip + S.dipV * dt, -0.22, 0.1);
    S.eye = damp(S.eye, dive && !w.climb ? SWIM_EYE : BODY.eye, 10, dt); S.wide = damp(S.wide, dive ? 1 : 0, 7, dt); const s = WEAPONS[S.weapon]; S.zoom = damp(S.zoom, s.zoom && S.charge > 0 ? 0.35 + 0.65 * S.charge : 0, 9, dt);
    const base = (camera.aspect < 1 ? 84 : FOV), f = base + CAM.diveFov * S.wide * (calm ? 0 : 1) + ((s.zoom || base) - base) * S.zoom; if (Math.abs(camera.fov - f) > 0.02) { camera.fov = f; camera.updateProjectionMatrix(); } st.scale = Math.tan(Math.min(f, base) * Math.PI / 360) / Math.tan(FOV * Math.PI / 360);
    S.kick = damp(S.kick, 0, 9, dt); const cp = Math.cos(S.pitch + S.kick), sp = Math.sin(S.pitch + S.kick); fwd.set(-Math.sin(S.yaw) * cp, sp, -Math.cos(S.yaw) * cp); right.set(Math.cos(S.yaw), 0, -Math.sin(S.yaw)); head.set(x, S.eyeY + S.eye, z);
    // sideways first, then back; each leg stops before a solid, comes in at once and goes out slowly
    S.aimSide = damp(S.aimSide || 0, S.arc ? 0.5 : 0, 8, dt); const wantSide = CAM.side + (CAM.diveSide - CAM.side) * S.wide + S.aimSide; let side = wantSide; for (let k = -1; k < 2; k++) { camPos.copy(head); camPos.x -= Math.sin(S.yaw) * 0.2 * k; camPos.z -= Math.cos(S.yaw) * 0.2 * k; const h = ray(camPos, right, side + 0.25); if (h) side = Math.max(0, h.t - 0.25); } S.camSide = side < S.camSide ? side : damp(S.camSide, side, 8, dt);
    shoulder.copy(head).addScaledVector(right, S.camSide); shoulder.y += CAM.up + S.dip * 0.5; let back = S.back ? CAM.outBack : S.busy ? CAM.busyBack : CAM.back + (CAM.diveBack - CAM.back) * S.wide - 0.9 * S.zoom; v3.copy(fwd).negate(); const want = back;
    for (let k = 0; k < 5; k++) { camPos.copy(shoulder); if (k) { camPos.addScaledVector(right, k & 1 ? 0.2 : -0.2); camPos.y += k > 2 ? 0.16 : -0.16; } const h = ray(camPos, v3, want + 0.25); if (h) back = Math.min(back, Math.max(0.05, h.t - 0.25)); }
    S.camBack = back < S.camBack ? back : damp(S.camBack, back, 7, dt); camera.position.copy(shoulder).addScaledVector(fwd, -S.camBack); if (camera.position.y < MAP.water + 0.4) camera.position.y = MAP.water + 0.4;
    if (w.ground || w.y < S.stood) S.stood = w.y; for (const s of MAP.solids) if (s.kind === 'grate' && y < s.y0 && camera.position.y > s.y0 - 0.18 && camera.position.y < s.y1 + 0.3) { const c = camera.position; if (c.x > s.x0 - 0.3 && c.x < s.x1 + 0.3 && c.z > s.z0 - 0.3 && c.z < s.z1 + 0.3) c.y = S.stood < s.y0 - 1 ? s.y0 - 0.18 : s.y1 + 0.3; } // under a catwalk the camera stays under it, from a step beside it it looks over it
    S.shake = damp(S.shake, 0, 7, dt); const q = calm ? 0 : S.shake * S.shake * 0.03; camera.position.y += q * Math.sin(S.frame * 2.3) * 1.2; camera.rotation.set(S.pitch + S.kick, S.yaw, Math.sin(S.frame * 1.7) * q); camera.updateMatrixWorld(); // the shake only rolls the picture, so the aim stays true
    S.close = S.camBack + S.camSide * 0.4 < 1.15; S.me.x = x; S.me.y = y; S.me.z = z;
    // what is under the crosshair, starting level with the player so nothing behind them counts
    const from = S.camBack, o = v3.copy(camera.position).addScaledVector(fwd, from), h = ray(o, fwd, 60); let t = h ? h.t : 60; S.enemy = null;
    for (const p of people.values()) if (p !== S.me && !p.out && p.seen && !(p.dive && p.inPaint && !mate(p))) { const d = body(o.x, o.y, o.z, fwd, p, 0.08); if (d < t) { t = d; S.enemy = mate(p) ? null : p; } }
    aimAt.copy(o).addScaledVector(fwd, Math.max(1.2, t)); const k = s.rangeMin ? s.rangeMin + (s.range - s.rangeMin) * S.charge : s.range; S.reach = t < k * 1.18 + 1.2;
  }
  function checkPath() { // something between the weapon and the point under the crosshair: say where the shot will land
    if (S.back || S.busy || S.w.dive || S.map) return hud.blocked(null); const m = sim.muzzle(S.w, MAP); v3.set(aimAt.x - m.x, aimAt.y - m.y, aimAt.z - m.z); const d = v3.length(); if (d < 1) return hud.blocked(null); v3.divideScalar(d); const h = ray(m, v3, d - 0.6); if (!h) return hud.blocked(null);
    v3.set(h.x, h.y, h.z).project(camera); const x = v3.x * innerWidth / 2, y = -v3.y * innerHeight / 2; if (v3.z < 1 && Math.hypot(x, y) > 12 && Math.abs(x) < innerWidth / 2 - 20 && Math.abs(y) < innerHeight / 2 - 20) return hud.blocked(innerWidth / 2 + x, innerHeight / 2 + y); hud.blocked(null);
  }
  function assist(dt) { // thumbs only: slower and slightly pulled close to a target that is in sight
    if (!st.touch || S.back || S.busy || !st.playing || S.map || S.w.dive) return; let best = null, bd = 1, by = 0, bp = 0;
    for (const p of people.values()) { if (p === S.me || p.out || p.safe || !p.seen || mate(p) || (p.dive && p.inPaint)) continue; const x = p.x - camera.position.x, y = p.y + (p.dive ? 0.25 : 1.05) - camera.position.y, z = p.z - camera.position.z, d = Math.hypot(x, y, z); if (d < 1.5 || d > 34) continue; const ey = wrap(Math.atan2(-x, -z) - S.yaw), ep = Math.asin(y / d) - S.pitch, e = Math.hypot(ey, ep * 0.7) / (0.045 + 1.15 / d); if (e < bd) { bd = e; best = p; by = ey; bp = ep; v3.set(x / d, y / d, z / d); best.dist = d; } }
    if (!best || ray(camera.position, v3, best.dist - 0.7)) return; const k = 1 - bd; st.dyaw *= 1 - 0.45 * k; st.dpitch *= 1 - 0.45 * k; if (!(st.fire || st.looking || st.mx || st.mz)) return; const pull = (st.fire ? 1.5 : 0.7) * k * dt; S.yaw += clamp(by, -pull, pull) * 0.8; S.pitch += clamp(bp, -pull, pull) * 0.45;
  }

  // ---- every frame
  const inp = { mx: 0, mz: 0, yaw: 0, pitch: 0, jump: false, dive: false }, pack = { x: 0, y: 0, z: 0, h: 0, v: 0, steer: 0, item: 0, flags: 0 }, opt = { speed: null }, tankSay = { warn: false, dive: false, show: true };
  function busy(t) { // a special or a leap moves the player along a fixed way
    const b = S.busy, w = S.w; let done = false; S.prev.x = w.x; S.prev.y = w.y; S.prev.z = w.z; w.vx = w.vy = w.vz = 0; w.dive = w.climb = false; w.ground = false;
    if (b.kind === 'slam') { const L = SPECIALS.slam, q = t - b.at; if (q < L.riseMs) { const k = clamp(q / L.riseMs, 0, 1); w.y = b.y + b.h * (1 - (1 - k) * (1 - k)); } else if (q < L.riseMs + L.hangMs) w.y = b.y + b.h; else { const k = clamp((q - L.riseMs - L.hangMs) / L.fallMs, 0, 1); w.y = b.y + b.h + (b.down - b.y - b.h) * k * k; done = k >= 1; } w.x = b.x; w.z = b.z; }
    else { const from = b.land - RULES.leap.flyMs, k = clamp((t - from) / RULES.leap.flyMs, 0, 1); w.x = b.x + (b.tx - b.x) * k; w.z = b.z + (b.tz - b.z) * k; w.y = b.y + (b.ty - b.y) * k + RULES.leap.height * 4 * k * (1 - k); if (k === 0) w.ground = true; done = k >= 1; if (done) { fx.boom(b.tx, b.ty + 0.1, b.tz, 1.2, S.me.color); say('land'); S.shake = 0.5; } }
    if (done) { S.busy = null; w.ground = true; }
  }
  // The bomb is held: after a moment its whole way is drawn, thrown when the button is let go
  function aimBomb(dt, can) {
    if (!st.bomb || !can || S.map) { S.bombHeld = 0; S.arc = null; return; } S.bombHeld += dt; if (S.bombHeld < 0.14) return;
    if (!S.arc || (S.arcAt -= dt) <= 0) { S.arcAt = 0.03; const m = sim.muzzle(S.w, MAP); S.arc = sim.flight(MAP, BOMB.id, m.x, m.y, m.z, sim.aimDirs(BOMB.id, S.yaw, S.pitch)[0], S.team); } fx.arc(S.arc, S.me.color, rushing() || S.ink >= BOMB.ink);
  }
  function own(dt, live) {
    const w = S.w, now = performance.now(), t = net.raceTime(), can = live && !S.back && !S.busy; assist(dt); S.yaw = wrap(S.yaw + st.dyaw); S.pitch = clamp(S.pitch + st.dpitch, -1.25, 1.25); S.jump ||= st.jumpTap; S.fire ||= st.fireTap; if (S.map || !can) S.fire = false;
    const s = WEAPONS[S.weapon]; inp.yaw = S.yaw; inp.pitch = S.pitch; inp.mx = can ? st.mx : 0; inp.mz = can ? st.mz : 0; inp.dive = can && st.dive && !S.wind; opt.speed = S.roll ? (s.rollFast && S.rollT > s.rollFastMs ? s.rollFast : s.rollSpeed) : S.holdFire ? s.walk : null; const ox = w.x, oz = w.z;
    if (S.busy) { busy(t); S.acc = 0; } else {
      S.acc = Math.min(S.acc + dt, 0.25); while (S.acc >= STEP) { S.acc -= STEP; S.prev.x = w.x; S.prev.y = w.y; S.prev.z = w.z; inp.jump = can && (S.jump || st.jump); S.jump = false; if (S.back || w.fell) continue; const vy = w.vy; sim.stepWalker(w, inp, STEP, grid, opt); if (w.ground && !S.lastGround && vy < -3) { S.dipV += Math.max(-3.2, vy * 0.24); if (vy < -5) say('land', w.x, w.y, w.z, 0.5); if (vy < -6 && w.own) fx.burst(w.x, w.y + 0.02, w.z, 0, 1, 0, S.me.color, 0.6); } S.lastGround = w.ground; } if (w.spins !== S.spins) { S.spins = w.spins; if (w.spins) whirl(S.me); }
      if (Math.hypot(w.x - S.prev.x, w.z - S.prev.z) > 2) { S.prev.x = w.x; S.prev.y = w.y; S.prev.z = w.z; } }
    w.yaw = S.yaw; w.pitch = S.pitch; if (w.dive !== S.lastDive) { S.lastDive = w.dive; if (w.dive || !S.back) say(w.dive ? 'dive' : 'step', w.x, w.y, w.z, w.dive ? 0.8 : 0.5); }
    placeCamera(dt, S.busy ? 1 : S.acc / STEP); weapon(dt, now, can, Math.hypot(w.x - ox, w.z - oz)); aimBomb(dt, can); if (st.num && !S.map) choose(st.num - 1); if (st.mapTap) openMap(!S.map);
    const v = Math.hypot(w.vx, w.vz); loop('roll', S.roll && v > 0.5 && S.weapon !== 4, 0.7); loop('sweep', S.roll && v > 0.5 && S.weapon === 4, 0.7); loop('swim', w.dive && (w.own || w.climb) && v + Math.abs(w.vy) > 3, 0.5); if (w.ground && !w.dive && !S.roll && v > 2 && (S.me.stepT -= dt * v) <= 0) { S.me.stepT = 2.3; say('step', w.x, w.y, w.z, w.foe ? 0.7 : 0.35); }
    const f = (w.ground || w.climb ? 0 : PF.AIR) | (w.dive ? PF.DIVE : 0) | (w.climb ? PF.CLIMB : 0) | (S.me.fireT > 0 || S.holdFire ? PF.FIRE : 0) | (S.roll ? PF.ROLL : 0) | (S.back ? PF.OUT : 0) | (S.busy ? PF.BUSY : 0); w.flags = f; pack.x = w.x; pack.y = w.y; pack.z = w.z; pack.h = S.yaw; pack.v = S.pitch; pack.item = S.weapon; pack.flags = f; pack.steer = S.charge; if (!S.back) net.send(pack);
    const p = S.me; p.vx = w.vx; p.vy = w.vy; p.vz = w.vz; p.flags = f; p.charge = S.charge; p.inPaint = w.hidden; p.nx = w.wx; p.nz = w.wz; p.use.tank = S.ink / RULES.tank; draw(p, S.yaw, S.pitch, dt);
    // HUD
    if (S.boost) { const left = (S.boost.until - t) / SPECIALS[S.boost.kind].ms; if (left > 0) S.shown = left; else S.boost = null; } else S.shown = S.special < S.shown ? S.special : damp(S.shown, S.special, 8, dt); hud.special(S.special >= 1 ? 1 : Math.min(0.99, S.shown)); tankSay.warn = S.ink < 22 && !w.dive && !S.back; tankSay.dive = w.dive; tankSay.show = !S.back && !S.end; hud.tank(S.ink, tankSay); hud.health(S.back ? 100 : S.hp); hud.charge(s.kind === 'charge' && S.charge > 0 ? S.charge : null);
    hud.cross(3 + Math.tan((w.ground ? s.spread : s.airSpread) * (s.kind === 'roll' ? 0.4 : 0.6) + S.kick * 0.5) * innerHeight / 2 / Math.tan(camera.fov * Math.PI / 360), !!S.enemy && S.reach, !S.back && !S.end, !S.reach, w.dive); if (S.frame % 5 === 0) checkPath(); hud.arcAngles(angle);
    if (S.back) hud.out(S.by, S.byIcon, Math.max(1, Math.ceil((S.back - t) / 1000)), S.next); sound.listener(camera.position.x, camera.position.y, camera.position.z, S.yaw);
  }
  const angle = a => wrap(S.yaw - a), loop = (k, v, vol) => { if (!!S.loops[k] !== v) { S.loops[k] = v; sound.loop(k, v, vol); } };
  const laserTo = new THREE.Vector3(), laserFrom = new THREE.Vector3();
  // the shield: a thin bright skin of paint around the person, clear in the middle so the aim stays free
  function shell(p) {
    const left = p.shieldTill - net.raceTime(), show = left > 0 && !p.out && !p.dive; if (!p.bubble) { if (!show) return; const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { c: { value: new THREE.Color(p.color) }, t: { value: 0 }, a: { value: 1 } },
      vertexShader: 'varying vec3 n, v; varying float y; uniform float t; void main(){ y = position.y; vec3 q = position * (1. + .02 * sin(t * 7. + position.y * 6.)); vec4 e = modelViewMatrix * vec4(q, 1.); v = normalize(-e.xyz); n = normalize(normalMatrix * normal); gl_Position = projectionMatrix * e; }',
      fragmentShader: 'varying vec3 n, v; varying float y; uniform vec3 c; uniform float t, a; void main(){ float r = 1. - abs(dot(n, v)), b = smoothstep(.93, 1., sin(y * 9. - t * 5.)); gl_FragColor = vec4(mix(c, vec3(1.), r * r * .35), a * (r * r * .8 + .05 + b * .16));\n#include <colorspace_fragment>\n}' }); p.bubble = new THREE.Mesh(BUBBLE, m); p.bubble.renderOrder = 6; group.add(p.bubble); }
    p.bubble.visible = show; if (show) { p.bubble.position.set(p.x, p.y + 0.95, p.z); const u = p.bubble.material.uniforms; u.t.value = left / 1000; u.a.value = left < 1000 ? 0.45 + 0.55 * Math.abs(Math.sin(left / 80)) : 1; }
  }
  function draw(p, yaw, pitch, dt) {
    const a = p.anim, r = p.ch.root, sx = -Math.sin(yaw), sz = -Math.cos(yaw), F = p.flags, me = p === S.me; p.dive = !!(F & PF.DIVE) && !p.out; a.speed = Math.hypot(p.vx, p.vz); a.forward = p.vx * sx + p.vz * sz; a.side = p.vx * -sz + p.vz * sx; a.pitch = pitch; a.air = !!(F & PF.AIR); a.fire = p.fireT > 0; a.aim = a.fire || p.charge > 0 || !!(F & (PF.FIRE | PF.ROLL)); a.out = p.out; a.safe = p.safe; a.roll = !!(F & PF.ROLL) && a.speed > 0.4; a.charge = me && S.wind ? 1 : 0; a.cheer = !!S.end && S.end.step >= 3 && S.result?.win === p.team; a.hurt = p.hurt > 0 ? p.hurt / 0.35 : 0;
    if (p.fireT > 0) p.fireT -= dt; if (p.hurt > 0) p.hurt -= dt; if (p.out) p.outT += dt; if (!p.out && !p.dive && !a.air && !a.roll && a.speed > 2 && quality !== 'low' && (p.wetT = (p.wetT || 0) - dt * a.speed) <= 0) { p.wetT = 1.5; const c = grid.under(p.x, p.y, p.z); if (c > 0) fx.trail(p.x, p.y + 0.04, p.z, TEAMS[c - 1].color, 0.6); } /* feet in wet paint throw a few drops */ const held = p.out && !!splat?.holds(p.ch); /* its body belongs to a splat effect for now */ if (!held) r.visible = !p.dive && (!p.out || p.outT < 0.12); if (p.wasDive !== p.dive) { p.wasDive = p.dive; p.pop = 0; if ((p.inPaint || !p.dive) && !p.out && grid.under(p.x, p.y, p.z, 0.6) === p.team + 1) fx.burst(p.x, p.y + 0.02, p.z, 0, 1, 0, p.color, p.dive ? 0.75 : 0.6); } p.pop += dt; const hidden = p.dive && p.inPaint, d = p.diver, own = p.team === S.team; d.root.visible = p.dive;
    if (p.dive) { const q = p.swim; d.root.position.set(p.x, p.y, p.z); d.root.rotation.y = a.speed > 0.6 ? Math.atan2(-p.vx, -p.vz) : yaw; if (p.spin > 0) { p.spin -= dt; d.root.rotation.z = Math.max(0, p.spin) / 0.45 * Math.PI * 2; } else d.root.rotation.z = 0; q.speed = Math.hypot(a.speed, F & PF.CLIMB ? p.vy : 0); q.inPaint = hidden; q.climb = !!(F & PF.CLIMB); q.nx = p.nx; q.nz = p.nz; q.own = own; d.update(dt, q); if (hidden && q.speed > (own ? 3 : 5) && (p.trailT -= dt) <= 0) { p.trailT = own ? 0.07 : 0.16; fx.trail(p.x + p.nx * (q.climb ? -0.35 : 0), p.y + (q.climb ? 0.3 : 0.05), p.z + p.nz * (q.climb ? -0.35 : 0), p.color); } }
    else if (!held) { r.position.set(p.x, p.y, p.z); r.rotation.y = yaw; const up = clamp(p.pop / 0.24, 0, 1), sq = up < 1 ? 0.3 + 0.7 * up + Math.sin(up * Math.PI) * 0.34 : 1; r.scale.set(1 + (1 - sq) * 0.4, sq, 1 + (1 - sq) * 0.4); /* comes up out of the paint with a little stretch */ p.ch.update(dt, a); const u = p.use; u.fire = a.fire; u.roll = !!(F & PF.ROLL) && a.speed > 0.4; u.charge = p.charge; p.arm?.update(dt, u); p.ch.grab?.(); p.tank.level(u.tank); } shell(p);
    if (WEAPONS[p.item]?.kind === 'charge' && p.charge > 0.05 && !p.out && !p.dive) { if (me) laserTo.copy(aimAt); else { const c = Math.cos(pitch), W = WEAPONS[p.item], far = W.rangeMin + (W.range - W.rangeMin) * p.charge; laserFrom.set(sx * c, Math.sin(pitch), sz * c); const h = sim.rayHit(MAP, p.x, p.y + 1.3, p.z, laserFrom.x, laserFrom.y, laserFrom.z, far, p.team); laserTo.set(p.x, p.y + 1.3, p.z).addScaledVector(laserFrom, h ? h.t : far); } p.arm.muzzle.getWorldPosition(laserFrom); fx.laser(laserFrom, laserTo, p.color, p.charge, p.id); }
  }
  function others(dt) {
    for (const p of people.values()) p.here = false;
    for (const c of net.cars()) {
      const p = person(c.id); p.here = true; const fresh = !p.seen; p.x = c.x; p.y = c.y; p.z = c.z; if (fresh || Math.hypot(p.x - p.px, p.z - p.pz) > 3) { p.vx = p.vy = p.vz = 0; p.seen = true; } else if (dt > 0) { p.vx = damp(p.vx, (p.x - p.px) / dt, 14, dt); p.vy = damp(p.vy, (p.y - p.py) / dt, 14, dt); p.vz = damp(p.vz, (p.z - p.pz) / dt, 14, dt); } p.px = p.x; p.py = p.y; p.pz = p.z; p.yaw = c.h;
      p.flags = c.flags; p.safe = !!(c.flags & PF.SAFE); p.charge = c.steer || 0; if (p.off !== !!c.offline) { p.off = !!c.offline; faces(); } hold(p, c.item); p.inPaint = !!(p.flags & PF.DIVE) && (!!(p.flags & PF.CLIMB) || !(p.flags & PF.AIR) && grid.under(p.x, p.y, p.z) === p.team + 1);
      if (p.flags & PF.CLIMB) { for (const [x, z] of WAYS) if (grid.wall(p.x, p.y + 0.12, p.z, x, z) === p.team + 1) { p.nx = x; p.nz = z; break; } } else p.nx = p.nz = 0;
      draw(p, c.h, c.v, dt);
    }
    for (const p of people.values()) if (!p.here && p !== S.me) { p.seen = false; p.ch.root.visible = p.diver.root.visible = false; }
  }
  const tagList = Array.from({ length: 6 }, () => ({ id: 0, name: '', css: '', x: 0, y: 0, hp: 0, foe: false }));
  function tags(dt) { let n = 0; if (!S.end) for (const p of people.values()) { if (p === S.me || p.out || !p.seen) { p.tag = 0; continue; } const friend = mate(p); if (!friend && p.dive && p.inPaint) { p.tag = 0; continue; } p.tag = p === S.enemy ? 0.35 : p.tag - dt; if (!friend && p.tag <= 0) continue; v3.set(p.x, p.y + (p.dive ? 0.7 : BODY.height + 0.42), p.z).project(camera); if (v3.z > 1 || Math.abs(v3.x) > 1 || Math.abs(v3.y) > 1 || n >= 6) continue; const t = tagList[n++]; t.id = p.id; t.name = p.name; t.css = p.css; t.x = (v3.x + 1) / 2 * innerWidth; t.y = (1 - v3.y) / 2 * innerHeight; if (!friend) t.y = Math.min(t.y, innerHeight / 2 - 30); t.hp = p.hp; t.foe = !friend; } hud.tags(tagList, n); }
  const deck = { id: -1, name: T('منصتنا'), key: null, x: 0, z: 0, out: false }, spot = { x: 0, z: 0, yaw: 0 };
  const foes = []; function drawMap() { const m = S.mates; m.length = 0; foes.length = 0; for (const p of people.values()) if (p.team !== S.team && p.seen && !p.out && p.hp <= 80) foes.push(p); for (const p of people.values()) if (mate(p) && (p.seen || p.out)) m.push(p); map2d.refresh(); const me = S.me && !S.back ? Object.assign(spot, { x: S.me.x, z: S.me.z, yaw: S.yaw }) : null; if (S.map) { const s = MAP.spawns.filter(q => q.team === S.team)[1]; deck.x = s.x; deck.z = s.z; m.push(deck); hud.bigMap(map2d, me, m, S.share, foes); } else hud.mini(map2d, me, m, foes); }
  function mapKeys() { if (!S.map) return; const lock = input.locked(); S.cx = clamp(S.cx + st.cx, 0, innerWidth); S.cy = clamp(S.cy + st.cy, 0, innerHeight); const b = hud.cursor(S.cx, S.cy, lock && !st.touch); if (st.num) { const p = S.mates[st.num - 1]; if (p) leapTo(p.id); } else if (st.pick && lock && b) b.click(); }

  // ---- the end: whistle, the arena from above, both shares, the winner
  function finish() { if (S.end) return; openMap(false); S.end = { t: 0, at: net.raceTime(), step: 0 }; for (const k in S.loops) loop(k, false); hud.whistle(true); hud.count(null); say('whistle'); }
  function ending() { // runs on the room's clock, so a slow phone also sees the winner before the results
    const e = S.end; e.t = (net.raceTime() - e.at) / 1000; if (e.t < 1.15) return; if (e.step === 0) { e.step = 1; hud.whistle(false); }
    const k = calm ? 1 : clamp((e.t - 1.15) / 1.5, 0, 1); arena.overview(camera, k); if (e.t < 2.7 || !S.result) return; if (e.step === 1) { e.step = 2; e.fill = e.t; say('tally'); }
    const u = clamp((e.t - e.fill) / 2.1, 0, 1), q = u < 0.55 ? ease(u / 0.55) * 0.7 : u < 0.7 ? 0.7 : 0.7 + 0.3 * ease((u - 0.7) / 0.3), sh = S.result.share || S.share; if (u < 1) return hud.tally(sh, q, null);
    if (e.step === 2) { e.step = 3; const win = S.result.win, mine = win < 0 ? 0 : win === S.team ? 1 : -1; hud.tally(sh, 1, { win: mine, title: win < 0 ? T('تعادل') : !S.me ? T`فاز ${TEAMS[win].name}` : mine > 0 ? T('فزتوا!') : T('خسرتوا هالمرة') }); say(mine >= 0 ? 'win' : 'lose'); }
  }
  function watch(dt) { S.spin += dt * 0.06; camera.position.set(Math.sin(S.spin) * 40, 34, Math.cos(S.spin) * 52); camera.lookAt(0, 0, 0); camera.updateMatrixWorld(); hud.blocked(null); hud.cross(0, false, false, false); hud.tank(0, { show: false }); }

  return {
    ready, camera, people, input, aim: aimAt, hidesWorld: true, get state() { return S; }, get arena() { return arena; },
    update(dt) {
      if (!S) { input.endFrame(); return; } if (net.pause) { const hold = !S.end && (uiState === 'menu' || (uiState === 'play' && net.raceTime() > 0)); net.pause(hold); if (hold) { input.endFrame(); return; } } dt = Math.max(0, Math.min(dt, 0.1)); /* alone, the menu stops the match */ S.frame++; const t = net.raceTime(), end = S.race.endAt || 0, live = t >= 0 && !S.end && (!end || t < end);
      if (S.me) S.me.safe = t < Math.max(S.safeTo, S.me.shieldTill); others(dt); if (S.me) own(dt, live); else if (!S.end) watch(dt); flyShots(dt); if (S.end) ending(); fx.update(dt, camera, t); if (splat) splat.update(dt, splat.busy() ? alive() : null, inSight); arena.update(dt, camera); tags(dt); mapKeys();
      const last = end ? Math.ceil((end - t) / 1000) : 99, c = t < 0 ? Math.ceil(-t / 1000) : t < 800 ? T('يلا') : last <= 10 && last > 0 ? last : null; if (!S.end) { hud.count(c, t > 800); if (c !== S.beep) { S.beep = c; if (typeof c === 'number' && (t > 0 || c <= 3)) say('count'); if (c === T('يلا')) say('go'); } } hud.time(end ? end - Math.max(0, t) : 0);
      if (end && t >= end && !S.end) finish(); S.tick -= dt; if (S.tick <= 0) { S.tick = quality === 'low' ? 0.33 : 0.22; if (!S.end) drawMap(); faces(); } hud.update(dt); input.endFrame();
    },
    // The arena with the paint of the last match on it, for somebody else to keep (the podium of the cup). This client can be thrown away afterwards.
    takePlace() { stop(); if (!arena || building) return null; const a = arena, id = MAP.id; arena = MAP = null; a.root.removeFromParent(); return { kind: 'paint', id, root: a.root, sun: a.sun, arena: a, enter(s) { s.add(a.root); a.apply?.(s); }, leave(s) { a.restore?.(s); a.root.removeFromParent(); }, update: (dt, c) => a.update(dt, c), dispose: () => a.dispose?.() }; },
    dispose() { gone = true; if (log) log.live = false; stop(); offs.forEach(f => f()); removeEventListener('pointerdown', unlock); removeEventListener('keydown', unlock); input.dispose(); hud.dispose(); splat?.dispose(); fx?.clear(); fx?.dispose?.(); arena?.dispose?.(); group.removeFromParent(); },
  };
}
