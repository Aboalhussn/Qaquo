import * as THREE from 'three';
import { G } from '../../core/kit.js';
import { circle, shade } from './mesh.js';
// برج الاستكان: a tall tower that carries a giant glass of tea on its saucer, spoon and all.
export function tower(k, m, x, z, y) {
  const P = k.PAL, low = m.low, sg = low ? 12 : 24; m.set(x, y, z, 0);
  const sh = 46; // saucer height
  const rad = t => 3 + 3.6 * Math.pow(1 - t, 2.4) + 2.6 * Math.pow(Math.max(0, t - 0.72) / 0.28, 2); // slim waist, flared ends
  const N = low ? 7 : 12, pr = []; for (let i = 0; i <= N; i++) pr.push([rad(i / N), 4.6 + (i / N) * (sh - 4.6)]);
  m.geo(G.lathe(pr, sg, P.cream, shade(P.cream, -0.16)), 0, 0, 0);
  // two ribbons that climb round the shaft, one coral, one teal with windows
  const turns = 1.6, S = low ? 22 : 44; for (const [ph, col, wd] of [[0, P.coral, 2.2], [Math.PI, P.teal, 2.2]]) for (let i = 0; i < S; i++) { const p = (q, dy, o) => { const h = 4.6 + q * (sh - 4.6 - wd), a = ph + q * turns * 6.283, r = rad((h + dy - 4.6) / (sh - 4.6)) + o; return [Math.sin(a) * r, h + dy, Math.cos(a) * r]; }, a = i / S, b = (i + 1) / S; m.quad(p(a, 0, 0.7), p(b, 0, 0.7), p(b, wd, 0.7), p(a, wd, 0.7), shade(col, -0.12), col); m.quad(p(a, wd, 0.7), p(b, wd, 0.7), p(b, wd, -0.1), p(a, wd, -0.1), shade(col, 0.15)); m.quad(p(a, 0, -0.1), p(b, 0, -0.1), p(b, 0, 0.7), p(a, 0, 0.7), shade(col, -0.35)); if (i % 2 === 0) m.quad(p(a, 0.65, 0.76), p(b, 0.65, 0.76), p(b, 1.6, 0.76), p(a, 1.6, 0.76), 0x255079, 0x8fd0f0, 'shiny'); }
  // legs: six arches you can walk through
  const legs = 6; for (let i = 0; i < legs; i++) { const a = (i / legs) * 6.283, a2 = ((i + 1) / legs) * 6.283; m.geo(G.round(1.5, 4.8, 1.5, 0.2, P.cream, shade(P.cream, -0.35)), Math.sin(a) * 6.3, -0.2, Math.cos(a) * 6.3, a); k.solid(x + Math.sin(a) * 6.3, z + Math.cos(a) * 6.3, 1.6, 1.6, a, y, 5, 'wall'); const mid = (a + a2) / 2; if (i % 2 === 0) k.spot('entrance', x + Math.sin(mid) * 6.3, z + Math.cos(mid) * 6.3, mid); }
  m.slab(circle(7.6, sg), 4.1, 5, P.white, shade(P.white, -0.25), { smooth: true }); m.slab(circle(8, sg), 4.35, 4.6, P.coral, P.coral, { smooth: true });
  for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283 + 0.52; m.box(Math.sin(a) * 4.6 - 0.45, 3.98, Math.cos(a) * 4.6 - 0.45, Math.sin(a) * 4.6 + 0.45, 4.09, Math.cos(a) * 4.6 + 0.45, P.lamp, P.lamp, 'fbrlu', 'glow'); }
  m.prism(circle(2.6, 14), 0, 4.2, 0x86c9ec, 0x255079, 'shiny', true); k.solid(x, z, 4.6, 4.6, 0, y, 50, 'wall');
  // saucer: observation deck with a ring of windows
  m.geo(G.lathe([[4, sh - 1.4], [7, sh - 0.6], [11.4, sh + 1.6], [12.6, sh + 2.6]], sg, 0xf3f0ff, 0xd9d4f2), 0, 0, 0); m.prism(circle(12.6, sg), sh + 2.6, sh + 4.3, 0x86c9ec, 0x255079, 'shiny', true); m.slab(circle(13.1, sg), sh + 4.3, sh + 4.9, P.yellow, P.orange, { smooth: true, under: true }); m.geo(G.lathe([[12.4, sh + 4.9], [9, sh + 4.4], [5, sh + 4.8]], sg, P.white, shade(P.white, -0.1)), 0, 0, 0); if (!low) for (let i = 0; i < 28; i++) { const a = (i / 28) * 6.283; m.geo(G.box(0.22, 1.8, 0.2, P.white), Math.sin(a) * 12.6, sh + 2.55, Math.cos(a) * 12.6, a); }
  // the tea glass
  const g0 = sh + 4.8, prof = [[4.7, 0], [5.6, 0.5], [6.6, 2.4], [7, 4.6], [6.6, 6.8], [5.6, 9], [4.9, 11], [5, 13], [5.7, 15.2], [6.7, 17.4], [7.6, 19.4]], tea = prof.slice(0, 9), top = prof.slice(8);
  m.geo(G.lathe([[4, -0.1], [5.1, 0], [4.7, 0.5]], sg, 0xffe9b0, P.yellow), 0, g0, 0, 0, 'shiny'); m.geo(G.lathe(tea, sg, 0xf07a22, 0x9c2f12), 0, g0 + 0.3, 0, 0, 'shiny'); m.geo(G.lathe(top, sg, 0xd9f3ff, 0x9ad6ee), 0, g0 + 0.3, 0, 0, 'shiny'); m.geo(G.lathe([...top].reverse().map(p => [p[0] - 0.25, p[1]]), sg, 0xc4e6f4, 0x86bcd2), 0, g0 + 0.3, 0, 0, 'shiny');
  m.cap(circle(5.55, sg), g0 + 15.4, 0xc4511a, 'shiny'); m.geo(new THREE.TorusGeometry(7.6, 0.28, 6, sg).rotateX(Math.PI / 2).toNonIndexed().setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(sg * 6 * 6 * 3).map((_, i) => [1, 0.62, 0.06][i % 3]), 3)), 0, g0 + 19.7, 0);
  for (const h of [9, 11.6]) m.geo(G.cyl(5.75 - (h > 10 ? 0.75 : 0), 5.75 - (h > 10 ? 0.75 : 0), 0.35, sg, P.yellow, P.orange, true), 0, g0 + 0.2 + h, 0); // gold bands at the waist
  // the spoon is the mast
  const a = [-1.5, g0 + 13, 0.6], b = [6.4, g0 + 30, -2.4]; m.rod(a, b, 0.42, 0xf3f6fb, 6, 'solid'); const bowl = new THREE.SphereGeometry(1, 12, 8); bowl.scale(1.5, 2.5, 0.45).rotateZ(-0.43); m.geo(tint(bowl, 0xf3f6fb), b[0] + 0.7, b[1] + 1.6, b[2] - 0.3, 0); m.geo(tint(new THREE.IcosahedronGeometry(0.5, 1), 0xff5a4d), b[0] + 1.8, b[1] + 4.2, b[2] - 0.3, 0, 'glow');
  // sugar cubes on the saucer
  for (const [q, r, s] of [[0.7, 9.6, 1.9], [1.05, 9.9, 1.7], [3.6, 9.7, 1.8]]) m.geo(G.round(s, s, s, 0.25, 0xffffff, 0xdfe4f2), Math.sin(q) * r, sh + 4.6, Math.cos(q) * r, q * 2);
  function tint(g, hex) { const c = new THREE.Color(hex), n = g.attributes.position.count, v = new Float32Array(n * 3); for (let i = 0; i < n; i++) v.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(v, 3)); return g; }
}
