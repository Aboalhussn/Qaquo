// War mode in the browser: camera over the shoulder, own movement, shots, everyone else, and the HUD.
// createBattle({ scene, camera, renderer, world, net, quality, onMusic }) -> { update(dt), dispose(), ready }. onMusic(on) = the music box in the menu. Rules and hits are decided by the server (or by solo.js).
import { T } from '../lang/index.js';
import * as THREE from 'three';
import { BODY, SLIDE, tallOf, WEAPONS, BALLOON, SHOP, TEAMS, RULES, CHARACTERS, WF, SLOWED, STEADY, shotSpec } from '../../shared/battle/config.js';
import * as sim from '../../shared/battle/sim.js';
import * as aiming from '../../shared/battle/aim.js';
import { getArena } from '../../shared/battle/arenas.js';
import { COLORS } from '../../shared/config.js';
import { createInput, settings } from './input.js';
import { createHud } from './hud.js';
import { createWeapon, weaponIcon as icon } from './weapons.js';
import { createShop, canBuy } from './shop.js';
import { worn, skin } from '../../shared/skins/index.js';

const STEP = 1 / 60, BOLT = 300 /* m/s of the light that shows an instant shot */, FOV = 70, CAM = { side: 0.62, up: 0.2, back: 3.1, aimSide: 0.5, scopeSide: 0.85, /* far enough that the own head is out of the narrow picture */ aimBack: 1.7, outBack: 5 }, CRATE_REACH = 1.5, SLIDE_FOV = 4.5; // degrees wider at the start of a slide
const GROUND = { ziggurat: 'sand', marsh: 'dirt', station: 'snow', funfair: 'stone' };
const css = n => '#' + (n ?? 0xa7a9bd).toString(16).padStart(6, '0'), damp = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// Looks and sounds load on their own; a simple shape or silence takes the place of one that fails, so a match always runs.
const files = import.meta.glob(['./characters.js', './fx.js', './sound.js']);
const nothing = () => {}, plain = {
  createCharacter(id, { teamColor }) { const root = new THREE.Group(), hand = new THREE.Object3D(), m = new THREE.Mesh(new THREE.CapsuleGeometry(BODY.radius * 0.8, BODY.height - 0.7, 4, 12), new THREE.MeshStandardMaterial({ color: teamColor ?? 0x7a5cff })); m.position.y = BODY.height / 2; m.castShadow = true; hand.position.set(0.4, 1.1, -0.3); root.add(m, hand); return { root, hand, height: BODY.height, update(dt, s) { hand.rotation.x = s.pitch; } }; },
  createFx(scene) { const g = new THREE.SphereGeometry(0.09, 8, 6), mat = new THREE.MeshBasicMaterial({ color: 0xffc531 }), box = new THREE.BoxGeometry(0.7, 0.7, 0.7); return { shot(s) { const m = new THREE.Mesh(g, mat); m.position.set(s.x, s.y, s.z); scene.add(m); return m; }, move: (m, x, y, z) => m.position.set(x, y, z), end: m => m.removeFromParent(), splash: nothing, out: nothing, spawnRing: nothing, number: nothing, update: nothing, clear: nothing, crate: () => new THREE.Mesh(box, mat) }; },
  createSound: () => ({ loop: () => ({ set: nothing, stop: nothing }), still: nothing, dispose: nothing, unlock: nothing, play: nothing, listener: nothing, mute: nothing }),
};
async function loadParts() { const out = { ...plain }; await Promise.all(Object.values(files).map(f => f().then(m => { for (const k in plain) if (m[k]) out[k] = m[k]; }, e => console.warn('war mode part missing', e)))); return out; }

