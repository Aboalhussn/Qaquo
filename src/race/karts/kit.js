// Kart-building kit. Every kart is made only from these helpers, so all karts share
// one look, one set of materials and one small number of draw calls.
//
// Space: metres, Y up, ground at y = 0, forward is -Z, right is +X.
// A kart = paint, trim, lamps, brake lamps, 4 wheels, and a driver (body + head).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { dress, dressMaterials, live } from './skins/wear.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// quality 'low' builds every round part with fewer sides.
let detail = 1;
const D = (n, min = 4) => Math.max(min, Math.round(n * detail));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

// Smooth line through [z, value] points that never overshoots.
export function curve(...pts) {
  if (pts.length === 1) return () => pts[0][1];
  const n = pts.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((pts[i + 1][1] - pts[i][1]) / (pts[i + 1][0] - pts[i][0]));
  for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
  return x => {
    if (x <= pts[0][0]) return pts[0][1];
    if (x >= pts[n - 1][0]) return pts[n - 1][1];
    let i = 0; while (x > pts[i + 1][0]) i++;
    const h = pts[i + 1][0] - pts[i][0], t = (x - pts[i][0]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * pts[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (3 * t2 - 2 * t3) * pts[i + 1][1] + (t3 - t2) * h * m[i + 1];
  };
}

// ---------------------------------------------------------------- materials
// Trim, glass and lamps use vertex colours, so one material covers many parts.
const cache = new Map();
export function materials(color, quality = 'high') {
  const key = color + quality;
  if (cache.has(key)) return cache.get(key);
  const hi = quality !== 'low';
  const m = {
    paint: hi ? new THREE.MeshPhysicalMaterial({ color, roughness: 0.42, metalness: 0.0, clearcoat: 0.7, clearcoatRoughness: 0.12, envMapIntensity: 0.5 })
      : new THREE.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0 }),
    trim: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.0 }),
    glass: new THREE.MeshStandardMaterial({ color: 0x16233a, roughness: 0.06, metalness: 0.35, envMapIntensity: 1.4 }),
    lamp: new THREE.MeshBasicMaterial({ vertexColors: true }),
    brake: new THREE.MeshBasicMaterial({ vertexColors: true }),
  };
  cache.set(key, m);
  return m;
}

export const COLORS = { white: 0xfdfbf5, dark: 0x1c2029, rubber: 0x23252c, grey: 0x5a6172, silver: 0xd3dae6, headlight: 0xfff6d8, tail: 0xff2b2b, amber: 0xffa51f };

function paintVerts(g, hex) {
  const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}

