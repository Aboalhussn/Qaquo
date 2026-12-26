// The things that move over the road, drawn where the race clock says they are. The models come from the track itself.
import * as THREE from 'three';
export function createMoverViews({ scene, env, world, quality }) {
  const root = new THREE.Group(), list = []; root.name = 'movers';
  for (const m of env.movers) { const v = world.moverModel?.(m.kind, { quality, mover: m }); if (!v) continue; v.object.traverse(o => { if (o.isMesh) { o.castShadow = quality !== 'low'; o.receiveShadow = false; } }); root.add(v.object); list.push({ m, v }); }
  if (list.length) scene.add(root);
  return {
    // clock: race seconds of the picture, between two steps
    update(clock, dt) { for (const { m, v } of list) { const p = m.at(clock); v.object.visible = p.on; if (!p.on) continue; v.object.position.set(p.x, p.y, p.z); v.object.rotation.y = p.h; v.update?.(p, clock, dt); } },
    dispose() { scene.remove(root); for (const { v } of list) { if (v.dispose) v.dispose(); else v.object.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } }); } list.length = 0; },
  };
}
