// node src/race/dev/test-tracks.mjs [track] [races]   Whole races of computer drivers on the new tracks, without a browser.
import { createSim } from '../sim/index.js';
import { envOfLayout } from '../sim/env.js';
import { STEP } from '../sim/config.js';
import { layoutOf, TRACK_IDS } from '../../../shared/race/index.js';
const only = process.argv[2], races = Number(process.argv[3]) || 3, KARTS = ['sagr', 'zarafa', 'fil', 'tuktuk', 'jamal', 'antar']; let failed = 0;
for (const id of TRACK_IDS) {
  if (only ? id !== only : id === 'island') continue;
  const L = layoutOf(id), T = L.TRACK, env = envOfLayout(L), laps = [], c = { spin: 0, wall: 0, respawn: 0, bump: 0, trick: 0, boost: 0, driftStart: 0 }, mover = {}; let stuck = 0, places = 0, worst = 0, sink = 0, air = 0, unfinished = 0, spots = {};
  const P = s => { let i = 0; while (i + 1 < T.knots.length && T.knots[i + 1] <= s) i++; return i; };
  for (let r = 0; r < races; r++) {
    const sim = createSim({ env, laps: 3, seed: 11 + r * 97, players: KARTS.map((kart, i) => ({ id: 'k' + i, kart, name: kart, cpu: true })) }), st = sim.state, slow = {}; let lead = null, t = 0;
    while (st.phase !== 'finished' && t < 420) {
      const ev = sim.step(); t += STEP;
      for (const e of ev) { if (e.type in c) c[e.type]++; if (e.type === 'lap') laps.push(e.time); if (e.type === 'spin' && e.by === null) mover[id] = (mover[id] ?? 0) + 1; if (e.type === 'wall' || e.type === 'respawn') { const k = st.karts.find(q => q.id === e.kart), n = `${e.type[0]}${P(k.s)}`; spots[n] = (spots[n] ?? 0) + 1; } }
      for (const k of st.karts) { slow[k.id] = st.phase === 'racing' && !k.finished && Math.abs(k.speed) < 2 && k.respawn <= 0 && k.spin <= 0 ? (slow[k.id] ?? 0) + STEP : 0; stuck = Math.max(stuck, slow[k.id]); if (k.grounded && k.respawn <= 0) { const g = env.ground(k.position.x, k.position.z, k.hint).y - k.position.y; sink = Math.max(sink, g); air = Math.max(air, -g); } if (!Number.isFinite(k.position.x + k.speed)) { console.log('NaN', id); process.exit(1); } }
      const first = st.karts.find(k => k.place === 1)?.id; if (t > 10 && first !== lead) { if (lead) places++; lead = first; }
    }
    unfinished += st.karts.filter(k => !k.finished && !k.finishTime).length;
  }
  laps.sort((a, b) => a - b); const mid = laps[laps.length >> 1], n = v => (v / races).toFixed(1), ok = unfinished === 0 && stuck < 4 && c.respawn / races < 2 && mid > 50 && mid < 95; if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${id}: laps ${laps[0]?.toFixed(1)} / ${mid?.toFixed(1)} / ${laps.at(-1)?.toFixed(1)} s, per race: leads ${n(places)}, drifts ${n(c.driftStart)}, tricks ${n(c.trick)}, spins ${n(c.spin)} (${n(mover[id] ?? 0)} by movers), walls ${n(c.wall)}, respawns ${n(c.respawn)}, stuck ${stuck.toFixed(1)} s, sinks ${sink.toFixed(2)}, floats ${air.toFixed(2)}, unfinished ${unfinished}  ${JSON.stringify(spots)}`);
}
process.exit(failed ? 1 : 0);
