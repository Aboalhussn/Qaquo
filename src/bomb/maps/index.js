// The look of the bomb mode's maps. createPlace(yard, { quality, renderer }) -> { id, layout, root, enter(scene), leave(scene), update(dt, { t, left, shape, camera }), dispose() }
// A look may bring its own signs(low), ground(plan, size, low, podium) (a picture, like those in signs.js), floor (GLSL that colours the ground instead of asphalt) dress(mats, low), which changes the surfaces, and soon: true (the baked light is renewed after each wave, not only after the last; worked out beforehand).
// left: ms before the bang; pieces shake before their wave and then go: cars drive off, the rest topples. shape: { r } where the closing line stands, or null.
// The same moment always looks the same: all of it is worked out from `left`, so a late friend or a next round needs nothing special.
import * as THREE from 'three';
import { getYard } from '../../../shared/bomb/map.js';
import { RULES } from '../../../shared/bomb/config.js';
import { createSky, createLight, environment } from '../../battle/maps/scene.js';
import { uniforms, materials, Bag, PARTS, SWAY, createVolume } from './stuff.js';
import { signs, groundPicture } from './signs.js';
import { createRing, createPuffs } from './ring.js';
const looks = import.meta.glob(['./*.look.js']), ease = u => u * u * (3 - 2 * u), clamp = v => Math.max(0, Math.min(1, v));
const GO = 1.1; // seconds a piece needs to be gone
export async function createPlace(yard, { quality = 'high', renderer } = {}) {
  if (typeof yard === 'string') yard = getYard(yard); const low = quality === 'low', mid = quality === 'medium', plan = yard.plan, { default: look, take } = await looks[`./${yard.id}.look.js`](), mood = look.mood, size = (yard.r + 3) * 2, root = new THREE.Group(); root.name = 'bombmap:' + yard.id;
  const U = uniforms(size), atlas = (look.signs || signs)(low), mats = materials(U, low, atlas, look.floor), S = new Bag(low, mid), ups = [], movers = [], groups = new Map(); let next = 1;
  const mover = () => { if (next >= SWAY) throw new Error('too many moving pieces'); const m = { i: next, m: U.uParts.value[next++] }; movers.push(m); return m; };
  // what falls together moves together
  const key = b => (b.at ? b.at.join() : `${b.x},${b.z}`), items = plan.items.map(b => ({ ...b })); for (const b of items) if (b.wave > 0) { const k = key(b); let g = groups.get(k); if (!g) groups.set(k, g = { ...mover(), wave: b.wave, list: [] }); g.list.push(b); b.part = g.i; }
  look.dress?.(mats, low); look.build({ root, mats, U, parts: U.uParts.value, S, items, low, mid, layout: yard.layout, mover, each: f => ups.push(f) }); const { hands, pads } = take();
  U.uMap.value = (look.ground || groundPicture)(plan, size, low, yard.podium); S.build(mats, root, U); await 0;
  { const g = new THREE.CircleGeometry(yard.r + 0.6, 64).rotateX(-Math.PI / 2), m = new THREE.Mesh(g, mats.ground); m.name = 'map:ground'; m.receiveShadow = true; m.matrixAutoUpdate = false; root.add(m); }
  const vol = createVolume(plan, size, low); U.uVol.value = vol.tex; U.uBox.value.set(size, vol.H, 0, 0); let baked = 0; const kept = [], bake = n => { baked = n; if (kept[n]) { vol.tex.image.data.set(kept[n]); vol.tex.needsUpdate = true; return; } vol.bake(plan.items.filter(b => !(b.wave && b.wave <= n)), look.lamps); }; if (look.soon) for (let k = 3; k >= 0; k--) { bake(k); kept[k] = vol.tex.image.data.slice(); await 0; } else bake(0);
  const sky = createSky(mood), light = createLight(mood, yard.r, low), fog = new THREE.Fog(mood.fog.color, mood.fog.near, mood.fog.far); { const c = light.sun.shadow; c.camera.left = c.camera.bottom = -yard.r - 1; c.camera.right = c.camera.top = yard.r + 1; c.normalBias = low ? 0.05 : 0.025; c.mapSize.setScalar(low ? 1024 : 3072); } root.add(sky, ...light.list);
  const ring = createRing(low), puffs = createPuffs(low); root.add(ring.root, puffs.root);
  let env = environment(renderer, mood); const was = {}, again = () => { env.dispose(); env = environment(renderer, mood); if (root.parent) root.parent.environment = env.texture; renderer.shadowMap.needsUpdate = true; }; renderer.domElement.addEventListener('webglcontextrestored', again);
  // how every group goes: cars drive away from the middle, high thin things sink into themselves, the rest falls over outwards
  for (const g of groups.values()) { let x0 = 99, x1 = -99, z0 = 99, z1 = -99, h = 0; for (const b of g.list) { const s = Math.abs(Math.sin(b.rot)), c = Math.abs(Math.cos(b.rot)), ex = b.hx * c + b.hz * s, ez = b.hx * s + b.hz * c; x0 = Math.min(x0, b.x - ex); x1 = Math.max(x1, b.x + ex); z0 = Math.min(z0, b.z - ez); z1 = Math.max(z1, b.z + ez); h = Math.max(h, b.y1); } const car = g.list.find(b => ['van', 'coach', 'redbus', 'taxi', 'truckcab'].includes(b.t) || b.how === 'drive'), lift = g.list.some(b => b.t === 'lift'), flat = g.list.some(b => ['shade', 'deck'].includes(b.t) || b.how === 'crush'); Object.assign(g, { x: (x0 + x1) / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hz: (z1 - z0) / 2, h, how: car && !lift ? 'drive' : flat ? 'crush' : 'topple', at: RULES.wavesAt[g.wave - 1], seed: g.i * 1.7 }); const d = Math.hypot(g.x, g.z) || 1; g.ox = g.x / d; g.oz = g.z / d; if (g.how === 'drive') { const s = Math.sign(car.dir[0] * g.x + car.dir[1] * g.z) || 1; g.dx = car.dir[0] * s; g.dz = car.dir[1] * s; g.back = s < 0; } g.state = -1; }
  const A = new THREE.Matrix4(), B = new THREE.Matrix4(), AX = new THREE.Vector3(), HIDE = new THREE.Matrix4().makeScale(0, 0, 0).setPosition(0, -50, 0); let time = 0, n = 0, moving = false, falling = false;
  function piece(g, left, dt) {
    const s = left === null || !(left < g.at + RULES.warnMs) ? 0 : left > g.at ? 1 : left > g.at - GO * 1000 ? 2 : 3; if (s === g.state && (s === 0 || s === 3)) return; if (s === 0) g.m.identity(); else if (s === 3) g.m.copy(HIDE);
    if (s === 1) { const u = 1 - (left - g.at) / RULES.warnMs, k = 0.25 + u * u * 1.1, f = time * (26 + 14 * u) + g.seed; g.m.makeTranslation(-g.x, 0, -g.z); A.makeRotationAxis(AX.set(Math.sin(f * 0.71), 0, Math.cos(f * 0.53)).normalize(), Math.sin(f) * 0.012 * k); g.m.premultiply(A); A.makeTranslation(g.x + Math.sin(f * 1.3) * 0.045 * k, Math.abs(Math.sin(f * 0.9)) * 0.035 * k, g.z + Math.cos(f * 1.1) * 0.045 * k); g.m.premultiply(A); if (Math.random() < dt * (3 + u * 9)) { const e = Math.random() * 6.28, l = Math.random() < 0.6; puffs.puff(g.x + Math.cos(e) * g.hx, l ? 0.15 : g.h * Math.random(), g.z + Math.sin(e) * g.hz, 0.28 + u * 0.2, Math.cos(e) * 0.8, 0.5, Math.sin(e) * 0.8, 0.7); } }
    if (s === 2) { const u = clamp((g.at - left) / 1000 / GO), out = clamp((u - 0.72) / 0.28), k = 1 - ease(out);
      if (g.how === 'drive') { const go = 15 * u * u, hop = Math.abs(Math.sin(u * 11)) * 0.12 * (1 - u), nose = Math.sin(Math.min(1, u * 3) * Math.PI) * 0.09; A.makeTranslation(-g.x, 0, -g.z); B.makeRotationAxis(AX.set(g.dz, 0, -g.dx), g.back ? nose : -nose); g.m.copy(B).multiply(A); A.makeScale(k, k, k); g.m.premultiply(A); A.makeTranslation(g.x + g.dx * go, hop, g.z + g.dz * go); g.m.premultiply(A); if (Math.random() < dt * 40) puffs.puff(g.x + g.dx * (go - g.hx * Math.abs(g.dx) - g.hz * Math.abs(g.dz)), 0.2, g.z + g.dz * (go - g.hz * Math.abs(g.dz) - g.hx * Math.abs(g.dx)), 0.6, -g.dx * 2, 0.8, -g.dz * 2, 0.8); }
      else if (g.how === 'crush') { const d = clamp(u * 1.35), y = 1 - d * d; A.makeTranslation(-g.x, 0, -g.z); g.m.copy(A); B.set(1 + 0.12 * d, Math.sin(g.seed) * 0.35 * d, 0, 0, 0, Math.max(0.03, y), 0, -out * 0.3, 0, Math.cos(g.seed) * 0.35 * d, 1 + 0.12 * d, 0, 0, 0, 0, 1); g.m.premultiply(B); A.makeScale(k, 1, k).setPosition(g.x, 0, g.z); g.m.premultiply(A); }
      else { const a = ease(clamp(u * 1.5)) * 1.5, ex = g.ox * g.hx + g.x, ez = g.oz * g.hz + g.z; A.makeTranslation(-ex, 0, -ez); B.makeRotationAxis(AX.set(g.oz, 0, -g.ox), a); g.m.copy(B).multiply(A); A.makeScale(k, k, k).setPosition(ex + g.ox * u, -1.6 * u * u, ez + g.oz * u); g.m.premultiply(A); }
      if (g.state !== 2) { const N = low ? 6 : 12; for (let i = 0; i < N; i++) { const e = i / N * 6.28; puffs.puff(g.x + Math.cos(e) * g.hx, 0.3 + Math.random() * g.h * 0.4, g.z + Math.sin(e) * g.hz, 0.7 + Math.random() * 0.5, Math.cos(e) * 2.6, 1.2, Math.sin(e) * 2.6, 0.9 + Math.random() * 0.4); } } moving = falling = true; }
    if (s === 1) moving = true; g.state = s;
  }
  const place = {
    id: yard.id, layout: yard.layout, root, get tris() { return S.tris; }, sun: light.sun, groups,
    enter(scene) { if (root.parent) return; Object.assign(was, { fog: scene.fog, bg: scene.background, env: scene.environment, k: scene.environmentIntensity, auto: renderer.shadowMap.autoUpdate }); scene.fog = fog; scene.background = null; scene.environment = env.texture; scene.environmentIntensity = mood.env ?? 0.5; scene.add(root); renderer.shadowMap.autoUpdate = !low; renderer.shadowMap.needsUpdate = true; },
    leave(scene) { if (!root.parent) return; scene.remove(root); scene.fog = was.fog; scene.background = was.bg; scene.environment = was.env; scene.environmentIntensity = was.k; renderer.shadowMap.autoUpdate = was.auto; renderer.shadowMap.needsUpdate = true; },
    update(dt, { left = null, shape = null, camera = null } = {}) {
      time += dt; U.uTime.value = time; sky.material.uniforms.t.value = time; if (!Number.isFinite(left)) left = null; moving = falling = false; for (const g of groups.values()) piece(g, left, dt); const fallen = shape ? shape.fallen : 0; if (fallen !== baked) { if (fallen < baked || !(look.soon ? falling : moving)) bake(fallen); }
      for (const m of pads) { const k = 1 + Math.max(0, Math.sin(time * 3.4 + m.i)) ** 6 * 0.16, g = m.base ? U.uParts.value[m.base] : null; m.m.makeScale(1, k, 1); m.m.elements[13] = -0.17 * (k - 1); if (g) m.m.premultiply(g); }
      { const s = left === null || left > RULES.fuseMs ? 0 : left / 1000, a = -s / 60 * Math.PI * 2; for (const h of hands) h.set(h.long > 0.5 ? a : 5.65); } // the red hand shows the last minute, twelve o'clock is the bang
      ring.update(dt, time, shape, yard.r); U.uRing.value = shape ? shape.r : 999; puffs.update(dt, camera); for (const f of ups) f(dt, time); if (low && (moving || n++ % 3 === 0)) renderer.shadowMap.needsUpdate = true;
    },
    dispose() { if (root.parent) place.leave(root.parent); renderer.domElement.removeEventListener('webglcontextrestored', again); root.traverse(o => { o.geometry?.dispose(); if (o.isInstancedMesh) o.dispose(); if (o.material && !Object.values(mats).includes(o.material)) { o.material.map?.dispose(); o.material.dispose(); } }); light.sun.shadow.map?.dispose(); Object.values(mats).forEach(m => m.dispose()); atlas.dispose(); U.uMap.value.dispose(); vol.tex.dispose(); env.dispose(); },
  };
  place.update(0); return place;
}
export { PARTS };
