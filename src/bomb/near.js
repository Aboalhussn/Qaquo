// One thing in two or three versions, the finest for close by: a THREE.LOD that also minds the angle of view, so a long lens gets the fine one.
// The shadow is thrown by the same version as is seen. far(list) with [object, from how many metres] ..., the first from 0.
import * as THREE from 'three';
const A = new THREE.Vector3(), B = new THREE.Vector3(), WIDE = Math.tan(37 * Math.PI / 180); // the first person looks 74 degrees high
export class Near extends THREE.LOD {
  update(camera) { const L = this.levels; if (L.length < 2) return; const d = A.setFromMatrixPosition(camera.matrixWorld).distanceTo(B.setFromMatrixPosition(this.matrixWorld)) * (camera.isPerspectiveCamera ? 1 / (camera.projectionMatrix.elements[5] * WIDE) : 1); let i = 1; for (; i < L.length; i++) if (d < L[i].distance * (L[i].object.visible ? 0.92 : 1)) break; for (let k = 0; k < L.length; k++) L[k].object.visible = k === i - 1; this._currentLevel = i - 1; }
}
export function near(list) { const o = new Near(); list.forEach(([m, d], i) => { o.addLevel(m, d); m.visible = i === 0; }); return o; }
