// Joins the race to the rooms (src/net/net.js). Used by createRaceMode when it is given a net.
import { applyRemote, applyEvent, packKart, takeOutgoing } from './sim/online.js';
import { STEP } from './sim/config.js';

// The lobby gives every player their own colour, and each colour is one vehicle.
// Same order as COLORS in shared/config.js: red, yellow, sky, lime, orange, purple.
export const KART_BY_COLOR = ['sagr', 'zarafa', 'fil', 'tuktuk', 'jamal', 'antar'];

export function createOnline(net, mode) {
  const off = [], on = (k, f) => off.push(net.on(k, f)); let inbox = [], active = false, no = -1; // no = the race we are in
  const mine = () => mode.sim.state.karts.find(k => k.id === net.me);

  function begin(race) {
    if (!race || (race.kind ?? 'race') !== 'race' || race.slot === undefined) return end(); // a war, or watching: the lobby stays up
    if (active && race.no === no && race.late) return back(race);
    if (!mode.has(race.track)) { const no = race.no; end(); mode.load(race.track).then(ok => { if (ok) { net.ready(race.track); if (net.race?.no === no && net.race.kind === 'race') begin(net.race); } else again(no); }).catch(e => { console.warn("track", e); again(no); }); return; }
    net.ready(race.track);
    const who = id => net.room.players.find(p => p.id === id);
    const players = Object.entries(race.grid).map(([id, slot]) => ({ id: +id, slot, name: who(+id)?.name ?? '', look: who(+id)?.look, kart: KART_BY_COLOR[who(+id)?.color], remote: +id !== net.me }));
    for (const p of players) p.kart ??= KART_BY_COLOR.find(k => !players.some(q => q.kart === k)); // never two of the same
    inbox = []; active = true; no = race.no; tries = 0;
    mode.start({ track: race.track, laps: race.laps, seed: (race.no * 7919 + net.me * 104729 + 1) >>> 0, localId: net.me, online: true, players });
    const st = mode.sim.state, k = mine(); st.clock = Math.min(-STEP, net.raceTime() / 1000);
    if (race.me) { place(k, race.me); k.progress = race.me.prog; k.lap = race.me.laps.length; k.bestLap = k.lap ? Math.min(...race.me.laps) / 1000 : null; }
    marks(race);
    mode.resnap();
  }
  // Something else came between (the line dropped, another choice): as long as that race still runs without us, try once more.
  let tries = 0; const again = no => { if (++tries > 6) return; setTimeout(() => { if (!active && net.race?.no === no && (net.race.kind ?? 'race') === 'race' && net.race.slot !== undefined) begin(net.race); }, 400); };
  // The line came back during the same race: keep driving, and take what we missed. Too far from where the room saw us: it sends 'fix'.
  function back(race) { const k = mine(); if (race.me) { k.lap = race.me.laps.length; k.bestLap = k.lap ? Math.min(...race.me.laps) / 1000 : null; } marks(race); }
  function marks(race) {
    race.fin.forEach((f, i) => { const k = mode.sim.state.karts.find(q => q.id === f.id); if (k) { k.finished = true; k.finishTime = f.ms / 1000; k.place = i + 1; } });
    if (!race.racing) mine().finished = true;
  }
  function place(k, p) {
    Object.assign(k.position, { x: p.x, y: p.y, z: p.z }); k.heading = k.travel = p.h; k.speed = 0; k.push.x = k.push.z = 0; k.vy = 0; k.grounded = true; k.drift.on = false; k.hint = -1;
    const g = mode.env.ground(p.x, p.z, -1); k.position.y = g.y; k.hint = g.i; k.progress = net.standings().find(c => c.id === net.me)?.prog ?? k.progress + mode.env.track.wrap(g.s - k.lastS); k.s = k.lastS = g.s; k.d = g.d;
  }
  on('start', begin); on('joined', ({ race }) => begin(race));
  on('event', e => active && inbox.push(e));
  on('fix', f => { if (active) { place(mine(), f); mode.resnap(); } });
  on('lap', m => {
    if (!active) return; const st = mode.sim.state, k = st.karts.find(q => q.id === m.id); if (!k) return; const time = m.ms / 1000;
    k.lap = m.lap; if (k.bestLap === null || time < k.bestLap) k.bestLap = time;
    mode.push({ type: 'lap', kart: k.id, lap: m.lap, time }); if (m.lap === st.laps - 1) mode.push({ type: 'finalLap', kart: k.id });
  });
  on('finish', m => { if (!active) return; const k = mode.sim.state.karts.find(q => q.id === m.id); if (!k) return; k.finished = true; k.finishTime = m.ms / 1000; k.place = m.pos; mode.push({ type: 'finish', kart: k.id, place: m.pos, time: k.finishTime }); });
  function end() { if (active) { active = false; mode.stop(); mode.hud.show('none'); } }
  // In the lobby the chosen track is fetched already, so the race starts without a wait.
  let soon = 0; on('room', r => { clearTimeout(soon); if (r.kind === 'race' && r.state !== 'racing' && r.track !== 'random') soon = setTimeout(() => { if (net.room?.kind !== 'race' || net.room.state === 'racing' || net.room.track !== r.track) return; if (mode.has(r.track)) return net.ready(r.track); mode.load(r.track, true).then(ok => ok && net.ready(r.track)).catch(() => {}); }, 900); });
  on('results', end); on('left', end); on('room', r => { if (r.state !== 'racing') end(); });
  begin(net.race);                                                   // it started while the page was still loading

  const send = list => { for (const m of list) if (net.status === 'on') net.emit(m); else if (m.k === 'use') mine().held ??= m.it; }; // no line now: the item stays in hand

  return {
    get active() { return active; },
    // Runs the steps this frame needs, on the shared race clock. Returns how far we are into the next step, 0..1.
    advance(dt) {
      const st = mode.sim.state, T = net.raceTime() / 1000;
      for (const e of inbox.splice(0)) { const ev = []; applyEvent(st, e, net.me, mode.env, ev); ev.forEach(mode.push); send(takeOutgoing(st, ev, net.me)); } // what it did to us, for the others
      if (T - st.clock > 0.4 || st.clock - T > 0.3) {                 // the tab slept, or the shared clock was corrected
        if (st.phase === 'countdown' && T >= 0) { st.clock = -STEP; mode.step(); }
        st.clock = T - STEP;
      }
      while (st.clock + STEP <= T) send(takeOutgoing(st, mode.step(), net.me));
      const cars = net.cars(), seen = new Set([net.me]), ev = [];
      for (const c of cars) { const k = st.karts.find(q => q.id === c.id); seen.add(c.id); if (!k) continue; if (c.player?.name) k.name = c.player.name; applyRemote(k, c, dt, mode.env, ev); }
      ev.forEach(mode.push);
      if (net.last && T > 1) for (const k of [...st.karts]) if (!seen.has(k.id) && !net.room?.players.some(p => p.id === k.id && p.racing)) mode.removeKart(k.id); // they left the room
      const me = mine(), pos = net.standings().find(c => c.id === net.me)?.pos; if (pos && !me.finished) me.place = pos;
      if (T >= 0) net.send(packKart(me));
      return Math.max(0, Math.min(1, (T - st.clock) / STEP));
    },
    leave: () => net.leave(),
    dispose() { off.forEach(f => f()); },
  };
}
