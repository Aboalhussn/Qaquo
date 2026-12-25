import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import * as L from '../../../shared/layout.js';
import { PAL } from './palette.js';
import { sinking } from './materials.js';
import { levels } from './lod.js';

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _c = new THREE.Color(), _v = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1);
export const rng = seed => { let s = (seed * 2654435761) >>> 0 || 1; return (a = 0, b = 1) => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return a + (b - a) * (s / 4294967296); }; };
export const shade = (hex, k) => { _c.set(hex); const h = {}; _c.getHSL(h, THREE.SRGBColorSpace); return new THREE.Color().setHSL((h.h + (k < 0 ? 0.012 : -0.008) + 1) % 1, h.s, Math.max(0, Math.min(1, h.l * (1 + k))), THREE.SRGBColorSpace).getHex(); };

// Paint a geometry with one colour, or bottom -> top (gives cheap baked shading near the ground).
export function paint(g, color, bottom = null) {
  
  const p = g.attributes.position, a = new Float32Array(p.count * 3), c1 = new THREE.Color(color), c0 = bottom === null ? c1 : new THREE.Color(bottom);
  let lo = 0, hi = 1; if (bottom !== null) { g.computeBoundingBox(); lo = g.boundingBox.min.y; hi = g.boundingBox.max.y; }
  for (let i = 0; i < p.count; i++) { const t = bottom === null ? 1 : Math.pow((p.getY(i) - lo) / Math.max(1e-6, hi - lo), 0.7); a[i * 3] = c0.r + (c1.r - c0.r) * t; a[i * 3 + 1] = c0.g + (c1.g - c0.g) * t; a[i * 3 + 2] = c0.b + (c1.b - c0.b) * t; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
}
const clean = (g, uv = false) => { for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color', uv ? 'uv' : ''].includes(k)) g.deleteAttribute(k); if (!g.attributes.normal) g.computeVertexNormals(); if (!g.attributes.color) paint(g, 0xffffff); g.morphAttributes = {}; if (!g.index) { const n = g.attributes.position.count; g.setIndex([...Array(n).keys()]); } return g; };
export const join = list => mergeGeometries(list.map(g => clean(g))); // several painted geometries -> one, for scatter()
export const G = { // small geometry helpers, all centred on x/z with the base at y = 0
  box: (w, h, d, color, bottom) => paint(new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), color, bottom),
  round: (w, h, d, r, color, bottom, seg = 1) => paint(new RoundedBoxGeometry(w, h, d, seg, r).translate(0, h / 2, 0), color, bottom),
  cyl: (r0, r1, h, seg, color, bottom, open = false) => paint(new THREE.CylinderGeometry(r1, r0, h, seg, 1, open).translate(0, h / 2, 0), color, bottom),
  cone: (r, h, seg, color, bottom) => paint(new THREE.ConeGeometry(r, h, seg).translate(0, h / 2, 0), color, bottom),
  ball: (r, detail, color, bottom) => paint(new THREE.IcosahedronGeometry(r, detail), color, bottom),
  extrude: (pts, depth, color, bottom, bevel = 0) => { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1]))); return paint(new THREE.ExtrudeGeometry(s, { depth: depth - bevel * 2, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1, curveSegments: 6 }).translate(0, 0, -depth / 2 + bevel), color, bottom); }, // profile in x/y, thickness along z
  lathe: (pts, seg, color, bottom) => paint(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg), color, bottom),
};

// Some areas hand over one geometry for the whole place. Cut into squares, the part behind the camera costs nothing.
function pieces(g, cell) {
  g.computeBoundingBox(); const b = g.boundingBox; if (Math.max(b.max.x - b.min.x, b.max.z - b.min.z) < cell * 1.5) return [g];
  const p = g.attributes.position.array, idx = g.index.array, cells = new Map(), at = new Int32Array(p.length / 3).fill(-1);
  for (let i = 0; i < idx.length; i += 3) { const a = idx[i] * 3, q = idx[i + 1] * 3, c = idx[i + 2] * 3, k = Math.floor((p[a] + p[q] + p[c]) / 3 / cell) * 1000 + Math.floor((p[a + 2] + p[q + 2] + p[c + 2]) / 3 / cell); let l = cells.get(k); if (!l) cells.set(k, l = []); l.push(idx[i], idx[i + 1], idx[i + 2]); }
  return [...cells.values()].map(l => { // own vertices for every square
    const from = [], id = new (l.length > 65535 ? Uint32Array : Uint16Array)(l.length); l.forEach((v, i) => { if (at[v] < 0) { at[v] = from.length; from.push(v); } id[i] = at[v]; }); const o = new THREE.BufferGeometry();
    for (const k in g.attributes) { const s = g.attributes[k], n = s.itemSize, d = new s.array.constructor(from.length * n); from.forEach((v, i) => { for (let j = 0; j < n; j++) d[i * n + j] = s.array[v * n + j]; }); o.setAttribute(k, new THREE.BufferAttribute(d, n, s.normalized)); }
    for (const v of from) at[v] = -1; o.setIndex(new THREE.BufferAttribute(id, 1)); return o;
  });
}

