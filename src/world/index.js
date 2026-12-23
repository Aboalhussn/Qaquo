import * as THREE from 'three';
import * as L from '../../shared/layout.js';
import { makeMaterials, wind } from './core/materials.js';
import { Kit } from './core/kit.js';
import { buildTerrain } from './core/terrain.js';
import { buildRoad } from './core/road.js';
import { buildSky, buildClouds, buildLights, skyEnv } from './core/sky.js';
import { buildWater } from './core/water.js';
import { buildFx } from './core/fx.js';
import { BOOSTS, RAMPS, ITEM_ROWS, ITEM_LANES } from '../../shared/features.js';
import { PAL } from './core/palette.js';
const areaFiles = import.meta.glob('./areas/*/index.js');

// await createWorld(scene, { quality: 'low' | 'medium' | 'high', renderer?, only?: ['city'] })
export async function createWorld(scene, { quality = 'high', renderer = null, only = null } = {}) {
  const root = new THREE.Group(); root.name = 'world'; scene.add(root);
  const mats = makeMaterials(), ups = [], walls = [], spots = [], areas = {};
  scene.fog = new THREE.Fog(PAL.haze, 160, 900); scene.background = null;
  if (renderer) { scene.environment = skyEnv(renderer); scene.environmentIntensity = 0.35; }
  ups.push(buildSky(root), buildClouds(root, quality)); const light = buildLights(root, quality);
  buildTerrain(mats, root); const road = buildRoad(mats, quality).build(); root.add(road.group); walls.push(...road.walls); ups.push(buildWater(root)); const fx = buildFx(mats, quality, root); walls.push(...fx.walls); ups.push(fx.update);
  for (const id of only || L.AREA_IDS) {
    const f = areaFiles[`./areas/${id}/index.js`]; if (!f) continue;
    const k = new Kit(id, mats, quality); await (await f()).default(k); k.build();
    root.add(k.group); walls.push(...k.walls); spots.push(...k.spots); ups.push(...k.updates); areas[id] = k.group;
  }
  // Simple invisible boxes for cameras and the on-foot mode.
  const boxes = walls.map(w => { const m = new THREE.Mesh(new THREE.BoxGeometry(w.hx * 2, w.y1 - w.y0, w.hz * 2)); m.position.set(w.x, (w.y0 + w.y1) / 2, w.z); m.rotation.y = w.rot; m.updateMatrixWorld(); m.userData.kind = w.kind; return m; });
  const T = L.TRACK, V = (s, d, up = 0) => { const p = T.at(s, d); return new THREE.Vector3(p.x, p.y + up, p.z); };
  const line = []; for (let i = 0; i < T.N; i += 4) line.push(new THREE.Vector3(T.x[i], T.y[i], T.z[i]));
  const startSlots = Array.from({ length: 8 }, (_, k) => { const s = -(8 + Math.floor(k / 2) * 8 + (k % 2) * 3), p = T.at(s, 0); return { position: V(s, (k % 2 ? 1 : -1) * T.half * 0.42), heading: Math.atan2(-Math.sin(p.h), -Math.cos(p.h)) }; });
  const pickupSpots = ITEM_ROWS.flatMap(s => ITEM_LANES.map(d => V(s, d, 1)));
  let time = 0;
  return {
    root, areas, sun: light.sun, colliders: boxes, walls, spots, groundAt: L.groundAt, confine: L.confine, boosts: BOOSTS, ramps: RAMPS, shortcuts: L.CUTS, track: { curve: new THREE.CatmullRomCurve3(line, true), width: T.width, wall: T.wall, length: T.length, data: T }, startSlots, pickupSpots,
    // focus: where the player is, so sharp shadows follow them
    update(dt, focus = null) { time += dt; wind.value = time; if (focus) light.focus(focus); for (const u of ups) u(dt, time); },
    dispose() { scene.remove(root); root.traverse(o => o.geometry?.dispose()); boxes.forEach(b => b.geometry.dispose()); Object.values(mats).forEach(m => m.dispose()); scene.environment?.dispose(); scene.environment = null; scene.fog = null; },
  };
}