// ------------------------------------------------------------------- shell
// A smooth body shell swept along Z. Options (functions of z unless noted):
//   z0, z1        front and back ends (numbers, z0 < z1)
//   w             half width at the belt line
//   top, belt, bottom   heights: roof/bonnet centre, shoulder line, sill
//   n             squareness of the top (number; 2 = round, 4 = boxy)
//   tuck          how far the side pulls in toward the sill (0..0.2)
//   lean          how far the side leans in toward the belt (cabins, 0..0.3)
//   arches        [{ z, y, r, flare }] real wheel openings
//   round         { front, back } edge radius at each end
//   bow           { front, back } how far the corners sweep back
//   cuts          extra z values where a colour change must be exact
//   part(info)    returns 'paint' | 'glass' | a trim colour number for each face
//                 info = { zone: 'side'|'crown', t: 0..1, z } (crown t: 0 edge, 1 centre)
export function shell(o) {
  const z0 = o.z0, z1 = o.z1, S = o.part ? o.sideSegs ?? 7 : D(o.sideSegs ?? 7, 2), C = o.part ? o.crownSegs ?? 9 : D(o.crownSegs ?? 9), n = o.n ?? 3;
  const f = v => typeof v === 'function' ? v : () => v;
  const W = f(o.w), TOP = f(o.top), BELT = f(o.belt), BOT = f(o.bottom);
  const round = { front: 0.12, back: 0.12, ...o.round }, bow = { front: 0, back: 0, ...o.bow };
  const arches = o.arches ?? [], tuck = o.tuck ?? 0, lean = o.lean ?? 0;

  let zs = [];
  const step = o.step ?? 0.16, N = Math.ceil((z1 - z0) / step);
  for (let i = 0; i <= N; i++) zs.push(z0 + (z1 - z0) * i / N);
  zs = zs.filter(z => arches.every(a => Math.abs(z - a.z) > a.r + 0.2));
  zs = zs.filter(z => z - z0 > round.front && z1 - z > round.back);
  for (let i = 0; i <= 5; i++) {
    const q = 1 - Math.cos(i / 5 * Math.PI / 2);
    zs.push(z0 + round.front * q, z1 - round.back * q);
  }
  for (const a of arches) {
    for (let i = 0; i <= 14; i++) zs.push(a.z + a.r * Math.cos(i / 14 * Math.PI));
    for (const e of [0.004, 0.05, 0.11, 0.18]) zs.push(a.z - a.r - e, a.z + a.r + e);
  }
  const must = new Set(o.cuts ?? []);
  for (const c of must) zs = zs.filter(z => Math.abs(z - c) > 0.03);
  zs.push(...must);
  zs = zs.filter(z => z >= z0 - 1e-6 && z <= z1 + 1e-6).sort((a, b) => a - b).filter((z, i, A) => i === 0 || z - A[i - 1] > 0.0015);

  const half = S + 1 + C, M = half * 2 - 1; // ring: left sill -> roof centre -> right sill
  const pos = [], under = [];
  for (const z of zs) {
    const df = z - z0, db = z1 - z;
    const e = (r, d) => d >= r || r === 0 ? 0 : r - Math.sqrt(Math.max(0, r * r - (r - d) ** 2));
    const inset = e(round.front, df) + e(round.back, db);
    const b0 = BOT(z), top = TOP(z) - inset, belt = Math.min(BELT(z), top - 0.015), w = W(z) - inset;
    let sill = b0 + inset * 0.7;
    for (const a of arches) if (Math.abs(z - a.z) <= a.r + 1e-6) sill = Math.max(sill, a.y + Math.sqrt(Math.max(0, a.r ** 2 - (z - a.z) ** 2)));
    sill = Math.min(sill, belt - 0.01);
    const L = [];
    for (let j = 0; j <= S; j++) {
      const y = sill + (belt - sill) * j / S, k = clamp((belt - y) / Math.max(0.05, belt - b0), 0, 1);
      let x = w * (1 - tuck * k * k) * (1 - lean * (1 - k)) ;
      for (const a of arches) {
        const d = Math.hypot(z - a.z, y - a.y) - a.r;
        x += (a.flare ?? 0) * (1 - smooth(d / 0.17)) * (y > a.y - a.r * 0.5 ? 1 : 0.6);
      }
      L.push([x, y]);
    }
    const wb = L[S][0];
    for (let k = 1; k <= C; k++) {
      const th = k / C * Math.PI / 2;
      L.push([wb * Math.cos(th) ** (2 / n), belt + (top - belt) * Math.sin(th) ** (2 / n)]);
    }
    L[half - 1][0] = 0;
    const put = (x, y) => {
      const q = (x / Math.max(0.3, W(z))) ** 2;
      const zz = z + bow.front * q * (1 - smooth(df / 1.0)) - bow.back * q * (1 - smooth(db / 1.0));
      pos.push(x, y, zz);
    };
    for (let i = 0; i < half; i++) put(-L[i][0], L[i][1]);
    for (let i = half - 2; i >= 0; i--) put(L[i][0], L[i][1]);
    under.push(sill);
  }

  const R = zs.length, groups = new Map(), all = [];
  const add = (name, ...t) => { if (!groups.has(name)) groups.set(name, []); groups.get(name).push(...t); all.push(...t); };
  for (let i = 0; i < R - 1; i++) for (let j = 0; j < M - 1; j++) {
    const jj = j < half - 1 ? j : M - 2 - j;
    const info = jj < S ? { zone: 'side', t: (jj + 0.5) / S } : { zone: 'crown', t: (jj - S + 0.5) / C };
    info.z = (zs[i] + zs[i + 1]) / 2; info.right = j >= half - 1;
    const a = i * M + j, b = a + 1, c = a + M, d = c + 1;
    add(o.part ? o.part(info) : 'paint', a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(all); g.computeVertexNormals();

  const out = []; // [name, geometry]
  const compact = idx => {
    const map = new Map(), p = [], nn = [], ix = [], P = g.attributes.position.array, Q = g.attributes.normal.array;
    for (const v of idx) {
      if (!map.has(v)) { map.set(v, map.size); p.push(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]); nn.push(Q[v * 3], Q[v * 3 + 1], Q[v * 3 + 2]); }
      ix.push(map.get(v));
    }
    const h = new THREE.BufferGeometry();
    h.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); h.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); h.setIndex(ix);
    return h;
  };
  for (const [name, idx] of groups) out.push([name, compact(idx)]);

  // End caps and underside get their own vertices, so their edges stay crisp.
  const flat = (tris, name) => { const h = compact(tris).toNonIndexed(); h.computeVertexNormals(); h.setIndex([...Array(h.attributes.position.count).keys()]); out.push([name, h]); };
  const cap = (r, flip) => { const t = []; for (let j = 0; j < half - 1; j++) { const a = r * M + j, b = a + 1, c = r * M + M - 1 - j, d = c - 1; t.push(...(flip ? [a, c, b, b, c, d] : [a, b, c, b, d, c])); } return t; };
  if (!o.open) { flat(cap(0, false), o.capFront ?? 'paint'); flat(cap(R - 1, true), o.capBack ?? 'paint'); }
  const bt = []; for (let i = 0; i < R - 1; i++) { const a = i * M, b = a + M - 1, c = a + M, d = c + M - 1; bt.push(a, b, c, b, d, c); }
  if (!o.noUnder) flat(bt, COLORS.dark);

  // Full solid used to project lights, grilles and stickers onto the surface.
  const solid = mergeGeometries(out.map(([, h]) => h.clone()));
  const mesh = new THREE.Mesh(solid, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  solid.computeBoundingSphere();
  return { parts: out, mesh };
}

