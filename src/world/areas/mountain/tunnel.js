// Road tunnel through the ridge, and the natural rock arch over the gorge.
import * as THREE from 'three';
import { lean } from './plants.js';
import { shade } from '../../core/kit.js';
import { TUN, Facets, noise, h1, sm } from './surf.js';
const HW = 12.35, SP = 4.6, UP = 5.6; // inside half width, height where the vault starts, rise of the vault
const arc = (n, w = HW, sp = SP, up = UP) => Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * Math.PI; return [Math.cos(a) * w, sp + Math.sin(a) * up]; });
export function buildTunnel(k, sign) {
  const { T, PAL: P } = k, low = k.quality === 'low', G = lean(low), [a, b] = TUN, n = low ? 8 : 12;
  // Vault, seen from inside: lighter under the lamps, darker between them.
  const A = arc(n), prof = [[HW, -0.6], [HW, 1.1], [HW, 3], ...A, [-HW, 3], [-HW, 1.1], [-HW, -0.6]].reverse(), lampS = s => { const u = ((s - a) % 12) / 12; return Math.pow(Math.abs(u * 2 - 1), 1.5); };
  const c0 = new THREE.Color(0xa898e0), c1 = new THREE.Color(0xf6e0ff), t = new THREE.Color(); // lamps sit at u = 0
  k.along(a - 0.6, b + 0.6, prof, (s, i, j) => { const wall = j === 1 || j === prof.length - 3; t.copy(c0).lerp(c1, 0.25 + 0.7 * lampS(s)); if (wall) t.lerp(new THREE.Color(P.teal), 0.75); return t.getHex(); }, { step: 3, mat: 'solid' });
  // ribs and side kerbs
  for (let s = a + 6; s < b; s += 12) k.along(s - 0.45, s + 0.45, [[HW - 0.45, -0.3], ...arc(n, HW - 0.45, SP, UP - 0.45), [-HW + 0.45, -0.3]].reverse(), 0xc7b6cf, { step: 1, cast: false });
  for (const g of [1, -1]) {
    const pr = [[g * 11.35, -0.2], [g * 11.35, 0.85], [g * 11.6, 1.05], [g * 12.4, 1.05]]; k.along(a - 0.6, b + 0.6, g > 0 ? pr.reverse() : pr, (s, i) => (i % 2 ? P.yellow : P.metalDark), { step: 2, cast: false });
    for (let s = a; s <= b + 0.1; s += 12) { const q = T.at(s === a ? s + 2 : s > b - 1 ? s - 2 : s, g * 9.9); k.add(G.box(0.5, 0.26, 2.6, P.metalDark), q.x, q.y + 8.02, q.z, q.h, 'solid', { cast: false }); k.add(G.box(0.42, 0.1, 2.4, P.lamp), q.x, q.y + 7.94, q.z, q.h, 'glow'); }
    { const e = [[g * 12.22, 3.05], [g * 12.22, 3.3]]; k.along(a - 0.4, b + 0.4, g > 0 ? e.reverse() : e, P.lamp, { mat: 'glow', step: 6 }); }
    for (let i = 0, m = Math.round((b - a) / 6); i < m; i++) { const q = T.at(a + (i + 0.5) * 6, g * 12.6); k.solid(q.x, q.z, 1.6, 6.3, q.h, q.y, 9, 'wall'); }
  }
  // portals
  const R = 17.6, H = 14.6, ar = arc(low ? 12 : 18), shape = [[-R, -2], [-HW, -2], ...ar.slice().reverse(), [HW, -2], [R, -2], [R, 9.5], [R - 2.6, 12.4], [6, 12.9], [4, H], [-4, H], [-6, 12.9], [-R + 2.6, 12.4], [-R, 9.5]];
  const stone = 0xc9ad97, dark = 0x8d7788;
  for (const [s, f] of [[a, -1], [b, 1]]) {
    const p = T.at(s), ry = p.h + (f < 0 ? Math.PI : 0), put = (g, x, y, z, r = 0, mat = 'solid', o) => { const c = Math.cos(ry), n = Math.sin(ry); k.add(g, p.x + x * c + z * n, p.y + y, p.z - x * n + z * c, ry + r, mat, o); }; // local +z looks out of the tunnel
    put(G.extrude(shape, 2.4, stone, dark), 0, 0, 0.3);
    // arch stones
    const m = low ? 13 : 19; for (let i = 0; i < m; i++) { const u = ((i + 0.5) / m) * Math.PI, key = i === (m - 1) / 2; put(G.box(key ? 2.1 : 1.7, key ? 2.5 : 1.75, 3.1, key ? P.yellow : i % 2 ? 0xe2c8ae : 0xb8968a).translate(0, -0.2, 0), Math.cos(u) * HW, SP + Math.sin(u) * UP, key ? 0.5 : i % 2 ? 0.42 : 0.34, 0, 'solid', { rz: u - Math.PI / 2 }); }
    for (const g of [1, -1]) {
      for (let y = 0, i = 0; y < 4.4; y += 1.1, i++) put(G.box(i % 2 ? 2.1 : 1.6, 1.06, 3.1, i % 2 ? 0xe2c8ae : 0xb8968a), g * (HW + (i % 2 ? 0.95 : 0.7)), y - 0.1, 0.25);
      put(G.round(3.4, 11.2, 4.2, 0.35, 0xb99a8c, 0x77667c), g * (R - 0.6), -1.6, 0.2); put(G.round(4.1, 0.9, 4.9, 0.2, 0xe8d3bd), g * (R - 0.6), 9.5, 0.2); put(G.cone(2.7, 1.7, 4, P.snow, 0xdbe8f8).rotateY(Math.PI / 4), g * (R - 0.6), 10.35, 0.2, 0, 'ground');
      put(G.box(0.16, 0.16, 1.1, P.metalDark), g * (R - 0.6), 6.4, 2.6); put(G.round(0.8, 1.15, 0.8, 0.1, P.metalDark), g * (R - 0.6), 5.35, 3.15); put(G.box(0.84, 0.7, 0.84, P.lamp), g * (R - 0.6), 5.55, 3.15, 0, 'glow');
      const q = T.at(s + f * 0.6, g * R); k.solid(q.x, q.z, 3.4, 4.4, p.h, p.y, 10);
    }
    put(G.round(9.2, 0.7, 3.4, 0.2, 0xe8d3bd), 0, H - 0.25, 0.3); put(G.round(8.6, 0.55, 3, 0.25, P.snow), 0, H + 0.4, 0.3, 0, 'ground');
    put(G.round(9.6, 2.3, 0.35, 0.12, P.navy), 0, 11.0, 1.95); put(sign('tunnel', 8.8, 1.9), 0, 12.15, 2.14, 0, 'signs', { cast: false });
  }
}
// Arch of living rock across the road at s.
export function buildArch(k, S, s0) {
  const { T } = k, F = new Facets(), low = k.quality === 'low', N = low ? 13 : 22, M = low ? 7 : 10, c = T.at(s0), rx = -Math.cos(c.h), rz = Math.sin(c.h), fx = Math.sin(c.h), fz = Math.cos(c.h), ring = [];
  for (let i = 0; i <= N; i++) {
    const u = -0.12 + (i / N) * 1.24, a = u * Math.PI, end = Math.pow(Math.abs(u - 0.5) * 2, 2), d = Math.cos(a) * 19.5, y = -1 + Math.sin(a) * 16.6 + Math.sin(u * 9) * 0.5, R = 2.4 + 2.6 * end, W = 3.3 + 3.4 * end, r = [];
    for (let j = 0; j < M; j++) { const b = (j / M) * 6.2832 + (i & 1) * 0.3, w = 1 + (h1(i, j, 5) - 0.5) * 0.42, q = Math.cos(b) * R * w * (Math.cos(b) < 0 ? 0.8 : 1.15), e = Math.sin(b) * W * w + noise(i / 4, 3) * 2; r.push([c.x + rx * (d + Math.cos(a) * q) + fx * e, c.y + y + Math.sin(a) * q, c.z + rz * (d + Math.cos(a) * q) + fz * e]); }
    ring.push(r);
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const A = ring[i][j], B = ring[i][(j + 1) % M], C = ring[i + 1][j], D = ring[i + 1][(j + 1) % M]; F.rock(A, B, C); F.rock(B, D, C); }
  F.flush(k);
  for (const g of [1, -1]) { const p = T.at(s0, g * 18); k.solid(p.x, p.z, 7, 12, c.h, c.y, 12); }
}
