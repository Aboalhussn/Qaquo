// STUB. Plain ground with the real road line, height, start slots and pickup spots.
// The finished world replaces this file and keeps the same interface.
import * as THREE from 'three';
import { TRACK } from '../../shared/layout.js';

// Ground under a point. Pass the previous result's `i` as hint to make it cheap every frame.
// s = metres along the lap, d = metres right (+) or left (-) of the road centre.
export function groundAt(x, z, hint = -1) {
  const q = TRACK.nearest(x, z, hint, 14), ad = Math.abs(q.d);
  return { y: TRACK.at(q.s).y, surface: ad <= TRACK.half ? 'road' : ad <= TRACK.wall ? 'shoulder' : 'grass', s: q.s, d: q.d, i: q.i };
}

export async function createWorld(scene, { quality = 'high' } = {}) {
  const T = TRACK, root = new THREE.Group(); root.name = 'world'; scene.add(root);
  const ribbon = (a, b, up, color) => {
    const pos = [], idx = [];
    for (let i = 0; i <= T.N; i++) for (const d of [a, b]) { const p = T.at(i * T.ds, d); pos.push(p.x, p.y + up, p.z); }
    for (let i = 0; i < T.N; i++) { const o = i * 2; idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: 0.9, side: THREE.DoubleSide })); m.receiveShadow = true; root.add(m);
  };
  ribbon(-T.wall - 30, T.wall + 30, -0.12, 0x74bf3f); ribbon(-T.wall, T.wall, -0.04, 0x9b8f86); ribbon(-T.half, T.half, 0, 0x4b5060);
  const sun = new THREE.DirectionalLight(0xffe7c2, 3); sun.position.set(-100, 130, 100); root.add(sun, new THREE.HemisphereLight(0xb9ddff, 0x9a8f6a, 1.2));
  scene.background = new THREE.Color(0x7cc8ff);

  const V = (s, d, up = 0) => { const p = T.at(s, d); return new THREE.Vector3(p.x, p.y + up, p.z); };
  const line = []; for (let i = 0; i < T.N; i += 4) line.push(new THREE.Vector3(T.x[i], T.y[i], T.z[i]));
  const startSlots = Array.from({ length: 8 }, (_, k) => { const s = -(8 + Math.floor(k / 2) * 8 + (k % 2) * 3), p = T.at(s); return { position: V(s, (k % 2 ? 1 : -1) * T.half * 0.42), heading: Math.atan2(-Math.sin(p.h), -Math.cos(p.h)) }; });
  const pickupSpots = []; for (let r = 0; r < 9; r++) for (const d of [-4.8, -1.6, 1.6, 4.8]) pickupSpots.push(V(T.length * ((r + 0.6) / 9), d, 1));
  return {
    root, groundAt, startSlots, pickupSpots,
    walls: [],      // upright boxes { x, z, hx, hz, rot, y0, y1, kind }; hx/hz are half sizes, rot is about Y
    colliders: [],  // simple meshes for cameras and the on-foot mode
    // Cars may use the road plus shoulder: |d| <= track.wall. track.data has nearest(x, z, hint) and at(s, d).
    track: { curve: new THREE.CatmullRomCurve3(line, true), width: T.width, wall: T.wall, length: T.length, data: T },
    update(dt, focus = null) {},
    dispose() { scene.remove(root); root.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); scene.background = null; },
  };
}
