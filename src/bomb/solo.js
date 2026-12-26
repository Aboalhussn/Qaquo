// The bomb mode alone with the computer. It looks like net (src/net/net.js) to the bomb client and runs the room's own rules in the page.
// cast: [{ id, name, color, char }]: who the computer plays, instead of anybody (the cup)
// const solo = createBombSolo({ name, char, yard, bots, level, onLevel }); solo.on(...); solo.start(); every round played to its end makes the next one a level harder (onLevel(n) tells)
import { T } from '../lang/index.js';
import { RULES, LEVELS } from '../../shared/bomb/config.js';
import { PLACES, drawPlace } from '../../shared/places/index.js';
import { norm } from '../../shared/protocol.js';
import { BombMatch } from '../../netlify/server/bomb.js';
import { learnBomb } from '../../shared/bomb/learn.js';
const ME = 0; let played = null; // the map before this one, also of the match before

export function createBombSolo({ name = T('إنت'), char = 0, look = null, yard = PLACES.bomb[0].id, bots = RULES.defaultBots, level = 1, color = 0, cast = null, onLevel = () => {}, clock = () => performance.now(), manual = false } = {}) {
  const pick = yard; yard = played = drawPlace('bomb', pick, played); // stands already while the first match is made ready
  const subs = {}, fire = (k, v) => (subs[k] || []).slice().forEach(f => f(v)); let time = 0, last = clock(), held = false, match = null, no = 0, loop = 0, waiting = [], done = 0;
  bots = RULES.bots.includes(bots) ? bots : RULES.defaultBots; const seen = new Map(); // id -> the last two places of everybody else
  // A hidden or stuck page (a phone call) stops the match instead of skipping ahead.
  const now = () => { const t = clock(), d = t - last; last = t; if (!held && !globalThis.document?.hidden) time += d > 400 ? 50 : Math.max(0, d); return time; };
  const player = { id: ME, name, color, on: true, racing: false, team: 0, char, look };
  const net = {
    solo: true, me: ME, isHost: true, status: 'on', ping: 0, race: null, last: null, lastKind: 'bomb', lastWar: null, canStart: true,
    room: { code: '', state: 'lobby', host: ME, laps: 3, max: 6, players: [player], kind: 'bomb', yard, level, drawn: pick === 'random' },
    on(k, f) { (subs[k] ||= []).push(f); return () => { subs[k] = subs[k].filter(g => g !== f); }; },
    now, raceTime: () => (net.race ? now() - net.race.at : 0),
    start() {
      stop(); seen.clear(); waiting = []; done = 0; if (no) net.room.yard = yard = played = drawPlace('bomb', pick, played); net.room.level = level; const mine = match = new BombMatch({ yard, level, fill: bots + 1, send: (e, only) => { if (match === mine) heard(e, only); } }); for (const c of cast || []) match.addBot(c); match.addAll([player]);
      player.racing = true; net.room.state = 'racing'; net.race = { kind: 'bomb', no: ++no, at: now() + RULES.countdownMs, late: false, racing: true, ...match.info(), me: null }; net.race.spawn = net.race.states.find(s => s.id === ME).spawn; look2();
      if (!manual) loop = setInterval(tick, 1000 / 30); fire('room', net.room); fire('start', net.race);
    },
    leave() { stop(); match = null; net.race = net.last = null; net.room.state = 'lobby'; fire('left'); }, backToLobby() { net.leave(); }, end() { if (match && net.raceTime() > 0) match.whistle(); }, close() { stop(); }, resume: () => false, get match() { return match; }, // for the staged pictures and tests
    set(o) { if (Number.isInteger(o.char)) player.char = o.char; }, config() {}, emit() {},
    send(c) { if (!match || !net.race || match.over) return; const t = net.raceTime(); if (t < 0) return; match.now = t; const f = match.move(ME, { ...c, t }); if (f) fire('fix', { t: 'fix', ...f }); },
    bomb: { pass(to) { ask({ k: 'pass', to, at: net.raceTime() }); }, throw(yaw, pitch) { ask({ k: 'throw', yaw, pitch }); }, use() { ask({ k: 'use' }); } },
    // The others between their last two steps, like the smoothed friends of an online room
    cars() {
      const out = [], t = net.raceTime(); if (!match || !net.race) return out;
      for (const m of seen.values()) { const a = m.was, b = m.now, T = b.t - a.t, near = Math.hypot(b.x - a.x, b.z - a.z) < 1.5 + T * 0.06, u = T > 0 && near ? Math.max(0, Math.min(1, (t - b.t) / T)) : 1, y = v => a[v] + (b[v] - a[v]) * u;
        out.push({ id: b.id, x: y('x'), y: y('y'), z: y('z'), h: a.h + norm(b.h - a.h) * u, v: y('v'), steer: b.steer, item: b.item, flags: b.flags, finished: false, offline: false, pos: b.pos, prog: b.prog, hp: b.prog, player: net.race.states.find(s => s.id === b.id) }); }
      return out;
    },
    standings: () => net.last?.cars || [], tick, pause(on) { now(); held = !!on; }, // menu open: everything waits
  };
  function stop() { clearInterval(loop); loop = 0; }
  function ask(m) { if (!match || !net.race) return; match.now = net.raceTime(); match.ask(ME, m); }
  // Events reach the page after the call that caused them, as they do online
  function heard(e, only) { if (only !== undefined && only !== ME) return; if (net.race) learnBomb(net.race, e); later('bomb', e); }
  function later(k, v) { waiting.push([k, v]); if (waiting.length === 1) queueMicrotask(flush); }
  function flush() { const l = waiting; waiting = []; for (const [k, v] of l) fire(k, v); }
  function look2() { const cars = match.cars(), t = match.now; net.last = { race: no, t, cars }; for (const c of cars) if (c.id !== ME) { const m = seen.get(c.id), q = { ...c, t }; seen.set(c.id, { was: m ? m.now : q, now: q }); } for (const id of seen.keys()) if (!cars.some(c => c.id === id)) seen.delete(id); }
  function tick() {
    if (!match || !net.race || held) return; const t = net.raceTime(); match.tick(t); look2(); if (match.over && !done) done = t + RULES.endShowMs; if (!done || t < done) return;
    stop(); const list = match.results(); net.lastWar = { kind: 'bomb', level }; if (match.lost?.length && level < LEVELS.length) onLevel(++level); net.room.level = level; player.racing = false; flush(); match = null; net.race = null; net.room.state = 'results'; fire('results', list); fire('room', net.room);
  }
  return net;
}
