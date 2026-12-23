// Pickup boxes, the roulette, and using items. To add an item: write its file, then add it to this list.
//
// An item: { id, name: { ar, en },
//   weight(place, total)               how often it is drawn; place 1 = leader among karts still racing; 0 = never
//   aim(k, state, env)                 optional: plain data decided by the user's device, sent along online
//   use(k, state, env, events, aim)    runs on every device; change other karts only through hit()
//   step(thing, state, dt, env, events) optional; runs for each state.things entry with type === id, false = remove }
import { ITEMS, KART } from '../config.js';
import { random } from '../state.js';
import boost from './boost.js';
import slow from './slow.js';
import shield from './shield.js';
import bomb from './bomb.js';

const LIST = [boost, slow, shield, bomb];
export const ITEM_DEFS = Object.fromEntries(LIST.map(d => [d.id, d]));

const REACH = ITEMS.boxRadius + KART.radius;
const BOX_LIFT = 1, REACH_UP = 1.8; // boxes float this far above the road; allowed height difference

export function initItems(state, env) {
  state.boxes = env.spots.map(p => ({ x: p.x, y: p.y, z: p.z, wait: 0 }));
  state.things = [];
}

// Place among the karts still racing, from progress, so a finished leader does not count as "ahead".
function standing(k, state) {
  const racing = state.karts.filter(o => !o.finished);
  return [1 + racing.filter(o => o !== k && o.progress > k.progress).length, racing.length];
}

export function drawItem(k, state) {
  const [place, total] = standing(k, state), w = LIST.map(d => Math.max(0, d.weight(place, total)));
  let r = random(state) * w.reduce((a, b) => a + b, 0), last = 0;
  for (let i = 0; i < LIST.length; i++) if (w[i] > 0) { last = i; if ((r -= w[i]) < 0) break; }
  return LIST[last].id;
}

export function takeBox(k, i, state, events) {
  const b = state.boxes[i]; if (!b || b.wait > 0) return;            // someone was quicker
  b.wait = ITEMS.boxRespawn;
  events.push({ type: 'boxHit', kart: k.id, box: i });
  if (!k.remote && !k.held && k.roulette <= 0) { k.rolling = drawItem(k, state); k.roulette = ITEMS.roulette; }
}
export function useItem(k, id, aim, state, env, events) {
  events.push({ type: 'itemUse', kart: k.id, item: id });
  ITEM_DEFS[id].use(k, state, env, events, aim);
}

const canUse = (k, state) => state.phase !== 'countdown' && state.clock >= 0 && !k.finished && k.spin <= 0 && k.respawn <= 0;

export function stepItems(state, inputs, dt, env, events) {
  for (const k of state.karts) {
    if (k.remote) continue;
    if (k.shield > 0) k.shield = Math.max(0, k.shield - dt);
    const rolling = k.roulette > 0;
    if (rolling) {
      k.roulette = Math.max(0, k.roulette - dt);
      if (k.roulette < 1e-9) {
        // Took the lead while it was rolling: draw again instead of handing over something useless.
        const useless = ITEM_DEFS[k.rolling].weight(...standing(k, state)) <= 0;
        k.held = useless ? drawItem(k, state) : k.rolling; k.rolling = null; k.roulette = 0;
        events.push({ type: 'itemReady', kart: k.id, item: k.held });
      }
    }
    if (!rolling && k.held && inputs[k.id]?.item && !k.prev.item && canUse(k, state)) {
      const id = k.held; k.held = null;
      const aim = ITEM_DEFS[id].aim?.(k, state, env) ?? null;
      if (state.online) state.online.out.push({ k: 'use', it: id, ...(aim ? { a: aim } : {}) }); // takes effect when it comes back from the room
      else useItem(k, id, aim, state, env, events);
    }
  }

  // Live things move, then drop out of the list when their step says they are done.
  state.things = state.things.filter(t => ITEM_DEFS[t.type]?.step?.(t, state, dt, env, events) ?? true);

  for (let i = 0; i < state.boxes.length; i++) {
    const b = state.boxes[i];
    if (b.wait > 0) { b.wait = Math.max(0, b.wait - dt); if (b.wait < 1e-9) b.wait = 0; else continue; }
    let best = null, bd = REACH; // the nearest kart gets it, whatever the order of the list
    for (const k of state.karts) {
      if (k.finished || k.respawn > 0) continue;
      const p = k.position, d = Math.hypot(p.x - b.x, p.z - b.z);
      if (d <= bd && Math.abs(p.y + BOX_LIFT - b.y) <= REACH_UP) { best = k; bd = d; }
    }
    if (!best) continue;
    if (!state.online) takeBox(best, i, state, events);
    else if (!best.remote && !(state.clock - state.online.asked[i] < 1)) { state.online.asked[i] = state.clock; state.online.out.push({ k: 'box', i }); }
  }
}
