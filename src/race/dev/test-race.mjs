// node src/race/dev/test-race.mjs [races]   Race rules and CPU drivers, on the real simulation.
import { createSim } from '../sim/index.js';
import { createEnv } from '../sim/env.js';
import { createKart, createRaceState } from '../sim/state.js';
import { COUNTDOWN, FINISH_WAIT, STEP } from '../sim/config.js';
import { initRace, afterStep, beforeStep } from '../sim/race.js';
import { cpuInput, racingLine } from '../sim/cpu.js';
import { TRACK } from '../../../shared/layout.js';

const RACES = Math.max(1, Number(process.argv[2]) || 12), L = TRACK.length;
let failed = 0, passed = 0;
const check = (name, ok, info = '') => { if (ok) passed++; else failed++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${info === '' ? '' : `  (${info})`}`); };
const near = (a, b, e) => Math.abs(a - b) <= e;
const env = createEnv({ track: TRACK });
const IDS = ['sagr', 'b', 'c', 'd', 'e', 'f'];
const field = (humans = 0) => IDS.map((kart, i) => ({ id: `k${i}`, kart, name: kart, cpu: i >= humans }));
const gas = { throttle: 1 };

// ------------------------------------------------------------ rules alone: karts are placed by hand
function bare(n = 2, laps = 3, humans = n) {
  const state = createRaceState({ laps, seed: 5 });
  state.karts = field(humans).slice(0, n).map(createKart);
  initRace(state, env);
  state.phase = 'racing'; state.clock = 0;
  const log = [];
  const move = (i, metres, by = 0.5) => {            // drives kart i along the lap in small steps
    for (let left = Math.abs(metres); left > 1e-9; left -= by) {
      const k = state.karts[i], m = Math.min(by, left) * Math.sign(metres), ev = [];
      k.s = (((k.s + m) % L) + L) % L; state.clock += STEP;
      afterStep(state, STEP, env, ev); log.push(...ev);
    }
  };
  return { state, log, move, count: t => log.filter(e => e.type === t).length };
}
{
  const { state } = bare(6);
  check('grid: progress starts just behind the line', near(state.karts[0].progress, -8, 0.3), state.karts.map(k => k.progress.toFixed(1)).join(' '));
  check('grid: 8 slots, 6 karts, all placed apart', new Set(state.karts.map(k => `${k.position.x.toFixed(1)},${k.position.z.toFixed(1)}`)).size === 6);
}
{
  const r = bare(1), k = r.state.karts[0];
  r.move(0, 20); for (let i = 0; i < 6; i++) { r.move(0, -30); r.move(0, 30); }
  check('back and forth over the line gives no lap', k.lap === 0 && r.count('lap') === 0);
  r.move(0, -40); r.move(0, -L + 60);
  check('a whole lap backwards gives no lap', k.lap === 0 && k.progress < -L * 0.9, k.progress.toFixed(0));
  r.move(0, L - 60 + 40 + L - 12.5);
  check('driving it back, then almost a lap: still none', k.lap === 0, k.progress.toFixed(1));
  r.move(0, 6);
  check('the full distance gives exactly one lap', k.lap === 1 && r.count('lap') === 1, k.progress.toFixed(1));
  r.move(0, -20); r.move(0, 20);
  check('crossing the same line again gives no second lap', k.lap === 1 && r.count('lap') === 1);
  check('best lap recorded', k.bestLap > 0);
}
{
  const r = bare(1, 3), k = r.state.karts[0];
  k.s = 60; afterStep(r.state, STEP, env, []);
  k.s = 40; afterStep(r.state, STEP, env, []);
  check('put back on the road: progress follows', near(k.progress, 40, 0.01));
}
{
  const r = bare(1, 2), k = r.state.karts[0];
  r.move(0, 8 + L + 1);
  check('final lap announced once', r.count('finalLap') === 1);
  k.s = L - 0.3; k.lastS = L - 0.3; k.progress = 2 * L - 0.3; r.state.clock = 100;
  const ev = []; r.state.clock += STEP; k.s = 0.1; afterStep(r.state, STEP, env, ev);
  check('finish time is taken inside the step', near(k.finishTime, 100 + STEP * 0.75, 1e-6) && ev.some(e => e.type === 'finish' && e.place === 1), k.finishTime.toFixed(5));
}
{
  const r = bare(3, 1), [a, b, c] = r.state.karts;
  r.move(1, 100); r.move(0, 50);
  check('places follow progress', b.place === 1 && a.place === 2 && c.place === 3);
  r.move(0, L - 50 + 9); const finish = r.log.find(e => e.type === 'finish');
  r.move(1, L - 100 + 13 + 40, 5);
  check('finished karts keep their place', a.place === 1 && b.place === 2 && finish.place === 1 && b.progress > a.progress);
  const t = r.state.firstFinish; while (r.state.phase !== 'finished') { r.state.clock += STEP; afterStep(r.state, STEP, env, r.log); }
  check('race closes FINISH_WAIT after the first finisher', near(r.state.clock, t + FINISH_WAIT, 0.05) && r.count('raceEnd') === 1);
  const res = r.state.results;
  check('results: order, times, unfinished = null', res.map(x => x.id).join() === 'k0,k1,k2' && res[2].time === null && res[1].time > res[0].time && res.every((x, i) => x.place === i + 1));
}
{
  const r = bare(2, 1, 1); r.move(0, L + 9);
  const t = r.state.clock; while (r.state.phase !== 'finished') { r.state.clock += STEP; afterStep(r.state, STEP, env, r.log); }
  check('closes shortly after the last human', near(r.state.clock - t, 2, 0.1), (r.state.clock - t).toFixed(2));
  const res = r.state.results;
  check('a computer driver still on the road gets a time, not "did not finish"', res[1].time > res[0].time && isFinite(res[1].time));
}
{
  const r = bare(2, 1, 1); r.move(1, L + 13); const t = r.state.firstFinish;
  while (r.state.clock < t + FINISH_WAIT + 20) { r.state.clock += STEP; afterStep(r.state, STEP, env, r.log); }
  const open = r.state.phase === 'racing'; r.move(0, L + 9, 4);
  check('alone against the computer, a slow player may still finish', open && r.state.karts[0].finishTime > t + FINISH_WAIT);
}
{
  const r = bare(1), k = r.state.karts[0];
  r.move(0, 100); k.heading += Math.PI; const at = r.log.length;
  r.move(0, -0.2 * 40, 0.2); const early = k.wrongWay; r.move(0, -0.2 * 40, 0.2);
  check('wrong way after a second, not before', !early && k.wrongWay && r.log.length === at);
  k.heading -= Math.PI; r.move(0, 0.2 * 30, 0.2);
  check('wrong way clears', !k.wrongWay);
}
{
  const state = createRaceState({}); state.karts = field(1).slice(0, 1).map(createKart); initRace(state, env);
  const seen = []; for (let i = 0; i < 200; i++) { const ev = []; beforeStep(state, { k0: { steer: NaN, throttle: 9 } }, STEP, env, ev); seen.push(...ev.filter(e => e.type === 'countdown').map(e => e.n)); }
  check('countdown 3 2 1 0 once each', seen.join() === '3,2,1,0');
  const i = beforeStep(state, { k0: { steer: NaN, throttle: 9, brake: undefined } }, STEP, env, []).k0;
  check('bad input values are cleaned', i.steer === 0 && i.throttle === 1 && i.brake === 0 && i.drift === false);
}

// ------------------------------------------------------------ start, on the real driving
function start(pressAt, { release = null, again = null, drift = false } = {}) {
  const sim = createSim({ env, laps: 3, seed: 3, players: field(1).slice(0, 1) }), log = [];
  while (sim.state.clock < 0.5) {
    const t = sim.state.clock + STEP, on = t >= pressAt - 1e-6 && !(release !== null && t >= release && t < again);
    log.push(...sim.step({ k0: { ...gas, throttle: on ? 1 : 0, drift } }));
  }
  return { log, kind: log.some(e => e.type === 'rocket') ? 'rocket' : log.some(e => e.type === 'stall') ? 'stall' : 'plain', k: sim.state.karts[0] };
}
const { rocketFrom: RF, rocketTo: RT, stallFrom: SF } = COUNTDOWN, e = 0.05;
check('start windows', [[-SF - e, 'stall'], [-SF + e, 'plain'], [-RF - e, 'plain'], [-RF + e, 'rocket'], [-RT - e, 'rocket'], [-RT + e, 'plain'], [0.1, 'plain']].every(([t, want]) => start(t).kind === want));
check('letting go and pressing again counts from the new press', start(-2.8, { release: -1.5, again: -0.8 }).kind === 'rocket' && start(-0.8, { release: -0.3, again: -0.2 }).kind === 'plain');
check('rocket is faster, stall is slower', start(-0.8).k.speed > start(0).k.speed && start(-2.9).k.speed < 1, [start(-0.8), start(0), start(-2.9)].map(s => s.k.speed.toFixed(1)).join(' / '));
check('drift held through "go" does not hop', !start(0, { drift: true }).log.some(ev => ev.type === 'hop'));

// ------------------------------------------------------------ whole races
const human = (k, state) => {                        // a simple player: full gas, steers well, never drifts
  const i = cpuInput(k, state, env); return { ...i, throttle: i.throttle > 0.6 ? 1 : i.throttle, drift: false };
};
function race(seed, { humans = 0, laps = 3, player = human } = {}) {
  const sim = createSim({ env, laps, seed, players: field(humans) }), { state } = sim;
  const n = {}, lapTimes = [], slow = {}; let steps = 0, leader = null, leads = -1, longest = 0, selfHit = 0, lateBumps = 0, bad = false;
  const t0 = performance.now();
  while (state.phase !== 'finished' && steps < 60 * 600) {
    const inputs = {}; for (const k of state.karts) if (!k.cpu) inputs[k.id] = player(k, state);
    const events = sim.step(inputs); steps++;
    for (const ev of events) {
      n[ev.type] = (n[ev.type] ?? 0) + 1;
      if (ev.type === 'lap') lapTimes.push(ev.time);
      if (ev.type === 'spin' && ev.by === ev.kart) selfHit++;
      if (ev.type === 'bump' && state.clock > 10) lateBumps++;
      if (ev.type === 'driftEnd' && ev.level) n[`level${ev.level}`] = (n[`level${ev.level}`] ?? 0) + 1;
    }
    for (const k of state.karts) {
      if (state.clock > 3 && !k.finished && Math.abs(k.speed) < 4) longest = Math.max(longest, slow[k.id] = (slow[k.id] ?? 0) + STEP); else slow[k.id] = 0;
      if (!Number.isFinite(k.position.x + k.position.y + k.progress + k.speed)) bad = true;
      if (k.place === 1 && k.id !== leader) { leader = k.id; leads++; }
    }
  }
  const r = state.results ?? [];
  return { r, n, lapTimes, leads, longest, selfHit, lateBumps, bad, ms: (performance.now() - t0) / steps, spread: (r.at(-1)?.time ?? NaN) - r[0]?.time };
}
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
const t0 = performance.now(); racingLine(TRACK); console.log(`\nracing line made in ${(performance.now() - t0).toFixed(0)} ms (once per track)`);
const all = [], places = {};
for (let i = 1; i <= RACES; i++) {
  const x = race(i * 101); all.push(x);
  for (const q of x.r) (places[q.kart] ??= []).push(q.place);
  console.log(`race ${i}: ${x.r.map(q => `${q.kart} ${q.time?.toFixed(1)}`).join('  ')} | spread ${x.spread.toFixed(1)} leads ${x.leads} bumps ${x.n.bump ?? 0} spins ${x.n.spin ?? 0} respawns ${x.n.respawn ?? 0}`);
}
const laps = all.flatMap(x => x.lapTimes), per = t => mean(all.map(x => x.n[t] ?? 0)).toFixed(1);
console.log(`average place: ${Object.entries(places).map(([k, v]) => `${k} ${mean(v).toFixed(1)}`).join('  ')}`);
console.log(`per race: drifts ${per('driftStart')} (levels ${per('level1')}/${per('level2')}/${per('level3')}) boosts ${per('boost')} tricks ${per('trick')} items ${per('itemUse')} spins ${per('spin')} own bomb ${mean(all.map(x => x.selfHit)).toFixed(1)} walls ${per('wall')} bumps after 10 s ${mean(all.map(x => x.lateBumps)).toFixed(0)}`);
check('everyone finishes', all.every(x => x.r.length === 6 && x.r.every(q => q.time !== null)) && !all.some(x => x.bad));
check('average lap 68-85 s', mean(laps) >= 68 && mean(laps) <= 85, `${Math.min(...laps).toFixed(1)} / ${mean(laps).toFixed(1)} / ${Math.max(...laps).toFixed(1)}`);
check('average spread 4-20 s', mean(all.map(x => x.spread)) >= 4 && Math.max(...all.map(x => x.spread)) <= 20, mean(all.map(x => x.spread)).toFixed(1));
check('the lead changes', mean(all.map(x => x.leads)) >= 2, mean(all.map(x => x.leads)).toFixed(1));
check('nobody stuck for over 4 s', all.every(x => x.longest < 4), `${Math.max(...all.map(x => x.longest)).toFixed(1)} s`);
check('respawns are rare', mean(all.map(x => x.n.respawn ?? 0)) <= 1, per('respawn'));
check('step under 0.3 ms for 6 karts', mean(all.map(x => x.ms)) < 0.3, `${mean(all.map(x => x.ms)).toFixed(3)} ms`);

{
  const good = (k, state) => { const i = cpuInput(k, state, env); k.ai.skill = 0.8; return { ...i, throttle: i.throttle > 0.6 ? 1 : i.throttle }; };
  for (const [name, player] of [['simple player, no drift', human], ['good player, drifts', good]]) {
    const p = Array.from({ length: Math.min(RACES, 8) }, (_, i) => race(i * 53 + 7, { humans: 1, player }).r.find(q => q.id === 'k0'));
    console.log(`${name}: places ${p.map(q => q.place).join(' ')}, time ${mean(p.map(q => q.time)).toFixed(1)}`);
  }
  const idle = race(9, { humans: 1, laps: 2, player: () => ({}) });
  check('an idle player does not hold up the race', idle.r.at(-1).id === 'k0' && idle.r.at(-1).time === null && idle.r.filter(q => q.time !== null).length >= 4);
}
{ // a saved race goes on exactly the same
  const a = createSim({ env, laps: 3, seed: 77, players: field() }), b = createSim({ env, laps: 3, seed: 1, players: field() });
  let same = true, saves = 0;
  for (let i = 0; i < 60 * 90; i++) {
    if (i % 600 === 100) { const copy = JSON.parse(JSON.stringify(a.state)); Object.assign(b.state, copy); saves++; }
    const x = a.step({}); if (!saves) continue;
    const y = b.step({}); if (JSON.stringify(x) !== JSON.stringify(y)) same = false;
  }
  check('JSON round trip mid-race continues identically', same && JSON.stringify(a.state) === JSON.stringify(b.state), `${saves} saves, 90 s`);
}
{ // nose against the wall, and facing backwards
  const run = turn => {
    const sim = createSim({ env, laps: 3, seed: 4, players: field().slice(0, 1) }), k = sim.state.karts[0];
    while (sim.state.clock < 6) sim.step({});
    const p = TRACK.at(k.s, 9.8); k.position.x = p.x; k.position.z = p.z; k.heading = k.travel = k.heading + turn; k.speed = 0;
    const from = k.progress; for (let i = 0; i < 60 * 8; i++) sim.step({}); return k.progress - from;
  };
  const got = [-Math.PI / 2, Math.PI / 2, Math.PI, 2.6].map(run);
  check('CPU recovers from any direction', got.every(m => m > 100), got.map(m => m.toFixed(0)).join(' '));
}
console.log(`\n${passed} passed, ${failed} failed`);
process.exitCode = failed ? 1 : 0;
