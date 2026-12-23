// A long, strong push from the engine.
import { BOOST } from '../config.js';
import { setBoost } from '../state.js';

export default {
  id: 'boost', name: { ar: 'دوس بنزين', en: 'Step On It' },
  weight: (place, total) => 12 + 30 * (total > 1 ? (place - 1) / (total - 1) : 0),
  use(k) { setBoost(k, BOOST.item, 'item'); },
};
