// Trees and undergrowth. Crowns are clumps of leaves: lumpy faceted shapes, light above, dark and cool below, with hidden faces removed.
import { THREE, G, paint, join, rng, shade, tube, log, V, move } from './build.js';
const mark = (g, k) => { const n = g.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, n.getX(i) * k, n.getY(i) * k, n.getZ(i) * k); return g; };
export const tree = list => join(list.map((g, i) => (g.userData.leaf ? g : mark(g, 0.5)))); // bark gets short normals, see leafmat.js
const C = h => new THREE.Color(h), hash3 = (x, y, z, s) => { const v = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + s * 53.3) * 43758.5453; return v - Math.floor(v); };

// clumps: [x, y, z, rx, ry, rz, detail = 1]; pal: { dark, mid, light }
export function leaves(clumps, pal, seed, { lump = 0.15, flat = 0.66, soft = 0.88, tuft = 0.08 } = {}) {
  const P = [], N = [], K = [], r = rng(seed), dark = C(pal.dark), mid = C(pal.mid), light = C(pal.light), c = new THREE.Color();
  let lo = 1e9, hi = -1e9, cx = 0, cz = 0; for (const b of clumps) { lo = Math.min(lo, b[1] - b[4] * flat); hi = Math.max(hi, b[1] + b[4]); cx += b[0] / clumps.length; cz += b[2] / clumps.length; }
  const inside = (p, me) => clumps.some((b, i) => { if (i === me) return false; const dy = p.y - b[1]; return ((p.x - b[0]) / b[3]) ** 2 + (dy / (dy < 0 ? b[4] * flat : b[4])) ** 2 + ((p.z - b[2]) / b[5]) ** 2 < 0.88; });
  const a = [V(0, 0, 0), V(0, 0, 0), V(0, 0, 0)], fn = V(0, 0, 0), e1 = V(0, 0, 0), e2 = V(0, 0, 0), rn = V(0, 0, 0);
  const tips = [0, 0, 0];
  clumps.forEach((b, bi) => {
    const g = new THREE.IcosahedronGeometry(1, b[6] ?? 1), p = g.attributes.position;
    for (let i = 0; i < p.count; i += 3) {
      for (let j = 0; j < 3; j++) { a[j].fromBufferAttribute(p, i + j); const h = hash3(Math.round(a[j].x * 50), Math.round(a[j].y * 50), Math.round(a[j].z * 50), seed + bi * 7), t3 = [Math.abs(a[j].x), Math.abs(a[j].y), Math.abs(a[j].z)].sort((u, v) => u - v), tip = t3[0] < 0.01 && t3[2] < 0.87; tips[j] = tip ? 0.06 : -0.03; const k = (tip ? 1 + tuft * (0.55 + h * 0.9) : 1 - tuft * 0.55) + (h - 0.5) * lump; a[j].multiplyScalar(k); if (a[j].y < 0) a[j].y *= flat; a[j].set(b[0] + a[j].x * b[3], b[1] + a[j].y * b[4], b[2] + a[j].z * b[5]); }
      if (a.every(q => inside(q, bi))) continue;
      e1.copy(a[1]).sub(a[0]); e2.copy(a[2]).sub(a[0]); fn.copy(e1).cross(e2).normalize(); const jit = r(-0.05, 0.05);
      for (let j = 0; j < 3; j++) {
        const q = a[j]; rn.set((q.x - b[0]) / b[3], (q.y - b[1]) / b[4], (q.z - b[2]) / b[5]).normalize(); rn.lerp(fn, 1 - soft); rn.y += 0.12; rn.normalize();
        const ho = Math.hypot(q.x - cx, q.z - cz) / 5, t = 0.42 * (fn.y * 0.4 + rn.y * 0.6) + 0.55 * ((q.y - lo) / (hi - lo)) + 0.05 + 0.08 * Math.min(1, ho) + jit + tips[j];
        t < 0.45 ? c.copy(dark).lerp(mid, Math.max(0, t) / 0.45) : c.copy(mid).lerp(light, Math.min(1, (t - 0.45) / 0.5));
        P.push(q.x, q.y, q.z); N.push(rn.x, rn.y, rn.z); K.push(c.r, c.g, c.b);
      }
    }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.userData.leaf = true; return g;
}
export const LP = {
  oak: { dark: 0x246b3a, mid: 0x4fa638, light: 0x9ad24a }, oak2: { dark: 0x2c7a3f, mid: 0x5fb43c, light: 0xabd94f }, birch: { dark: 0x4f9638, mid: 0x86c244, light: 0xcbe768 },
  old: { dark: 0x1f5f3c, mid: 0x3f943c, light: 0x8fce4c }, autumn: { dark: 0xb8482e, mid: 0xf08a32, light: 0xffc94a }, red: { dark: 0x9c3530, mid: 0xe25a3c, light: 0xffa04a }, willow: { dark: 0x3f8a44, mid: 0x7fc04a, light: 0xc8e468 },
};
const bark = 0x9a6a48, barkD = 0x6b4632;
const trunk = (h, r, lean, seg = 6, c = bark, d = barkD) => tube([V(0, -0.6, 0), V(0, 0.5, 0), V(lean * 0.35, h * 0.5, 0), V(lean, h, 0)], [r * 1.75, r * 1.12, r * 0.85, r * 0.55], seg, c, d);
const limb = (a, b, r, c = bark) => tube([a, b], [r, r * 0.55], 4, c);

export const oak = (seed, pal = LP.oak, w = 1) => tree([
  trunk(6, 0.46, 0.3), limb(V(0.1, 3.4, 0), V(2.4 * w, 6, 0.7), 0.24), limb(V(0.1, 3.1, 0), V(-2.2 * w, 5.6, -0.6), 0.24),
  leaves([[0.2, 8.3, 0, 3.3 * w, 2.9, 3.2 * w], [2.5 * w, 6.5, 1.3, 2.3, 1.8, 2.2], [-2.4 * w, 6.3, 0.2, 2.4, 1.8, 2.3], [0.5, 6.7, -2.5 * w, 2.2, 1.8, 2.1, 0], [-0.8, 6.2, 2.5 * w, 1.9, 1.5, 1.8, 0], [1.6, 9.6, -1.5, 1.7, 1.5, 1.7, 0], [-1.7, 9.4, 1.2, 1.7, 1.5, 1.7, 0]], pal, seed)]);
export const oakTall = (seed, pal = LP.oak2) => tree([
  trunk(7.5, 0.42, -0.4), limb(V(-0.1, 4.2, 0), V(1.9, 7.2, 0.4), 0.2),
  leaves([[-0.5, 11, 0.2, 2.4, 2.6, 2.3], [0.6, 8.6, 0.5, 3, 2.2, 2.8], [-1.9, 7.3, -0.9, 2, 1.6, 1.9, 0], [1.6, 6.6, 1.2, 1.9, 1.4, 1.8, 0], [-1.6, 9.4, 1.4, 1.7, 1.5, 1.6, 0], [1.5, 10.2, -1.2, 1.6, 1.4, 1.6, 0]], pal, seed)]);
export const maple = (seed, pal) => tree([
  trunk(4.6, 0.33, 0.25), limb(V(0.1, 2.6, 0), V(-1.4, 4.8, 0.8), 0.16),
  leaves([[0.1, 7.2, 0, 2.1, 2.6, 2.1], [1.1, 5.4, 0.7, 1.9, 1.6, 1.8], [-1.3, 5.3, 0.4, 1.9, 1.7, 1.8, 0], [0, 5.2, -1.4, 1.8, 1.6, 1.8, 0], [0.9, 8.3, -0.7, 1.1, 1.1, 1.1, 0]], pal, seed)]);
export const oldTree = seed => tree([
  tube([V(0, -0.8, 0), V(0, 0.4, 0), V(0.3, 2.6, 0.1), V(0.1, 5.4, 0)], [1.9, 1.2, 0.95, 0.8], 9, 0x8f6c50, 0x5d4636, { lobes: 3, amp: [0.8, 0.5, 0.1, 0] }),
  limb(V(0.2, 4.4, 0), V(4.4, 7.6, 1), 0.5, 0x8f6c50), limb(V(0, 4.2, 0), V(-4.2, 7.2, -0.6), 0.5, 0x8f6c50), limb(V(0, 4.6, 0), V(0.4, 7.4, -3.8), 0.42, 0x8f6c50),
  leaves([[0.2, 10.4, 0.3, 4.4, 2.8, 4.2, 1], [4.6, 8.4, 1.2, 3.2, 2, 3], [-4.4, 8.2, -0.8, 3.3, 2, 3.1], [0.6, 8.3, -4, 3, 1.9, 2.9], [-0.9, 8.1, 4.1, 2.9, 1.8, 2.8, 0], [2.9, 9.4, -2.4, 2.4, 1.8, 2.3, 0], [-2.8, 9.6, 2.2, 2.5, 1.8, 2.4, 0]], LP.old, seed)]);
const pale = 0xf3ead9;
export const birch = seed => { const r = rng(seed), p = [V(0, -0.5, 0), V(0.05, 3, 0), V(0.3, 6.5, 0.1), V(0.15, 10, 0)], out = [tube(p, [0.24, 0.17, 0.13, 0.06], 6, pale, 0xc9bca8)];
  for (let i = 0; i < 7; i++) { const y = 0.8 + i * 0.85, a = r(0, 6.28); out.push(G.box(0.2, r(0.07, 0.16), 0.05, 0x40383c).translate(0, 0, 0.17 - y * 0.008).rotateY(a).translate(y * 0.025, y, 0)); }
  out.push(leaves([[0.2, 9.9, 0, 1.2, 1.9, 1.2, 1], [0.8, 7.7, 0.4, 1.5, 1.3, 1.4, 1], [-0.9, 6.9, -0.4, 1.4, 1.1, 1.3, 0], [0.5, 5.8, -0.8, 1.2, 0.9, 1.1, 0], [-0.7, 8.6, 0.7, 1.2, 1, 1.2, 0], [0.4, 5, 0.7, 0.9, 0.7, 0.9, 0]], LP.birch, seed, { lump: 0.25 })); return tree(out); };
// Pine: drooping star-shaped skirts, irregular, each darker underneath.
export function pine(seed, H = 15, tiers = 6, pts = 7, under = true) {
  const r = rng(seed), out = [under ? tube([V(0, -0.6, 0), V(0, H * 0.3, 0), V(0, H * 0.9, 0)], [0.48, 0.3, 0.08], 6, 0x8f5a40, 0x5d3c30) : tube([V(0, -0.6, 0), V(0, H * 0.35, 0)], [0.45, 0.3], 4, 0x8f5a40, 0x5d3c30)], P = [], K = [], c = new THREE.Color();
  const top = C(0x5fb568), mid = C(0x2b7d53), deep = C(0x134a3c); const push = (...v) => { for (const [p, k] of v) { P.push(p.x, p.y, p.z); c.copy(k).multiplyScalar(0.92 + 0.16 * hash3(p.x, p.y, p.z, 1)); K.push(c.r, c.g, c.b); } };
  for (let t = 0; t < tiers; t++) {
    const f = t / tiers, y = H * (0.2 + 0.73 * Math.pow(f, 0.92)), R = H * 0.235 * Math.pow(1 - f, 0.8) + 0.35, hh = H * 0.22 * (1 - f * 0.35), o = r(0, 6), ox = r(-0.12, 0.12) * R, apex = V(0, Math.min(H * 1.02, y + hh), 0), rim = [], n = pts * 2, tone = mid.clone().lerp(top, 0.18 + 0.5 * f);
    for (let i = 0; i < n; i++) { const a = o + (i / n) * 6.28318, tip = i % 2 === 0, q = R * (tip ? r(0.94, 1.14) : 0.66); rim.push([V(ox + Math.cos(a) * q, y - (tip ? R * r(0.16, 0.3) : -R * 0.05), Math.sin(a) * q), tip ? top.clone().lerp(tone, 0.35) : mid]); }
    for (let i = 0; i < n; i++) { const a = rim[i], b = rim[(i + 1) % n]; push([apex, tone], b, a); if (under) push([V(ox * 0.5, y + R * 0.12, 0), deep], [a[0], deep], [b[0], deep]); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.computeVertexNormals();
  const nn = g.attributes.normal, v = V(0, 0, 0), w = V(0, 0, 0); for (let i = 0; i < nn.count; i++) { v.fromBufferAttribute(nn, i); if (v.y > 0) { w.set(P[i * 3], 1.2, P[i * 3 + 2]).normalize(); v.lerp(w, 0.45).normalize(); nn.setXYZ(i, v.x, v.y, v.z); } }
  mark(g, 0.75).userData.leaf = true; out.push(g); return tree(out);
}
// Leans toward +x and spreads high above: planted beside the road it makes the green corridor.
export const arch = (seed, pal) => tree([
  tube([V(0, -0.8, 0), V(0, 0.6, 0), V(0.5, 4.5, 0), V(1.7, 8.2, 0.2), V(3.6, 11, 0)], [1, 0.62, 0.48, 0.38, 0.2], 7, bark, barkD), limb(V(0.9, 6, 0), V(-2.3, 10.7, 0.9), 0.24), limb(V(1.4, 7.6, 0), V(2.4, 11.6, 2.8), 0.2),
  leaves([[4.6, 12.4, 0, 3.4, 2.2, 3.1], [1.2, 13.4, 0.4, 3.3, 2.5, 3.1], [-2.4, 11.2, 0.9, 2.7, 2.1, 2.6], [2.6, 11.9, 3, 2.4, 1.7, 2.3, 0], [2, 12, -2.9, 2.5, 1.8, 2.3, 0], [6.6, 11.9, 1.6, 2, 1.4, 1.9, 0], [-1, 13.3, -1.9, 2, 1.6, 1.9, 0]], pal, seed)]);
// Willow: soft dome with hanging strands (double-sided card material).
export function willow(seed) {
  const r = rng(seed), P = [], K = [], a0 = C(LP.willow.mid), a1 = C(LP.willow.light), d = C(LP.willow.dark), c = new THREE.Color(), push = (x, y, z, k) => { P.push(x, y, z); K.push(k.r, k.g, k.b); };
  for (let i = 0; i < 46; i++) { const a = (i / 46) * 6.283 * 3 + r(-0.1, 0.1), R = [2.2, 3.1, 3.7][i % 3] * r(0.92, 1.08), y = [6.4, 5.9, 5.3][i % 3], L = r(2.8, 4.4), w = 0.42, cx = Math.cos(a), cz = Math.sin(a), o = R + 0.35; c.copy(a0).lerp(a1, r(0, 0.6));
    push(cx * R - cz * w, y, cz * R + cx * w, d); push(cx * R + cz * w, y, cz * R - cx * w, d); push(cx * o + cz * w * 0.7, y - L * 0.55, cz * o - cx * w * 0.7, c);
    push(cx * R - cz * w, y, cz * R + cx * w, d); push(cx * o + cz * w * 0.7, y - L * 0.55, cz * o - cx * w * 0.7, c); push(cx * o - cz * w * 0.7, y - L * 0.55, cz * o + cx * w * 0.7, c);
    push(cx * o - cz * w * 0.7, y - L * 0.55, cz * o + cx * w * 0.7, c); push(cx * o + cz * w * 0.7, y - L * 0.55, cz * o - cx * w * 0.7, c); push(cx * (o + 0.05), y - L, cz * (o + 0.05), a1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.computeVertexNormals(); const n = g.attributes.normal; for (let i = 0; i < n.count; i++) { const x = P[i * 3], z = P[i * 3 + 2], l = Math.hypot(x, z) || 1; n.setXYZ(i, (x / l) * 0.8, 0.6, (z / l) * 0.8); }
  return [g, tree([trunk(6, 0.5, 0.3, 6, 0x8d7055), leaves([[0.2, 6.9, 0, 3.7, 2.2, 3.6], [1.4, 7.9, 0.6, 2.2, 1.7, 2.1, 0], [-1.7, 7.7, -0.6, 2, 1.5, 2, 0]], LP.willow, seed)])];
}
// ---- cheap versions for the depth of the forest
export const farRound = (seed, pal) => tree([tube([V(0, -0.8, 0), V(0.1, 5, 0)], [0.55, 0.3], 4, bark, barkD), leaves([[0.2, 7.9, 0, 3.7, 3.2, 3.5, 1], [2.2, 6.2, 1, 2.2, 1.7, 2.1, 0], [-2.1, 6.1, -0.9, 2.3, 1.7, 2.2, 0]], pal, seed, { flat: 0.75, tuft: 0.05, lump: 0.12 })]);
export const farTall = (seed, pal) => tree([tube([V(0, -0.8, 0), V(0, 6, 0)], [0.4, 0.24], 4, bark, barkD), leaves([[0, 9, 0, 2.5, 3.4, 2.4, 1], [1.1, 6.6, 0.9, 1.8, 1.5, 1.8, 0], [-1.2, 8, -0.8, 1.7, 1.5, 1.7, 0]], pal, seed, { flat: 0.8, tuft: 0.05, lump: 0.12 })]);
export const farPine = seed => pine(seed, 15, 5, 5, false);

export const deepRound = (seed, pal) => tree([tube([V(0, -0.8, 0), V(0, 5, 0)], [0.6, 0.3], 3, bark, barkD), leaves([[0.2, 8.2, 0, 3.5, 3, 3.4, 0], [1.9, 6.4, 1.1, 2.6, 2, 2.5, 0], [-1.8, 6.5, -1, 2.7, 2.1, 2.6, 0]], pal, seed, { flat: 0.75, soft: 1, lump: 0.1 })]);
export const deepPine = seed => pine(seed, 16, 4, 4, false);

// ---- undergrowth
export function cards(list) { // [[ax,ay,az, bx,by,bz, cx,cy,cz, base, tip]]
  const P = [], K = [], N = []; for (let t of list) { if ((t[5] - t[2]) * (t[6] - t[0]) - (t[3] - t[0]) * (t[8] - t[2]) < 0) t = [...t.slice(3, 6), ...t.slice(0, 3), ...t.slice(6)]; for (let i = 0; i < 9; i++) P.push(t[i]); // top side is the front
     const a = C(t[9]), b = C(t[10]); K.push(a.r, a.g, a.b, a.r, a.g, a.b, b.r, b.g, b.b); for (let i = 0; i < 3; i++) N.push(0, 1, 0); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); return g;
}
const blade = (r, x, z, h, w, a, lean, base, tip) => { const c = Math.cos(a), s = Math.sin(a); return [x - s * w, -0.08, z + c * w, x + s * w, -0.08, z - c * w, x + c * lean, h, z + s * lean, base, tip]; };
export const tuft = (seed, n = 7, h = 0.7, base = 0x3f8f3a, tip = 0xa8dc55) => { const r = rng(seed); return cards(Array.from({ length: n }, (_, i) => blade(r, r(-0.25, 0.25), r(-0.25, 0.25), h * r(0.6, 1.15), 0.09, i * 2.4, r(0.15, 0.45), base, tip))); };
export const fern = seed => { const r = rng(seed), L = []; for (let i = 0; i < 8; i++) { const a = i * 0.785 + r(-0.2, 0.2), c = Math.cos(a), s = Math.sin(a), l = r(0.85, 1.25), h = r(0.45, 0.7), w = 0.15, m = l * 0.45; L.push([0, 0, 0, c * m - s * w, h, s * m + c * w, c * m + s * w, h, s * m - c * w, 0x2c7a3f, 0x4fa23c]); L.push([c * m - s * w, h, s * m + c * w, c * m + s * w, h, s * m - c * w, c * l, h * 0.62, s * l, 0x4fa23c, 0x9ad24a]); } return cards(L); };
export const flowers = (seed, col, n = 3) => { // little cups of petals on stems, closed so they catch the sun from every side
  const r = rng(seed), o = []; for (let i = 0; i < n; i++) { const x = [-0.3, 0.32, 0.02][i % 3] + r(-0.08, 0.08), z = [0.1, 0.18, -0.34][i % 3] + r(-0.08, 0.08), h = r(0.34, 0.6), q = r(0.13, 0.18), g = new THREE.ConeGeometry(q, 0.17, 5, 1, true).rotateX(Math.PI).translate(x, h + 0.05, z), t = paint(new THREE.CircleGeometry(q * 0.98, 5, Math.PI / 2).rotateX(-Math.PI / 2).translate(x, h + 0.12, z), i % 3 ? 0xfff3c4 : col); const N = g.attributes.normal; for (let j = 0; j < N.count; j++) N.setXYZ(j, N.getX(j) * 0.6, 0.75, N.getZ(j) * 0.6); o.push(paint(g, col, shade(col, -0.12)), t, cards([blade(r, x, z, h, 0.035, r(0, 6), 0, 0x3f8f3a, 0x74bf3f)])); }
  return join(o); };
export const reeds = seed => { const r = rng(seed), L = []; for (let i = 0; i < 9; i++) L.push(blade(r, r(-0.5, 0.5), r(-0.4, 0.4), r(1.3, 2.2), 0.07, r(0, 6.28), r(0.1, 0.5), 0x3f7f3c, 0xb5d65a)); for (const [x, z, h] of [[0.2, 0.1, 1.9], [-0.3, 0.2, 1.6]]) L.push([x - 0.03, 0, z, x + 0.03, 0, z, x, h, z, 0x6f9a42, 0x6f9a42]); const o = [cards(L)]; for (const [x, z, h] of [[0.2, 0.1, 1.9], [-0.3, 0.2, 1.6]]) o.push(tube([V(x, h - 0.1, z), V(x, h + 0.35, z)], [0.08, 0.07], 4, 0x7a4a2c, null, { cap: true })); return join(o); };
export const bush = (seed, pal) => leaves([[0, 0.6, 0, 1.15, 0.95, 1.05, 0], [0.9, 0.4, 0.35, 0.85, 0.7, 0.8, 0], [-0.8, 0.35, 0.45, 0.8, 0.62, 0.8, 0]], pal, seed, { flat: 0.5, soft: 1, lump: 0.12 });
export const rock = (seed, det = 1, moss = true) => { // squashed, chipped, mossy on top
  const g = new THREE.IcosahedronGeometry(1, det), p = g.attributes.position, K = [], a = V(0, 0, 0), c = new THREE.Color(), hi = C(0xb0aab4), lo = C(0x6d6878), m1 = C(0x7fae45), m0 = C(0x5a8f3a);
  for (let i = 0; i < p.count; i++) { a.fromBufferAttribute(p, i); const h = hash3(Math.round(a.x * 50), Math.round(a.y * 50), Math.round(a.z * 50), seed); a.multiplyScalar(0.82 + h * 0.42); a.y = a.y * 0.75; if (a.y > 0.52) a.y = 0.52 + (a.y - 0.52) * 0.3; p.setXYZ(i, a.x, a.y, a.z); }
  g.computeVertexNormals(); const n = g.attributes.normal;
  for (let i = 0; i < p.count; i += 3) { const u = n.getY(i), t = Math.max(0, Math.min(1, u * 0.6 + 0.45)); for (let j = 0; j < 3; j++) { c.copy(lo).lerp(hi, t); if (moss && u > 0.55) c.copy(m0).lerp(m1, Math.min(1, (p.getY(i + j) + 0.1) * 1.2)); K.push(c.r, c.g, c.b); } }
  g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); return g; };
export const mushrooms = (seed, cap = 0xff6b57) => { const r = rng(seed), o = []; for (let i = 0; i < 3; i++) { const h = [0.72, 0.5, 0.36][i], R = h * 0.62, x = [0, 0.55, -0.42][i], z = [0, 0.25, 0.4][i]; o.push(tube([V(x, -0.1, z), V(x + 0.03, h, z)], [h * 0.17, h * 0.13], 5, 0xfff3dc, 0xd9c4a0), G.lathe([[R, h * 0.86], [R * 0.8, h * 1.12], [R * 0.4, h * 1.32], [0, h * 1.36]], 7, cap, shade(cap, -0.25)).translate(x + 0.03, 0, z), G.lathe([[0, h * 0.95], [R, h * 0.86]], 6, 0xf7e2c0).translate(x + 0.03, 0, z)); for (let j = 0; j < 3; j++) o.push(paint(new THREE.CircleGeometry(R * 0.15, 5).rotateX(-Math.PI / 2), 0xfff8ea).rotateZ(-0.72).translate(R * 0.63, h * 1.25, 0).rotateY(j * 2.1 + i).translate(x + 0.03, 0, z)); } return join(o); };
export const stump = seed => join([tube([V(0, -0.4, 0), V(0, 0.15, 0), V(0, 0.75, 0)], [0.85, 0.56, 0.5], 9, bark, barkD, { lobes: 4, amp: [0.5, 0.2, 0] }), G.cyl(0.5, 0.5, 0.02, 9, 0xe0b47c).translate(0, 0.74, 0), G.cyl(0.26, 0.26, 0.02, 7, 0xc08c55).translate(0, 0.755, 0)]);
