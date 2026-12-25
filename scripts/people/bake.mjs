// node scripts/people/bake.mjs [zain,sama,jad,dima]  ->  src/paint/people/<name>.data.js. Sculpts, thins out, paints and shades the painters once, so the game only unpacks them.
// DRAFT=1.5 makes everything coarser, FAST=1 leaves out the far version, for a quick look.
import fs from 'node:fs'; import { zlibSync } from '../../node_modules/three/examples/jsm/libs/fflate.module.js'; import { fileURLToPath } from 'node:url';
import { clamp } from './sdf.mjs'; import { mesh, sky } from './clay.mjs'; import { buildHead } from './face.mjs'; import { ARM_OUT } from './wardrobe.mjs';
const OUT = fileURLToPath(new URL('../../src/paint/people/', import.meta.url)), DRAFT = Number(process.env.DRAFT || 1);
class W { constructor() { this.b = []; } u8(v) { this.b.push(v & 255); } u16(v) { this.b.push(v & 255, (v >> 8) & 255); } vi(v) { while (v > 127) { this.b.push((v & 127) | 128); v >>>= 7; } this.b.push(v); } }
const oct = n => { let [x, y, z] = n; const l = Math.abs(x) + Math.abs(y) + Math.abs(z) || 1; x /= l; y /= l; z /= l; if (z < 0) { const q = x; x = (1 - Math.abs(y)) * (x >= 0 ? 1 : -1); y = (1 - Math.abs(q)) * (y >= 0 ? 1 : -1); } return [Math.round(clamp(x, -1, 1) * 127), Math.round(clamp(y, -1, 1) * 127)]; };
// vertices in the order of first use, so the triangles pack small
function order(V) { const id = new Map(), at = []; const T = V.T.map(t => t.map(i => { let q = id.get(i); if (q === undefined) { q = at.length; id.set(i, q); at.push(i); } return q; })); const o = { T }; for (const k of ['P', 'N', 'm', 'x', 'w', 'ao', 'uv']) if (V[k]) o[k] = at.map(i => V[k][i]); if (V.morph) o.morph = V.morph.map(q => ({ P: at.map(i => q.P[i]), N: at.map(i => q.N[i]) })); return o; }
function pack(V, S, mats, bones) {
  const w = new W(), n = V.P.length, lo = [0, 1, 2].map(k => V.P.reduce((m, p) => Math.min(m, p[k]), 9)), hi = [0, 1, 2].map(k => V.P.reduce((m, p) => Math.max(m, p[k]), -9)), head = { n, t: V.T.length, lo: lo.map(v => +v.toFixed(4)), hi: hi.map(v => +v.toFixed(4)), mirror: V.nm || 0, mt: V.tm || 0 };
  for (const k of [0, 1, 2]) { let a = 0; for (const p of V.P) { const v = Math.round(clamp((p[k] - head.lo[k]) / (head.hi[k] - head.lo[k]), 0, 1) * 16383), d = v - a; w.vi(d < 0 ? -d * 2 - 1 : d * 2); a = v; } } const NN = V.N.map(oct); for (const k of [0, 1]) { let a = 0; for (const q of NN) { w.u8(q[k] - a); a = q[k]; } } for (const q of V.m) w.u8(mats.indexOf(q)); for (const q of V.x) w.u8(Math.round(q * 255)); for (const q of V.ao) w.u8(Math.round(clamp(q, 0, 1) * 255));
  let top = 0; for (const t of V.T) for (const i of t) { w.vi(top - i); if (i === top) top++; }
  if (V.w) { const K = V.w.map(l => { const k = l.map(([b, v]) => [bones.indexOf(b), Math.round(v * 255)]).filter(q => q[1]); if (k.some(q => q[0] < 0)) throw Error('bone?'); return k; }); for (const k of K) w.u8(k.length); for (const k of K) for (const q of k) w.u8(q[0]); for (const k of K) for (const q of k) w.u8(q[1]); }
  if (V.w) { const L = V.uv.map((q, i) => [q, i]).filter(q => q[0][1]); w.u16(L.length); for (const [q, i] of L) { w.u16(i); w.u8(Math.round(clamp(q[0], -1, 1) * 127)); w.u8(Math.round(clamp(q[1], -1, 1) * 127)); } } else { const list = V.uv.map((q, i) => [q, i]).filter(q => V.m[q[1]] === 'eye'); w.u16(list.length); for (const [q, i] of list) { w.u16(i); w.u16(Math.round(q[0] * 8000) + 32768); w.u16(Math.round(q[1] * 8000) + 32768); } }
  if (V.morph) { head.md = V.morph.map(q => { let m = 1e-6; for (const p of q.P) for (const v of p) m = Math.max(m, Math.abs(v)); return +(m * 1.0001).toFixed(6); }); V.morph.forEach((q, k) => { const L = []; q.P.forEach((p, i) => { if (Math.max(...p.map(Math.abs)) > 5e-5) L.push(i); }); w.u16(L.length); let a = 0; for (const i of L) { w.vi(i - a); a = i; } for (const i of L) for (const v of q.P[i]) w.u8(Math.round(v / head.md[k] * 127)); for (const i of L) for (const v of oct(q.N[i].map((v, j) => v + V.N[i][j]))) w.u8(v); }); }
  return [head, Buffer.from(zlibSync(Uint8Array.from(w.b), { level: 9 })).toString('base64')];
}
const join = L => { const o = { P: [], N: [], m: [], x: [], T: [], w: [], uv: [] }; for (const v of L) { const b = o.P.length; for (const k of ['P', 'N', 'm', 'x', 'w', 'uv']) for (const q of v[k]) o[k].push(q); for (const t of v.T) o.T.push(t.map(i => i + b)); } return o; };
for (const who of (process.argv[2] || 'zain,sama,jad,dima').split(',')) {
  const t0 = Date.now(), S = await import(`./${who}.mjs`), mats = Object.keys(S.mats), bones = S.R.bones.map(b => b[0]), out = [];
  const near = (o, x, y, z) => { let q = 0; for (const [v, k] of [[o.mirror ? Math.abs(x) : x, 0], [y, 1], [z, 2]]) q = Math.max(q, o.lo[k] - v, v - o.hi[k]); return q; };
  const every = [...S.parts, ...S.head.parts].filter(o => !o.noShade), U = (x, y, z) => { let d = 0.2; for (const o of every) { const q = near(o, x, y, z); if (q >= d) continue; d = Math.min(d, Math.max(q, o.F(o.mirror ? Math.abs(x) : x, y, z))); } return d; };
  const ao = V => (V.ao = V.P.map((p, i) => sky(U, p, V.N[i])));
  for (const low of process.env.FAST ? [false] : [false, true]) {
    const all = S.parts.map(o => (o.build ? o.build(low) : mesh(o, low, DRAFT)) || { P: [], N: [], m: [], x: [], T: [], w: [], uv: [], mirror: !!o.mirror }); if (!low) console.log(S.parts.map((o, i) => o.name + ' ' + all[i].T.length).join(', '));
    const M = join(all.filter(v => v.mirror)), C = join(all.filter(v => !v.mirror)); ao(M); ao(C); const a = order(M), c = order(C), nm = a.P.length, body = { T: [...a.T, ...c.T.map(t => t.map(i => i + nm))], nm, tm: a.T.length }; for (const k of ['P', 'N', 'm', 'x', 'w', 'ao', 'uv']) body[k] = [...a[k], ...c[k]];
    for (const p of S.head.parts) p.h0 ??= p.h; for (const p of S.head.parts) p.h = p.h0 * DRAFT;
    const hd = buildHead(S.head, low); hd.ao = hd.P.map((p, i) => { const k = hd.m[i]; if (k === 'eye' || k === 'lash' || k === 'brow') return 1; const v = sky(U, p, hd.N[i], 0.12); return k === 'tooth' ? 0.55 + 0.45 * v : v; }); const h = order(hd);
    const A = pack(body, S, mats, bones), B = pack(h, S, mats, bones); out.push([...A, ...B]); console.log(who, low ? 'low' : 'high', 'body', (a.T.length * 2 + c.T.length), 'head', h.T.length, 'bytes', A[1].length + B[1].length, ((Date.now() - t0) / 1000).toFixed(1) + 's');
  }
  const E = S.head.eye, meta = { rig: S.R, arm: ARM_OUT, mats: S.mats, order: mats, eye: { c: E.c, r: E.r, yaw: E.yaw }, iris: S.head.iris, sway: S.sway || {} };
  fs.writeFileSync(OUT + who + '.data.js', `// Made by scripts/people/bake.mjs. Do not edit.\nexport default ${JSON.stringify({ ...meta, high: out[0], low: out[1] || out[0] })};\n`); console.log(who, 'file', fs.statSync(OUT + who + '.data.js').size);
}