// A flat superellipse patch facing +Z in its own space. n: 2 = oval, 4+ = rounded box.
//   skew leans it sideways, taper narrows its right end, dome raises the middle.
export function patch({ a, b, n = 2.6, rot = 0, skew = 0, taper = 0, dome = 0, segs = 20, rings = 3 }) {
  segs = D(segs, 6); rings = D(rings, 2);
  const p = [0, 0, dome], ix = [];
  for (let r = 1; r <= rings; r++) for (let s = 0; s < segs; s++) {
    const t = s / segs * Math.PI * 2, q = r / rings, c = Math.cos(t), i = Math.sin(t);
    let x = Math.sign(c) * Math.abs(c) ** (2 / n) * a * q, y = Math.sign(i) * Math.abs(i) ** (2 / n) * b * q;
    y *= 1 - taper * (x / a) * 0.5; x += skew * y;
    p.push(x * Math.cos(rot) - y * Math.sin(rot), x * Math.sin(rot) + y * Math.cos(rot), dome * Math.sqrt(Math.max(0, 1 - q * q)));
  }
  for (let s = 0; s < segs; s++) ix.push(0, 1 + s, 1 + (s + 1) % segs);
  for (let r = 0; r < rings - 1; r++) for (let s = 0; s < segs; s++) {
    const A = 1 + r * segs + s, B = 1 + r * segs + (s + 1) % segs, D = A + segs, E = B + segs; ix.push(A, D, B, B, D, E);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals();
  return g;
}

const ray = new THREE.Raycaster();
const DIRS = { front: [0, 0, 1], back: [0, 0, -1], left: [1, 0, 0], right: [-1, 0, 0], top: [0, -1, 0] };

// ----------------------------------------------------------------- builder
export class KartBuilder {
  constructor({ color, quality = 'high', look = null }) { this.look = look; this.section = ''; detail = quality === 'low' ? 0.62 : 1; this.color = color; this.quality = quality; this.bins = {}; this.wheelSpec = null; this.shells = []; }

  // Names the parts that follow, so that a skin can recolour or replace them (skins/wear.js).
  mark(section) { this.section = section; return this; }

  // name: 'paint' | 'glass' | 'lamp:hex' | 'brake:hex' | colour number (trim)
  add(name, g) {
    g = g.clone(); g.deleteAttribute('uv');
    if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]);
    let bin = name, hex = 0xffffff;
    if (typeof name === 'number') { bin = 'trim'; hex = name; }
    else if (name.includes(':')) { const [b, h] = name.split(':'); bin = b; hex = Number(h); }
    (this.bins[bin] ??= []).push(g.userData.keepColor ? g : paintVerts(g, hex)); if (this.look) g.userData = { ...g.userData, part: this.section, tag: name };
    return this;
  }
  both(name, g) { return this.add(name, g).add(name, mirrored(g)); } // same part on left and right

  // Extra options here: x shifts the shell sideways, both mirrors it to the other side.
  shell(o) {
    const s = shell(o); if (o.x) { s.mesh.geometry.translate(o.x, 0, 0); s.mesh.geometry.computeBoundingSphere(); s.mesh.geometry.computeBoundingBox(); }
    for (const [n, g] of s.parts) { if (o.x) g.translate(o.x, 0, 0); if (o.both) this.both(n, g); else this.add(n, g); }
    this.shells.push(s.mesh); return s;
  }

  box(name, w, h, d, x, y, z, { r = 0.04, rx = 0, ry = 0, rz = 0, both = false, segs = 1 } = {}) {
    const g = r <= 0.012 ? new THREE.BoxGeometry(w, h, d) : new RoundedBoxGeometry(w, h, d, segs, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
    g.applyMatrix4(place(x, y, z, rx, ry, rz)); return both ? this.both(name, g) : this.add(name, g);
  }
  // Cylinder along an axis: 'x' | 'y' | 'z'
  cyl(name, r, len, x, y, z, { axis = 'z', r2 = r, segs = 18, both = false, open = false, rx = 0 } = {}) {
    const g = new THREE.CylinderGeometry(r, r2, len, segs, 1, open);
    if (axis === 'x') g.rotateZ(Math.PI / 2); if (axis === 'z') g.rotateX(-Math.PI / 2);
    g.applyMatrix4(place(x, y, z, rx, 0, 0)); return both ? this.both(name, g) : this.add(name, g);
  }
  // Cap, helmet or hair that follows the shared head shape (see driver.js), leaving the face open.
  // Covers above faceY at the front and down to sideY at the sides and back.
  capShell(name, { grow = 0.02, faceY = 0.1, sideY = -0.1, backY = sideY, bulk = 1 } = {}) {
    const p = [], ix = [], U = 26, V = 9;
    const edge = a => { const f = Math.cos(a), k = smooth((f - 0.35) / 0.4), b = smooth((-f - 0.1) / 0.6); return faceY * k + (1 - k) * (sideY + (backY - sideY) * b); }; // a: 0 = front
    for (let v = 0; v <= V + 1; v++) for (let u = 0; u < U; u++) {
      const a = u / U * Math.PI * 2, yb = edge(a), inner = v > V, t = Math.min(v, V) / V;
      const top = Math.PI / 2, lo = Math.asin(clamp(yb / 0.25, -0.98, 0.98)), e = top + (lo - top) * t, y = Math.sin(e), low = Math.max(0, -y);
      const g = inner ? -0.004 : grow, r = Math.cos(e);
      const x = -Math.sin(a) * r * (0.235 * (1 - 0.24 * low * low) + g), z = -Math.cos(a) * r * (0.235 + g);
      p.push(x * bulk, y * (0.25 + g) * bulk, z * bulk);
    }
    for (let v = 0; v <= V; v++) for (let u = 0; u < U; u++) { const a = v * U + u, b = v * U + (u + 1) % U, c = a + U, d = b + U; ix.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); this.add(name, g);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); return { mesh: m };
  }
  // A tapering tube along points: hair locks, trunks, necks, tails, fingers.
  //   radii: numbers spread along the length. flat < 1 squashes it. up = direction of the flat side.
  //   color(i, j): optional colour per ring and side (stripes, checks, spots).
  sweep(name, pts, radii, { segs = 10, sides = 8, flat = 1, up = [0, 1, 0], color = null, both = false } = {}) {
    segs = D(segs, 4); sides = D(sides, 4);
    const cv = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), R = u => { const f = u * (radii.length - 1), i = Math.min(radii.length - 2, Math.floor(f)), k = smooth(f - i); return radii[i] + (radii[i + 1] - radii[i]) * k; };
    const p = [], ix = [], U = new THREE.Vector3(...up), c = new THREE.Vector3(), t = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
    for (let i = 0; i <= segs; i++) {
      cv.getPoint(i / segs, c); cv.getTangent(i / segs, t); a.crossVectors(t, U); if (a.lengthSq() < 1e-4) a.set(1, 0, 0); a.normalize(); b.crossVectors(a, t).normalize(); const r = Math.max(0.0008, R(i / segs));
      for (let j = 0; j < sides; j++) { const q = j / sides * Math.PI * 2, x = Math.cos(q) * r, y = Math.sin(q) * r * flat; p.push(c.x + a.x * x + b.x * y, c.y + a.y * x + b.y * y, c.z + a.z * x + b.z * y); }
    }
    const end = p.length / 3; for (const i of [0, segs]) { cv.getPoint(i / segs, c); p.push(c.x, c.y, c.z); }
    for (let i = 0; i < segs; i++) for (let j = 0; j < sides; j++) { const A = i * sides + j, B = i * sides + (j + 1) % sides, C = A + sides, E = B + sides; ix.push(A, C, B, B, C, E); }
    for (let j = 0; j < sides; j++) { ix.push(end, j, (j + 1) % sides); const o = segs * sides; ix.push(end + 1, o + (j + 1) % sides, o + j); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals();
    return this.tint(name, g, color && ((f, q) => q < segs * sides ? color(Math.floor(q / sides), q % sides) : color(0, 0)), both);
  }
  // A thick bent sheet: ears, scarf ends, capes, aprons. at(u, v) -> [x, y, z], u and v 0..1.
  sheet(name, at, { nu = 6, nv = 4, thick = 0.012, color = null, both = false } = {}) {
    const p = [], ix = [], P = (u, v) => new THREE.Vector3(...at(u, v)), e = 1e-3, W = nv + 1;
    for (const s of [1, -1]) for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
      const u = i / nu, v = j / nv, c = P(u, v), du = P(Math.min(1, u + e), v).sub(P(Math.max(0, u - e), v)), dv = P(u, Math.min(1, v + e)).sub(P(u, Math.max(0, v - e)));
      const edge = i === 0 || j === 0 || i === nu || j === nv ? 0.35 : 1; c.addScaledVector(du.cross(dv).normalize(), s * thick * edge); p.push(c.x, c.y, c.z);
    }
    const o = (nu + 1) * W;
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * W + j, b = a + 1, c = a + W, d = c + 1; ix.push(a, c, b, b, c, d); }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = o + i * W + j, b = a + 1, c = a + W, d = c + 1; ix.push(a, b, c, b, d, c); }
    const rim = (a, b) => ix.push(a, b, a + o, b, b + o, a + o);
    for (let i = 0; i < nu; i++) { rim(i * W, (i + 1) * W); rim((i + 1) * W + nv, i * W + nv); } for (let j = 0; j < nv; j++) { rim(j + 1, j); rim(nu * W + j, nu * W + j + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals();
    return this.tint(name, g, color && ((f, q) => { const k = q % (nu * nv); return color(Math.floor(k / nv), k % nv, q >= nu * nv); }), both);
  }
  // Colour a smooth mesh face by face (pairs of triangles). color(f, quad) -> hex
  tint(name, g, color, both = false) {
    if (!color) return both ? this.both(name, g) : this.add(name, g);
    const h = g.toNonIndexed(), n = h.attributes.position.count, a = new Float32Array(n * 3), c = new THREE.Color();
    for (let i = 0; i < n; i += 3) { c.set(color(i / 3, Math.floor(i / 6))); for (let j = 0; j < 3; j++) a.set([c.r, c.g, c.b], (i + j) * 3); }
    h.setAttribute('color', new THREE.BufferAttribute(a, 3)); h.setIndex([...Array(n).keys()]); h.userData.keepColor = true;
    return both ? this.both(name, h) : this.add(name, h);
  }
  // Egg or ball.
  ball(name, rx, ry, rz, x, y, z, { both = false, segs = 11, rot = [0, 0, 0] } = {}) {
    const g = new THREE.SphereGeometry(1, D(segs, 6), D(segs * 0.7)); g.scale(rx, ry, rz); g.applyMatrix4(place(x, y, z, ...rot)); g.computeVertexNormals();
    return both ? this.both(name, g) : this.add(name, g);
  }
  // Rounded limb between two points; flat < 1 thins it front to back.
  limb(name, a, b, r0, r1 = r0, { both = false, sides = 9, flat = 1 } = {}) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), L = A.distanceTo(B), pts = [];
    for (let i = 0; i <= 4; i++) { const t = i / 4 * Math.PI / 2; pts.push(new THREE.Vector2(Math.max(0.0005, r0 * Math.sin(t)), -r0 * Math.cos(t))); }
    for (let i = 0; i <= 4; i++) { const t = i / 4 * Math.PI / 2; pts.push(new THREE.Vector2(Math.max(0.0005, r1 * Math.cos(t)), L + r1 * Math.sin(t))); }
    const g = new THREE.LatheGeometry(pts, D(sides, 5)); g.scale(1, 1, flat);
    g.applyMatrix4(new THREE.Matrix4().compose(A, new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()), new THREE.Vector3(1, 1, 1)));
    return both ? this.both(name, g) : this.add(name, g);
  }
  // Mudguard: a padded strip bent around a wheel. from/to in degrees, 0 = front, 90 = top, 180 = back.
  fender(name, x, y, z, r, width, { from = 20, to = 160, thick = 0.05, both = true, segs = 12, taper = 0.25, point = 0, tip = null, tipAt = 0.78 } = {}) {
    const p = [], ix = [], K = 10;
    for (let i = 0; i <= segs; i++) {
      const t = i / segs, a = (from + (to - from) * t) * Math.PI / 180, k = (1 - taper * (2 * t - 1) ** 4) * (1 - point * smooth((t - 0.55) / 0.45)) * (i === 0 || i === segs ? 0.8 : 1);
      for (let j = 0; j < K; j++) {
        const b = j / K * Math.PI * 2, c = Math.cos(b), q = Math.sin(b), u = Math.sign(c) * Math.abs(c) ** 0.6 * width / 2 * k, v = Math.sign(q) * Math.abs(q) ** 0.8 * thick * k + thick * 0.8 * (1 - (2 * u / width) ** 2);
        p.push(x + u, y + Math.sin(a) * (r + v), z - Math.cos(a) * (r + v));
      }
    }
    for (let i = 0; i < segs; i++) for (let j = 0; j < K; j++) { const a = i * K + j, b = i * K + (j + 1) % K, c = a + K, d = b + K; ix.push(a, b, c, b, d, c); }
    for (let j = 1; j < K - 1; j++) { ix.push(0, j + 1, j); const o = segs * K; ix.push(o, o + j, o + j + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals();
    const put = (n, G) => both ? this.both(n, G) : this.add(n, G);
    if (!tip) return put(name, g);
    const cut = Math.round(segs * tipAt) * K * 6, ring = segs * K * 6, a = [...ix.slice(0, cut)], b = [...ix.slice(cut, ring)]; // colour the far end without a seam
    for (let i = ring; i < ix.length; i += 3) (ix[i] === 0 ? a : b).push(ix[i], ix[i + 1], ix[i + 2]);
    const A = g.clone(), B = g.clone(); A.setIndex(a); B.setIndex(b); put(name, A); return put(tip, B);
  }
  // Flat board with a rounded outline, given as [x, y] points in its own plane, then placed. Good for fins and wings.
  board(name, pts, thick, x, y, z, { rx = 0, ry = 0, rz = 0, both = false, bevel = 0.012 } = {}) {
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(new THREE.SplineCurve([...pts, pts[0]].map(p => new THREE.Vector2(...p))).getPoints(pts.length * 2 + 2)), { depth: thick, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 1, curveSegments: 1 });
    g.translate(0, 0, -thick / 2); g.applyMatrix4(place(x, y, z, rx, ry, rz));
    return both ? this.both(name, g) : this.add(name, g);
  }
  tube(name, pts, r, { segs = 16, sides = 6, both = false, closed = false } = {}) {
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), closed), D(segs, 6), r, D(sides), closed);
    return both ? this.both(name, g) : this.add(name, g);
  }

  // Lay a flat piece on the body: side = front|back|left|right|top, (u, v) = where.
  // front/back: u = x, v = y. left/right: u = z, v = y. top: u = x, v = z.
  // lift = height above the paint. Points that miss the body are dropped onto the nearest hit depth.
  stick(name, geo, side, u, v, { lift = 0.006, both = false, on = null } = {}) {
    const g = geo.clone(), p = g.attributes.position, dir = new THREE.Vector3(...DIRS[side]), o = new THREE.Vector3(), hits = [];
    const targets = on ? [on.mesh] : this.shells;
    for (let i = 0; i < p.count; i++) {
      const a = p.getX(i), b = p.getY(i), up = p.getZ(i) + lift;
      if (side === 'front') o.set(u - a, v + b, -9); else if (side === 'back') o.set(u + a, v + b, 9);
      else if (side === 'left') o.set(-9, v + b, u + a); else if (side === 'right') o.set(9, v + b, u - a); else o.set(u + a, 9, v - b);
      ray.set(o, dir); const h = ray.intersectObjects(targets, false)[0];
      hits.push([o.clone(), h ? h.distance : null, up]);
    }
    const ok = hits.filter(h => h[1] !== null).map(h => h[1]), mean = ok.length ? Math.max(...ok) : 9;
    hits.forEach(([q, d, up], i) => { q.addScaledVector(dir, (d ?? mean) - up); p.setXYZ(i, q.x, q.y, q.z); });
    // keep faces pointing outward
    g.computeVertexNormals();
    let s = 0; const nn = g.attributes.normal; for (let i = 0; i < nn.count; i++) s += nn.getX(i) * dir.x + nn.getY(i) * dir.y + nn.getZ(i) * dir.z;
    if (s > 0) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]]; g.computeVertexNormals(); }
    return both ? this.both(name, g) : this.add(name, g);
  }

  // Where effects attach (kart space, +x side): { exhaust: [x, y, z], length, height }
  anchors(rig) { this.rig = rig; return this; }

  // Wheels: x = half track (xFront for a different front track), front/back z, r radius, width, spokes, rim colour.
  wheels(spec) { this.wheelSpec = { r: 0.38, rBack: spec.r ?? 0.38, width: 0.3, spokes: 5, rim: COLORS.white, hub: this.color, ...spec }; return this; }

  // Everything built so far as one plain mesh (used for driver parts).
  mesh() { if (this.look) dress(this); const m = new THREE.Mesh(mergeGeometries(Object.values(this.bins).flat()), materials(this.color, this.quality).trim); m.castShadow = true; m.receiveShadow = true; return m; }

  build(driver = null) {
    if (this.look) dress(this);
    const mats = this.look ? dressMaterials(this.look, materials(this.color, this.quality), this.quality) : materials(this.color, this.quality), group = new THREE.Group(), body = new THREE.Group(); group.add(body);
    let brakeMaterial = null;
    for (const [bin, gs] of Object.entries(this.bins)) {
      let mat = mats[bin]; if (bin === 'brake') mat = brakeMaterial = mats.brake.clone();
      const g = mergeGeometries(gs); if (bin === 'paint' || bin === 'glass') g.deleteAttribute('color');
      const m = new THREE.Mesh(g, mat); m.name = bin; m.castShadow = bin !== 'lamp' && bin !== 'brake'; m.receiveShadow = bin === 'paint' || bin === 'trim'; body.add(m); if (this.look) live(m);
    }
    const s = this.look ? { ...this.wheelSpec, ...this.look.wheels } : this.wheelSpec, wheels = [];
    const gf = wheelGeometry(s, s.r, s.width), gb = s.rBack === s.r && !s.widthBack ? gf : wheelGeometry(s, s.rBack, s.widthBack ?? s.width);
    for (const [sx, z, r, g] of [[-1, s.front, s.r, gf], [1, s.front, s.r, gf], [-1, s.back, s.rBack, gb], [1, s.back, s.rBack, gb]]) {
      const steer = new THREE.Group(), spin = new THREE.Mesh(g, mats.trim); // steer.rotation.y turns it, spin.rotation.x rolls it
      steer.position.set(sx * (z === s.front ? s.xFront ?? s.x : s.x), r, z); if (sx < 0) { const flip = new THREE.Group(); flip.rotation.y = Math.PI; flip.add(spin); steer.add(flip); spin.userData.flip = -1; } else { steer.add(spin); spin.userData.flip = 1; }
      spin.castShadow = true; group.add(steer); wheels.push({ steer, spin, radius: r, restY: r });
    }
    if (driver) body.add(driver.group);
    return {
      group, body, wheels, driver, rig: { exhaust: [0.34, 0.47, 1.12], rearWheel: [s.x, s.rBack, s.back], halfWidth: s.x + (s.widthBack ?? s.width) / 2, ...this.rig }, // wheels: [front-left, front-right, back-left, back-right]
      setBrake(on) { brakeMaterial?.color.setScalar(on ? 1 : 0.55); },
      setSteer(a) { wheels[0].steer.rotation.y = wheels[1].steer.rotation.y = a; }, // + turns left
      roll(metres) { for (const w of wheels) w.spin.rotation.x -= w.spin.userData.flip * metres / w.radius; },
      dispose() { group.traverse(o => o.geometry?.dispose()); brakeMaterial?.dispose(); driver?.dispose?.(); },
    };
  }
}

