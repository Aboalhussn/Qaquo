// Joins the race to the rooms (src/net/net.js). Used by createRaceMode when it is given a net.
import { applyRemote, applyEvent, packKart, takeOutgoing } from './sim/online.js';
import { STEP } from './sim/config.js';

// The lobby gives every player their own colour, and each colour is one vehicle.
// Same order as COLORS in shared/config.js: red, yellow, sky, lime, orange, purple.
export const KART_BY_COLOR = ['sagr', 'zarafa', 'fil', 'tuktuk', 'jamal', 'antar'];

export function createOnline(net, mode) {
  const off = [], on = (k, f) => off.push(net.on(k, f)); let inbox = [], active = false;
  const mine = () => mode.sim.state.karts.find(k => k.id === net.me);

  function begin(race) {
    if (!race || race.slot === undefined) return;                    // watching: the lobby stays up
    const who = id => net.room.players.find(p => p.id === id);
    const players = Object.entries(race.grid).map(([id, slot]) => ({ id: +id, slot, name: who(+id)?.name ?? '', kart: KART_BY_COLOR[who(+id)?.color ?? 0], remote: +id !== net.me }));
    inbox = []; active = true;
    mode.start({ laps: race.laps, seed: (race.no * 7919 + net.me * 104729 + 1) >>> 0, localId: net.me, online: true, players });
    const st = mode.sim.state, k = mine(); st.clock = Math.min(-STEP, net.raceTime() / 1000);
    if (race.me) { place(k, race.me); k.progress = race.me.prog; k.lap = race.me.laps.length; k.bestLap = k.lap ? Math.min(...race.me.laps) / 1000 : null; }
    if (!race.racing) k.finished = true;
    mode.resnap();
  }
  function place(k, p) {
    Object.assign(k.position, { x: p.x, y: p.y, z: p.z }); k.heading = k.travel = p.h; k.speed = 0; k.push.x = k.push.z = 0; k.vy = 0; k.grounded = true; k.drift.on = false; k.hint = -1;
    const g = mode.env.ground(p.x, p.z, -1); k.position.y = g.y; k.hint = g.i; k.s = k.lastS = g.s; k.d = g.d;
  }
  on('start', begin); on('joined', ({ race }) => race && begin(race));
  on('event', e => active && inbox.push(e));
  on('fix', f => { if (active) { place(mine(), f); mode.resnap(); } });
  on('lap', m => {
    if (!active) return; const st = mode.sim.state, k = st.karts.find(q => q.id === m.id); if (!k) return; const time = m.ms / 1000;
    k.lap = m.lap; if (k.bestLap === null || time < k.bestLap) k.bestLap = time;
    mode.push({ type: 'lap', kart: k.id, lap: m.lap, time }); if (m.lap === st.laps - 1) mode.push({ type: 'finalLap', kart: k.id });
  });
  on('finish', m => { if (!active) return; const k = mode.sim.state.karts.find(q => q.id === m.id); if (!k) return; k.finished = true; k.finishTime = m.ms / 1000; k.place = m.pos; mode.push({ type: 'finish', kart: k.id, place: m.pos, time: k.finishTime }); });
  const end = () => { if (active) { active = false; mode.stop(); mode.hud.show('none'); } };
  on('results', end); on('left', end); on('room', r => { if (r.state !== 'racing') end(); });

  return {
    get active() { return active; },
    // Runs the steps this frame needs, on the shared race clock. Returns how far we are into the next step, 0..1.
    advance(dt) {
      const st = mode.sim.state, T = net.raceTime() / 1000;
      for (const e of inbox.splice(0)) { const ev = []; applyEvent(st, e, net.me, mode.env, ev); ev.forEach(mode.push); }
      if (T - st.clock > 0.4 || st.clock - T > 0.3) {                 // the tab slept, or the shared clock was corrected
        if (st.phase === 'countdown' && T >= 0) { st.clock = -STEP; mode.step(); }
        st.clock = T - STEP;
      }
      while (st.clock + STEP <= T) for (const m of takeOutgoing(st, mode.step(), net.me)) net.emit(m);
      const cars = net.cars(), seen = new Set([net.me]), ev = [];
      for (const c of cars) { const k = st.karts.find(q => q.id === c.id); seen.add(c.id); if (!k) continue; if (c.player?.name) k.name = c.player.name; applyRemote(k, c, dt, mode.env, ev); }
      ev.forEach(mode.push);
      if (net.last && T > 1) for (const k of [...st.karts]) if (!seen.has(k.id) && !net.room?.players.some(p => p.id === k.id)) mode.removeKart(k.id); // they left the room
      const me = mine(), pos = net.standings().find(c => c.id === net.me)?.pos; if (pos && !me.finished) me.place = pos;
      if (net.race?.racing && T >= 0) net.send(packKart(me));
      return Math.max(0, Math.min(1, (T - st.clock) / STEP));
    },
    leave: () => net.leave(),
    dispose() { off.forEach(f => f()); },
  };
}
