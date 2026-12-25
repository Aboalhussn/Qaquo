// The places of the war mode: solids, places to come back, crates and cover, from the generated arenas-data.js.
import { ARENAS } from './config.js';
import { DATA } from './arenas-data.js';
import { MAPS } from './maps/index.js';
import { COVERS } from './maps/covers.js';
export const ARENA_IDS = Object.keys(ARENAS);
const cache = new Map();
export function getArena(id) {
  if (cache.has(id)) return cache.get(id);
  const A = ARENAS[id], D = DATA[id]; if (A?.own) { const own = { ...MAPS[id](A), id, name: A.name, covers: (COVERS[id] || []).map(([x, y, z]) => ({ x, y, z })) }; cache.set(id, own); return own; } if (!A || !D) return null;
  const arena = {
    id, name: A.name, x: A.x, z: A.z, r: A.r, floor: D.floor,
    walls: D.walls.map(([x, z, hx, hz, rot, y0, y1]) => ({ x, z, hx, hz, rot, y0, y1 })),
    spawns: D.spawns.map(([x, y, z, yaw]) => ({ x, y, z, yaw })),
    crates: D.crates.map(([kind, , x, y, z], i) => ({ id: i, kind: kind === 'weapon' ? 'ammo' : kind, x, y, z }) /* weapons come from the shop, their places hold ammunition */),
    covers: D.covers.map(([x, y, z]) => ({ x, y, z })),
  };
  cache.set(id, arena); return arena;
}