function place(x, y, z, rx = 0, ry = 0, rz = 0) { return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1)); }

export function mirrored(g) {
  g = g.clone(); if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]);
  g.scale(-1, 1, 1); const ix = g.index.array;
  for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]];
  return g;
}

// Outer face of the wheel points to +X.
function wheelGeometry(s, R, W) {
  const parts = [], h = W / 2, rr = R * (s.rimSize ?? 0.66);
  const lathe = (pts, hex, segs = 20) => { const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), D(segs, 12)); g.rotateZ(-Math.PI / 2); g.deleteAttribute('uv'); parts.push(paintVerts(g, hex)); };
  const c = Math.min(0.07, h * 0.6);
  lathe([[rr * 0.7, -h], [R - c, -h], [R - c * 0.3, -h + c * 0.3], [R, -h + c], [R, h - c], [R - c * 0.3, h - c * 0.3], [R - c, h], [rr * 1.04, h + 0.004], [rr, h - 0.03]], s.tyre ?? COLORS.rubber);
  lathe([[rr * 1.05, h + 0.006], [rr * 0.99, h + 0.014], [rr * 0.9, h - 0.01], [rr * 0.86, h - 0.08]], s.rim);  // rim lip
  lathe([[rr * 0.9, h - 0.08], [0.001, h - 0.08]], s.well ?? COLORS.dark, 18);
  const n = s.spokes;
  for (let i = 0; i < n; i++) {
    const g = new THREE.BoxGeometry(0.05, rr * 0.86, s.spokeWidth ?? rr * 0.3); g.translate(h - 0.035, rr * 0.48, 0); g.rotateX(i / n * Math.PI * 2); g.deleteAttribute('uv');
    parts.push(paintVerts(g, s.rim));
  }
  lathe([[rr * 0.27, h - 0.05], [rr * 0.27, h - 0.005], [rr * 0.2, h + 0.018], [0.001, h + 0.022]], s.hub, 16);
  for (const [r0, r1, hex, out = 0.01] of s.rings ?? []) lathe([[r1 * R, h + out], [r0 * R, h + out]], hex, 24); // painted rings on the tyre, from r0 to r1 of its size
  return mergeGeometries(parts.map(g => { if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]); return g; }));
}
