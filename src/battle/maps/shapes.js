// Collects painted shapes and turns them into a few big meshes: one per 30 m square and kind of material.
import * as THREE from 'three';
import { G, shade, rng } from '../../world/core/kit.js';
export { G, shade, rng };
const _m = new THREE.Matrix4(), _n = new THREE.Matrix3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _v = new THREE.Vector3(), _c = new THREE.Color();
const CELL = 30, UP = new THREE.Vector3(0, 1, 0);
// What a surface is made of, drawn by the shader from its place in the world. + SHELTER: no snow or dust falls on it.
export const PAT = { plain: 0, brick: 1, boardsX: 2, boardsZ: 3, tin: 4, reed: 5, tiles: 6, stone: 7, bulb: 8, strawX: 9, strawZ: 10 }, SHELTER = 20;
export class Shapes {
  constructor(low) { this.low = low; this.bins = new Map(); this.tris = 0; }
  // geo: a geometry of G (painted) or any other with `color`; o: { x, y, z, ry, rx, rz, s, color, pat, mat, cast }
  add(geo, o = {}) {
    const x = o.x || 0, y = o.y || 0, z = o.z || 0, s = o.s ?? 1; _e.set(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ'); _q.setFromEuler(_e); if (o.q) _q.copy(o.q); Array.isArray(s) ? _s.set(...s) : _s.setScalar(s); _m.compose(_p.set(x, y, z), _q, _s); _n.getNormalMatrix(_m);
    const cell = !o.mat || o.mat === 'stuff' ? CELL : 100, key = `${o.mat || 'stuff'}|${o.cast === false ? 0 : 1}|${Math.floor(x / cell + 0.5)}|${Math.floor(z / cell + 0.5)}`; let b = this.bins.get(key); if (!b) this.bins.set(key, b = { p: [], n: [], c: [], t: [], i: [], uv: [] });
    const P = geo.attributes.position, N = geo.attributes.normal, C = geo.attributes.color, U = geo.attributes.uv, at = b.p.length / 3, pat = o.pat || 0; if (o.color !== undefined) _c.set(o.color);
    for (let k = 0; k < P.count; k++) {
      _v.fromBufferAttribute(P, k).applyMatrix4(_m); b.p.push(_v.x, _v.y, _v.z); _v.fromBufferAttribute(N, k).applyMatrix3(_n).normalize(); b.n.push(_v.x, _v.y, _v.z);
      if (C && o.color === undefined) b.c.push(C.getX(k), C.getY(k), C.getZ(k)); else if (C && o.tint) b.c.push(C.getX(k) * _c.r, C.getY(k) * _c.g, C.getZ(k) * _c.b); else b.c.push(_c.r, _c.g, _c.b); b.t.push(pat); if (o.mat === 'sign') b.uv.push(U.getX(k), U.getY(k));
    }
    const flip = _s.x * _s.y * _s.z < 0, I = geo.index, n = I ? I.count : P.count; for (let k = 0; k < n; k += 3) { const a = I ? I.getX(k) : k, q = I ? I.getX(k + 1) : k + 1, r = I ? I.getX(k + 2) : k + 2; flip ? b.i.push(at + a, at + r, at + q) : b.i.push(at + a, at + q, at + r); }
    this.tris += n / 3; return this;
  }
  // The drawn body of a solid of the plan, exactly its size. bevel rounds the edges a little.
  solid(b, color, o = {}) { const w = b.hx * 2, d = b.hz * 2, y0 = o.y0 ?? b.y0, h = b.y1 - y0, r = Math.min(o.bevel ?? 0.05, w / 3, d / 3, h / 3); return this.add(this.low || r < 0.02 ? G.box(w, h, d, color, o.foot ?? null) : G.round(w, h, d, r, color, o.foot ?? null), { x: b.x, y: y0, z: b.z, ry: b.rot, ...o }); }
  // A box from corner numbers in the frame of a solid (or of the world): cx, cz the middle, y the bottom
  box(cx, y, cz, w, h, d, color, o = {}) { const r = Math.min(o.bevel ?? 0, w / 3, d / 3, h / 3), f = o.in; let x = cx, z = cz, ry = o.ry || 0; if (f) { const c = Math.cos(f.rot), s = Math.sin(f.rot); x = f.x + c * cx + s * cz; z = f.z - s * cx + c * cz; ry += f.rot; } return this.add(!this.low && r > 0.01 ? G.round(w, h, d, r, color, o.foot ?? null) : G.box(w, h, d, color, o.foot ?? null), { ...o, x, y, z, ry }); }
  bar(a, b, r, color, o = {}) { const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), l = d.length(), q = new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()); return this.add(G.cyl(r, o.r1 ?? r, l, o.seg || (this.low ? 5 : 8), color, null, !!o.open), { ...o, x: a[0], y: a[1], z: a[2], q }); }
  // A flat piece with its own corners, seen from the side where they run counter-clockwise (both sides with o.both)
  poly(pts, color, o = {}) { const g = new THREE.BufferGeometry(), p = [], idx = []; pts.forEach(v => p.push(...v)); for (let k = 1; k < pts.length - 1; k++) idx.push(0, k, k + 1); const put = i => { g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(i); g.computeVertexNormals(); this.add(g, { color, ...o }); }; put(idx); if (o.both) { const back = []; for (let k = 0; k < idx.length; k += 3) back.push(idx[k], idx[k + 2], idx[k + 1]); put(back); } return this; }
  build(mats, group) {
    for (const [key, b] of this.bins) {
      const [mat, cast] = key.split('|'), g = new THREE.BufferGeometry(); if (!mats[mat]) throw new Error('no material ' + mat);
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(b.p), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(b.n.map(v => Math.round(v * 127))), 3, true)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(b.c), 3)); g.setAttribute('pat', new THREE.BufferAttribute(new Uint8Array(b.t), 1)); if (b.uv.length) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(b.uv), 2));
      g.setIndex(new THREE.BufferAttribute(b.p.length / 3 > 65535 ? new Uint32Array(b.i) : new Uint16Array(b.i), 1)); g.computeBoundingSphere();
      const m = new THREE.Mesh(g, mats[mat]); m.name = 'map:' + mat; m.castShadow = cast === '1' && mat !== 'glow'; m.receiveShadow = mat !== 'glow'; m.matrixAutoUpdate = false; group.add(m);
    }
    this.bins.clear(); return this;
  }
}
// Many copies of one shape. items: [x, y, z, ry, scale | [sx, sy, sz], colour]
export function scatter(group, geo, items, mat, { cast = false, receive = true } = {}) {
  if (!items.length) return null; const m = new THREE.InstancedMesh(geo, mat, items.length); if (!geo.attributes.pat) geo.setAttribute('pat', new THREE.BufferAttribute(new Uint8Array(geo.attributes.position.count), 1));
  items.forEach((t, i) => { _e.set(0, t[3] || 0, 0); _q.setFromEuler(_e); const s = t[4] ?? 1; Array.isArray(s) ? _s.set(...s) : _s.setScalar(s); m.setMatrixAt(i, _m.compose(_p.set(t[0], t[1], t[2]), _q, _s)); if (items.some(q => q[5] !== undefined)) m.setColorAt(i, _c.set(t[5] ?? 0xffffff)); });
  m.castShadow = cast; m.receiveShadow = receive; m.computeBoundingSphere(); m.matrixAutoUpdate = false; group.add(m); return m;
}
