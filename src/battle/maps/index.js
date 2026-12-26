// The war maps that are places of their own. createPlace(arena, { quality, renderer }) -> { id, root, enter(scene), leave(scene), update(dt), dispose() }
// Only the map that is played is loaded: each one is a file of its own.
import * as THREE from 'three';
import { Shapes } from './shapes.js';
import { people } from '../characters.js';
import { bakeLamps, makeMaterials, groundMesh, paintGround, createSky, createLight, environment, wind } from './scene.js';
const looks = import.meta.glob(['./*.look.js']);
export async function createPlace(arena, { quality = 'high', renderer, rest = null }) { // rest: async, called between the parts of the work, so that a page in use is not held up (src/app/tour.js)
  const low = quality === 'low', plan = arena.plan, { default: look } = await looks[`./${arena.id}.look.js`](), root = new THREE.Group(); root.name = 'map:' + arena.id; root.userData.watched = false;
  const mood = look.mood, size = plan.n * 2, U = { uLamp: { value: null }, uSize: { value: size }, uPlan: { value: null } }, mats = makeMaterials(U, mood, low), S = new Shapes(low), lamps = [], ups = [], own = [];
  const bites = async g => { for (let t = performance.now();;) { const r = g.next(); if (r.done) return r.value; if (rest && performance.now() - t > 9) { await rest(); t = performance.now(); } } };
  // The look of a map: build(ctx) fills S with shapes; ctx.lamp(x, y, z, r, colour, k) lights its surroundings; ctx.each(fn) runs every frame.
  const ctx = { THREE, S, plan, items: plan.items, root, low, mats, U, lamp: (x, y, z, r, c, k = 1) => lamps.push({ x, y, z, r, c: new THREE.Color(c), k }), each: f => ups.push(f), keep: o => (own.push(o), o), ground: (x, z) => plan.ground(x, z).y };
  if (rest) await rest(); look.build(ctx); if (rest) await rest(); U.uLamp.value = await bites(bakeLamps(lamps, size, low)); if (rest) await rest(); U.uPlan.value = await bites(paintGround(plan, look.colour(plan), low)); root.add(groundMesh(plan, mats.ground)); if (rest) await rest(); S.build(mats, root); if (rest) await rest();
  const sky = createSky(mood), light = createLight(mood, arena.r, low), fog = new THREE.Fog(mood.fog.color, mood.fog.near, mood.fog.far); root.add(sky, ...light.list); let env = environment(renderer, mood);
  const was = {}, again = () => { env.dispose(); env = environment(renderer, mood); if (root.parent) root.parent.environment = env.texture; renderer.shadowMap.needsUpdate = true; }; renderer.domElement.addEventListener('webglcontextrestored', again); let time = 0, n = 0;
  return {
    id: arena.id, root, tris: S.tris, sun: light.sun,
    enter(scene) { if (root.parent) return; Object.assign(was, { fog: scene.fog, bg: scene.background, env: scene.environment, k: scene.environmentIntensity, auto: renderer.shadowMap.autoUpdate, wind: wind.value }); people.value = mood.people || 0; scene.fog = fog; scene.background = null; scene.environment = env.texture; scene.environmentIntensity = mood.env ?? 0.5; scene.add(root); renderer.shadowMap.autoUpdate = !low; renderer.shadowMap.needsUpdate = true; },
    leave(scene) { if (!root.parent) return; scene.remove(root); scene.fog = was.fog; scene.background = was.bg; scene.environment = was.env; scene.environmentIntensity = was.k; wind.value = was.wind; people.value = 0; renderer.shadowMap.autoUpdate = was.auto; renderer.shadowMap.needsUpdate = true; },
    update(dt) { time += dt; wind.value = time; sky.material.uniforms.t.value = time; if (low && n++ % 2 === 0) renderer.shadowMap.needsUpdate = true; for (const f of ups) f(dt, time); },
    dispose() { if (root.parent) this.leave(root.parent); renderer.domElement.removeEventListener('webglcontextrestored', again); root.traverse(o => { o.geometry?.dispose(); if (o.material && !Object.values(mats).includes(o.material)) { o.material.map?.dispose(); o.material.dispose(); } }); light.sun.shadow.map?.dispose(); Object.values(mats).forEach(m => m.dispose()); U.uLamp.value.dispose(); U.uPlan.value.dispose(); env.dispose(); own.forEach(o => o.dispose()); },
  };
}
