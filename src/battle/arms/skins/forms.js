// Cheap shapes for the extra parts. st = style (dress.js), o = place as in P().
import * as THREE from 'three';
import { board, pipe } from '../parts.js';
import { part } from './dress.js';
export { part } from './dress.js';
export const HP = Math.PI / 2, S = [-1, 1];
export const flat = g => { if (g.index) g = g.toNonIndexed(); g.computeVertexNormals(); return g; };
export const both = f => S.flatMap(f);
export const plate = (pts, t, st, o, b = 0.003) => part(board(pts, t, b), st, o);                       // side view with bevelled edges
export const slab = (pts, t, st, o) => part(new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1]))), { depth: t, bevelEnabled: false }).translate(0, 0, -t / 2).rotateY(HP), st, o); // the same without them: 4 points = 12 triangles
export const box = (w, h, d, st, o) => part(new THREE.BoxGeometry(w, h, d), st, o);
export const tube = (pts, st, o, seg = 8) => part(flat(pipe(pts, seg).rotateZ(Math.PI / seg)), st, o);     // [radius, forward], back to front
export const cone = (r, h, seg, st, o) => part(flat(new THREE.ConeGeometry(r, h, seg, 1).translate(0, h / 2, 0)), st, o);
export const ball = (r, n, st, o) => part(flat(new THREE.IcosahedronGeometry(r, n)), st, o);
export const gem = (r, st, o) => part(flat(new THREE.OctahedronGeometry(r, 0)), st, o);
export const ring = (R, r, a, b, st, o) => part(new THREE.TorusGeometry(R, r, a, b), st, o);
// A leaf, feather or flame: pointed at the tip, folded along the middle; root at 0, tip to +y, broad along x, 8 triangles
export const leaf = (w, h, st, o, fold = 0.25, belly = 0.4) => { const z = w * fold, m = h * belly, a = [0, 0, 0], b = [-w / 2, m, -z], c = [w / 2, m, -z], d = [0, h, 0], e = [0, m, z * 0.6], q = [...a, ...e, ...b, ...a, ...c, ...e, ...b, ...e, ...d, ...e, ...c, ...d], g = new THREE.BufferGeometry(), r = []; for (let i = q.length - 3; i >= 0; i -= 3) r.push(q[i], q[i + 1], q[i + 2]); g.setAttribute('position', new THREE.Float32BufferAttribute([...q, ...r], 3)); g.computeVertexNormals(); return part(g, st, o); };
