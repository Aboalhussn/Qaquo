// One weapon, person or kart in its skin, ready to stand on a stage: used by the shop, the chests, the pictures (scripts/skins) and skins.html.
//   const m = await makeModel('gun', 5, 3, { quality }) -> { root, mid: [x, y, z], span: metres, update(dt), dispose(), who | kart, rig: the person or the kart itself }. n = 0 is the original.
// The front looks to -Z, like in the game; mid is the middle of what one sees and span its longest side.
import * as THREE from 'three';
import { TEAMS } from '../../shared/paint/config.js';
export async function makeModel(kind, of, n = 0, { quality = 'high', team = 0 } = {}) {
  if (kind === 'gun') { const { createWeapon } = await import('../battle/weapons.js'), w = createWeapon(of, { skin: n, quality }); return done(w.root, dt => w.update(dt), () => w.dispose?.()); }
  if (kind === 'arm') { const { createArm } = await import('../paint/arms.js'), a = createArm(of, TEAMS[team].color, { skin: n, quality }); return done(a.root, dt => a.update(dt, { tank: 1, charge: of === 2 ? 1 : 0 }), () => a.dispose?.()); }
  if (kind === 'hero') { const { createCharacter } = await import('../battle/characters.js'), c = createCharacter(of, { skin: n, quality }); return Object.assign(done(c.root, (dt, s) => c.update(dt, s), () => c.dispose(), c.height), { who: c }); }
  if (kind === 'painter') { const { createPainter } = await import('../paint/people.js'), c = createPainter(of, { skin: n, quality, teamColor: TEAMS[team].color, ring: false, seed: 1 }); return Object.assign(done(c.root, (dt, s) => c.update(dt, s), () => c.dispose(), c.height), { who: c }); }
  const { KARTS } = await import('../race/karts/index.js'), { KART_BY_COLOR } = await import('../race/online.js'), k = KARTS.find(k => k.meta.id === KART_BY_COLOR[of]).build({ quality, skin: n }); k.setBrake?.(false); return Object.assign(done(k.group, null, () => k.dispose()), { kart: k, rig: k.rig });
}
function done(root, update, dispose, tall = 0) {
  for (let i = 0; i < 3; i++) update?.(1 / 60); root.updateMatrixWorld(true); const box = new THREE.Box3(), s = new THREE.Vector3(), c = new THREE.Vector3();
  if (tall) return { root, mid: [0, tall / 2, 0], span: tall, update: update || (() => {}), dispose };
  box.setFromObject(root); box.getSize(s); box.getCenter(c); return { root, mid: c.toArray(), span: Math.max(s.x, s.y, s.z), update: update || (() => {}), dispose };
}
