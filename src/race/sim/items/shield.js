// Blocks one harmful hit (see hit() in state.js) or runs out by itself.
import { ITEMS } from '../config.js';

export default {
  id: 'shield', name: { ar: 'محروس', en: 'Guarded' },
  weight: (place, total) => 48 - 42 * (total > 1 ? (place - 1) / (total - 1) : 0),
  use(k, state, env, events) { k.shield = ITEMS.shield.time; events.push({ type: 'shieldOn', kart: k.id }); },
};
