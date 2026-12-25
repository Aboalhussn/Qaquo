import * as THREE from 'three';
import * as Island from '../../shared/layout.js';
import { layoutOf, ISLAND } from '../../shared/race/index.js';
import { makeMaterials, wind, sight } from './core/materials.js';
import { Kit } from './core/kit.js';
import { buildTerrain } from './core/terrain.js';
import { buildRoad } from './core/road.js';
import { buildSky, buildClouds, buildLights, skyEnv } from './core/sky.js';
import { buildWater } from './core/water.js';
import { buildGround, buildPool } from './core/ground.js';
import { buildFx } from './core/fx.js';
import { createSplit } from './core/split.js';
import { PAL } from './core/palette.js';
const areaFiles = import.meta.glob('./areas/*/index.js'), trackFiles = import.meta.glob('./tracks/*/index.js'); // each its own file, fetched when wanted

// await createWorld(scene, { quality: 'low' | 'medium' | 'high', renderer?, only?: ['city'], track?: 'marsh' })
// track: another race track instead of the island. Same result, see src/world/tracks/README.md. world.show(false) puts it away, show(true) brings it back.
// behind: the world that shows meanwhile; the new one then stays out of sight until show(true).
export async function createWorld(scene, { quality = 'high', renderer = null, only = null, track = ISLAND, behind = null } = {}) {
  const L = layoutOf(track), home = L.id === ISLAND, place = home ? null : await trackFiles[`./tracks/${L.id}/index.js`](), look = place?.look ?? {}, { BOOSTS, RAMPS, ITEM_ROWS, ITEM_LANES } = L;
  const root = new THREE.Group(); root.name = 'world'; scene.add(root);
  const files = (home ? only || L.AREA_IDS : []).map(id => areaFiles[`./areas/${id}/index.js`]?.()); files.forEach(f => f?.catch(() => {})); // all fetched at once
  const mats = makeMaterials(quality), ups = [], walls = [], spots = [], areas = {};
  const fog = new THREE.Fog(look.haze ?? PAL.haze, ...(look.fog ?? [160, 900])), reflect = () => skyEnv(renderer, look.sky, look.floor); let env = renderer ? reflect() : null, shown = false;
  const show = on => { root.visible = shown = on; if (!on) return; scene.fog = fog; scene.background = null; if (renderer) { scene.environment = env; scene.environmentIntensity = look.reflect ?? 0.35; renderer.toneMappingExposure = look.exposure ?? 1; if (renderer.shadowMap) renderer.shadowMap.needsUpdate = true; } };
  if (behind) root.visible = false; else show(true);
  // Runs f with only this world in sight, then puts everything back.
  const alone = f => { if (!behind) return f(); const was = [scene.fog, scene.background, scene.environment, scene.environmentIntensity, renderer.toneMappingExposure, behind.root.visible]; behind.root.visible = false; show(true); try { return f(); } finally { show(false); [scene.fog, scene.background, scene.environment, scene.environmentIntensity, renderer.toneMappingExposure, behind.root.visible] = was; } };
  ups.push(buildSky(root, look.sky)); if (look.clouds !== null) ups.push(buildClouds(root, quality, { dir: look.sky?.dir, ...look.clouds })); const light = buildLights(root, quality, { dir: look.sky?.dir, track: L.TRACK, start: [L.TRACK.x[0], L.TRACK.z[0]], ...look.light });
  if (home) buildTerrain(mats, root, quality); else buildGround(mats, root, quality, L, place.tint);
  const road = buildRoad(mats, quality, L, look.road).build(); root.add(road.group); walls.push(...road.walls); if (home) ups.push(buildWater(root)); else if (L.WATER !== null) ups.push(buildPool(root, L, look.water)); const fx = buildFx(mats, quality, root, L, look.fx); walls.push(...fx.walls); ups.push(fx.update);
  if (!home) { const k = new Kit(L.id, mats, quality, L); await place.default(k); k.build(); root.add(k.group); walls.push(...k.walls); ups.push(...k.updates); areas[L.id] = k.group; }
  else for (const [i, id] of (only || L.AREA_IDS).entries()) {
    if (!files[i]) continue;
    const k = new Kit(id, mats, quality); await (await files[i]).default(k); k.build();
    root.add(k.group); walls.push(...k.walls); spots.push(...k.spots); ups.push(...k.updates); areas[id] = k.group;
  }
  // Simple invisible boxes for cameras, made only when somebody asks for them.
  let boxes = null; const makeBoxes = () => walls.map(w => { const m = new THREE.Mesh(new THREE.BoxGeometry(w.hx * 2, w.y1 - w.y0, w.hz * 2)); m.position.set(w.x, (w.y0 + w.y1) / 2, w.z); m.rotation.y = w.rot; m.updateMatrixWorld(); m.userData.kind = w.kind; return m; });
  const T = L.TRACK, V = (s, d, up = 0) => { const p = T.at(s, d); return new THREE.Vector3(p.x, p.y + up, p.z); };
  const line = []; for (let i = 0; i < T.N; i += 4) line.push(new THREE.Vector3(T.x[i], T.y[i], T.z[i]));
  const startSlots = Array.from({ length: 8 }, (_, k) => { const s = -(8 + Math.floor(k / 2) * 8 + (k % 2) * 3), p = T.at(s, 0); return { position: V(s, (k % 2 ? 1 : -1) * T.half * 0.42), heading: Math.atan2(-Math.sin(p.h), -Math.cos(p.h)) }; });
  const pickupSpots = ITEM_ROWS.flatMap(s => ITEM_LANES.map(d => V(s, d, 1)));
  let time = 0;
  // Things that would be a few pixels high are switched off by distance (userData.far, set in core/kit.js).
  // The rest is drawn with lighter copies when far away (userData.lod, core/lod.js).
  const cull = []; root.traverse(o => {
    const { far = Infinity, lod = null, bystander } = o.userData; if (!o.isMesh || bystander || (far === Infinity && !lod)) return;
    if (o.isInstancedMesh) o.computeBoundingBox(); else o.geometry.boundingBox || o.geometry.computeBoundingBox(); const { min: a, max: b } = o.isInstancedMesh ? o.boundingBox : o.geometry.boundingBox;
    cull.push({ o, x0: a.x, y0: a.y, z0: a.z, x1: b.x, y1: b.y, z1: b.z, far, lod, full: o.geometry, at: -1 });
  });
  const split = createSplit({ root, cull, light, renderer, scene, ...(look.haze2 && { haze: look.haze2 }) });
  const sort = () => { const c = root.userData.camera; if (!c) return; sight.value = Math.min(1.35, Math.tan(c.fov * Math.PI / 360) / 0.6009); const p = c.position, k = sight.value;
    for (const q of cull) {
      const x = Math.max(q.x0 - p.x, 0, p.x - q.x1), y = Math.max(q.y0 - p.y, 0, p.y - q.y1), z = Math.max(q.z0 - p.z, 0, p.z - q.z1), d = Math.sqrt(x * x + y * y + z * z) * k; q.o.visible = d < q.far; if (!q.lod) continue;
      let n = -1; while (n + 1 < q.lod.length && d > q.lod[n + 1][0] + (n + 1 > q.at ? 6 : -6)) n++; if (n !== q.at) { q.at = n; q.o.geometry = n < 0 ? q.full : q.lod[n][1]; }
    }
  };
  // Everything is sent to the graphics card and every shader is made while the loading picture is up, not in the first corner.
  async function warm() {
    const cam = new THREE.PerspectiveCamera(60, 1, 0.3, 2600), vp = renderer.getViewport(new THREE.Vector4()), was = []; cam.position.set(L.TRACK.x[0], L.TRACK.y[0] + 5, L.TRACK.z[0]); cam.updateMatrixWorld();
    if (renderer.extensions.has('KHR_parallel_shader_compile')) await Promise.race([alone(() => renderer.compileAsync(scene, cam)).catch(() => {}), new Promise(r => setTimeout(r, 8000))]);
    alone(() => {
    root.traverse(o => { if (o.isMesh) { was.push(o, o.frustumCulled); o.frustumCulled = false; } }); renderer.setViewport(0, 0, 1, 1); renderer.render(scene, cam);
    for (let n = 0; n < 3; n++) { let any = false; for (const q of cull) if (q.lod?.[n]) { q.o.geometry = q.lod[n][1]; q.at = n; any = true; } if (any) renderer.render(scene, cam); } renderer.setViewport(vp);
    });
    for (let i = 0; i < was.length; i += 2) was[i].frustumCulled = was[i + 1];
  }
  const rebake = () => { env?.dispose(); env = reflect(); if (shown) scene.environment = env; split.redraw(); }; // the baked reflections do not survive a lost graphics card
  if (renderer) { renderer.domElement.addEventListener('webglcontextrestored', rebake); await warm(); }
  return {
    id: L.id, layout: L, show, movers: L.movers, moverModel: place?.moverModel ?? null, // (kind, { quality, mats }) => { object, update(p, clock)? }
    root, areas, sun: light.sun, get colliders() { return (boxes ||= makeBoxes()); }, walls, spots, groundAt: L.groundAt, confine: L.confine, boosts: BOOSTS, ramps: RAMPS, shortcuts: L.CUTS, track: { curve: new THREE.CatmullRomCurve3(line, true), width: T.width, wall: T.wall, length: T.length, data: T }, startSlots, pickupSpots,
    // focus: where the player is, so sharp shadows follow them
    update(dt, focus = null) { time += dt; wind.value = time; if (!split.on) { sort(); if (focus) light.follow(focus, dt, renderer?.shadowMap); } for (const u of ups) u(dt, time); },
    // Divided screen: split(2..6) when it starts, split(0) after it, and view(camera, i, height in pixels) just before each view is drawn.
    split: split.set, view: split.view,
    dispose() { split.dispose(); renderer?.domElement.removeEventListener('webglcontextrestored', rebake); if (renderer) renderer.shadowMap.autoUpdate = true; scene.remove(root); root.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); cull.forEach(q => { q.full.dispose(); q.lod?.forEach(l => l[1].dispose()); }); boxes?.forEach(b => b.geometry.dispose()); Object.values(mats).forEach(m => m.dispose()); env?.dispose(); if (shown) { scene.environment = null; scene.fog = null; } },
  };
}
