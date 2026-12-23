// Slows every kart that is ahead of the user. Useless, so never given, when nobody is ahead.
import { ITEMS } from '../config.js';
import { hit } from '../state.js';

export default {
  id: 'slow', name: { ar: 'على كيفك', en: 'Easy Now' },
  weight: (place, total) => place <= 1 ? 0 : 6 + 40 * (total > 1 ? (place - 1) / (total - 1) : 0),
  use(k, state, env, events) {
    for (const o of state.karts) if (o !== k && !o.finished && o.progress > k.progress) hit(o, 'slow', ITEMS.slow.time, events, k.id);
  },
};
