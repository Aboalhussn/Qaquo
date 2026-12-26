// The ground under the podium: the map of the last round, standing in the scene as the game shows it, without its players.
//   const ground = createGround({ stage, tracks, quality });
//   await ground.stand({ kind, id, kept })   true when it stands; false: something newer was wanted, or leave() came, meanwhile. A kept map belongs to the ground from here on.
//   ground.spot                              where the podium goes, from spots.js: { x, y, z, yaw, back, side? }. yaw = the podium's rotation.y: its front (+z) looks along (sin yaw, cos yaw), and there stands the camera
//   ground.holds(o)                          true for the child of the scene that must stay visible
//   ground.update(dt)                        after the camera has moved
//   ground.leave()                           takes the map out again; one that was brought along is thrown away. Tracks and the island stay, they belong to src/world/tracks.js
// Another mode with maps of its own gives them away with takePlace() (as src/battle and src/paint do) and has a line in MAKE for a page that was loaded again.
import * as THREE from 'three';
import { getArena } from '../../shared/battle/arenas.js';
import { getYard } from '../../shared/bomb/map.js';
import { spotOf } from './spots.js';

const HALF = { low: 16, medium: 19, high: 22 }, BEHIND = 6, NEAR_ME = 6; // metres with a sharp shadow around a point that far behind the podium; nobody walks this near
// The bomb's maps carry their own spot; there 0 looks along -Z like everywhere in that mode
const yardPodium = (kind, id) => { const p = kind === 'bomb' && getYard(id).podium; return p ? { podium: { x: p.x, y: p.y, z: p.z, yaw: p.yaw - Math.PI, back: 9 } } : null; };
export const MAKE = { // (id, { quality, renderer }) -> { id, sun?, enter(scene), leave(scene), update(dt, camera), dispose() }, or null for a place on the island
  async war(id, o) { const a = getArena(id); return a?.own ? (await import('../battle/maps/index.js')).createPlace(a, o) : null; },
  async paint(id, o) {
    const [{ createArena, loadPlace }, { mapOf }, { floorUnder }] = await Promise.all([import('../paint/arena.js'), import('../../shared/paint/map.js'), import('../../shared/paint/sim.js')]), map = mapOf(id), a = createArena({ ...o, map, look: await loadPlace(map.id) }); splash(a, spotOf('paint', map.id), floorUnder);
    return { id: map.id, sun: a.sun, enter(scene) { scene.add(a.root); a.apply(scene); }, leave(scene) { a.restore(scene); a.root.removeFromParent(); }, update: (dt, camera) => a.update(dt, camera), dispose: () => a.dispose() };
  },
  async bomb(id, o) { const p = await (await import('../bomb/maps/index.js')).createPlace(id, o); return { id, root: p.root, sun: p.sun, enter: s => p.enter(s), leave: s => p.leave(s), update: (dt, camera) => p.update(dt, { t: 0, left: null, shape: null, camera }), dispose: () => p.dispose() }; },
};
// The paint of the match went with the old page: some of both teams lies around again, most of it near the podium
function splash(arena, at, floorUnder) {
  let s = 7919; const r = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646, B = arena.map.box, W = B.x1 - B.x0, L = B.z1 - B.z0;
  for (let i = 0; i < 90; i++) {
    const near = i < 26, a = r() * Math.PI * 2, d = 3 + r() * 11, x = near ? at.x + Math.sin(a) * d : B.x0 + r() * W, z = near ? at.z + Math.cos(a) * d : B.z0 + r() * L, team = (z * 2 + x > 0) === (r() > 0.2) ? 0 : 1;
    for (let k = 0; k < 5; k++) { const q = r() * Math.PI * 2, e = r() * 2.2, X = x + Math.sin(q) * e, Z = z + Math.cos(q) * e, f = floorUnder(arena.map, X, near ? at.y + 1.5 : 9, Z), y = typeof f === 'number' ? f : f?.y; if (Number.isFinite(y)) arena.splat({ x: X, y, z: Z, r: 0.7 + r() * 1.2, team, seed: (r() * 127) | 0 }); }
  }
}