export function createBattle({ scene, camera, renderer, world, net, quality = 'high', onMusic }) {
  const canvas = renderer.domElement, group = new THREE.Group(); group.name = 'battle'; scene.add(group);
  const bystanders = []; const sendAway = () => { if (!bystanders.length) world.root?.traverse(o => { if (o.userData.bystander && o.visible) { bystanders.push(o); o.visible = false; } }); }, bringBack = () => { for (const o of bystanders.splice(0)) o.visible = true; }; // nobody but players in the arena; a race wants them back
  const hud = createHud({ onLeave: () => net.leave(), onPlay: () => { sound?.unlock(); input.play(); }, onMenu: () => input.openMenu(), onMute: m => sound?.mute(m), onMusic, onShop: () => openShop() }), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const input = createInput({ canvas, layer: hud.touch }), st = input.st; const shop = createShop({ icon, onBuy: w => { sound?.unlock(); net.war.buy(w); }, onHold: w => { S.second = w || S.second; if (S.w && !S.back) take(w); say('swap'); shop.set({ main: w }); if (net.raceTime() > 0) closeShop(); }, onUndo: () => net.war.undo(), onClose: () => closeShop(true) }); input.onShop = v => (v ? openShop() : closeShop()); let uiState = ''; input.onState = s => { uiState = s; if (s && S?.w && S.w.slide > 0) { sim.endSlide(S.w); quiet(S.me); } /* a slide does not wait behind a menu */ hud.state(s, st.touch); };
  const offs = [], on = (k, f) => { const o = net.on(k, (...a) => S && f(...a)); if (o) offs.push(o); };
  let P = null, fx, sound, match = null, S = null, gone = false; // S = the running match
  const people = new Map(), shots = [], v3 = new THREE.Vector3(), fwd = new THREE.Vector3(), right = new THREE.Vector3(), head = new THREE.Vector3(), shoulder = new THREE.Vector3(), aimAt = new THREE.Vector3(), camPos = new THREE.Vector3();
  const unlock = () => sound?.unlock(); addEventListener('pointerdown', unlock); addEventListener('keydown', unlock);
  // A map that is a place of its own is loaded for its match and hides the island. The last one stays for a rematch.
  let place = null, coming = null, played = null; const wantPlace = id => { const a = getArena(id); if (!a?.own || place?.id === id) return null; return import('./maps/index.js').then(m => m.createPlace(a, { quality, renderer })).then(o => { if (gone) return o.dispose(); place?.dispose(); place = o; }); };
  const enterPlace = () => { if (world.root) world.root.visible = false; place.enter(scene); }, leavePlace = () => { place?.leave(scene); if (world.root) world.root.visible = true; };
  const ready = Promise.all([loadParts(), wantPlace(net.race?.arena ?? net.room?.arena)]).then(([p]) => { if (gone) return; P = p; fx = p.createFx(group, { quality, groundAt: (x, z) => (S ? sim.floorY(S.arena, x, z) : world.groundAt(x, z)) }); sound = p.createSound(); sound.mute(settings.mute); if (match) begin(match); });
  const say = (n, x, y, z, vol = 1) => sound.play(n, x === undefined ? { vol } : { x, y, z, vol });

  // ---- people
  function person(id) {
    let p = people.get(id); if (p) return p; const r = net.room?.players.find(q => q.id === id), s = S.race.states?.find(q => q.id === id), team = S.teams ? s?.team ?? r?.team ?? 0 : null;
    const color = team !== null ? TEAMS[team].color : COLORS[r?.color] ?? 0xa7a9bd, ch = P.createCharacter(s?.char ?? r?.char ?? id % CHARACTERS.length, { teamColor: team !== null ? color : null, quality, skin: worn(r?.look, 'hero', s?.char ?? r?.char ?? id % CHARACTERS.length) });
    p = { id, char: s?.char ?? r?.char ?? id % CHARACTERS.length, name: r?.name || s?.name || T('لاعب'), team, color, css: css(color), look: r?.look, ch, guns: {}, gun: null, item: -1, hp: s?.hp ?? RULES.hp, score: s?.score || 0, outs: s?.outs || 0, out: false, outT: 0, safe: false, seen: id === net.me, x: 0, y: 0, z: 0, px: 0, pz: 0, vx: 0, vz: 0, hurt: 0, fireT: 0, slowT: 0, dripT: 0, flags: 0, tag: 0, tall: BODY.height, scrape: null, dustT: 0,
      anim: { speed: 0, forward: 0, side: 0, air: false, slide: false, aim: false, fire: false, reload: false, out: false, safe: false, pitch: 0, hurt: 0 }, target: { id, x: 0, y: 0, z: 0, team, flags: 0 } };
    ch.root.visible = false; group.add(ch.root); people.set(id, p); koReady(p); return p;
  }
  function hold(p, w) { if (p.item === w) return; p.item = w; if (p.gun) p.gun.root.visible = false; p.gun = p.guns[w] || (p.guns[w] = createWeapon(w, { skin: worn(p.look, 'gun', w), quality })); if (!p.gun.root.parent) p.ch.hand.add(p.gun.root); p.gun.root.visible = true; if (p === S.me) p.gun.ammo?.(gun().clip / WEAPONS[w].clip); }
  // What the best skins do to somebody they put out (skins/ko.js): loaded and made ready only when somebody here wears one
  let ko = null, koJob = null, koSoon = 0; const special = look => (look || []).map(skin).filter(s => s?.kind === 'gun' && s.n > 1);
  function koReady(p) { if (!koJob && !special(p.look).length) return; koJob ||= import('../skins/ko.js').then(m => { if (!gone) ko = m.createKo(group, { quality }); }).catch(e => console.warn('knock-out effects missing', e)); koJob.then(() => { if (!ko || koSoon) return; koSoon = setTimeout(koWarm, 60); }); }
  function koWarm() { koSoon = 0; if (gone || !ko || !S) return; const list = new Set([...people.values()].flatMap(p => special(p.look).filter(s => s.of < 10))), todo = [...list].map(s => () => ko?.ready(s.kind, s.of, s.n, renderer)); todo.splice(1, 0, () => ko?.warm(renderer, camera, scene, [...people.values()].map(p => p.ch))); const next = () => { if (gone || !S || !todo.length) return; todo.shift()(); setTimeout(next, 30); }; next(); } // one at a time, so no picture waits long
  const drop = p => { quiet(p); ko?.free(p.ch); p.ch.root.removeFromParent(); p.ch.dispose?.(); for (const g of Object.values(p.guns)) g.dispose?.(); people.delete(p.id); };
  const mate = p => S.teams && p.id !== net.me && p.team === S.me?.team;

  // ---- match
  function begin(race) {
    match = race; if (!P || gone) return; clean(); if (race.kind && race.kind !== 'war') { match = null; return; }
    const arena = getArena(race.arena); played = arena; if (arena.own && place?.id !== arena.id) { net.pause?.(true); coming ||= wantPlace(arena.id).then(() => { coming = null; net.pause?.(false); if (match) begin(match); }, e => { coming = null; console.warn(e); net.leave(); }); return; } if (arena.own) enterPlace(); S = { race, arena, teams: race.mode === 'teams', me: null, w: null, prev: { x: 0, y: 0, z: 0 }, acc: 0, yaw: 0, pitch: 0, hp: RULES.hp, arms: {}, cur: 0, second: -1, balloons: 0, money: SHOP.start, own: [], bills: 0, shop: false, balloonAt: 0, nextAt: 0, reloadFrom: 0, reloadTo: 0, back: 0, stand: 0, over: false, teamScore: [0, 0],
      camBack: CAM.back, camSide: CAM.side, zoom: 0, eyeY: 0, low: 0, wide: 0, lean: 0, aim: false, kick: 0, shake: 0, jump: false, fire: false, crates: [], tryAt: 0, enemy: null, far: false, frame: 0, stepAt: 0, markAt: 0, safeTo: 0, slowTill: 0, list: [], beep: 99, lastGround: true };
    for (const s of race.states || []) { const p = person(s.id); Object.assign(p, { hp: s.hp ?? RULES.hp, score: s.score || 0, outs: s.outs || 0 }); } if (race.teams) S.teamScore = [...race.teams];
    for (const c of arena.crates) { const k = { ...c, base: c.y, o: null }; crateModel(k); k.o.visible = !race.crates || race.crates.includes(c.id); S.crates.push(k); }
    const mine = race.states?.find(s => s.id === net.me), at = race.me || mine?.spawn || race.spawn;
    if (at && (mine || race.spawn)) { S.me = person(net.me); S.hp = mine?.hp ?? RULES.hp; spawn({ x: at.x, y: at.y, z: at.z, yaw: at.yaw ?? at.h ?? 0 }, race.me); if (S.hp <= 0 || mine?.back) goOut(null, 0, mine?.back || net.raceTime() + RULES.respawnMs); }
    sendAway(); near = camera.near; fov = camera.fov; order = camera.rotation.order; camera.near = 0.12; camera.updateProjectionMatrix(); hud.reset(); hud.show(true); input.enable(!!S.me); score(); if (S.me) { if (race.me) wallet(race.me); hud.cash(S.money, false); if (net.raceTime() < -1500) openShop(); }
  }
  function crateModel(c) { c.o = fx.crate(c.kind); c.o.position.set(c.x, c.base, c.z); group.add(c.o); } // its shapes are shared: nothing to throw away
  let near = 0.3, fov = 65, order = 'XYZ';
  function clean() { if (!S) return; shop.hide(); for (const p of [...people.values()]) drop(p); for (const s of shots) fx.end(s, null); shots.length = 0; for (const c of S.crates) c.o.removeFromParent(); fx.clear(); ko?.clear(); if (S.arena.own) leavePlace(); S = null; bringBack(); camera.near = near; camera.fov = fov; camera.rotation.order = order; camera.updateProjectionMatrix(); input.enable(false); hud.reset(); hud.show(false); }
  function stop() { match = null; clean(); }
  function spawn(at, keep) {
    const w = S.w = sim.newWalker(at); Object.assign(S.prev, { x: w.x, y: w.y, z: w.z }); S.yaw = w.yaw; S.pitch = 0; S.acc = 0; S.eyeY = w.y; S.low = S.wide = S.lean = 0; S.stand = S.back = 0; S.me.out = false;
    S.arms = { 0: { clip: WEAPONS[0].clip, spare: Infinity } }; for (const w of S.own) S.arms[w] = full(w); S.cur = S.second > 0 && S.arms[S.second] ? S.second : 0; if (!S.cur) S.second = -1; if (keep?.arms) arms(keep); S.reloadTo = 0; S.nextAt = 0; S.hp = keep?.hp ?? RULES.hp; S.safeTo = Math.max(0, net.raceTime()) + RULES.safeMs; S.slowTill = S.me.slowT = 0; hold(S.me, S.cur); hud.out(null, null, null); input.aimOff();
  }
  function goOut(by, w, back) { if (!S.w) return; S.back = back; S.hp = 0; S.slowTill = 0; S.me.out = true; S.me.outT = 0; S.reloadTo = 0; S.by = by; S.byIcon = by ? icon(w) : ''; input.aimOff(); sim.endSlide(S.w); S.w.vx = S.w.vz = 0; }
  const gun = () => S.arms[S.cur]; // S.cur and S.second are weapon ids; the second place holds the newest find
  function arms(e) { for (const [w, clip, spare] of e.arms) { S.arms[w] = { clip, spare: spare < 0 ? Infinity : spare }; if (w && S.second < 0 && clip + spare > 0) S.second = w; } S.balloons = e.balloons; }

  const full = w => ({ clip: WEAPONS[w].clip, spare: WEAPONS[w].clip * SHOP.extraClips });
  // ---- the shop
  function openShop() { if (!S?.me || S.over || S.shop) return; S.shop = true; input.shop(true); const t = net.raceTime(); shop.show({ look: S.me.look, money: S.money, own: S.own, main: S.second > 0 ? S.second : S.cur, balloons: S.balloons, before: t < 0, bills: S.bills }); shop.clock(t < 0 && !net.solo ? Math.ceil(-t / 1000) : null); }
  function closeShop(done) { if (!S?.shop) return; S.shop = false; shop.hide(); if (done && net.raceTime() < 0) net.war.ready(); if (!S.over) input.shop(false); }
  function wallet(e) { // what the match says I own now
    S.money = e.money ?? S.money; S.balloons = e.balloons; S.own = e.own || []; for (const w in S.arms) if (Number(w) && !S.own.includes(Number(w))) delete S.arms[w];
    for (const [w, clip, spare] of e.arms) if (!S.arms[w]) S.arms[w] = { clip, spare: spare < 0 ? Infinity : spare }; if (!S.arms[S.second] && !S.own.includes(S.second)) S.second = S.own[S.own.length - 1] ?? -1;
    if (e.bought !== undefined || e.back !== undefined) { S.bills = net.raceTime() < 0 ? S.bills + (e.back === undefined ? 1 : -1) : 0; } const w = e.bought;
    if (w && w !== BALLOON.id) S.second = w; if (S.w && !S.back) { const want = w && w !== BALLOON.id ? w : S.arms[S.cur] ? S.cur : S.second > 0 ? S.second : 0; if (want !== S.cur || !S.arms[S.cur]) take(want); } if (w !== undefined) { say('pickup'); shop.bought(w); }
    shop.set({ money: S.money, own: S.own, main: S.second > 0 ? S.second : 0, balloons: S.balloons, bills: S.bills }); hud.cash(S.money, canBuy(S.money, S.own)); if (w && w !== BALLOON.id && net.raceTime() > 0) { closeShop(); hud.pop(WEAPONS[w].name, 'good'); }
  }

  // ---- news from the server
  const news = {
    shot(e) { if (e.from === net.me) return; const p = people.get(e.from), spec = shotSpec(e.w); launch(e.w, e.x, e.y, e.z, e.yaw, e.pitch, e.seed, e.from, -1, e.aim); if (p) { p.fireT = 0.18; if (e.w !== BALLOON.id) p.gun?.kick(); } say(spec.key, e.x, e.y, e.z); },
    hurt(e) { const p = people.get(e.id); if (!p) return; p.hp = e.hp; p.hurt = 0.35; if (e.slow) p.slowT = Math.max(p.slowT, e.slow / 1000);
      if (e.id === net.me) { S.hp = e.hp; if (S.shop && !net.pause) { closeShop(); hud.pop(T('انضربت'), 'kill'); } if (S.w && !S.back) knock(e); const f = people.get(e.from); hud.damage(f && f !== p ? Math.atan2(-(f.x - p.x), -(f.z - p.z)) : S.yaw, e.dmg); S.shake = Math.min(1, S.shake + e.dmg / 60); say('hurt'); }
      if (e.from === net.me && e.id !== net.me) { fx.number(e.x ?? p.x, (e.y ?? p.y + tallOf(p.flags) * 0.7) + 0.35, e.z ?? p.z, e.dmg, e.head); if (performance.now() - S.markAt > 400) mark('body'); } },
    out(e) { const p = people.get(e.id); if (!p) return; p.out = true; p.outT = 0; p.hp = p.slowT = 0; const by = e.by !== e.id && e.by >= 0 ? people.get(e.by) : null, n = by && ko ? worn(by.look, 'gun', e.w) : 0; if (!(n > 1 && p.seen && ko.play({ kind: 'gun', of: e.w, n, x: p.x, y: p.y, z: p.z, floor: sim.floorY(S.arena, p.x, p.z), yaw: Math.atan2(p.x - by.x, p.z - by.z), color: p.color, ch: p.ch }))) fx.out(p.x, p.y, p.z, p.color); say('out', p.x, p.y, p.z); hud.feed(by, p, icon(e.w ?? 0), e.id === net.me || e.by === net.me);
      if (e.id === net.me) goOut(by, e.w ?? 0, e.back); else if (by && e.by === net.me) { mark('out'); hud.pop(T`طلّعت ${p.name}`, 'kill'); say('win1'); } },
    spawn(e) { const p = person(e.id); ko?.free(p.ch); p.out = false; p.hp = RULES.hp; p.slowT = 0; p.px = p.x = e.x; p.y = e.y; p.pz = p.z = e.z; p.seen = p.seen && e.id === net.me; if (e.id === net.me) spawn(e); fx.spawnRing(e.x, e.y, e.z, p.color); say('spawn', e.x, e.y, e.z); },
    crate(e) { const c = S.crates.find(q => q.id === e.c); if (!c) return; c.o.visible = false; say('pickup', c.x, c.y, c.z); }, crateBack(e) { const c = S.crates.find(q => q.id === e.c); if (c) { c.o.visible = true; fx.spawnRing(c.x, c.base, c.z, 0xffc531); } },
    gain(e) { if (e.id !== net.me || !S.w) return;
      if (e.ammo) { for (const w of S.own) if (S.arms[w]) S.arms[w].spare = WEAPONS[w].clip * SHOP.extraClips; hud.pop(T('ذخيرة كاملة'), 'good'); say('pickup'); }
      if (e.balloon !== undefined) { S.balloons = e.balloon; hud.pop(BALLOON.name, 'good'); } if (e.hp !== undefined) { S.hp = e.hp; hud.pop(T('رجعت صحتك'), 'good'); say('heal'); } },
    arms(e) { if (S.w && !S.back) { S.reloadTo = 0; arms(e); if (!S.arms[S.cur]) take(0); } }, // the server did not accept a shot
    wallet(e) { if (e.id === net.me && S.me) wallet(e); }, cash(e) { if (e.id !== net.me || !S.me) return; S.money = e.money; hud.cash(S.money, canBuy(S.money, S.own), e.add); shop.set({ money: S.money }); }, go() {},
    heal(e) { const p = people.get(e.id); if (p) p.hp = e.hp; if (e.id === net.me) S.hp = e.hp; },
    score(e) { if (e.teams) S.teamScore = e.teams; for (const [id, s, o] of e.players || []) { const p = people.get(id); if (p) { p.score = s; p.outs = o; } } score(); },
  };
  function knock(e) { // what a hit does to my own walker
    if (e.slow) sim.endSlide(S.w); /* frozen feet do not slide */ sim.knock(S.w, e);
    if (e.slow) { const t = net.raceTime(); if (t >= S.slowTill) { say('slowed'); if (st.touch) navigator.vibrate?.(30); } S.slowTill = Math.max(S.slowTill, t + e.slow); }
  }
  function mark(k) { S.markAt = performance.now(); hud.hit(k); say(k === 'head' ? 'head' : 'hit'); }
  function score() { S.list = [...people.values()].sort((a, b) => b.score - a.score || a.outs - b.outs).map((p, i, l) => ({ id: p.id, pos: 1 + l.filter(q => q.score > p.score).length, name: p.name, css: p.css, team: p.team, score: p.score, outs: p.outs, off: !!p.off })); const m = S.list.find(p => p.id === net.me); S.pos = m ? 1 + S.list.filter(p => p.score > m.score).length : 1; S.won = !!m && S.pos === 1 && m.score > 0;
    if (S.teams) hud.teams(S.teamScore[0], S.teamScore[1], S.me?.team, TEAMS[0], TEAMS[1]); else hud.place(S.pos, S.list.length, m?.score || 0); }
  on('war', e => news[e.k]?.(e)); on('left', stop); on('results', stop);
  on('fix', f => { const w = S.w; if (!w || S.back) return; w.x = S.prev.x = f.x; w.y = S.prev.y = f.y; w.z = S.prev.z = f.z; sim.endSlide(w); w.vx = w.vy = w.vz = 0; }); // the server puts a lost player back
  on('room', r => { if (r.state === 'lobby') return stop(); for (const q of r.players) { const p = people.get(q.id); if (p) p.name = q.name; } for (const p of [...people.values()]) if (p.id !== net.me && !r.players.some(q => q.id === p.id)) { drop(p); score(); } });
  const start = race => { if (race && (race.kind === 'war' || net.room?.kind === 'war')) begin(race); else stop(); };
  { const a = net.on('start', start), b = net.on('joined', j => { if (j.race) start(j.race); else stop(); }); a && offs.push(a); b && offs.push(b); } if (net.race?.kind === 'war') begin(net.race);

  // ---- weapons
  function take(w) { S.cur = w; S.reloadTo = 0; S.nextAt = Math.max(S.nextAt, performance.now() + 250); hold(S.me, w); S.me.gun.ammo?.(gun().clip / WEAPONS[w].clip); }
  const spareGun = () => (S.cur ? 0 : S.second > 0 && S.arms[S.second].clip + S.arms[S.second].spare > 0 ? S.second : -1);
  function swap(w) { if (w < 0 || w === S.cur) return; take(w); say('swap'); }
  function reload() { const g = gun(), s = WEAPONS[S.cur]; if (S.reloadTo || g.clip >= s.clip || !g.spare) return; S.reloadFrom = performance.now(); S.reloadTo = S.reloadFrom + s.reload; net.war.reload(S.cur); S.me.gun.reload?.(s.reload); say('reload:' + s.key); }
  function loaded() { const g = gun(), n = Math.min(WEAPONS[S.cur].clip - g.clip, g.spare); g.clip += n; g.spare -= n; S.reloadTo = 0; }
  // Angles that bring a shot from m through the point under the crosshair, with its fall taken into account.
  const aimed = { yaw: 0, pitch: 0 };
  const solve = (spec, m, p = aimAt) => aiming.solve(spec, m, p, aimed);
  // The point this shot goes to: what the crosshair is on, for a thumb also somebody right beside it. A shot that takes time to fly goes to where they will be.
  const ahead = (m, q) => (q.x - m.x) * fwd.x + (q.y - m.y) * fwd.y + (q.z - m.z) * fwd.z > 0.6 * Math.hypot(q.x - m.x, q.y - m.y, q.z - m.z); // never round to somebody at one's side or back
  const alive = [], foes = []; function goal(spec, m) {
    let p = S.enemy, at = aimAt; if (!p && st.touch && !S.friend) { foes.length = 0; for (const q of people.values()) if (q !== S.me && !q.out && q.seen && !q.safe && !mate(q)) foes.push(q); const h = aiming.helped(spec, v3.copy(camera.position).addScaledVector(fwd, S.camBack), fwd, foes); if (h && sim.sees(S.arena, camera.position.x, camera.position.y, camera.position.z, h.x, h.y, h.z) && ahead(m, h) && aiming.open(S.arena, m, h)) { p = h.who; at = h; } }
    if (!p || spec.instant || spec === BALLOON) return at; const to = aiming.meet(spec, m, p === S.enemy ? { x: p.x, y: at.y, z: p.z } : at, p.vx, p.vz); return ahead(m, to) && aiming.open(S.arena, m, to) ? to : at;
  }
  const targets = [];
  function shoot(wid) {
    const spec = shotSpec(wid), m = sim.muzzle(S.w), a = solve(spec, m, goal(spec, m)), seed = (Math.random() * 0x7fffffff) | 0, id = net.war.shoot({ w: wid, x: m.x, y: m.y, z: m.z, yaw: a.yaw, pitch: a.pitch, seed, aim: S.aim });
    launch(wid, m.x, m.y, m.z, a.yaw, a.pitch, seed, net.me, id, S.aim); S.safeTo = 0;
    S.me.fireT = 0.16; if (wid !== BALLOON.id) S.me.gun?.kick(); say(spec.key); if (!calm) S.kick += spec.auto ? 0.0035 : spec.push > 6 ? 0.026 : 0.018; if (st.touch) navigator.vibrate?.(spec.auto ? 6 : spec.push > 6 ? 22 : 14);
  }
  const tip = new THREE.Vector3(); // where the barrel ends right now, for the flash
  function launch(w, x, y, z, yaw, pitch, seed, from, id, aim = false) { const spec = shotSpec(w), p = people.get(from), g = p?.seen && p.item === w && p.ch.root.visible ? p.gun : null; if (g) { g.root.updateWorldMatrix(true, true); g.muzzle.getWorldPosition(tip); } for (const d of sim.aimDirs(w, yaw, pitch, seed, aim)) { const s = { w, x, y, z, vx: d.x * spec.speed, vy: d.y * spec.speed, vz: d.z * spec.speed, age: 0, from }; s.id = id; s.jumps = 0; if (g) s.tip = tip; s.fx = fx.shot(s, spec, id >= 0); shots.push(s); } }
  function flyShots(dt) {
    targets.length = 0; for (const p of people.values()) if (!p.out && p.seen) { const t = p.target; t.x = p.x; t.y = p.y; t.z = p.z; t.flags = p.flags; targets.push(t); }
    for (let i = shots.length - 1; i >= 0; i--) {
      const s = shots[i], spec = shotSpec(s.w); let hit = null;
      if (s.hit) { // already decided: only its bolt of light is still on the way
        const l = s.left -= dt / s.time, h = s.hit; if (l > 0) { fx.move(s.fx, h.x + (s.x0 - h.x) * l, h.y + (s.y0 - h.y) * l, h.z + (s.z0 - h.z) * l, s.vx, s.vy, s.vz); continue; } hit = h;
      } else {
        const n = spec.instant ? 1 : Math.max(1, Math.ceil(dt / (spec.bounce ? 0.01 : 0.034))), step = spec.instant ? 1 : dt / n; s.team = S.teams ? people.get(s.from)?.team : null; if (spec.instant) { s.x0 = s.x; s.y0 = s.y; s.z0 = s.z; }
        for (let k = 0; k < n && !hit; k++) { hit = sim.stepShot(s, step, S.arena, targets); if ((s.bounced || 0) !== s.jumps) { s.jumps = s.bounced; fx.bounce?.(s.bx, s.by, s.bz, s.bnx, s.bny, s.bnz); say('bounce', s.bx, s.by, s.bz, clamp(Math.hypot(s.vx, s.vy, s.vz) / spec.speed, 0.3, 1)); } }
        if (!hit) { fx.move(s.fx, s.x, s.y, s.z, s.vx, s.vy, s.vz); continue; }
        if (s.id >= 0 && (!hit.faded || spec.splash) && (hit.target >= 0 || spec.splash)) { net.war.hit({ shot: s.id, target: hit.target, x: hit.x, y: hit.y, z: hit.z, head: hit.head }); const p = people.get(hit.target); if (p && p.id !== net.me && !mate(p) && !p.safe) mark(hit.head ? 'head' : 'body'); }
        if (spec.instant) { const d = Math.hypot(hit.x - s.x0, hit.y - s.y0, hit.z - s.z0); if (d > 3) { s.hit = hit; s.left = 1; s.time = Math.min(0.09, d / BOLT); s.left -= Math.min(0.9, 2.5 / d); fx.move(s.fx, s.x0 + (hit.x - s.x0) * (1 - s.left), s.y0 + (hit.y - s.y0) * (1 - s.left), s.z0 + (hit.z - s.z0) * (1 - s.left), s.vx, s.vy, s.vz); continue; } }
      }
      if (hit.faded && spec.turn) say('catch', hit.x, hit.y, hit.z); // the blade is home again
      if ((!hit.faded || spec.splash) && (spec.splash || (spec.id > 4 && !spec.auto) || Math.random() < 0.4)) say('hit:' + spec.key, hit.x, hit.y, hit.z, spec.splash ? 1 : 0.5);
      fx.end(s.fx, hit.faded && !spec.splash ? null : hit); shots[i] = shots[shots.length - 1]; shots.pop();
    }
  }

  // ---- camera, crosshair
  const ray = (o, d, max) => sim.rayHit(S.arena, o.x, o.y, o.z, d.x, d.y, d.z, max);
  function body(ox, oy, oz, d, p, grow) { // where a ray enters the upright cylinder around a person, or Infinity
    const r = BODY.radius + grow, x = ox - p.x, z = oz - p.z, a = d.x * d.x + d.z * d.z, b = x * d.x + z * d.z, q = b * b - a * (x * x + z * z - r * r); if (a < 1e-6 || q < 0) return Infinity; const t = (-b - Math.sqrt(q)) / a, y = oy + d.y * t; return t > 0 && y > p.y - grow && y < p.y + tallOf(p.flags) + grow ? t : Infinity;
  }
  function placeCamera(dt, alpha) {
    const w = S.w, u = S.prev, x = u.x + (w.x - u.x) * alpha, y = u.y + (w.y - u.y) * alpha, z = u.z + (w.z - u.z) * alpha; S.eyeY = Math.abs(y - S.eyeY) > 1.5 ? y : damp(S.eyeY, y, w.ground ? 16 : 40, dt); // soft over kerbs and steps
    const aim = S.aim ? 1 : 0; S.zoom = damp(S.zoom, aim, 14, dt); const wide = camera.aspect < 1 ? 84 : FOV, close = WEAPONS[S.cur].zoom || 48, base = wide + (close - wide) * S.zoom, on = w.slide > 0, f = base + (S.wide = damp(S.wide, on && !calm ? SLIDE_FOV * Math.max(0, 1 - w.slide / 0.8) : 0, 12, dt)); if (Math.abs(camera.fov - f) > 0.02) { camera.fov = f; camera.updateProjectionMatrix(); } st.scale = Math.tan(base * Math.PI / 360) / Math.tan(FOV * Math.PI / 360);
    S.kick = damp(S.kick, 0, 9, dt); const cp = Math.cos(S.pitch + S.kick), sp = Math.sin(S.pitch + S.kick); fwd.set(-Math.sin(S.yaw) * cp, sp, -Math.cos(S.yaw) * cp); right.set(Math.cos(S.yaw), 0, -Math.sin(S.yaw)); S.low = damp(S.low, on ? 1 : 0, on ? 13 : 9, dt); S.lean = damp(S.lean, on && !calm ? 0.022 : 0, 9, dt); head.set(x, S.eyeY + BODY.eye + (SLIDE.eye - BODY.eye) * S.low, z); // down into a slide and softly up again, always inside the upright body
    // sideways first, then back; each leg stops before a solid, comes in at once and goes out slowly
    let side = CAM.side + ((WEAPONS[S.cur].zoom ? CAM.scopeSide : CAM.aimSide) - CAM.side) * S.zoom; for (let k = -1; k < 2; k++) { camPos.copy(head); camPos.x -= Math.sin(S.yaw) * 0.2 * k; camPos.z -= Math.cos(S.yaw) * 0.2 * k; const h = ray(camPos, right, side + 0.25); if (h) side = Math.max(0, h.t - 0.25); } S.camSide = side < S.camSide ? side : damp(S.camSide, side, 8, dt);
    shoulder.copy(head).addScaledVector(right, S.camSide); shoulder.y += CAM.up; let back = (S.back ? CAM.outBack : CAM.back + (CAM.aimBack - CAM.back) * S.zoom); v3.copy(fwd).negate(); const want = back;
    for (let k = 0; k < 5; k++) { camPos.copy(shoulder); if (k) { camPos.addScaledVector(right, k & 1 ? 0.2 : -0.2); camPos.y += k > 2 ? 0.16 : -0.16; } const h = ray(camPos, v3, want + 0.25); if (h) back = Math.min(back, Math.max(0.05, h.t - 0.25)); }
    S.camBack = back < S.camBack ? back : damp(S.camBack, back, 7, dt); camera.position.copy(shoulder).addScaledVector(fwd, -S.camBack); const gy = sim.floorY(S.arena, camera.position.x, camera.position.z) + 0.22; if (camera.position.y < gy) camera.position.y = gy;
    look();
    S.me.ch.root.visible = S.camBack + S.camSide * 0.4 > 1.15 && (!S.me.out || S.me.outT < 2.4); S.me.x = x; S.me.y = y; S.me.z = z;
    under(S.camBack);
    function look() { camera.rotation.order = 'YXZ'; S.shake = damp(S.shake, 0, 7, dt); const q = calm ? 0 : S.shake * 0.012; camera.rotation.set(S.pitch + S.kick, S.yaw, Math.sin(S.frame * 1.7) * q + S.lean); camera.updateMatrixWorld(); } // shake and slide only roll the picture, so the aim stays true
  }
  // what is under the crosshair, starting level with the player so nothing behind them counts
  function under(near) {
    const o = v3.copy(camera.position).addScaledVector(fwd, near), h = ray(o, fwd, 110); let t = h ? h.t : 110; S.enemy = null; S.friend = null;
    for (const p of people.values()) if (p !== S.me && !p.out && p.seen) { const d = body(o.x, o.y, o.z, fwd, p, 0.06); if (d < t) { t = d; S.enemy = mate(p) ? null : p; S.friend = mate(p) ? p : null; } }
    aimAt.copy(o).addScaledVector(fwd, Math.max(1.2, t));
  }
  const none = [];
  function checkPath() { // fly one unseen shot along the aim: the crosshair says so when it cannot get there
    if (S.back) return hud.blocked(null); const spec = WEAPONS[S.cur], m = sim.muzzle(S.w), a = solve(spec, m), c = Math.cos(a.pitch), dist = Math.hypot(aimAt.x - m.x, aimAt.y - m.y, aimAt.z - m.z), probe = { w: S.cur, x: m.x, y: m.y, z: m.z, vx: -Math.sin(a.yaw) * c * spec.speed, vy: Math.sin(a.pitch) * spec.speed, vz: -Math.cos(a.yaw) * c * spec.speed, age: 0, from: net.me }; let hit = null, went = 0;
    while (!hit) { // a shot that jumps counts up to its first bounce, one that comes back up to where it turns
      hit = sim.stepShot(probe, spec.bounce ? 0.02 : 0.09, S.arena, none); if (!hit && probe.bounced) hit = { x: probe.bx, y: probe.by, z: probe.bz }; const p = hit || probe, d = Math.hypot(p.x - m.x, p.y - m.y, p.z - m.z); if (spec.turn && d < went) hit = { faded: true }; else went = d; } const e = hit; S.far = !!hit.faded && went < dist - 1;
    if (!hit.faded && went < dist - 0.7) { v3.set(e.x, e.y, e.z).project(camera); const x = v3.x * innerWidth / 2, y = -v3.y * innerHeight / 2; if (v3.z < 1 && Math.hypot(x, y) > 12 && Math.abs(x) < innerWidth / 2 - 20 && Math.abs(y) < innerHeight / 2 - 20) return hud.blocked(innerWidth / 2 + x, innerHeight / 2 + y); } hud.blocked(null);
  }
  function assist(dt) { // thumbs only: slower and slightly pulled close to a target that is in sight
    if (!st.touch || S.back || !st.playing) return; let best = null, bd = 1, by = 0, bp = 0;
    for (const p of people.values()) { if (p === S.me || p.out || p.safe || !p.seen || mate(p)) continue; const x = p.x - camera.position.x, y = p.y + tallOf(p.flags) * 0.6 - camera.position.y, z = p.z - camera.position.z, d = Math.hypot(x, y, z); if (d < 1.5 || d > 45) continue; const ey = wrap(Math.atan2(-x, -z) - S.yaw), ep = Math.asin(y / d) - S.pitch, e = Math.hypot(ey, ep * 0.7) / (0.045 + 1.15 / d); if (e < bd) { bd = e; best = p; by = ey; bp = ep; v3.set(x / d, y / d, z / d); best.dist = d; } }
    if (!best || ray(camera.position, v3, best.dist - 0.7)) return; const k = 1 - bd; st.dyaw *= 1 - 0.45 * k; st.dpitch *= 1 - 0.45 * k; if (!(st.fire || st.looking || st.mx || st.mz)) return; const pull = (st.fire || S.aim ? 1.5 : 0.7) * k * dt; S.yaw += clamp(by, -pull, pull) * 0.8; S.pitch += clamp(bp, -pull, pull) * 0.45;
  }

  // ---- every frame
  const inp = { mx: 0, mz: 0, yaw: 0, pitch: 0, jump: false, slide: false, sprint: false, aim: false }, pack = { x: 0, y: 0, z: 0, h: 0, v: 0, steer: 0, item: 0, flags: 0 };
  function own(dt, live) {
    const w = S.w, now = performance.now(), can = live && !S.back; assist(dt); S.yaw = wrap(S.yaw + st.dyaw); S.pitch = clamp(S.pitch + st.dpitch, -1.25, 1.25); S.jump ||= st.jumpTap; S.fire ||= st.fireTap;
    const sprint = st.sprint && !st.aim && !st.fire && !S.reloadTo && st.mz > 0.3; inp.yaw = S.yaw; inp.pitch = S.pitch; const slow = S.slowTill > 0 && net.raceTime() < S.slowTill, pace = !can ? 0 : slow ? SLOWED : 1; inp.mx = st.mx * pace; inp.mz = st.mz * pace; inp.sprint = can && sprint && !slow; inp.aim = st.aim; if (!can || !st.playing) sim.endSlide(w); // out, the end, the shop, the menu
    S.acc = Math.min(S.acc + dt, 0.25); while (S.acc >= STEP) { S.acc -= STEP; S.prev.x = w.x; S.prev.y = w.y; S.prev.z = w.z; inp.jump = can && (S.jump || st.jump); S.jump = false; inp.slide = can && (st.slide || st.slideTap); if (st.slideTap) w.slideHeld = false; /* let go and pressed again between two steps */ st.slideTap = false; if (!S.back) { const vy = w.vy; sim.stepWalker(w, inp, STEP, S.arena); if (w.ground && !S.lastGround && vy < -5) say('land', w.x, w.y, w.z, 0.6); if (!w.ground && S.lastGround && w.vy > 3) say('jump', w.x, w.y, w.z, 0.5); S.lastGround = w.ground; } }
    if (Math.hypot(w.x - S.prev.x, w.z - S.prev.z) > 2) { S.prev.x = w.x; S.prev.y = w.y; S.prev.z = w.z; } S.aim = st.aim && !S.back && !(w.slide > 0); w.yaw = S.yaw; w.pitch = S.pitch; placeCamera(dt, S.acc / STEP);
    if (can) {
      if (st.slot === 0) swap(0); else if (st.slot === 1 && !S.cur) swap(spareGun()); if (st.swap) swap(spareGun()); if (st.reloadTap) reload(); if (S.reloadTo && now >= S.reloadTo) loaded();
      if (st.balloonTap && S.balloons > 0 && now > S.balloonAt) { S.balloonAt = now + BALLOON.cooldownMs; S.nextAt = Math.max(S.nextAt, now + 300); S.balloons--; shoot(BALLOON.id); }
      const c = gun(), cs = WEAPONS[S.cur]; if ((cs.auto && st.fire) || S.fire) { if (S.reloadTo) S.fire = false; else if (now >= S.nextAt) { if (c.clip > 0) { shoot(S.cur); c.clip--; const gap = 1000 / cs.rate; S.nextAt = cs.auto && now - S.nextAt < gap ? S.nextAt + gap : now + gap; S.fire = false; } else { S.fire = false; if (c.spare) reload(); else if (S.cur) swap(0); else say('empty'); } } else if (S.nextAt - now > 260) S.fire = false; /* a press just before the weapon is ready still counts */ }
      if (!c.clip && !S.reloadTo && now >= S.nextAt) { if (c.spare) reload(); else if (S.cur) swap(0); }
      if (now > S.tryAt) for (const k of S.crates) if (k.o.visible && Math.hypot(k.x - w.x, k.z - w.z) < CRATE_REACH && Math.abs(k.base - w.y) < 2 && !(k.kind === 'health' && S.hp >= RULES.hp) && !(k.kind === 'ammo' && !S.own.some(w => S.arms[w] && S.arms[w].spare < WEAPONS[w].clip * SHOP.extraClips)) && !(k.kind === 'balloon' && S.balloons >= BALLOON.carry)) { net.war.crate(k.id); S.tryAt = now + 400; break; }
      if (w.ground && !(w.slide > 0) && Math.hypot(w.vx, w.vz) > 2 && (S.stepAt -= dt * Math.hypot(w.vx, w.vz)) <= 0) { S.stepAt = 2.3; say('step', w.x, w.y, w.z, 0.35); }
    } else S.fire = false;
    const f = (w.ground ? 0 : WF.AIR) | (w.slide > 0 ? WF.SLIDE : inp.sprint ? WF.SPRINT : 0) | (S.aim ? WF.AIM : 0) | (S.me.fireT > 0 ? WF.FIRE : 0) | (S.reloadTo ? WF.RELOAD : 0) | (S.back ? WF.OUT : 0); w.flags = f; pack.x = w.x; pack.y = w.y; pack.z = w.z; pack.h = S.yaw; pack.v = S.pitch; pack.item = S.cur; pack.flags = f; if (!S.back) net.send(pack);
    const p = S.me; p.vx = w.vx; p.vz = w.vz; p.flags = f; draw(p, S.yaw, S.pitch, dt);
    // HUD
    const n = gun(), W = WEAPONS[S.cur], o = spareGun(), a = S.aim ? STEADY : 1; info.icon = icon(S.cur); info.name = W.name; info.clip = n.clip; info.spare = n.spare; info.otherIcon = o >= 0 ? icon(o) : ''; info.balloons = S.balloons; hud.weapon(info); if (st.touch) hud.slide(input.btn.slide, can && !slow && sim.canSlide(w), w.slide > 0 ? 0 : 1 - w.slideRest / SLIDE.rest); hud.slowed(slow); hud.health(S.hp, p.safe); hud.reload(S.reloadTo ? clamp((now - S.reloadFrom) / (S.reloadTo - S.reloadFrom), 0, 1) : null);
    hud.cross(3 + Math.tan(W.spread * a + S.kick * 0.5) * innerHeight / 2 / Math.tan(camera.fov * Math.PI / 360), !!S.enemy, S.aim, !S.back && !S.over, S.far); if (S.frame % 4 === 0) checkPath(); hud.arcAngles(angle); hud.edge(!S.back && Math.hypot(w.x - S.arena.x, w.z - S.arena.z) > S.arena.r - 2);
    if (S.back) hud.out(S.by, S.byIcon, Math.max(1, Math.ceil((S.back - net.raceTime()) / 1000))); sound.listener(camera.position.x, camera.position.y, camera.position.z, S.yaw);
  }
  const info = { btn: input.btn }, angle = a => wrap(S.yaw - a);
  function draw(p, yaw, pitch, dt) {
    const a = p.anim, r = p.ch.root, fx_ = -Math.sin(yaw), fz = -Math.cos(yaw); a.speed = Math.hypot(p.vx, p.vz); a.forward = p.vx * fx_ + p.vz * fz; a.side = p.vx * -fz + p.vz * fx_; a.pitch = pitch; a.air = !!(p.flags & WF.AIR); { const rl = !!(p.flags & WF.RELOAD); if (rl && !p.reloading && p !== S.me) p.gun?.reload?.(WEAPONS[p.item ?? 0]?.reload || 1500); p.reloading = rl; } a.slide = !!(p.flags & WF.SLIDE) && !p.out; scrape(p, a, dt); p.tall = damp(p.tall, tallOf(p.flags), 14, dt); a.aim = !!(p.flags & WF.AIM); a.reload = !!(p.flags & WF.RELOAD); a.fire = p.fireT > 0; a.out = p.out; a.safe = p.safe; a.hurt = p.hurt > 0 ? p.hurt / 0.35 : 0;
    if (p.fireT > 0) p.fireT -= dt; if (p.hurt > 0) p.hurt -= dt; if (p.out) p.outT += dt; r.position.set(p.x, p.y, p.z); r.rotation.y = yaw; p.ch.update(dt, a); p.gun?.update(dt);
    if (p.slowT > 0) { p.slowT -= dt; if ((p.dripT -= dt) <= 0) { p.dripT = 0.125; fx.slowed?.(p.x, p.y, p.z); } }
  }
  // Sound and dust of a slide, for me and for everybody else
  const quiet = p => { p.scrape?.stop(); p.scrape = null; }, tone = { x: undefined, y: undefined, z: undefined, vol: 0, rate: 1 };
  function floorKind(p) { // what the shoes are on: a key of DUST in fx.js
    const own = S.arena.own, g = own ? S.arena.ground(p.x, p.z) : world.groundAt(p.x, p.z), s = g.surface; if (s === 'water' && p.y < g.y + 0.15) return 'water';
    if (S.arena.id === 'station') return 'snow'; if (p.y > sim.floorY(S.arena, p.x, p.z) + 0.15) return 'stone'; if (own) return GROUND[S.arena.id] || 'sand';
    return p.y > g.y + 0.1 || s === 'road' || s === 'rock' ? 'stone' : s === 'grass' ? 'grass' : s === 'sand' ? 'sand' : 'dirt'; // drawn paving lies on top of the plain ground
  }
  function scrape(p, a, dt) {
    if (!a.slide || a.air || S.over) { if (p.scrape) quiet(p); return; } const first = !p.scrape, k = Math.min(1.1, a.speed / 11); p.scrape ||= sound.loop('slide', { vol: 0 });
    if (p !== S.me) { tone.x = p.x; tone.y = p.y; tone.z = p.z; } else tone.x = tone.y = tone.z = undefined; tone.vol = 0.12 + 0.75 * k * k; tone.rate = 0.82 + 0.26 * k; p.scrape.set(tone);
    if (first) p.dustT = 0; if ((p.dustT -= dt) > 0 || !p.ch.root.visible && p !== S.me) return; p.dustT = 0.06; fx.slide?.(p.x, p.y, p.z, p.vx, p.vz, floorKind(p), first);
  }
  function others(dt) {
    for (const p of people.values()) p.here = false;
    for (const c of net.cars()) { const p = person(c.id); p.here = true; const fresh = !p.seen; p.x = c.x; p.y = c.y; p.z = c.z; if (fresh || Math.hypot(p.x - p.px, p.z - p.pz) > 3) { p.vx = p.vz = 0; p.seen = true; } else if (dt > 0) { p.vx = damp(p.vx, (p.x - p.px) / dt, 14, dt); p.vz = damp(p.vz, (p.z - p.pz) / dt, 14, dt); } p.px = p.x; p.pz = p.z; p.flags = c.flags; p.safe = !!(c.flags & WF.SAFE); if (p.off !== c.offline) { p.off = c.offline; score(); } if (WEAPONS[c.item]) hold(p, c.item); draw(p, c.h, c.v, dt); p.ch.root.visible = !p.out || p.outT < 2.4; }
    for (const p of people.values()) if (!p.here && p !== S.me) { quiet(p); p.seen = false; p.ch.root.visible = false; }
  }
  const tagList = Array.from({ length: 8 }, () => ({ id: 0, name: '', css: '', x: 0, y: 0, hp: 0, foe: false }));
  function tags(dt) { let n = 0; for (const p of people.values()) { if (p === S.me || p.out || !p.seen) { p.tag = 0; continue; } const friend = mate(p); p.tag = p === S.enemy ? 0.35 : p.tag - dt; if (!friend && p.tag <= 0) continue; v3.set(p.x, p.y + p.tall + 0.42, p.z).project(camera); if (v3.z > 1 || Math.abs(v3.x) > 1 || Math.abs(v3.y) > 1 || n >= 8) continue; const t = tagList[n++]; t.id = p.id; t.name = p.name; t.css = p.css; t.x = (v3.x + 1) / 2 * innerWidth; t.y = (1 - v3.y) / 2 * innerHeight; if (!friend) t.y = Math.min(t.y, innerHeight / 2 - 30); t.hp = p.hp; t.foe = !friend; } hud.tags(tagList, n); }
  function watch(dt) { S.spin = (S.spin || 0) + dt * 0.08; const a = S.arena, y = sim.floorY(a, a.x, a.z); camera.position.set(a.x + Math.sin(S.spin) * a.r * 0.8, y + 26, a.z + Math.cos(S.spin) * a.r * 0.8); camera.lookAt(a.x, y + 1, a.z); camera.updateMatrixWorld(); hud.blocked(null); hud.cross(0, false, false, false); }

  return {
    ready, camera, people, input, aim: aimAt, get state() { return S; }, get hidesWorld() { return !!S?.arena.own; }, get place() { return place; },
    update(dt) {
      if (!S) { input.endFrame(); return; } if (net.pause) { const hold = !S.over && (uiState === 'menu' || uiState === 'shop' || (uiState === 'play' && net.raceTime() > 0)); net.pause(hold); sound.still(hold); if (hold && !(uiState === 'shop' && net.raceTime() <= 0)) { input.endFrame(); return; } } dt = Math.min(dt, 0.1); /* alone, the menu stops the match */ S.frame++; const t = net.raceTime(), end = S.race.endAt || 0, live = t >= 0 && (!end || t < end);
      if (S.arena.own) place.update(dt); if (S.me) S.me.safe = t < S.safeTo;
      others(dt); if (S.me) own(dt, live); else watch(dt); flyShots(dt); fx.update(dt, camera); if (ko) { ko.update(dt); if (ko.live) { alive.length = 0; for (const p of people.values()) if (p !== S.me && !p.out && p.seen) alive.push(p); ko.clearView(camera.position, alive, dt); } } tags(dt);
      const c = t < 0 ? Math.ceil(-t / 1000) : t < 800 ? T('يلا') : null; if (S.shop) { if (t >= 0 && S.before) closeShop(); else if (t < 0 && !net.solo) shop.clock(Math.ceil(-t / 1000)); } S.before = t < 0; hud.count(S.shop ? null : c); if (c !== S.beep) { S.beep = c; if (typeof c === 'number' && c <= 3) say('beep'); if (c === T('يلا')) say('go'); } hud.time(end ? end - Math.max(0, t) : 0);
      if (end && t >= end && !S.over) { S.over = true; const [a, b] = S.teamScore, me = S.me?.team ?? 0, d = me ? b - a : a - b, win = S.teams ? d > 0 : S.won; hud.end({ win, title: T('خلص الوقت'), text: S.teams ? (d > 0 ? T`فاز فريقك، ${TEAMS[me].name}` : d < 0 ? T`فاز الفريق ${TEAMS[1 - me].name}` : T('تعادل')) : win ? T('إنت الأول') : S.pos === 1 ? T('تعادل') : T`مركزك ${S.pos} من ${S.list.length}` }); say(win ? 'win' : 'lose'); if (S.me) S.me.anim.cheer = win; }
      hud.scores(st.scores, S.list, S.teams ? TEAMS.map((q, i) => ({ id: q.id, name: q.name, color: q.color, score: S.teamScore[i] })) : null, net.me); hud.update(dt); input.endFrame();
    },
    // The map of the last match, for somebody else to keep (the podium of the cup); null when it stands on the island. This client can be thrown away afterwards.
    takePlace() { stop(); if (!place || place.id !== played?.id) return null; const p = place; place = null; return { kind: 'war', id: p.id, root: p.root, sun: p.sun, enter: s => p.enter(s), leave: s => p.leave(s), update: dt => p.update(dt), dispose: () => p.dispose() }; },
    dispose() { gone = true; stop(); place?.dispose(); place = null; offs.forEach(f => f()); removeEventListener('pointerdown', unlock); removeEventListener('keydown', unlock); input.dispose(); hud.dispose(); shop.dispose(); ko?.dispose(); ko = null; sound?.dispose(); fx?.clear(); fx?.dispose?.(); group.removeFromParent(); },
  };
}
