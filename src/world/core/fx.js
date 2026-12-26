import * as THREE from 'three';
import * as Island from '../../../shared/layout.js';
import * as F from '../../../shared/features.js';
import { Kit, G, shade } from './kit.js';
import { PAL } from './palette.js';
// Boost strips, ramps, shortcut paths and the signs that point at them.
// lay and look: another track, see road.js. look = { dirt, path, log, logDark, stone, stoneDark, ramp, rampAlt, rampEdge, flag }
export function buildFx(mats, quality, group, lay = null, look = {}) {
  const L = lay ?? Island, { BOOSTS, RAMPS } = lay ?? F, C = { dirt: PAL.dirt, path: PAL.path, log: PAL.trunkLight, logDark: PAL.trunk, stone: PAL.rockLight, stoneDark: PAL.rockDark, ramp: PAL.blue, rampAlt: PAL.white, rampEdge: PAL.coral, flag: PAL.coral, ...look };
  const k = new Kit('fx', mats, quality, L); k.open = true; const T = L.TRACK, up = [];
  // boost strips: scrolling arrows
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#ff9130'; g.fillRect(0, 0, 128, 128);
  for (const [o, col] of [[0, '#fff3a8'], [64, '#ffd23a']]) { g.fillStyle = col; g.beginPath(); g.moveTo(10, o + 52); g.lineTo(64, o + 12); g.lineTo(118, o + 52); g.lineTo(118, o + 30); g.lineTo(64, o - 10); g.lineTo(10, o + 30); g.fill(); }
  const tex = new THREE.CanvasTexture(c); tex.wrapT = THREE.RepeatWrapping; tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const pos = [], uv = [], idx = []; for (const b of BOOSTS) { const n = 5; for (let i = 0; i <= n; i++) for (const e of [1, -1]) { const p = T.at(b.s + (i / n - 0.5) * b.len, b.d + e * b.w / 2); pos.push(p.x, p.y + 0.075, p.z); uv.push(e > 0 ? 1 : 0, (i / n) * (b.len / b.w) * 1.15); if (i && e < 0) { const v = pos.length / 3 - 1; idx.push(v - 3, v - 1, v - 2, v - 2, v - 1, v); } }
    for (const e of [1, -1]) k.along(b.s - b.len / 2, b.s + b.len / 2, [[b.d + e * (b.w / 2 + 0.18), 0.05], [b.d + e * (b.w / 2 + 0.14), 0.16], [b.d + e * (b.w / 2 - 0.14), 0.16], [b.d + e * (b.w / 2 - 0.18), 0.05]].sort((p, q) => q[0] - p[0]), PAL.violet, { mat: 'road', step: 1.5, cast: false }); }
  const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); bg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); bg.setIndex(idx);
  const bm = new THREE.Mesh(bg, new THREE.MeshBasicMaterial({ map: tex, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); bm.name = 'boosts'; group.add(bm); up.push(dt => { tex.offset.y = (tex.offset.y - dt * 1.6) % 1; });
  // shortcut paths
  for (const cut of L.CUTS) {
    const n = Math.round(cut.length / 3), P = [[cut.wall + 1.6, -0.55, C.dirt], [cut.half + 0.4, 0.02, C.path], [1.5, 0.05, C.dirt], [0, 0.07, C.path], [-1.5, 0.05, C.dirt], [-cut.half - 0.4, 0.02, C.path], [-cut.wall - 1.6, -0.55, C.dirt]], v = [], col = [], id = [], cc = new THREE.Color();
    for (let i = 0; i <= n; i++) for (const [d, y, h] of P) { const wob = Math.abs(d) > 2 ? Math.sin(i * 1.7 + d) * 0.35 : 0, p = cut.at(i / n, d + wob); v.push(p.x, p.y + y - 0.015, p.z); cc.set(h); col.push(cc.r, cc.g, cc.b); }
    for (let i = 0; i < n; i++) for (let j = 0; j < P.length - 1; j++) { const a = i * P.length + j, b = a + P.length, mx = (v[a * 3] + v[b * 3 + 3]) / 2, mz = (v[a * 3 + 2] + v[b * 3 + 5]) / 2; if (k.roadDist(mx, mz) < T.half + 1.2) continue; id.push(a, b, a + 1, a + 1, b, b + 1); }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); q.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); q.setIndex(id); q.computeVertexNormals(); const m = new THREE.Mesh(q, mats.ground); m.receiveShadow = true; m.name = 'cut'; group.add(m);
    // soft edge: rounded logs and stones with flags at the entrance
    for (let i = 3; i < n - 2; i++) for (const e of [1, -1]) { const p = cut.at((i + 0.5) / n, e * (cut.wall + 0.75)); if (T.nearest(p.x, p.z).d ** 2 < (T.wall + 1.2) ** 2 && k.roadDist(p.x, p.z) < T.wall + 1.2) continue; i % 4 ? k.add(G.cyl(0.36, 0.36, 2.7, 7, C.log, C.logDark), p.x - Math.sin(p.h) * 1.35, p.y + 0.42, p.z - Math.cos(p.h) * 1.35, p.h, 'solid', { rx: Math.PI / 2 }) : k.add(G.ball(0.75, 1, C.stone, C.stoneDark), p.x, p.y + 0.3, p.z, i, 'ground', { s: [1, 0.85, 1] }); k.solid(p.x, p.z, 0.9, 3.1, p.h, p.y, 1.1, 'prop'); }
    for (const [t, far] of [[0, 1]]) for (const e of [1, -1]) { let u = 0.02; while (u < 0.4) { const p = cut.at(u, e * (cut.wall + 0.9)); if (k.roadDist(p.x, p.z) > T.wall + 0.9) { flag(k, p, e); break; } u += 0.02; } }
  }
  function flag(k, p, e) { k.add(G.cyl(0.14, 0.1, 5.2, 8, PAL.white, PAL.violet), p.x, p.y - 0.2, p.z); k.add(G.ball(0.26, 1, PAL.yellow), p.x, p.y + 5.1, p.z); k.add(G.extrude([[0, 0], [2, -0.6], [0, -1.3]], 0.06, C.flag), p.x, p.y + 4.7, p.z, p.h + (e > 0 ? 0 : Math.PI) + 0.3); }
  // ramps
  for (const r of RAMPS) {
    const place = (a, d) => { if (r.cut === undefined) return T.at(r.s + a, r.d + d); const q = L.CUTS[r.cut]; return q.at(r.t + a / q.length, r.d + d); };
    const b = place(0, 0), t = place(r.len, 0), h = Math.atan2(t.x - b.x, t.z - b.z), len = Math.hypot(t.x - b.x, t.z - b.z), rise = r.h + t.y - b.y;
    const n = 7, W = r.w; for (let i = 0; i < n; i++) { const a0 = i / n, a1 = (i + 1) / n, y0 = rise * a0 + 0.07, y1 = rise * a1 + 0.07; const quad = (pts, color) => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pts.flat(), 3)); q.setIndex([0, 1, 2, 0, 2, 3]); q.computeVertexNormals(); const cl = new THREE.Color(color); q.setAttribute('color', new THREE.Float32BufferAttribute([0, 1, 2, 3].flatMap(() => [cl.r, cl.g, cl.b]), 3)); k.add(q, b.x, b.y, b.z, h); };
      const z0 = a0 * len, z1 = a1 * len, C2 = i % 2 ? C.ramp : C.rampAlt, e = W / 2, s = 0.55;
      quad([[-e + s, y0, z0], [-e + s, y1, z1], [e - s, y1, z1], [e - s, y0, z0]].map(p => p), C2); // top
      for (const g of [1, -1]) { const x0 = g * e, x1 = g * (e - s); const top = [[Math.min(x0, x1), y0 + 0.08, z0], [Math.min(x0, x1), y1 + 0.08, z1], [Math.max(x0, x1), y1 + 0.08, z1], [Math.max(x0, x1), y0 + 0.08, z0]]; quad(top, C.rampEdge); const side = [[x0, -0.6, z0], [x0, -0.6, z1], [x0, y1 + 0.08, z1], [x0, y0 + 0.08, z0]]; quad(g > 0 ? side.reverse() : side, shade(C.rampEdge, -0.2)); } }
    { const e = W / 2; const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute([-e, -0.6, len, e, -0.6, len, e, rise + 0.1, len, -e, rise + 0.1, len], 3)); f.setIndex([0, 1, 2, 0, 2, 3]); f.computeVertexNormals(); const a = new THREE.Color(PAL.navy), z = new THREE.Color(C.ramp); f.setAttribute('color', new THREE.Float32BufferAttribute([a.r, a.g, a.b, a.r, a.g, a.b, z.r, z.g, z.b, z.r, z.g, z.b], 3)); k.add(f, b.x, b.y, b.z, h); }
  }
  k.build(); group.add(k.group); return { walls: k.walls, update: dt => up.forEach(f => f(dt)) };
}