export function createGround({ stage, tracks, quality = 'high' }) {
  const { scene, renderer, camera } = stage, low = quality === 'low', dir = new THREE.Vector3(), focus = new THREE.Vector3(), at = new THREE.Vector3(), M = new THREE.Matrix4(); let map = null, world = null, sun = null, keep = null, sent = [], spot = null, asked = 0, n = 0; const own = new Set();
  // Nobody stands or walks where the podium is
  function clear() {
    if (!world) return; const land = world.id === 'island'; world.root.updateMatrixWorld();
    world.root.traverse(o => { if (!o.isInstancedMesh || !o.userData.bystander || !o.visible) return; for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M); at.setFromMatrixPosition(M).applyMatrix4(o.matrixWorld); if (Math.hypot(at.x - spot.x, at.z - spot.z) < (land ? NEAR_ME + 4 : NEAR_ME) && Math.abs(at.y - spot.y) < 5) { o.visible = false; sent.push(o); return; } } });
  }
  // The map's own sun, with its shadow picture drawn only around the podium: sharp enough for faces and feet
  function sharpen(s) {
    sun = s; if (!s?.shadow) return void (sun = null); const c = s.shadow.camera, h = HALF[quality] ?? HALF.high, far = c.far - c.near; keep = { cam: { left: c.left, right: c.right, top: c.top, bottom: c.bottom }, bias: s.shadow.bias, normalBias: s.shadow.normalBias, pos: s.position.clone(), to: s.target.position.clone(), auto: renderer.shadowMap.autoUpdate };
    Object.assign(c, { left: -h, right: h, top: h, bottom: -h }); c.updateProjectionMatrix(); s.shadow.bias = -0.09 / far; s.shadow.normalBias = low ? 0.05 : 0.03; dir.copy(s.position).sub(s.target.position); focus.set(spot.x - Math.sin(spot.yaw) * BEHIND, spot.y, spot.z - Math.cos(spot.yaw) * BEHIND); hold();
  }
  const hold = () => { if (!sun) return; sun.target.position.copy(focus); sun.position.copy(focus).add(dir); sun.target.updateMatrixWorld(); renderer.shadowMap.autoUpdate = !low; if (!low || n++ % 2 === 0) renderer.shadowMap.needsUpdate = true; };
  const api = {
    get spot() { return spot; }, get map() { return map; }, get world() { return world; }, holds: o => (world ? o === world.root : false) || (!!map && (o === map.root || own.has(o))),
    async stand({ kind, id, kept = null, before = null, spot: other = null }) { // spot: another one than in spots.js, to try it out; before(): just before a map that was brought along changes fog, sky and light
      const no = ++asked; if (kept && (kept.kind !== kind || kept.id !== id)) { kept.dispose(); kept = null; } let m = kept;
      if (kind === 'race') await tracks.use(id); else { if (!m) m = await MAKE[kind]?.(id, { quality, renderer }) ?? null; if (no === asked) tracks?.home(); }
      if (no !== asked) { m?.dispose(); return false; }
      spot = other || spotOf(kind, id, yardPodium(kind, id)); map = m; own.clear();
      if (m) { before?.(); const old = new Set(scene.children); m.enter(scene); for (const o of scene.children) if (!old.has(o)) own.add(o); if (spot.bright) scene.environmentIntensity *= spot.bright; /* here, before the podium notes what the map has set */ api.settle = () => { if (spot.bright && m.sun) m.sun.intensity *= spot.bright; /* a night map: more light for the faces; it is thrown away afterwards */ m.update(0, camera); sharpen(m.sun ?? m.arena?.sun); }; }
      else { world = tracks.world; api.settle = () => { clear(); world.update(0, focus.set(spot.x, spot.y, spot.z)); sharpen(world.sun); }; }
      return true;
    },
    settle() {}, // once, when the podium's own things are in the scene and the camera stands
    update(dt) { if (map) map.update(dt, camera); else world?.update(dt, focus); hold(); },
    leave() {
      asked++; if (sun) { Object.assign(sun.shadow.camera, keep.cam); sun.shadow.camera.updateProjectionMatrix(); sun.shadow.bias = keep.bias; sun.shadow.normalBias = keep.normalBias; sun.position.copy(keep.pos); sun.target.position.copy(keep.to); sun.target.updateMatrixWorld(); renderer.shadowMap.autoUpdate = keep.auto; renderer.shadowMap.needsUpdate = true; sun = keep = null; }
      for (const o of sent) o.visible = true; sent = []; own.clear(); const m = map; if (m) { m.leave(scene); m.dispose(); } map = world = null;
    },
  };
  return api;
}
