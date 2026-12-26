// Small tools for the shop's own models (the room and the chests): a Bag collects coloured pieces and becomes one geometry, so a whole chest is two draw calls.
import * as THREE from 'three';
const C = new THREE.Color(), V = new THREE.Vector3(), M = new THREE.Matrix4(), N = new THREE.Matrix3(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(1, 1, 1);
export const rand = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export const at = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(E.set(rx, ry, rz)), typeof s === 'number' ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s));
export class Bag {
  constructor() { this.p = []; this.n = []; this.c = []; this.m = []; }
  // geo: any geometry; color: number or (x, y, z) => number; metal, rough: 0..1; glow: 1 = light of its own
  add(geo, color, matrix = null, metal = 0, rough = 0.8) {
    const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position, n = g.attributes.normal; M.copy(matrix || M.identity()); N.getNormalMatrix(M); const flat = typeof color !== 'function' && C.set(color).clone();
    for (let i = 0; i < p.count; i++) { V.fromBufferAttribute(p, i).applyMatrix4(M); const c = flat || C.set(color(V.x, V.y, V.z)); this.p.push(V.x, V.y, V.z); this.c.push(c.r, c.g, c.b); V.fromBufferAttribute(n, i).applyMatrix3(N).normalize(); this.n.push(V.x, V.y, V.z); this.m.push(metal, rough); } if (g !== geo) g.dispose(); geo.dispose(); return this;
  }
  box(w, h, d, color, x, y, z, o = {}) { return this.add(o.bevel ? bevelBox(w, h, d, o.bevel) : new THREE.BoxGeometry(w, h, d), color, at(x, y, z, o.rx, o.ry, o.rz), o.metal, o.rough); }
  // one four-cornered face, flat; a b c d go round against the clock as one looks at it. color: one, or one for each corner; n: normals of its own for a soft look
  face(a, b, c, d, color, metal = 0, rough = 0.8, n = null) { const many = Array.isArray(color) && color.map(q => C.set(q).clone()), one = !many && C.set(color).clone(), u = new THREE.Vector3().subVectors(b, a), w = new THREE.Vector3().subVectors(c, a), k = u.cross(w).normalize(); for (const [q, i] of [[a, 0], [b, 1], [c, 2], [a, 0], [c, 2], [d, 3]]) { const m = n ? n[i] : k, col = many ? many[i] : one; this.p.push(q.x, q.y, q.z); this.n.push(m.x, m.y, m.z); this.c.push(col.r, col.g, col.b); this.m.push(metal, rough); } return this; }
  geometry() { const g = new THREE.BufferGeometry(), f = (k, a, s) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); f('position', this.p, 3); f('normal', this.n, 3); f('color', this.c, 3); f('mr', this.m, 2); g.computeBoundingSphere(); return g; }
}
// A box whose edges are cut: catches the light like a real thing
export function bevelBox(w, h, d, b) { const s = new THREE.Shape(), x = w / 2 - b, y = h / 2 - b; s.moveTo(-x, -y); s.lineTo(x, -y); s.lineTo(x, y); s.lineTo(-x, y); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: Math.max(0.001, d - 2 * b), bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 1 }).translate(0, 0, -d / 2 + b); }
export const mix = (a, b, t) => C.set(a).lerp(new THREE.Color(b), t).getHex();
// Colours times light that is worked out here, once: ambient colour and lamps [x, y, z, colour, power]. For things that never move, drawn without any light.
export function bake(geo, ambient, lamps, dir = null) {
  const p = geo.attributes.position, n = geo.attributes.normal, c = geo.attributes.color, m = geo.attributes.mr, A = new THREE.Color(ambient), L = lamps.map(([x, y, z, col, k]) => ({ v: new THREE.Vector3(x, y, z), c: new THREE.Color(col), k })), a = new THREE.Vector3(), b = new THREE.Vector3(), t = new THREE.Vector3(), D = dir && { v: new THREE.Vector3(...dir.at).normalize(), c: new THREE.Color(dir.color) };
  for (let i = 0; i < p.count; i++) { if (m.getX(i) === 2) continue; /* a lamp itself */ a.fromBufferAttribute(p, i); b.fromBufferAttribute(n, i); const up = 0.72 + 0.28 * b.y; let r = A.r * up, g = A.g * up, l = A.b * up; if (D) { const k = Math.max(0, b.dot(D.v)); r += D.c.r * k; g += D.c.g * k; l += D.c.b * k; }
    for (const q of L) { t.subVectors(q.v, a); const d = t.length(), k = (q.k * (0.35 + 0.65 * Math.max(0, b.dot(t) / (d || 1)))) / (0.35 + d * d); r += q.c.r * k; g += q.c.g * k; l += q.c.b * k; } c.setXYZ(i, c.getX(i) * r, c.getY(i) * g, c.getZ(i) * l); }
  return geo;
}
// Lit material for a Bag's geometry; metal and roughness come from the vertices. Low: no reflections, only a shine.
const mats = new Map();
export function bagMaterial(low) {
  if (mats.has(low)) return mats.get(low); const m = low ? new THREE.MeshPhongMaterial({ vertexColors: true, fog: false, specular: 0xffffff, shininess: 26 }) : new THREE.MeshStandardMaterial({ vertexColors: true, fog: false, roughness: 1, metalness: 1 });
  m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 mr; varying vec2 vMr;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMr = mr;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vMr;');
    s.fragmentShader = low ? s.fragmentShader.replace('#include <specularmap_fragment>', 'float specularStrength = (1.0 - vMr.y) * 0.2 + vMr.x * 0.1; diffuseColor.rgb *= 1.0 - 0.34 * vMr.x;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * (0.06 + 0.1 * vMr.x);') : s.fragmentShader.replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vMr.y;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vMr.x;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * 0.07;'); };
  m.customProgramCacheKey = () => 'qaquo-bag' + low; mats.set(low, m); return m;
}
