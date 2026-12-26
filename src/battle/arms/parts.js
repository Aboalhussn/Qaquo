// Small toolbox: painted low-poly parts merged into one mesh. Forward is -Z.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const _c = new THREE.Color(), _d = new THREE.Color();
// o: x y z, rx ry rz, s (number or [x,y,z]), rough, metal, low (darker colour at the bottom), by(cx, cy, cz, i) -> colour per triangle
export function P(g, color, o = {}) {
  const by = o.by || g.userData.by; if (by && g.index) g = g.toNonIndexed();
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  if (!g.attributes.normal) g.computeVertexNormals();
  const p = g.attributes.position, n = p.count, col = new Float32Array(n * 3), mat = new Float32Array(n * 2);
  g.computeBoundingBox(); const lo = g.boundingBox.min.y, hi = Math.max(lo + 1e-6, g.boundingBox.max.y); _c.set(color); if (o.low !== undefined) _d.set(o.low);
  for (let i = 0; i < n; i++) {
    if (by && i % 3 === 0) _c.set(by((p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3, i / 3));
    const t = o.low === undefined ? 1 : (p.getY(i) - lo) / (hi - lo);
    col[i * 3] = _d.r + (_c.r - _d.r) * t; col[i * 3 + 1] = _d.g + (_c.g - _d.g) * t; col[i * 3 + 2] = _d.b + (_c.b - _d.b) * t;
    if (o.low === undefined) { col[i * 3] = _c.r; col[i * 3 + 1] = _c.g; col[i * 3 + 2] = _c.b; }
    mat[i * 2] = o.rough ?? 0.5; mat[i * 2 + 1] = o.metal ?? 0;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aMat', new THREE.BufferAttribute(mat, 2));
  if (!g.index) { const a = new Uint16Array(n); for (let i = 0; i < n; i++) a[i] = i; g.setIndex(new THREE.BufferAttribute(a, 1)); }
  const s = o.s ?? 1; g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(o.x || 0, o.y || 0, o.z || 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ')), Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s)));
  g.morphAttributes = {}; return g;
}
// userData.parts remembers which vertices came from which part, so that a skin can dress every part by itself (skins/dress.js)
export const merge = list => { const parts = []; let at = 0; for (const p of list) { const n = p.attributes.position.count; for (const [a, m] of p.userData.parts || [[0, n]]) parts.push([at + a, m]); at += n; } const g = mergeGeometries(list); g.userData.parts = parts; g.computeBoundingSphere(); return g; };
export const tris = g => (g.index ? g.index.count : g.attributes.position.count) / 3;
// Box with soft cut edges: 44 triangles, normals of the big faces, so light rolls over the edge.
export function chunk(w, h, d, c = 0.015) {
  const H = [w / 2, h / 2, d / 2], pos = [], nor = [], idx = [], id = (sx, sy, sz, a) => ((sx > 0) * 4 + (sy > 0) * 2 + (sz > 0)) * 3 + a, S = [-1, 1];
  for (const sx of S) for (const sy of S) for (const sz of S) for (let a = 0; a < 3; a++) { const s = [sx, sy, sz]; for (let k = 0; k < 3; k++) { pos.push(s[k] * (H[k] - (k === a ? 0 : c))); nor.push(k === a ? s[k] : 0); } }
  const tri = (a, b, e) => { const v = i => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]], A = v(a), B = v(b), E = v(e), u = B.map((q, i) => q - A[i]), t = E.map((q, i) => q - A[i]), n = [u[1] * t[2] - u[2] * t[1], u[2] * t[0] - u[0] * t[2], u[0] * t[1] - u[1] * t[0]], out = n[0] * nor[a * 3] + n[1] * nor[a * 3 + 1] + n[2] * nor[a * 3 + 2] + n[0] * nor[b * 3] + n[1] * nor[b * 3 + 1] + n[2] * nor[b * 3 + 2] + n[0] * nor[e * 3] + n[1] * nor[e * 3 + 1] + n[2] * nor[e * 3 + 2]; out > 0 ? idx.push(a, b, e) : idx.push(a, e, b); };
  const quad = (a, b, e, f) => { tri(a, b, e); tri(a, e, f); };
  for (let a = 0; a < 3; a++) { const b = (a + 1) % 3, e = (a + 2) % 3, at = (i, j, k, ax) => { const s = []; s[a] = i; s[b] = j; s[e] = k; return id(...s, ax); };
    for (const s of S) { quad(at(s, -1, -1, a), at(s, 1, -1, a), at(s, 1, 1, a), at(s, -1, 1, a)); for (const t of S) quad(at(-1, s, t, b), at(1, s, t, b), at(1, s, t, e), at(-1, s, t, e)); } }
  for (const x of S) for (const y of S) for (const z of S) tri(id(x, y, z, 0), id(x, y, z, 1), id(x, y, z, 2));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return g;
}
const V2 = pts => pts.map(p => new THREE.Vector2(p[0], p[1]));
export const turn = (pts, seg = 12) => new THREE.LatheGeometry(V2(pts), seg);                             // [radius, up]
export const pipe = (pts, seg = 12) => new THREE.LatheGeometry(V2(pts), seg).rotateX(-Math.PI / 2);       // [radius, forward]; listed back to front
export const rod = (r, a, b, seg = 8) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), g = new THREE.CylinderGeometry(r, r, d.length(), seg, 1); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); return g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); };
export const hose = (pts, r, n = 14, seg = 6) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), n, r, seg);
export const donut = (R, r, a = 6, b = 14) => new THREE.TorusGeometry(R, r, a, b);
// Side view cut out of a board: pts = [forward, up], thickness along x.
export const board = (pts, thick, bevel = 0.012) => { const s = new THREE.Shape(V2(pts)); return new THREE.ExtrudeGeometry(s, { depth: thick - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1, curveSegments: 5 }).translate(0, 0, -thick / 2 + bevel).rotateY(Math.PI / 2); };

// One material for every solid part: colour, roughness and metal come from the vertices.
let toy;
export function toyMaterial() {
  if (toy) return toy;
  toy = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, envMapIntensity: 1.6 });
  toy.onBeforeCompile = s => {
    s.vertexShader = 'attribute vec2 aMat;varying vec2 vMat;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvMat=aMat;');
    s.fragmentShader = 'varying vec2 vMat;\n' + s.fragmentShader.replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vMat.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=min(vMat.y,1.)*step(vMat.y,1.5);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{ float rim=pow(1.-saturate(dot(normalize(vNormal),normalize(vViewPosition))),3.); totalEmissiveRadiance+=diffuseColor.rgb*(.10+.35*rim+step(1.5,vMat.y)*1.6); }'); // soft lift so it never goes black in the shade
  };
  toy.customProgramCacheKey = () => 'qtoy'; return toy;
}