export class Kit {
  constructor(id, mats, quality, lay = L) { // lay: the numbers of the place, shared/layout.js or a track of shared/race
    this.id = id; this.mats = { ...mats }; this.quality = quality; this.dense = quality === 'low' ? 0.45 : quality === 'medium' ? 0.75 : 1; this.cell = quality === 'low' ? 140 : 110; // metres per merged piece: bigger means fewer draw calls
    this.group = new THREE.Group(); this.group.name = id; this.bins = new Map(); this.walls = []; this.meshColliders = []; this.spots = []; this.updates = []; this.L = lay; this.T = lay.TRACK; this.PAL = PAL;
  }
  // Shortcuts are kept clear in every area: whatever stands in their way is left out.
  clear(x, z, r = 0) { return this.open || this.L.cutDist(x, z) > 6.4 + r; }
  // ---- questions about the map
  y(x, z) { return this.L.groundAt(x, z).y; }
  mine(x, z) { return this.L.areaAt(x, z) === this.id; }
  roadDist(x, z) { const q = this.T.nearest(x, z); return Math.hypot(x - this.T.x[q.i], z - this.T.z[q.i]); }
  // true if nothing solid should stand here: road + shoulder + margin, water, other areas
  free(x, z, margin = 2) { return this.mine(x, z) && this.roadDist(x, z) > this.T.wall + margin && !['water', 'road', 'shoulder'].includes(this.L.groundAt(x, z).surface); }
  // ---- drawing. Static things are merged by material and 90 m cell.
  add(geo, x = 0, y = 0, z = 0, ry = 0, mat = 'solid', o = {}) {
    if ((x || z) && !this.clear(x, z)) return this;
    const g = clean(geo.clone(), mat === 'signs'); _e.set(o.rx || 0, ry, o.rz || 0, 'YXZ'); _q.setFromEuler(_e); const s = o.s ?? 1; Array.isArray(s) ? _s.set(...s) : _s.setScalar(s);
    g.applyMatrix4(_m.compose(_v.set(x, y, z), _q, _s));
    const cell = mat === 'road' ? 200 : this.cell, key = `${mat}|${Math.floor(x / cell)}|${Math.floor(z / cell)}|${o.cast === false ? 0 : 1}`; let b = this.bins.get(key); if (!b) this.bins.set(key, b = []); b.push(g); return this;
  }
  // Many copies. items: [x, y, z, ry = 0, scale = 1 | [sx, sy, sz], tintHex?]. Split into 120 m cells so off-screen ones cost nothing.
  scatter(geo, items, mat = 'foliage', { cast = true, receive = true, cell = 120 } = {}) {
    items = items.filter(it => this.clear(it[0], it[2])); if (!items.length) return this;
    const g = clean(geo), cells = new Map(), low = this.quality === 'low'; g.computeBoundingBox(); // on low small things sink into the ground with distance, by size: about 3 pixels high on a phone
    const bb = g.boundingBox, big = Math.max(bb.max.y - bb.min.y, (bb.max.x - bb.min.x) * 0.7, (bb.max.z - bb.min.z) * 0.7) * items.reduce((s, it) => Math.max(s, Array.isArray(it[4]) ? Math.max(...it[4]) : it[4] ?? 1), 0);
    let far = Infinity; if (low) for (const f of [90, 140, 200, 300, 420]) if (big * 150 <= f) { far = f; break; }
    const m0 = this.mats[mat], use = far < Infinity && !m0.isShaderMaterial ? sinking(m0, far) : m0; if (use === m0) far = Infinity; if (low && far > 140) cell = Math.max(cell, 200);
    for (const it of items) { const k = Math.floor(it[0] / cell) + '|' + Math.floor(it[2] / cell); let a = cells.get(k); if (!a) cells.set(k, a = []); a.push(it); }
    for (const a of cells.values()) {
      const m = new THREE.InstancedMesh(g, use, a.length); m.userData.mat = mat; if (far < Infinity) m.userData.far = far;
      a.forEach((it, i) => { _e.set(0, it[3] || 0, 0); _q.setFromEuler(_e); const s = it[4] ?? 1; Array.isArray(s) ? _s.set(...s) : _s.setScalar(s); m.setMatrixAt(i, _m.compose(_v.set(it[0], it[1], it[2]), _q, _s)); if (a.some(t => t[5] !== undefined)) m.setColorAt(i, _c.set(it[5] ?? 0xffffff)); });
      m.castShadow = cast; m.receiveShadow = receive; m.computeBoundingSphere(); m.userData.lod = levels(m, mat, this.quality); m.matrixAutoUpdate = false; this.group.add(m);
    }
    return this;
  }
  // Extrude a profile [[d, y], ...] along the road. d = metres right (+) or left (-) of the centre, y = above the road.
  // A flat strip listed from right to left faces UP; a wall listed bottom to top faces RIGHT of travel, top to bottom faces LEFT. List all sides for closed shapes.
  along(s0, s1, profile, color, { mat = 'solid', step = 4, cast = true, gaps = null, colors = null } = {}) {
    const n = Math.max(1, Math.round((s1 - s0) / step)), P = profile.length;
    for (let a = 0; a < n; a += 20) {
      const e = Math.min(n, a + 20), pos = [], col = [], idx = [];
      for (let k = a; k <= e; k++) { const s = s0 + (k / n) * (s1 - s0), c = this.T.at(s); const rx = -Math.cos(c.h), rz = Math.sin(c.h); for (const [d, y] of profile) pos.push(c.x + rx * d, c.y + y, c.z + rz * d); }
      const nonIdx = [], cc = [];
      for (let k = 0; k < e - a; k++) { const s = s0 + ((a + k + 0.5) / n) * (s1 - s0); if (gaps && gaps(s)) continue; if (!this.open) { const m = this.T.at(s, profile[0][0]); if (!this.clear(m.x, m.z, 0.6)) continue; } for (let j = 0; j < P - 1; j++) { const i = k * P + j, q = [i, i + P, i + 1, i + 1, i + P, i + P + 1]; _c.set(colors ? colors[j % colors.length] : typeof color === 'function' ? color(s, a + k, j) : color); for (const v of q) { nonIdx.push(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]); cc.push(_c.r, _c.g, _c.b); } } }
      if (!nonIdx.length) continue;
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(nonIdx, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3)); g.computeVertexNormals();
      const cell = mat === 'road' ? 200 : this.cell, key = `${mat}|${Math.floor(nonIdx[0] / cell)}|${Math.floor(nonIdx[2] / cell)}|${cast ? 1 : 0}`; let b = this.bins.get(key); if (!b) this.bins.set(key, b = []); b.push(clean(g));
    }
    return this;
  }
  // Repeat something along the road: fn({ s, x, y, z, ry, side }) ; ry faces the road.
  each(s0, s1, gap, d, fn) { for (let s = s0 + gap / 2; s < s1; s += gap) { const p = this.T.at(s, d); fn({ s, x: p.x, z: p.z, y: p.y, h: p.h, ry: p.h + (d > 0 ? Math.PI / 2 : -Math.PI / 2) }); } }
  // ---- solidity
  // Upright box that stops cars and people. rot = rotation about Y.
  solid(x, z, w, d, rot = 0, y0 = null, height = 6, kind = 'wall') {
    if (!this.open) { const lx = w > d, h = Math.max(w, d) / 2, cx = lx ? Math.cos(rot) * h : Math.sin(rot) * h, cz = lx ? -Math.sin(rot) * h : Math.cos(rot) * h; for (const f of [-1, -0.5, 0, 0.5, 1]) if (this.L.cutDist(x + cx * f, z + cz * f) < 5.8 + Math.min(w, d) / 2) return this; }
    const b = y0 ?? this.y(x, z); this.walls.push({ x, z, hx: w / 2, hz: d / 2, rot, y0: b - 0.5, y1: b + height, kind }); return this; }
  // Places for the on-foot mode: 'cover' | 'entrance' | 'spawn' | 'lookout'
  spot(kind, x, z, ry = 0, y = null) { this.spots.push({ kind, area: this.id, x, y: y ?? this.y(x, z), z, ry }); return this; }
  animate(fn) { this.updates.push(fn); return this; } // fn(dt, time)
  build() {
    for (const [key, list] of this.bins) {
      const [mat, , , cast] = key.split('|'); if (!this.mats[mat]) throw new Error('no material ' + mat);
      for (const geo of pieces(mergeGeometries(list), mat === 'road' ? 200 : this.cell)) { const m = new THREE.Mesh(geo, this.mats[mat]);
      m.castShadow = cast === '1' && mat !== 'glow'; m.receiveShadow = mat !== 'glow'; m.name = this.id + ':' + mat; m.matrixAutoUpdate = false; m.geometry.computeBoundingSphere(); if (this.quality === 'low' && mat !== 'road') { m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox, f = Math.max(220, (b.max.y - b.min.y) * 200); if (f < 880) m.userData.far = f; } m.userData.lod = levels(m, mat, this.quality); this.group.add(m); } list.length = 0;
    }
    this.bins.clear(); return this;
  }
}
