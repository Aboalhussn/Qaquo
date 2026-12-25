// The whole race as one step function. Same code in the browser and on the server.
import { STEP } from './config.js';
import { createKart, createRaceState, emptyInput } from './state.js';
import { stepKart } from './drive.js';
import { stepCollisions } from './collide.js';
import { stepMovers } from './movers.js';
import { initItems, stepItems } from './items/index.js';
import { initRace, beforeStep, afterStep } from './race.js';

// players: [{ id, kart, name, cpu, remote, slot }]. online: true when the rooms count laps and pass events (see online.js)
export function createSim({ env, laps, seed, players, online = false }) {
  const state = createRaceState({ laps, seed }); state.online = online ? { out: [], asked: {} } : null;
  state.karts = players.map(createKart);
  initRace(state, env); initItems(state, env);
  return {
    state, env,
    // inputs: { [kart id]: input }. Always advances exactly STEP seconds. Returns the events of this step.
    step(inputs = {}) {
      const events = [], dt = STEP;
      const all = beforeStep(state, inputs, dt, env, events);
      for (const k of state.karts) if (!k.remote) stepKart(k, all[k.id] ?? emptyInput(), dt, state, env, events);
      stepCollisions(state, dt, env, events);
      stepMovers(state, env, events);
      stepItems(state, all, dt, env, events);
      afterStep(state, dt, env, events);
      for (const k of state.karts) { const i = all[k.id] ?? emptyInput(); k.prev = { drift: !!i.drift, item: !!i.item, reset: !!i.reset, throttle: i.throttle }; }
      return events;
    },
  };
}
