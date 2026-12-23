// The five places of the war mode: solids, places to come back, crates and cover, from the generated arenas-data.js.
import { ARENAS } from './config.js';
import { DATA } from './arenas-data.js';
export const ARENA_IDS = Object.keys(ARENAS);
const cache = new Map();
export function getArena(id) {
  if (cache.has(id)) return cache.get(id);
  const A = ARENAS[id], D = DATA[id]; if (!A || !D) return null;
  const arena = {
    id, name: A.name, x: A.x, z: A.z, r: A.r,
    walls: D.walls.map(([x, z, hx, hz, rot, y0, y1]) => ({ x, z, hx, hz, rot, y0, y1 })),
    spawns: D.spawns.map(([x, y, z, yaw]) => ({ x, y, z, yaw })),
    crates: D.crates.map(([kind, weapon, x, y, z], i) => (kind === 'weapon' ? { id: i, kind, weapon, x, y, z } : { id: i, kind, x, y, z })),
    covers: D.covers.map(([x, y, z]) => ({ x, y, z })),
  };
  cache.set(id, arena); return arena;
}
