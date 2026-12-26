// Looks at single things: the hands of all toys from both sides, legs, the bombs. window.look(kind, i, low)
import * as THREE from 'three';
import { Body, M } from '../kit.js'; import { buildHand } from '../hands.js'; import { buildLeg, buildTrunk } from '../body.js'; import { createSkin, createLight } from '../skin.js'; import { Bones, links, FORE, HAND, UPPER, CUFF, finger, THIGH, SHIN, FOOT, LEGS, REST_INV } from '../bones.js'; import { paletteOf } from '../../cast/table.js'; import { createBombModel } from '../../bomb-model.js';
import { stage } from './stage.js';
export function lookAt(R, kind, i, low, pose, turn = 0) {
  const { scene, camera } = stage(R, 'studio'); camera.fov = 24; camera.position.set(0, 0.0, 1.0); camera.lookAt(0, 0, 0); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); const L = createLight(); L.uLens.value = 1; let tris = 0;
  if (kind === 'bomb') { const b = createBombModel({ n: i, quality: low ? 'low' : 'high' }); b.update(1.3, pose ?? 45000); b.root.rotation.set(turn & 1 ? 0.75 : 0.2, (turn & 2 ? 0 : Math.PI) + 0.25, 0); b.root.position.set(0, -0.02, 0); scene.add(b.root); tris = b.mesh.geometry.index.count / 3; }
  else { const P = paletteOf(i), B = new Body(); if (kind === 'hand') buildHand(B, P, low); else { buildLeg(B, P, low); } tris = B.tris; if (P.patina) L.uSecond.value.set(P.patina); const m = new THREE.SkinnedMesh(B.build(), createSkin(L, low)), bones = new Bones(); m.bindMode = 'detached'; m.bind(bones, new THREE.Matrix4()); m.frustumCulled = false;
    const G = kind === 'hand' ? M(0.0, -0.05, -0.05, turn ? 1.9 : 1.1, 0, 0).multiply(M(0, 0, 0, 0, 0, turn ? Math.PI : 0)) : M(-0.07, -0.02, 0, 0.35, turn ? 0.9 : -2.2, 0), out = Array.from({ length: 12 }, () => new THREE.Matrix4()), t = new THREE.Matrix4(); G.premultiply(M(0, 0, -0.001)); const V = camera.matrixWorldInverse.clone(), put = (k, x) => bones.set(k, t.multiplyMatrices(V, x));
    if (kind === 'hand') { for (const k of [FORE, HAND, CUFF]) put(k, G); put(UPPER, G.clone().multiply(M(0, 0, 0.25))); links(pose || new Float32Array(16), out).forEach((x, k) => put(2 + k, G.clone().multiply(x).multiply(REST_INV[k]))); }
    else { put(FOOT, G); const sh = G.clone().multiply(M(0, LEGS.shin, 0, -Math.PI / 2, 0, 0)); put(SHIN, sh); put(THIGH, sh.clone().multiply(M(0, 0, LEGS.thigh))); camera.position.set(0, 0, 1.5); camera.updateMatrixWorld(); }
    m.matrixAutoUpdate = false; m.matrix.copy(camera.matrixWorld); scene.add(m); }
  R.render(scene, camera); return tris;
}
