// The cast of the bomb mode: six old toys. createToy(char, { look, quality }) -> { root, update(dt, s), hand, height, dispose() }.
// root stands at the feet and faces -Z. `hand` holds the bomb. What s may say is in ../../../shared/bomb/README.md and anim.js.
import * as THREE from 'three';
import { TABLE, PIECES, paletteOf } from './table.js';
import { shapeOf, letGo, skeletonOf } from './build.js';
import { material } from './look.js';
import { Mover } from './anim.js';
export { TABLE, PIECES, paletteOf };
export function createToy(char, { look = null, quality = 'high', seed = 0 } = {}) {
  const id = char >= 0 && char < TABLE.length ? char | 0 : 0, low = quality === 'low', s = shapeOf(id, look, low), P = s.P, { by, skeleton } = skeletonOf(s), root = new THREE.Group(), body = new THREE.Group(), hand = new THREE.Object3D(); root.name = 'toy' + id; root.add(body); body.add(hand);
  const mat = material({ map: s.map, bump: s.bump, low, iris: P.iris, dark: P.dark, swirl: [P.swirl ?? P.second, P.swirl2 ?? P.accent, 0xffffff] }), mesh = new THREE.SkinnedMesh(s.geometry, mat), mouth = new THREE.Mesh(s.mouth, mat);
  mesh.castShadow = true; mesh.receiveShadow = !low; mesh.frustumCulled = true; mesh.boundingSphere = s.geometry.boundingSphere.clone(); body.add(by.hips, mesh); mesh.bind(skeleton, new THREE.Matrix4()); by.head.add(mouth); mouth.frustumCulled = false;
  const mover = new Mover({ b: by, root, body, hand, mouth, u: mat.userData.u, R: s.R, Z: s.Z, P, id, seed: seed || id * 1.7 + Math.random() * 3, low }); mover.update(0, {});
  let gone = false; return { root, hand, mesh, mouth, height: [1.72, 1.7, 1.75, 1.68, 1.71, 1.62][id], triangles: s.triangles, made: s.ms, id, update(dt, st = {}) { mover.update(dt, st); }, flash(v) { mat.userData.u.uFlash.value = v; }, dispose() { if (gone) return; gone = true; root.removeFromParent(); skeleton.dispose(); mat.dispose(); letGo(s); } };
}
