// A weapon, a person or a kart made ready for the round stand: the right size, turned well, and with its shaders and buffers on the graphics card before it is seen, so nothing jerks when it appears.
//   const m = await loadModel({ stage, room, quality }, 'gun', 5, 3) -> { group, inner, raw (of model.js), kind, tall, wide, mid, shade, yaw, update(dt, s), cheer(), dispose() }; s: what a person does, instead of cheering now and then
import * as THREE from 'three';
import { makeModel } from './model.js';
import { viewKind } from './shelf.js';
// tall, wide: the piece of the world one should see round it; mid: the height in the middle of the picture; yaw: how it stands at first
const VIEW = { gun: { size: 2.55, tall: 2.35, wide: 2.95, mid: 1.12, yaw: 1.92, shade: 1.7 }, person: { size: 2.05, tall: 2.65, wide: 1.9, mid: 1.05, yaw: Math.PI + 0.4, shade: 1.25 }, kart: { size: 2.75, tall: 2.6, wide: 3, mid: 0.86, yaw: Math.PI + 0.62, shade: 3 } };
const within = (p, ms) => Promise.race([p.catch(() => {}), new Promise(r => setTimeout(r, ms))]);
export async function loadModel({ stage, room, quality }, kind, of, n, o = {}) {
  const m = await makeModel(kind, of, n, { quality, ...o }), look = viewKind(kind), v = VIEW[look], person = look === 'person', stands = look !== 'gun', group = new THREE.Group(), inner = new THREE.Group(), box = person ? null : new THREE.Box3().setFromObject(m.root), s = Math.min(v.size / m.span, stands ? 9 : 1.55 / (box.max.y - box.min.y)); // a tall weapon stays clear of the stand
  inner.add(m.root); inner.scale.setScalar(s); inner.position.set(look === 'kart' ? 0 : -m.mid[0] * s, stands ? (box ? -box.min.y * s : 0) : v.mid - m.mid[1] * s, person ? 0 : -m.mid[2] * s); group.add(inner); group.rotation.y = v.yaw; const high = look === 'kart' ? (box.max.y - box.min.y) * s : 0;
  let t = 0, act = 1.9; const out = { group, inner, raw: m, kind, of, n, ...v, ...(high && { tall: Math.max(v.tall, high * 1.2 + 0.3), mid: high * 0.46 + 0.1 }), stands,
    cheer(sec = 2.4) { act = sec; },
    // people cheer now and then; a weapon floats a little
    update(dt, s = null) { t += dt; if (s) m.update(dt, s); else if (person) { act -= dt; if (act < -5.5) act = 1.9; m.update(dt, { cheer: act > 0 }); } else { m.update(dt, {}); if (!stands) { group.position.y = room.calm ? 0 : Math.sin(t * 1.7) * 0.035; group.rotation.z = room.calm ? 0 : Math.sin(t * 1.1) * 0.02; } } },
    dispose() { group.removeFromParent(); m.dispose(); } };
  await within(stage.renderer.compileAsync(group, room.camera, room.scene), 2500); return out;
}
// One picture with the model too small to see brings its buffers and textures over
export function warm(m, room) { m.group.scale.setScalar(1e-4); if (m.group.parent !== room.holder) room.holder.add(m.group); }
