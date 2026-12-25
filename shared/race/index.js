// All race tracks by id. The island is shared/layout.js; the others are made from their data the first time somebody asks.
import * as Island from '../layout.js';
import { BOOSTS, RAMPS, ITEM_ROWS, ITEM_LANES } from '../features.js';
import { makeLayout } from './layout.js';
import marsh from './tracks/marsh.js';
import desert from './tracks/desert.js';
import fair from './tracks/fair.js';
import snow from './tracks/snow.js';

const DEFS = { marsh, desert, fair, snow }, made = new Map();
export const ISLAND = 'island', TRACK_IDS = [ISLAND, ...Object.keys(DEFS)];
const island = { ...Island, id: ISLAND, BOOSTS, RAMPS, ITEM_ROWS, ITEM_LANES, movers: [] };
// The numbers of a track; an unknown id gives the island.
export function layoutOf(id) {
  if (!Object.hasOwn(DEFS, id ?? '')) return island;
  let L = made.get(id); if (!L) made.set(id, L = makeLayout(DEFS[id])); return L;
}
