// The ice cave: the road runs through a glacier. Inside is drawn with its own light, so it glows and is never dark.
import { C, mix, hash, clamp, Faces, crystal, cluster, icicle, rock, G, join, rng, THREE } from './bits.js';
export function cave(k, s0, s1) {
  const { T, L } = k, low = k.quality === 'low', M = 14, step = low ? 6.5 : 4.6, n = Math.round((s1 - s0) / step), R = T.wall + 2.7, H = 11.5, r = rng(77), rows = [];
  const lampAt = s => 0.5 + 0.5 * Math.sin(s * 0.062 + 0.8), at = (c, d, y) => [c.x - Math.cos(c.h) * d, c.y + y, c.z + Math.sin(c.h) * d];
  for (let i = 0; i <= n; i++) {
    const s = s0 + ((s1 - s0) * i) / n, c = T.at(s), end = Math.min(i, n - i), full = clamp(end / 4), IN = [], OUT = [];
    for (let j = 0; j <= M; j++) {
      const a = (j / M) * Math.PI, ca = Math.cos(a), sa = Math.sin(a), lump = end ? (hash(i, j) - 0.5) * 1.7 : 0;
      IN.push(at(c, ca * (R + Math.max(-0.9, lump)), Math.pow(sa, 0.72) * (H + lump * 1.3 + Math.sin(s * 0.09) * 1.1) - 0.7));
      const big = hash(Math.floor(i / 1.5), j) * 3.6 * full, w = R + 2.6 + (5 + 7 * Math.abs(ca)) * full + big * 0.6, d = ca * w, p = T.at(s, d), g = L.terrainY(p.x, p.z) - c.y - 1.6, up = Math.pow(sa, 0.8);
      OUT.push(at(c, d, g * (1 - Math.min(1, sa * 1.8)) + up * (H + 2.6 + (3.2 + 4 * Math.sin(i * 0.33 + 0.6) ** 2) * full + big)));
    }
    rows.push({ s, c, IN, OUT });
  }
  const inner = new Faces(), outer = new Faces();
  for (let i = 0; i < n; i++) for (let j = 0; j < M; j++) {
    const A = rows[i], B = rows[i + 1], mid = A.c, y = Math.sin(((j + 0.5) / M) * Math.PI), glow = lampAt(A.s), side = j < M / 2 ? 0 : 1, q = [A.IN[j], B.IN[j], B.IN[j + 1], A.IN[j + 1]], want = [mid.x - q[0][0], mid.y + 4 - q[0][1], mid.z - q[0][2]];
    for (const [a, b, c, h] of [[0, 1, 2, 0], [0, 2, 3, 1]]) { const f = hash(i + h * 0.37, j); let col = mix(C.iceDeep, C.iceMid, f * 0.75 + (1 - y) * 0.35); col = mix(col, (i + side * 3) % 9 < 4 ? C.violet : 0x35c8e8, 0.6 * glow * f + 0.15); if (y > 0.93 && i % 6 === 2) col = mix(0xdffaff, col, f * 0.35); col = mix(col, 0xe4fbff, f > 0.86 ? 0.5 : 0); if (i < 2 || i > n - 3) col = mix(col, C.snow, 0.35); inner.tri(q[a], q[b], q[c], mix(col, 0x3a4fc0, 0.22), want); }
    const o = [A.OUT[j], B.OUT[j], B.OUT[j + 1], A.OUT[j + 1]], away = [o[0][0] - mid.x, o[0][1] - mid.y + 2, o[0][2] - mid.z], ice = v => (v.y > 0.56 ? mix(C.snow, C.snowMid, hash(i, j) * 0.8) : mix(C.iceMid, v.y > 0.25 ? C.snowMid : C.iceDeep, 0.25 + hash(j, i) * 0.45)); outer.quad(o[0], o[1], o[2], o[3], ice, away);
  }
  for (const [i, e] of [[0, -1], [n, 1]]) { const A = rows[i], f = [Math.sin(A.c.h) * e, 0, Math.cos(A.c.h) * e]; for (let j = 0; j < M; j++) outer.quad(A.IN[j], A.IN[j + 1], A.OUT[j + 1], A.OUT[j], j % 2 ? C.ice : mix(C.ice, C.iceMid, 0.55), f);
    for (let j = 2; j < M - 1; j++) for (const u of [0, 0.5]) { const p = A.IN[j], q = A.IN[Math.min(M, j + 1)], x = p[0] + (q[0] - p[0]) * u, y = p[1] + (q[1] - p[1]) * u, z = p[2] + (q[2] - p[2]) * u; k.add(icicle(0.34 + 0.2 * hash(j, u), 1.5 + 2.3 * hash(j, u + 1, i)), x + f[0] * 0.4, y + 0.4, z + f[2] * 0.4, 0, 'shiny'); }
    for (const g of [1, -1]) { const p = T.at(A.s + e * 2.5, g * (T.wall + 4.6)); k.add(cluster(6, 1.5, 8.5, C.ice, C.iceDeep, 5 + i + g), p.x, p.y - 0.8, p.z, 0, 'glow'); k.add(rock(5, 4.5, 5, i + g), p.x - f[0] * 3 - Math.cos(A.c.h) * g * 3.4, p.y - 1, p.z - f[2] * 3 + Math.sin(A.c.h) * g * 3.4, 0, 'ground'); } }
  k.add(inner.geo(), 0, 0, 0, 0, 'glow'); k.add(outer.geo(), 0, 0, 0, 0, 'ground');
  // crystals at the foot of the walls and icicles above
  const kinds = [[0x9ff3ff, 0x1c78d8], [0xc9b4ff, 0x5a35c8], [0xb8fff0, 0x1b9fb8]];
  for (let s = s0 + 7, i = 0; s < s1 - 5; s += low ? 9 : 6, i++) { const e = i % 2 ? 1 : -1, p = T.at(s, e * (T.wall + 2.7)), [a, b] = kinds[Math.floor(i / 3) % 3], big = i % 4 === 1; k.add(cluster(low ? 4 : 5, big ? 1.05 : 0.6, big ? 5.6 : 2.6 + r(0, 1.2), a, b, i + 1), p.x, p.y - 0.5, p.z, r(0, 6), 'glow'); }
  for (let i = 0; i < (low ? 40 : 90); i++) { const s = r(s0 + 4, s1 - 4), a = r(0.28, 0.72) * Math.PI, p = T.at(s, Math.cos(a) * (R - 0.6)); k.add(icicle(r(0.22, 0.5), r(1.2, 3), 0xe8fdff, 0x58b7ee), p.x, p.y + Math.pow(Math.sin(a), 0.72) * H - 0.6, p.z, 0, 'glow'); }
  // light that falls through holes in the roof
  const F = new Faces(), beam = []; for (let i = 2; i < n - 1; i += 6) { const { c } = rows[i], x = c.x, z = c.z, top = c.y + H + 0.6, tilt = r(-2.5, 2.5); for (const w of [1, 0.6]) for (let j = 0; j < 8; j++) { const a = (j / 8) * 6.283, b = ((j + 1) / 8) * 6.283, U = t => [x + Math.cos(t) * 1.5 * w, top, z + Math.sin(t) * 1.5 * w], D = t => [x + tilt + Math.cos(t) * 4 * w, c.y + 0.3, z + Math.sin(t) * 4 * w]; F.quad(U(a), U(b), D(b), D(a), 0, [Math.cos(a + 0.4), 0, Math.sin(a + 0.4)]); beam.push(1, 1, 0, 1, 0, 0); } }
  const g = F.geo(), cc = g.attributes.color; beam.forEach((u, i) => cc.setXYZ(i, 0.03 * u, 0.06 * u, 0.08 * u)); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.FrontSide })); m.renderOrder = 4; k.group.add(m);
  for (let s = s0 + 3; s < s1; s += 6) for (const e of [1, -1]) { const p = T.at(s, e * (R + 1.6)); k.solid(p.x, p.z, 1.6, 6.6, p.h, p.y, 12); }
}
