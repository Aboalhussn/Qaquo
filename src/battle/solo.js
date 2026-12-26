// War mode alone against bots. It looks like net (src/net/net.js) to the war client and runs the room's own rules in the browser.
// const solo = createSolo({ name, char, mode, arena, minutes, bots, skill, team }); solo.on(...); solo.start();
// The cup says who plays: color, and cast = the computer players [{ id 1.., name, color, char, team }]
import { T, words } from '../lang/index.js';
import { RULES, CHARACTERS, BODY, WEAPONS, BALLOON, TEAMS, WF, SLOWED, shotSpec } from '../../shared/battle/config.js';
import { newWalker, stepWalker, knock, muzzle, aimDirs, stepShot } from '../../shared/battle/sim.js';
import { createBot, botBuys } from '../../shared/battle/bots.js';
import { drawPlace } from '../../shared/places/index.js';
import { norm } from '../../shared/protocol.js';
import { Battle } from '../../netlify/server/battle.js';
const NAMES = words(() => [T('حمودي'), T('زهراء'), T('كرار'), T('نور'), T('سجاد'), T('مريم'), T('علاوي'), T('رسل')]), ME = 0; let played = null; // the arena before this one, also of the match before

export function createSolo({ name = T('إنت'), char = 0, mode = 'ffa', arena = 'city', minutes = RULES.defaultMinutes, bots = 5, skill = 0.5, team = 0, look = [], color = 0, cast = null, clock = () => performance.now(), manual = false } = {}) {
  const subs = {}, fire = (k, v) => (subs[k] || []).slice().forEach(f => f(v)); let time = 0, last = clock(), held = false, battle = null, no = 0, loop = 0, shotNo = 0, waiting = [], done = 0;
  const pick = arena; arena = played = drawPlace('war', pick, played); // stands already while the first match is made ready
  const minds = new Map(), flying = []; bots = Math.max(1, Math.min(5, Math.round(bots) || 1)); if (mode !== 'teams') mode = 'ffa';
  // A hidden or stuck page stops the match instead of skipping ahead.
  const now = () => { const t = clock(), d = t - last; last = t; if (!held) time += d > 400 ? 50 : Math.max(0, d); return time; };
  const players = [{ id: ME, name, color, on: true, racing: false, team: team ? 1 : 0, char, look }]; const chars = CHARACTERS.map(c => c.id).filter(c => c !== char), names = [...NAMES].sort(() => Math.random() - 0.5);
  if (cast) for (const c of cast) players.push({ id: c.id, name: c.name, color: c.color, on: true, racing: false, team: c.team ? 1 : 0, char: c.char, bot: true });
  else for (let k = 1; k <= bots; k++) { const n = t => players.filter(p => p.team === t).length; players.push({ id: k, name: names[k - 1], color: k, on: true, racing: false, team: n(0) <= n(1) ? 0 : 1, char: chars[(k - 1) % chars.length], bot: true }); }
  const net = {
    solo: true, me: ME, isHost: true, status: 'on', ping: 0, race: null, last: null, lastKind: 'war', lastWar: null, canStart: true,
    room: { code: '', state: 'lobby', host: ME, laps: 3, max: 6, players, kind: 'war', mode, arena, minutes, drawn: pick === 'random' },
    on(k, f) { (subs[k] ||= []).push(f); return () => { subs[k] = subs[k].filter(g => g !== f); }; },
    now, raceTime: () => (net.race ? now() - net.race.at : 0),
    start() {
      stop(); minds.clear(); flying.length = 0; waiting = []; done = 0; if (no) net.room.arena = arena = played = drawPlace('war', pick, played); const mine = battle = new Battle({ mode, arena, minutes, send: (e, only) => { if (battle === mine) heard(e, only); } }); battle.addAll(players);
      for (const p of players) { p.racing = true; if (p.bot) minds.set(p.id, mind(p, battle.players.get(p.id).spawn)); }
      net.room.state = 'racing'; const at = now() + RULES.countdownMs; net.race = { kind: 'war', no: ++no, at, late: false, racing: true, ...battle.info(), spawn: battle.players.get(ME).spawn, me: null };
      if (!manual) loop = setInterval(tick, 1000 / 30); fire('room', net.room); fire('start', net.race);
    },
    leave() { stop(); battle = null; net.race = net.last = null; net.room.state = 'lobby'; fire('left'); }, backToLobby() { net.leave(); }, end() { done ||= -1; }, close() { stop(); }, resume: () => false,
    set(o) { if (Number.isInteger(o.char)) players[0].char = o.char; }, config() {}, emit() {},
    send(c) { if (!battle || !net.race || battle.over) return; const t = net.raceTime(); battle.now = t; if (t < 0) return; const f = battle.move(ME, { ...c, t }); if (f) fire('fix', { t: 'fix', ...f }); },
    war: {
      shoot(o) { shotNo++; ask(ME, { k: 'shoot', ...o, n: shotNo }); return ME * 1e7 + shotNo; }, hit(o) { ask(ME, { k: 'hit', ...o }); }, crate(c) { ask(ME, { k: 'crate', c }); }, reload(w) { ask(ME, { k: 'reload', w }); }, buy(w) { ask(ME, { k: 'buy', w }); }, undo() { ask(ME, { k: 'undo' }); }, ready() {}, // alone nobody waits: the clock stands still while the shop is open
    },
    // The bots between their last two steps, like the smoothed friends of an online room
    cars() {
      const out = [], t = net.raceTime(); if (!battle) return out;
      for (const m of minds.values()) {
        const p = battle.players.get(m.id), a = m.was, w = m.w, u = m.dt ? Math.max(0, Math.min(1, (t - m.at) / m.dt)) : 1;
        out.push({ id: m.id, x: a.x + (w.x - a.x) * u, y: a.y + (w.y - a.y) * u, z: a.z + (w.z - a.z) * u, h: a.yaw + norm(w.yaw - a.yaw) * u, v: a.pitch + (w.pitch - a.pitch) * u, steer: 0, item: p.item, flags: battle.flags(p), finished: false, offline: false, pos: p.pos || 1, prog: p.hp, hp: p.hp, player: m.player });
      }
      return out;
    },
    standings: () => net.last?.cars || [],
    tick, pause(on) { held = !!on; }, // menu open: everything waits
  };
  function stop() { clearInterval(loop); loop = 0; }
  function ask(id, m) { if (!battle || !net.race) return; battle.now = net.raceTime(); battle.ask(id, m); }
  // Events reach the page after the call that caused them, as they do online
  function heard(e, only) { if (only !== undefined && only !== ME) return; learn(e); waiting.push(e); if (waiting.length === 1) queueMicrotask(flush); }
  function flush() { const l = waiting; waiting = []; for (const e of l) fire('war', e); }
  function learn(e) {
    const R = net.race, s = R?.states.find(q => q.id === e.id), m = minds.get(e.id);
    if (m && e.k === 'hurt') knock(m.w, e); if (m && e.k === 'spawn') Object.assign(m, mind(m.player, e)); if (!R) return;
    if (e.k === 'spawn') { if (s) { s.hp = RULES.hp; s.back = 0; s.spawn = { x: e.x, y: e.y, z: e.z, yaw: e.yaw }; } } else if (e.k === 'score') { R.teams = e.teams || null; for (const [id, score, outs] of e.players) Object.assign(R.states.find(q => q.id === id) || {}, { score, outs }); }
    else if (e.k === 'out') { if (s) s.back = e.back; } else if (e.k === 'crate') R.crates = R.crates.filter(c => c !== e.c); else if (e.k === 'crateBack') R.crates.push(e.c); else if (s && e.hp !== undefined) s.hp = e.hp;
  }
  function mind(player, s) { const w = newWalker(s); return { id: player.id, player, w, was: { ...w }, at: 0, dt: 0, gun: 0, next: 0, plan: minds.get(player.id)?.plan || { rnd: Math.random }, brain: minds.get(player.id)?.brain || createBot(player.id, battle.arena, skill, (Math.random() * 1e9) | 0) }; }
  function shoot(m, w, t) {
    const at = muzzle(m.w), seed = (Math.random() * 2 ** 31) | 0, n = ++shotNo, id = m.id * 1e7 + n, spec = shotSpec(w); ask(m.id, { k: 'shoot', w, ...at, yaw: m.w.yaw, pitch: m.w.pitch, seed, n }); if (!battle?.shots.has(id)) return; const gap = 1000 / (spec.rate || 1); m.next = (t >= m.next && t - m.next < 60 ? m.next : t) + gap; // a fast gun keeps its pace between two ticks
    for (const d of aimDirs(w, m.w.yaw, m.w.pitch, seed)) flying.push({ id, w, ...at, vx: d.x * spec.speed, vy: d.y * spec.speed, vz: d.z * spec.speed, age: 0, from: m.id, team: battle.players.get(m.id).team });
  }
  let lastTick = 0;
  function tick() {
    if (!battle || !net.race || held) return; const b = battle, t = net.raceTime(); let dt = Math.min(0.1, (t - lastTick) / 1000); lastTick = t; if (dt <= 0) dt = 0.001; b.now = t;
    const bodies = [...b.players.values()].map(p => ({ id: p.id, x: p.x, y: p.y, z: p.z, yaw: p.yaw, team: p.team, hp: p.hp, flags: b.flags(p), vx: minds.get(p.id)?.w.vx || 0, vy: minds.get(p.id)?.w.vy || 0, vz: minds.get(p.id)?.w.vz || 0 }));
    if (!b.over) for (const m of minds.values()) { const p = b.players.get(m.id); if (p && t > -3000 && t >= (m.plan.at || -3000)) { m.plan.at = t + 1500; const w = botBuys(p.money, p.own, m.plan); if (w >= 0) ask(m.id, { k: 'buy', w }); } }
    if (t > 0 && !b.over) for (const m of minds.values()) {
      const p = b.players.get(m.id); if (p.out) { m.w.flags = WF.OUT; m.brain.think(Object.assign(m.w, { hp: 0 }), bodies, dt, t); continue; } m.w.flags &= ~WF.OUT; const have = p.arms[m.gun] ? m.gun : 0, self = Object.assign(m.w, { id: p.id, team: p.team, hp: p.hp, item: have, balloons: p.balloons, arms: p.arms, crates: net.race.crates});
      const o = m.brain.think(self, bodies.filter(q => q.id !== m.id), dt, t) || {}; m.was = { x: m.w.x, y: m.w.y, z: m.w.z, yaw: m.w.yaw, pitch: m.w.pitch }; m.at = t; m.dt = dt * 1000;
      if (Number.isInteger(o.wantWeapon) && p.arms[o.wantWeapon]) m.gun = o.wantWeapon; if (o.input && t < p.slowTill) { o.input.mx *= SLOWED; o.input.mz *= SLOWED; o.input.sprint = o.input.slide = false; } stepWalker(m.w, o.input || {}, dt, b.arena);
      const w = p.arms[m.gun] ? m.gun : 0, f = b.move(m.id, { x: m.w.x, y: m.w.y, z: m.w.z, h: m.w.yaw, v: m.w.pitch, item: w, flags: m.w.flags | (o.fire ? WF.FIRE : 0) | (p.arms[w].reload ? WF.RELOAD : 0), t }); if (f) Object.assign(m.w, { x: f.x, y: f.y, z: f.z, vx: 0, vy: 0, vz: 0, slide: 0 });
      if (o.reload) ask(m.id, { k: 'reload', w }); const g = p.arms[w]; if (o.fire && t >= m.next && g.clip > 0 && !g.reload) shoot(m, w, t); if (o.balloon && p.balloons && t >= p.balloonAt) shoot(m, BALLOON.id, t);
      for (const c of net.race.crates.slice()) { const k = b.crateOf.get(c); if (Math.hypot(k.x - m.w.x, k.z - m.w.z) < 1.4) ask(m.id, { k: 'crate', c }); }
    }
    for (let i = flying.length - 1; i >= 0; i--) { const s = flying[i], e = stepShot(s, shotSpec(s.w).instant ? 1 : dt, b.arena, bodies); if (!e) continue; flying.splice(i, 1); if (e.target >= 0 || shotSpec(s.w).splash) ask(s.from, { k: 'hit', shot: s.id, target: e.target, x: e.x, y: e.y, z: e.z, head: e.head }); }
    b.tick(t); net.last = { race: no, t, cars: b.cars() };
    if (done === -1) { done = t; b.over = true; } if (b.over && !done) done = t + RULES.resultsDelayMs; if (!done || t < done) return;
    stop(); const list = b.results(); net.lastWar = { mode, teams: b.teams ? [...b.total] : null }; for (const p of players) p.racing = false; flush(); battle = null; net.race = null; net.room.state = 'results'; fire('results', list); fire('room', net.room);
  }
  return net;
}
