// The maps of the bomb mode by id and layout. A map is a plan (see shared/battle/maps/plan.js) with pads and a place for a podium.
// getYard(id, layout) -> { id, layout, own, x, z, r, ground, walls, spawns, pads: [{ x, y, z, r, v }], podium: { x, y, z, yaw, r }, plan }
import garage from './maps/garage.js';
import kiln from './maps/kiln.js';
import toys from './maps/toys.js';
import ship from './maps/ship.js';
import sweets from './maps/sweets.js';
export const MAPS = { garage, kiln, toys, ship, sweets };
const cache = new Map();
export function getYard(id, layout = 'a') {
  const k = Object.hasOwn(MAPS, id) ? id : 'garage', key = k + layout; if (!cache.has(key)) cache.set(key, { ...MAPS[k](layout), id: k, layout }); return cache.get(key);
}
