// Paint mode alone with the computer. It looks like net (src/net/net.js) to the paint client and runs the room's own rules in the page.
// const solo = createPaintSolo({ name, char, weapon, map, minutes, size, skill, team }); solo.on(...); solo.start();
// The cup says who plays: color, and cast = the computer players [{ id 1.., name, color, pchar, team, weapon? }]
import { T } from '../lang/index.js';
import { RULES } from '../../shared/paint/config.js';
import { PLACES, drawPlace } from '../../shared/places/index.js';
import { norm } from '../../shared/protocol.js';
import { PaintMatch, okWeapon } from '../../netlify/server/paint.js';
import { learnPaint } from '../net/net.js';
const ME = 0; let played = null; // the map before this one, also of the match before

export function createPaintSolo({ name = T('إنت'), char = 0, weapon = 0, map = PLACES.paint[0].id, minutes = RULES.defaultMinutes, size = RULES.defaultSize, skill = 0.5, team = 0, look = [], color = 0, cast = null, clock = () => performance.now(), manual = false } = {}) {
  const pick = map; map = played = drawPlace('paint', pick, played); // stands already while the first match is made ready
  const subs = {}, fire = (k, v) => (subs[k] || []).slice().forEach(f => f(v)); let time = 0, last = clock(), held = false, match = null, no = 0, loop = 0, shotNo = 0, waiting = [], done = 0;
  size = RULES.sizes.includes(size) ? size : RULES.defaultSize; if (!RULES.minutes.includes(minutes)) minutes = RULES.defaultMinutes; const seen = new Map(); // id -> the last two places of everybody else
  // A hidden or stuck page stops the match instead of skipping ahead.
  const now = () => { const t = clock(), d = t - last; last = t; if (!held) time += d > 400 ? 50 : Math.max(0, d); return time; };
  const player = { id: ME, name, color, on: true, racing: false, team: team ? 1 : 0, char, weapon: okWeapon(weapon) ? weapon : 0, look };
  const net = {
    solo: true, me: ME, isHost: true, status: 'on', ping: 0, race: null, last: null, lastKind: 'paint', lastWar: null, canStart: true,
    room: { code: '', state: 'lobby', host: ME, laps: 3, max: 6, players: [player], kind: 'paint', map, pminutes: minutes, size, skill, drawn: pick === 'random' },
    on(k, f) { (subs[k] ||= []).push(f); return () => { subs[k] = subs[k].filter(g => g !== f); }; },
    now, raceTime: () => (net.race ? now() - net.race.at : 0),
    start() {
      stop(); seen.clear(); waiting = []; done = 0; if (no) net.room.map = map = played = drawPlace('paint', pick, played); const mine = match = new PaintMatch({ map, minutes, size, skill, send: (e, only) => { if (match === mine) heard(e, only); }, ink: d => { if (match === mine) later('ink', d); } }); match.addAll(cast ? [player, ...cast.map(c => ({ ...c, bot: true }))] : [player]);
      player.racing = true; net.room.state = 'racing'; net.race = { kind: 'paint', no: ++no, at: now() + RULES.countdownMs, late: false, racing: true, map, ...match.info(), me: null }; net.race.spawn = net.race.states.find(s => s.id === ME).spawn; step();
      if (!manual) loop = setInterval(tick, 1000 / 30); fire('room', net.room); fire('start', net.race);
    },
    leave() { stop(); match = null; net.race = net.last = null; net.room.state = 'lobby'; fire('left'); }, backToLobby() { net.leave(); }, end() { if (match && net.raceTime() > 0) match.whistle(); }, close() { stop(); }, resume: () => false, get match() { return match; }, // for the staged pictures and tests
    set(o) { if (Number.isInteger(o.char)) player.char = o.char; if (okWeapon(o.weapon)) player.weapon = o.weapon; if (!match && (o.team === 0 || o.team === 1)) player.team = o.team; }, config() {}, emit() {},
    send(c) { if (!match || !net.race || match.over) return; const t = net.raceTime(); if (t < 0) return; match.now = t; const f = match.move(ME, { ...c, t }); if (f) fire('fix', { t: 'fix', ...f }); },
    paint: {
      shoot: o => shot('shoot', o), bomb: o => shot('bomb', o), hit(o) { ask({ k: 'hit', ...o }); }, special(o = {}) { ask({ k: 'special', ...o }); }, leap(to) { ask({ k: 'leap', to }); }, weapon(w) { if (okWeapon(w)) player.weapon = w; ask({ k: 'weapon', w }); },
    },
    // The others between their last two steps, like the smoothed friends of an online room
    cars() {
      const out = [], t = net.raceTime(); if (!match || !net.race) return out;
      for (const m of seen.values()) { const a = m.was, b = m.now, T = b.t - a.t, near = Math.hypot(b.x - a.x, b.z - a.z) < 1.5 + T * 0.06, u = T > 0 && near ? Math.max(0, Math.min(1, (t - b.t) / T)) : 1, y = v => a[v] + (b[v] - a[v]) * u;
        out.push({ id: b.id, x: y('x'), y: y('y'), z: y('z'), h: a.h + norm(b.h - a.h) * u, v: y('v'), steer: b.steer, item: b.item, flags: b.flags, finished: false, offline: false, pos: b.pos, prog: b.prog, hp: b.prog, player: net.race.states.find(s => s.id === b.id) }); }
      return out;
    },
    standings: () => net.last?.cars || [], tick, pause(on) { now(); held = !!on; }, // menu open: everything waits
  };
  function shot(k, o) { shotNo++; ask({ ...o, k, n: shotNo }); return ME * 1e7 + shotNo; }
  function stop() { clearInterval(loop); loop = 0; }
  function ask(m) { if (!match || !net.race) return; match.now = net.raceTime(); match.ask(ME, m); }
  // Events reach the page after the call that caused them, as they do online
  function heard(e, only) { if (only !== undefined && only !== ME) return; if (net.race) learnPaint(net.race, e, ME); later('paint', e); }
  function later(k, v) { waiting.push([k, v]); if (waiting.length === 1) queueMicrotask(flush); }
  function flush() { const l = waiting; waiting = []; for (const [k, v] of l) fire(k, v); }
  function step() { const cars = match.cars(), t = match.now; net.last = { race: no, t, cars }; for (const c of cars) if (c.id !== ME) { const m = seen.get(c.id), q = { ...c, t }; seen.set(c.id, { was: m ? m.now : q, now: q }); } for (const id of seen.keys()) if (!cars.some(c => c.id === id)) seen.delete(id); }
  function tick() {
    if (!match || !net.race || held) return; const t = net.raceTime(); if (!match.over) { match.tick(t); step(); } if (match.over && !done) done = t + RULES.endShowMs; if (!done || t < done) return;
    stop(); const list = match.results(); net.lastWar = { kind: 'paint', share: match.share(), win: match.win }; player.racing = false; flush(); match = null; net.race = null; net.room.state = 'results'; fire('results', list); fire('room', net.room);
  }
  return net;
}
