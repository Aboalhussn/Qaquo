// Buildings and props of the meadow. Every function returns painted geometry around its own origin, base at y = 0, front toward +z.
import * as THREE from 'three';
import { block, G, join, paint, rng, shade, at, beam, loft, blob, tris, mix } from './lib.js';
const PI = Math.PI;
export const opt = { lite: false }; // true on 'low': same shapes, less trim
const soft = (w, h, d, r, c, low = null) => (opt.lite ? block(w, h, d, c, low, 0.9) : G.round(w, h, d, r, c, low)); // rounded box, plain cut block on 'low'
const B = (w, h, d, c, x, y, z, ry = 0, rx = 0, rz = 0, low = null) => at(G.box(w, h, d, c, low), x, y, z, ry, rx, rz);

// Windmill: stone foot, plastered tower, gallery, turning cap. Hub at [0, 15.2, 5.1].
export function windmill(P) {
  const g = [G.cyl(5.5, 5.1, 3.4, 14, P.rockLight, P.rock).translate(0, -1.6, 0), G.lathe([[4.75, 1.7], [4.3, 5], [3.75, 10], [3.45, 13.4], [0.1, 13.5]], 16, P.white, P.cream)];
  g.push(G.cyl(4.42, 4.36, 0.4, 16, P.coral).translate(0, 5.0, 0), G.cyl(3.78, 3.72, 0.4, 16, P.coral).translate(0, 10.4, 0), G.cyl(3.7, 3.85, 0.5, 16, P.woodDark).translate(0, 13.1, 0));
  for (let i = 0; i < (opt.lite ? 7 : 18); i++) { const a = i * 2.4, y = -0.6 + (i % 4) * 0.62; g.push(at(block(1.1, 0.5, 0.35, i % 3 ? P.rock : P.rockWarm), Math.sin(a) * 5.15, y, Math.cos(a) * 5.15, a)); }
  // gallery
  g.push(G.cyl(5.7, 5.7, 0.22, 16, P.wood, P.woodDark).translate(0, 5.4, 0)); const n = opt.lite ? 8 : 16;
  for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, b = (i + 1) / n * 2 * PI, s = Math.sin(a), c = Math.cos(a); g.push(B(0.13, 1.05, 0.13, P.white, s * 5.55, 5.6, c * 5.55, a), beam([s * 5.55, 6.6, c * 5.55], [Math.sin(b) * 5.55, 6.6, Math.cos(b) * 5.55], 0.12, P.white), beam([s * 5.55, 6.12, c * 5.55], [Math.sin(b) * 5.55, 6.12, Math.cos(b) * 5.55], 0.08, P.white)); if (i % 2) g.push(beam([s * 4.45, 3.6, c * 4.45], [s * 5.4, 5.4, c * 5.4], 0.2, P.woodDark)); }
  // door with arch, windows
  g.push(B(2.0, 2.5, 0.5, P.rock, 0, 0, 4.72), at(G.cyl(1.0, 1.0, 0.5, 14, P.rock), 0, 2.5, 4.5, 0, PI / 2), B(1.5, 2.4, 0.3, P.teal, 0, 0, 4.9), at(G.cyl(0.75, 0.75, 0.3, 12, shade(P.teal, -0.12)), 0, 2.4, 4.9, 0, PI / 2), B(0.1, 2.6, 0.06, P.woodDark, 0, 0.1, 5.2), B(2.6, 0.3, 1.2, P.rockLight, 0, -0.18, 5.6));
  for (const [a, y, r] of [[0, 8.2, 3.95], [1.6, 7.2, 4.06], [-1.6, 9, 3.86], [PI, 8.2, 3.95], [1.0, 11.4, 3.6], [-1.0, 11.4, 3.6]].slice(0, opt.lite ? 3 : 6)) { const s = Math.sin(a), c = Math.cos(a), w = [B(1.15, 1.5, 0.3, P.wood, 0, 0, 0), B(0.8, 1.15, 0.34, P.glassDark, 0, 0.18, 0), B(0.08, 1.15, 0.38, P.white, 0, 0.18, 0), B(0.8, 0.08, 0.38, P.white, 0, 0.7, 0), B(1.4, 0.14, 0.5, P.coral, 0, -0.12, 0.05)]; for (const q of w) g.push(at(q, s * r, y, c * r, a)); }
  // cap
  g.push(G.lathe([[4.0, 13.5], [4.05, 14], [3.7, 15.4], [2.8, 16.8], [1.5, 17.7], [0.05, 18.1]], 16, P.roofBlue, shade(P.roofBlue, -0.25)), G.cyl(0.16, 0.05, 1.5, 6, P.yellow).translate(0, 18, 0), blob(0.32, 1, 1, 0, P.yellow).translate(0, 18.6, 0));
  g.push(at(soft(1.8, 1.8, 2.2, 0.25, shade(P.roofBlue, 0.12)), 0, 14.3, 3.5), at(G.cyl(0.32, 0.32, 1.4, 8, P.woodDark), 0, 15.2, 4.3, 0, PI / 2));
  return join(g);
}
export function sails(P) { // four sails in the x/y plane, turn about z
  const g = [at(G.cyl(0.62, 0.5, 0.7, 10, P.yellow), 0, 0, -0.1, 0, PI / 2)], cloth = [P.coral, P.yellow, P.teal, P.white];
  for (let q = 0; q < 4; q++) {
    const p = [B(0.3, 9.3, 0.24, P.woodDark, 0, 0, 0.12), B(0.09, 7.0, 0.1, P.wood, 1.95, 2.2, 0.12), B(0.09, 7.0, 0.1, P.wood, -0.75, 2.2, 0.12)];
    for (let i = 0; i < 8; i += opt.lite ? 7 / 3 : 1) p.push(B(2.75, 0.09, 0.1, P.wood, 0.6, 2.2 + i * 0.985, 0.12));
    p.push(loft([[[0.2, 2.35, 0.1], [1.1, 2.35, -0.05], [1.85, 2.35, 0.1]], [[0.2, 5.6, 0.1], [1.1, 5.6, -0.16], [1.85, 5.6, 0.1]], [[0.2, 9.0, 0.1], [1.1, 9.0, -0.05], [1.85, 9.0, 0.1]]], cloth[q], true), loft([[[0.2, 2.35, 0.08], [1.1, 2.35, -0.07], [1.85, 2.35, 0.08]], [[0.2, 5.6, 0.08], [1.1, 5.6, -0.18], [1.85, 5.6, 0.08]], [[0.2, 9.0, 0.08], [1.1, 9.0, -0.07], [1.85, 9.0, 0.08]]], shade(cloth[q], -0.1)));
    for (const o of p) g.push(at(o, 0, 0, 0, 0, 0, q * PI / 2));
  }
  return join(g);
}
const win = (P, x, y, z, ry, w = 1.1, h = 1.3, shut = null, box = false) => { const p = [B(w + 0.28, h + 0.28, 0.16, P.white, 0, -0.14, 0), B(w, h, 0.2, P.glassDark, 0, 0, 0), B(w * 0.42, h * 0.42, 0.22, P.glass, -w * 0.25, h * 0.52, 0), B(0.08, h, 0.25, P.white, 0, 0, 0), B(w, 0.08, 0.25, P.white, 0, h * 0.48, 0), B(w + 0.5, 0.12, 0.42, P.white, 0, -0.22, 0.08)]; if (opt.lite) p.splice(2, 1); if (shut && !(opt.lite && Math.abs(ry) > 2)) for (const s of [-1, 1]) p.push(B(w * 0.52, h + 0.2, 0.1, shut, s * (w * 0.8 + 0.12), -0.1, 0.08)); if (box) { p.push(B(w + 0.3, 0.3, 0.36, P.wood, 0, -0.5, 0.26)); for (let i = 0; i < 5; i += opt.lite ? 2 : 1) p.push(blob(0.2, 0, i, 0.1, [P.pink, P.coral, P.yellow][i % 3]).translate((i - 2) * w * 0.26, -0.1, 0.3)); } return p.map(q => at(q, x, y, z, ry)); };

// Walk-through barn, 11 x 16 m, open archways at both ends.
export function barn(P) {
  const g = [], W = 5.5, L = 8, H = 4.4, red = P.coral, dk = 0xc94236;
  const out = [[-W, -1.5], [-1.9, -1.5], [-1.9, 3.1], [-1.2, 3.8], [1.2, 3.8], [1.9, 3.1], [1.9, -1.5], [W, -1.5], [W, H], [3.7, 7.1], [0, 8.9], [-3.7, 7.1], [-W, H]];
  for (const z of [-L + 0.15, L - 0.15]) g.push(G.extrude(out, 0.3, red, dk).translate(0, 0, z));
  for (const s of [-1, 1]) {
    g.push(B(0.3, H + 1.5, L * 2, red, s * (W - 0.15), -1.5, 0, 0, 0, 0, dk), B(0.42, 1.9, L * 2 + 0.1, P.rockLight, s * (W - 0.13), -1.5, 0, 0, 0, 0, P.rock));
    for (let i = 0; i <= 10; i += opt.lite ? 5 : 1) g.push(B(0.12, H - 0.4, 0.16, i % 5 ? shade(red, -0.12) : P.white, s * (W + 0.03), 0.4, -L + 0.1 + i * (L * 2 - 0.2) / 10));
    for (const z of [-4.8, 0, 4.8]) g.push(...win(P, s * (W + 0.05), 1.9, z, s * PI / 2, 1.3, 1.1));
  }
  const ro = [[-W - 0.75, H - 0.72], [-3.85, 7.35], [0, 9.25], [3.85, 7.35], [W + 0.75, H - 0.72], [W + 0.6, H - 0.95], [3.65, 7.05], [0, 8.86], [-3.65, 7.05], [-W - 0.6, H - 0.95]];
  g.push(G.extrude(ro, L * 2 + 1.5, P.roofBlue, shade(P.roofBlue, -0.22)));
  for (const z of [-L - 0.77, L + 0.77]) for (const s of [-1, 1]) g.push(beam([s * (W + 0.72), H - 0.85, z], [s * 3.8, 7.2, z], 0.2, P.white, 0.34), beam([s * 3.8, 7.2, z], [0, 9.05, z], 0.2, P.white, 0.34));
  for (let i = 0; i < 9; i += opt.lite ? 4 : 1) for (const s of [-1, 1]) g.push(beam([s * (W + 0.6), H - 0.52, -L + i * 2], [s * 3.82, 7.42, -L + i * 2], 0.12, shade(P.roofBlue, 0.14)), beam([s * 3.82, 7.42, -L + i * 2], [0, 9.32, -L + i * 2], 0.12, shade(P.roofBlue, 0.14)));
  for (const [z, f] of [[L + 0.05, 1], [-L - 0.05, -1]]) {
    for (const s of [-1, 1]) g.push(B(0.3, 3.2, 0.22, P.white, s * 2.02, 0, z), beam([s * 2.0, 3.1, z], [s * 1.25, 3.9, z], 0.28, P.white, 0.22), B(0.32, H + 0.2, 0.22, P.white, s * (W - 0.12), -0.2, z));
    g.push(B(2.8, 0.3, 0.22, P.white, 0, 3.75, z));
    // hay loft hatch with a hoist
    g.push(B(1.9, 1.9, 0.14, P.white, 0, 5.5, z), B(1.55, 1.6, 0.2, P.woodDark, 0, 5.65, z), beam([-0.7, 5.7, z + f * 0.12], [0.7, 7.15, z + f * 0.12], 0.12, P.white), beam([0.7, 5.7, z + f * 0.12], [-0.7, 7.15, z + f * 0.12], 0.12, P.white), B(0.2, 0.22, 1.5, P.woodDark, 0, 8.1, z + f * 0.7));
    for (const s of [-1, 1]) for (const o of [B(1.95, 3.5, 0.14, shade(red, -0.05), 0, 0.1, 0), B(1.95, 0.2, 0.2, P.white, 0, 0.1, 0), B(1.95, 0.2, 0.2, P.white, 0, 3.4, 0), B(0.2, 3.5, 0.2, P.white, -0.87, 0.1, 0), B(0.2, 3.5, 0.2, P.white, 0.87, 0.1, 0), beam([-0.8, 0.25, 0], [0.8, 3.45, 0], 0.18, P.white)]) g.push(at(o, s * 3.2, 0, z + f * 0.18)); // slid-open doors
  }
  for (const z of [-4, 0, 4]) { for (const s of [-1, 1]) g.push(B(0.3, 5.8, 0.3, P.wood, s * 3.4, -0.3, z), beam([s * 3.4, 3.4, z], [s * 2.2, 4.5, z], 0.2, P.wood)); g.push(B(10.6, 0.3, 0.3, P.wood, 0, 4.5, z)); }
  g.push(B(10.4, 0.1, 6, P.trunkLight, 0, 4.8, -4.7), G.box(1.7, 1.3, 1.7, P.white).translate(0, 9, 0), at(G.cone(1.45, 1.2, 4, P.roofBlue), 0, 10.3, 0, PI / 4), G.cyl(0.05, 0.05, 1.4, 4, P.woodDark).translate(0, 11.3, 0), blob(0.2, 0, 1, 0, P.yellow).translate(0, 11.95, 0), tris([[[-1.0, 12.75, 0], [-1.0, 12.45, 0], [0.95, 12.6, 0], P.yellow], [[0.7, 12.95, 0], [0.7, 12.25, 0], [1.35, 12.6, 0], P.yellow], [[-1.3, 12.95, 0], [-1.3, 12.25, 0], [-0.75, 12.6, 0], P.coral]], [0, 0.5, 0.8], true));
  return join(g);
}
// Farmhouse 11 x 7 with a veranda along the front.
export function house(P) {
  const g = [], W = 5.5, D = 3.5, H = 3.3, teal = P.teal;
  g.push(B(11.3, 1.9, 7.3, P.rockLight, 0, -1.6, 0, 0, 0, 0, P.rock), at(G.extrude([[-D, 0.2], [D, 0.2], [D, H], [0, 6.7], [-D, H]], 11, P.white, P.cream), 0, 0, 0, PI / 2));
  g.push(at(G.extrude([[-D - 0.7, H - 0.75], [0, 6.85], [D + 0.7, H - 0.75], [D + 0.7, H - 0.4], [0, 7.25], [-D - 0.7, H - 0.4]], 12.2, P.roof, shade(P.roof, -0.25)), 0, 0, 0, PI / 2));
  for (let i = 0; i <= 12; i += opt.lite ? 6 : 1) for (const s of [-1, 1]) g.push(beam([-6 + i, H - 0.36, s * (D + 0.66)], [-6 + i, 7.24, s * 0.05], 0.1, shade(P.roof, 0.13)));
  g.push(B(12.3, 0.22, 0.4, shade(P.roof, -0.15), 0, 7.12, 0));
  // veranda
  g.push(B(11.3, 1.5, 2.9, P.rockLight, 0, -1.28, 4.8, 0, 0, 0, P.rock), B(11.3, 0.12, 2.9, P.trunkLight, 0, 0.2, 4.8), at(G.box(12, 0.2, 3.4, P.roof), 0, 2.78, 5.05, 0, 0.2), B(3, 0.22, 0.7, P.rockLight, 0, -0.1, 6.5));
  for (const x of [-5.3, -2.7, -1.2, 1.2, 2.7, 5.3]) g.push(B(0.2, 2.35, 0.2, P.white, x, 0.2, 6.0)), g.push(beam([x, 2.0, 6], [x + (x < 0 ? 0.4 : -0.4), 2.45, 6], 0.1, P.white));
  for (const [a, b] of [[-5.3, -1.2], [1.2, 5.3]]) { g.push(B(b - a, 0.1, 0.12, P.white, (a + b) / 2, 1.15, 6), B(b - a, 0.08, 0.08, P.white, (a + b) / 2, 0.42, 6)); for (let x = a + 0.35; x < b; x += opt.lite ? 1.4 : 0.55) g.push(B(0.07, 0.8, 0.07, P.white, x, 0.4, 6)); }
  g.push(B(1.5, 2.6, 0.16, P.white, 0, 0.2, D + 0.02), B(1.15, 2.35, 0.2, P.coral, 0, 0.2, D + 0.03), B(0.5, 0.7, 0.24, P.glass, 0, 1.55, D + 0.03), blob(0.07, 0, 1, 0, P.yellow).translate(0.42, 1.3, D + 0.2));
  for (const x of [-3.9, -2, 2, 3.9]) g.push(...win(P, x, 1.15, D + 0.02, 0, 0.95, 1.25, teal));
  for (const s of [-1, 1]) { g.push(...win(P, s * (W + 0.02), 1.15, 0, s * PI / 2, 1.2, 1.3, teal, true), ...win(P, s * (W + 0.02), 4.0, 0, s * PI / 2, 1.0, 1.1, null, true)); g.push(...win(P, s * 2.6, 1.15, -D - 0.02, PI, 1.1, 1.3, teal, true)); }
  // dormer and chimney
  g.push(B(1.9, 1.6, 2, P.white, 0, 4.3, 2.0), at(G.extrude([[-1.35, 0], [1.35, 0], [0, 1.0]], 2.5, P.roof), 0, 5.85, 2.05), ...win(P, 0, 4.55, 3.02, 0, 0.9, 1.0), B(0.95, 3.2, 0.95, P.brick, 3.7, 5, -1.3), B(1.2, 0.25, 1.2, P.brickDark, 3.7, 8.1, -1.3), B(0.55, 0.3, 0.55, P.woodDark, 3.7, 8.3, -1.3));
  g.push(B(1.8, 0.1, 0.5, teal, -3.4, 0.65, 4.2), B(1.8, 0.5, 0.08, teal, -3.4, 0.85, 3.95), B(0.1, 0.4, 0.45, P.woodDark, -4.2, 0.3, 4.2), B(0.1, 0.4, 0.45, P.woodDark, -2.6, 0.3, 4.2)); // bench
  return join(g);
}
export function silo(P) {
  const g = [G.cyl(2.5, 2.5, 1.6, 14, P.rockLight, P.rock).translate(0, -1.2, 0), G.cyl(2.2, 2.2, 9, 16, 0xe9eef2, 0xb9c4d0), G.lathe([[2.4, 8.9], [2.35, 9.3], [1.8, 10.4], [0.9, 11.1], [0.05, 11.3]], 16, P.coral, shade(P.coral, -0.2)), G.cyl(0.12, 0.05, 0.9, 5, P.yellow).translate(0, 11.2, 0)];
  for (const y of [1.6, 3.4, 5.2, 7, 8.7]) g.push(G.cyl(2.27, 2.27, 0.16, 16, P.metal, null, true).translate(0, y, 0)); g.push(G.cyl(2.24, 2.24, 0.75, 16, P.yellow, null, true).translate(0, 6.0, 0));
  for (const s of [-0.28, 0.28]) g.push(B(0.07, 9, 0.07, P.metalDark, s, 0.3, 2.4)); for (let i = 0; i < 12; i += opt.lite ? 3 : 1) g.push(B(0.56, 0.06, 0.06, P.metalDark, 0, 0.6 + i * 0.72, 2.4));
  return join(g);
}
const wheel = (P, r, w, x, y, z, hub) => { const g = [at(G.cyl(r, r, w, opt.lite ? 9 : 12, P.navy), 0, 0, w / 2, 0, -PI / 2), at(G.cyl(r * 0.6, r * 0.6, w + 0.06, 9, hub), 0, 0, w / 2 + 0.03, 0, -PI / 2), at(G.cyl(r * 0.2, r * 0.2, w + 0.16, 5, P.white), 0, 0, w / 2 + 0.08, 0, -PI / 2)]; if (!opt.lite) for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; g.push(at(block(0.2, 0.12, w * 1.06, P.asphaltDark), Math.cos(a) * r, Math.sin(a) * r, 0, 0, 0, a - PI / 2)); } return g.map(o => at(o, x, y, z, PI / 2)); };
// Farm truck of our own: round nose, high back wheels, striped sun roof. Drives toward +z.
export function tractor(P) {
  const g = [], Y = P.yellow;
  g.push(at(soft(1.15, 0.95, 2.1, 0.28, Y, P.orange), 0, 0.85, 1.0), at(soft(1.0, 0.5, 0.3, 0.12, P.white), 0, 0.98, 2.02), at(soft(1.5, 0.5, 1.5, 0.15, P.teal), 0, 0.75, -0.55), B(1.1, 0.2, 3, P.metalDark, 0, 0.65, 0.4));
  for (const s of [-1, 1]) { g.push(...wheel(P, 0.95, 0.5, s * 1.05, 0.95, -0.7, P.coral), ...wheel(P, 0.52, 0.34, s * 0.85, 0.52, 1.45, P.coral), at(G.extrude([[-1.15, 0], [-0.95, 0.75], [-0.4, 1.12], [0.4, 1.12], [0.95, 0.75], [1.15, 0], [0.95, 0], [0.75, 0.6], [0.3, 0.92], [-0.3, 0.92], [-0.75, 0.6], [-0.95, 0]], 0.62, P.teal), s * 1.05, 1.0, -0.7, PI / 2), blob(0.17, 1, 1, 0, P.lamp).translate(s * 0.33, 1.25, 2.16)); for (const z of [-1.2, 0.15]) g.push(B(0.09, 1.35, 0.09, P.white, s * 0.66, 1.5, z)); }
  for (let i = 0; i < 6; i++) g.push(at(G.box(0.31, 0.12, 2.0, i % 2 ? P.white : P.coral), -0.78 + i * 0.31, 2.85, -0.5));
  g.push(at(soft(0.8, 0.22, 0.6, 0.08, P.woodDark), 0, 1.45, -0.65), at(soft(0.8, 0.6, 0.16, 0.07, P.woodDark), 0, 1.6, -0.98), at(new THREE.TorusGeometry(0.24, 0.045, 4, 9), 0, 1.95, 0.02, 0, -0.9), G.cyl(0.08, 0.08, 1.1, 6, P.metalDark).translate(0.36, 1.75, 1.2), G.cyl(0.11, 0.13, 0.2, 6, P.coral).translate(0.36, 2.8, 1.2));
  paint(g[g.length - 3], P.navy); return join(g);
}
export function trailer(P) {
  const g = [B(2, 0.2, 3.2, P.wood, 0, 0.85, 0), B(0.14, 0.14, 1.8, P.metalDark, 0, 0.8, 2.3)]; for (const s of [-1, 1]) g.push(B(0.1, 0.6, 3.2, P.teal, s * 1, 1.0, 0), B(2, 0.6, 0.1, P.teal, 0, 1, s * 1.56), ...wheel(P, 0.5, 0.26, s * 1.05, 0.5, -0.4, P.yellow));
  const R = rng(4); for (let i = 0; i < (opt.lite ? 8 : 14); i++) g.push(at(blob(0.3, 0, i, 0.03, i % 4 ? P.orange : P.yellow, i % 4 ? P.kerbA : P.orange, [1.1, 0.75, 1.1]).translate(0, 0.2, 0), R(-0.65, 0.65), 1.05 + (i > 8 ? 0.36 : 0), R(-1.2, 1.2), R(0, 6))); return join(g);
}
export const hayBale = P => { const g = [at(G.cyl(0.75, 0.75, 1.3, 12, 0xf0cc5c), 0.65, 0.72, 0, 0, 0, PI / 2)]; if (!opt.lite) for (const s of [-1, 1]) { g.push(at(new THREE.RingGeometry(0.2, 0.32, 9), s * 0.66, 0.72, 0, s * PI / 2), at(new THREE.RingGeometry(0.45, 0.56, 9), s * 0.66, 0.72, 0, s * PI / 2)); paint(g.at(-1), 0xc9983a); paint(g.at(-2), 0xc9983a); g.push(at(G.cyl(0.77, 0.77, 0.07, 12, P.wood, null, true), s * 0.35 + 0.035, 0.72, 0, 0, 0, PI / 2)); } return join(g); };
export const hayBlock = P => join([block(1.6, 0.62, 0.9, 0xf0cc5c, 0xcf9e3c, 0.96), B(0.06, 0.65, 0.93, P.wood, -0.4, 0, 0), B(0.06, 0.65, 0.93, P.wood, 0.4, 0, 0)]);
export const crate = (P, col = null) => { const g = [B(1.1, 1.02, 1.1, P.trunkLight, 0, 0.04, 0, 0, 0, 0, P.wood)]; for (const s of [-1, 1]) for (const y of [0, 0.94]) g.push(B(1.22, 0.16, 0.12, P.woodDark, 0, y, s * 0.55), B(0.12, 0.16, 1.22, P.woodDark, s * 0.55, y, 0)); if (!opt.lite) for (const a of [-1, 1]) for (const b of [-1, 1]) g.push(B(0.14, 1.1, 0.14, P.woodDark, a * 0.55, 0, b * 0.55)); if (col) { const R = rng(3); for (let i = 0; i < 9; i += opt.lite ? 2 : 1) g.push(blob(0.19, 0, i, 0, i % 3 ? col : shade(col, 0.15)).translate(-0.36 + (i % 3) * 0.36, 1.14 + R(0, 0.06), -0.36 + Math.floor(i / 3) * 0.36)); } return join(g); };
export function sheep(P, black = false) {
  const w = black ? 0x5d4a44 : 0xfff8ea, lo = black ? 0x3f322e : 0xd9cdbf, f = black ? 0xf3e3cf : 0x4a3b3a, g = [blob(0.62, 1, 3, 0.09, w, lo, [0.82, 0.8, 1.12]).translate(0, 0.86, 0)], R = rng(6);
  for (let i = 0; i < (opt.lite ? 1 : 5); i++) { const a = R(0, 6.28), u = R(0.1, 0.9), q = Math.sqrt(1 - u * u); g.push(blob(0.23, 0, i, 0, w, lo).translate(Math.cos(a) * q * 0.42, 0.88 + u * 0.38, Math.sin(a) * q * 0.58)); }
  g.push(at(blob(0.26, 0, 2, 0, f, null, [0.8, 0.95, 1.25]), 0, 1.08, 0.86, 0, 0.45), blob(0.23, 0, 2, 0.08, w).translate(0, 1.3, 0.72));
  for (const s of [-1, 1]) { g.push(at(blob(0.13, 0, 1, 0, f, null, [1.3, 0.4, 0.7]), s * 0.27, 1.16, 0.76, 0, 0, -s * 0.4), blob(0.045, 0, 1, 0, P.white).translate(s * 0.15, 1.16, 1.02)); for (const z of [-0.38, 0.38]) g.push(G.cyl(0.075, 0.07, 0.5, 4, f, null, true).translate(s * 0.25, 0, z)); }
  return join(g);
}
export function cow(P, graze = false) {
  const w = P.white, d = 0x8a4b2f, g = [at(soft(1.0, 1.05, 2.1, 0.34, w, 0xe9d8c4), 0, 0.72, 0), at(blob(0.42, 0, 2, 0.1, d, null, [0.35, 0.95, 1.2]), 0.42, 1.36, 0.45), at(blob(0.42, 0, 5, 0.1, d, null, [0.35, 0.9, 1.0]), -0.42, 1.35, -0.35), at(blob(0.4, 0, 7, 0.1, d, null, [1.05, 0.3, 1.1]), 0.05, 1.7, -0.5), at(blob(0.3, 0, 7, 0.1, d, null, [0.35, 0.9, 1.0]), 0.44, 1.2, -0.72)];
  const hd = [block(0.54, 0.56, 0.78, d, null, 0.86), at(block(0.46, 0.36, 0.34, 0xffc7b0, null, 0.88), 0, -0.02, 0.44), B(0.16, 0.5, 0.5, w, 0, 0.1, 0.17)]; for (const s of [-1, 1]) hd.push(at(blob(0.16, 0, 1, 0, d, null, [1.4, 0.45, 0.8]), s * 0.4, 0.42, -0.12), at(G.cone(0.07, 0.26, 5, P.cream), s * 0.2, 0.52, -0.14, 0, 0, -s * 0.4), blob(0.055, 0, 1, 0, P.navy).translate(s * 0.25, 0.36, 0.26), blob(0.035, 0, 1, 0, 0x9a5a4a).translate(s * 0.1, 0.2, 0.6));
  g.push(beam([0, 1.45, 0.85], graze ? [0, 0.95, 1.45] : [0, 1.8, 1.4], 0.5, d, 0.42)); for (const o of hd) g.push(at(o, 0, graze ? 0.45 : 1.55, graze ? 1.5 : 1.4, 0, graze ? 0.75 : 0.12));
  for (const s of [-1, 1]) for (const z of [-0.72, 0.72]) g.push(G.cyl(0.12, 0.15, 0.85, 5, w, null, true).translate(s * 0.33, 0.06, z), G.cyl(0.14, 0.14, 0.16, 5, P.woodDark, null, true).translate(s * 0.33, 0, z)); g.push(beam([0, 1.55, -1.03], [0.1, 0.75, -1.16], 0.07, w), blob(0.11, 0, 1, 0, d).translate(0.1, 0.7, -1.16), blob(0.2, 0, 1, 0, 0xffc7b0).translate(0, 0.76, -0.45));
  return join(g);
}
export function gazebo(P) { // 8 sides, floor flush with the ground so people can walk in
  const g = [G.cyl(3.9, 3.7, 1.0, 8, P.rockLight, P.rock).translate(0, -0.86, 0), G.cyl(3.4, 3.4, 0.06, 8, P.trunkLight).translate(0, 0.13, 0)], R = 3.25;
  for (let i = 0; i < 8; i++) {
    const a = (i + 0.5) / 8 * 6.283 - PI / 8 + PI / 8, b = a + 6.283 / 8, p = [Math.sin(a) * R, Math.cos(a) * R], q = [Math.sin(b) * R, Math.cos(b) * R];
    g.push(at(G.cyl(0.13, 0.11, 2.95, 6, P.white), p[0], 0.1, p[1]), blob(0.17, 0, 1, 0, P.yellow).translate(p[0], 3.05, p[1]), beam([p[0], 2.95, p[1]], [q[0], 2.95, q[1]], 0.24, P.white), ...(opt.lite ? [] : [beam([p[0], 2.6, p[1]], [p[0] + (q[0] - p[0]) * 0.22, 2.9, p[1] + (q[1] - p[1]) * 0.22], 0.1, P.white), beam([q[0], 2.6, q[1]], [q[0] + (p[0] - q[0]) * 0.22, 2.9, q[1] + (p[1] - q[1]) * 0.22], 0.1, P.white)]));
    if (i % 4 !== 3) { g.push(beam([p[0], 1.05, p[1]], [q[0], 1.05, q[1]], 0.12, P.white), beam([p[0], 0.35, p[1]], [q[0], 0.35, q[1]], 0.08, P.white)); if (!opt.lite) for (let t = 1; t < 6; t++) g.push(at(G.box(0.06, 0.7, 0.06, P.white), p[0] + (q[0] - p[0]) * t / 6, 0.35, p[1] + (q[1] - p[1]) * t / 6)); const m = a + PI / 8; g.push(at(G.box(2.0, 0.08, 0.45, P.teal), Math.sin(m) * 2.65, 0.55, Math.cos(m) * 2.65, m)); }
    const c = i % 2 ? P.white : P.coral, T = (r0, y0, r1, y1, col) => tris([[[Math.sin(a) * r0, y0, Math.cos(a) * r0], [Math.sin(b) * r0, y0, Math.cos(b) * r0], [Math.sin(b) * r1, y1, Math.cos(b) * r1], shade(col, -0.08), col], [[Math.sin(a) * r0, y0, Math.cos(a) * r0], [Math.sin(b) * r1, y1, Math.cos(b) * r1], [Math.sin(a) * r1, y1, Math.cos(a) * r1], shade(col, -0.08), col]], [Math.sin(a + PI / 8) * 0.55, 0.83, Math.cos(a + PI / 8) * 0.55]);
    g.push(T(4.1, 2.95, 1.35, 4.5, c), T(1.65, 4.85, 0.05, 5.9, c), beam([Math.sin(a) * 1.25, 4.4, Math.cos(a) * 1.25], [Math.sin(a) * 1.25, 4.95, Math.cos(a) * 1.25], 0.12, P.white), beam([Math.sin(a) * 4.1, 2.92, Math.cos(a) * 4.1], [Math.sin(b) * 4.1, 2.92, Math.cos(b) * 4.1], 0.14, P.yellow));
    g.push(tris([[[Math.sin(b) * 4.05, 2.9, Math.cos(b) * 4.05], [Math.sin(a) * 4.05, 2.9, Math.cos(a) * 4.05], [0, 4.6, 0], 0xf1d9b8]], [0, -0.6, 0]));
  }
  g.push(blob(0.24, 1, 1, 0, P.yellow).translate(0, 6.0, 0)); return join(g);
}
export function boat(P, col, trim) {
  const N = 7, sec = (k, dy) => Array.from({ length: N }, (_, i) => { const t = i / (N - 1), w = 0.72 * k * Math.pow(Math.sin(PI * (0.1 + t * 0.9)), 0.55), z = -1.8 + 3.7 * t, rise = 0.34 * Math.pow(Math.abs(t - 0.4) / 0.6, 2.4), y0 = 0.05 + rise * 0.8 + dy; return [[-w, 0.55 + rise, z], [-w * 0.86, 0.25 + rise * 0.8 + dy, z], [-w * 0.45, y0, z], [w * 0.45, y0, z], [w * 0.86, 0.25 + rise * 0.8 + dy, z], [w, 0.55 + rise, z]]; });
  const o = sec(1, 0), n = sec(0.87, 0.11), g = [loft(o, (i, j) => (j === 0 || j === 5 ? col : shade(col, -0.18))), loft(n, P.trunkLight, true)];
  if (!opt.lite) for (const j of [0, 5]) for (let i = 0; i < N - 1; i++) g.push(beam([o[i][j][0], o[i][j][1], o[i][j][2]], [o[i + 1][j][0], o[i + 1][j][1], o[i + 1][j][2]], 0.09, trim));
  g.push(B(0.98, 0.07, 0.34, P.wood, 0, 0.36, -0.7), B(1.06, 0.07, 0.34, P.wood, 0, 0.36, 0.35), B(0.86, 0.52, 0.09, trim, 0, 0.12, -1.8), beam([-1.35, 0.62, 0.5], [0.5, 0.6, -0.35], 0.06, P.trunkLight), at(soft(0.2, 0.05, 0.6, 0.02, P.white), -1.5, 0.6, 0.6, -1.1)); return join(g);
}
export function jetty(P, L = 13) { // from z = 0 (shore) out to z = L; deck at y = 0
  const g = [], R = rng(2); const dz = opt.lite ? 1.3 : 0.42; for (let z = 0.15; z < L; z += dz) g.push(at(G.box(2.1 + R(-0.06, 0.1), 0.1, dz - 0.06, R(0, 1) < 0.4 ? P.wood : P.trunkLight), R(-0.03, 0.03), -0.1, z, R(-0.02, 0.02)));
  g.push(B(4.6, 0.1, 2.4, P.trunkLight, 0, -0.11, L + 1.1)); for (const x of [-1.05, 1.05]) { g.push(B(0.14, 0.2, L, P.woodDark, x * 0.85, -0.3, L / 2)); for (let z = 1; z <= L; z += 3) g.push(G.cyl(0.13, 0.13, 3.4, 6, P.woodDark, null, true).translate(x * 1.08, -2.6, z), G.cyl(0.15, 0.15, 0.14, 6, P.white).translate(x * 1.08, 0.78, z)); }
  for (const x of [-2.2, 2.2]) for (const z of [L + 0.05, L + 2.2]) g.push(G.cyl(0.13, 0.13, 3.5, 6, P.woodDark).translate(x, -2.6, z), G.cyl(0.15, 0.15, 0.14, 6, P.white).translate(x, 0.88, z));
  g.push(at(new THREE.TorusGeometry(0.34, 0.1, 5, 10), 2.2, 0.45, L + 2.38), G.cyl(0.05, 0.05, 2.2, 5, P.white).translate(-2.2, 0.8, L + 2.2), blob(0.19, 1, 1, 0, P.lamp).translate(-2.2, 3.1, L + 2.2)); paint(g.at(-3), P.coral); return join(g);
}
export const table = P => { const g = [B(2.2, 0.1, 0.9, P.trunkLight, 0, 0.72, 0)]; for (const s of [-1, 1]) g.push(B(2.2, 0.08, 0.36, P.trunkLight, 0, 0.42, s * 0.85), beam([s * 0.8, 0, -0.95], [s * 0.8, 0.75, 0.25], 0.1, P.wood), beam([s * 0.8, 0, 0.95], [s * 0.8, 0.75, -0.25], 0.1, P.wood), B(0.1, 0.09, 1.9, P.wood, s * 0.8, 0.36, 0)); g.push(at(G.lathe([[0.02, 0], [0.16, 0], [0.26, 0.16]], 8, P.coral), 0.5, 0.82, 0), blob(0.1, 0, 1, 0, P.green).translate(0.5, 0.98, 0), blob(0.1, 0, 1, 0, P.yellow).translate(0.6, 0.97, 0.05), G.cyl(0.08, 0.06, 0.3, 6, P.teal).translate(-0.4, 0.82, 0.1)); return join(g); };
export const parasol = (P, c = P.coral) => { const g = [G.cyl(0.05, 0.05, 2.7, 5, P.white)], n = 10; for (let i = 0; i < n; i++) { const a = i / n * 6.283, b = (i + 1) / n * 6.283, k = i % 2 ? P.white : c, p = t => [Math.sin(t) * 1.75, 2.2, Math.cos(t) * 1.75], q = t => [Math.sin(t) * 1.75, 2.0, Math.cos(t) * 1.75]; g.push(tris([[p(a), p(b), [0, 2.85, 0], k], [q(a), q(b), p(b), k], [q(a), p(b), p(a), k]], [Math.sin(a) * 0.35, 0.9, Math.cos(a) * 0.35]), tris([[p(b), p(a), [0, 2.8, 0], shade(k, -0.2)]], [0, -0.5, 0])); } return join(g); };
export const blanket = (P, c = P.coral) => { const g = []; for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) g.push(B(0.44, 0.05, 0.44, (i + j) % 2 ? c : P.white, (i - 2) * 0.44, 0, (j - 2) * 0.44)); g.push(at(soft(0.6, 0.34, 0.4, 0.06, P.trunkLight, P.wood), 0.5, 0.05, 0.4, 0.4), at(new THREE.TorusGeometry(0.22, 0.03, 4, 8, PI), 0.5, 0.38, 0.4, 0.4), blob(0.12, 0, 1, 0, P.coral).translate(-0.4, 0.14, 0.2), blob(0.12, 0, 1, 0, P.yellow).translate(-0.2, 0.14, 0.35)); paint(g.at(-3), P.wood); return join(g); };
export const hive = (P, c) => { const g = [B(0.95, 0.1, 0.8, P.wood, 0, 0.3, 0)]; for (const x of [-0.36, 0.36]) for (const z of [-0.28, 0.28]) g.push(B(0.09, 0.32, 0.09, P.woodDark, x, 0, z)); g.push(at(block(0.8, 0.44, 0.68, c, shade(c, -0.12), 0.97), 0, 0.4, 0), at(block(0.8, 0.36, 0.68, P.white, null, 0.97), 0, 0.85, 0), B(0.96, 0.1, 0.84, P.metal, 0, 1.2, 0), B(0.5, 0.06, 0.06, P.woodDark, 0, 0.46, 0.35), B(0.6, 0.05, 0.2, P.wood, 0, 0.4, 0.42)); return join(g); };
export function stall(P) { // roadside stand; sign goes at y 2.75
  const g = [B(3.4, 0.95, 0.9, P.teal, 0, 0, 0.6, 0, 0, 0, shade(P.teal, -0.2)), B(3.7, 0.1, 1.15, P.trunkLight, 0, 0.95, 0.6), B(3.4, 2.3, 0.1, P.trunkLight, 0, 0, -1.1), B(3.2, 0.08, 0.4, P.wood, 0, 1.3, -0.85), B(3.2, 0.08, 0.4, P.wood, 0, 1.8, -0.85)], R = rng(9);
  for (const x of [-1.7, 1.7]) g.push(B(0.12, 2.75, 0.12, P.white, x, 0, 1.15), B(0.12, 2.9, 0.12, P.white, x, 0, -1.1)); for (let i = 0; i < 9; i++) g.push(at(G.box(0.45, 0.07, 2.9, i % 2 ? P.white : P.yellow), -1.8 + i * 0.45, 2.75, 0.25, 0, 0.14), at(G.cyl(0.225, 0.225, 0.07, 8, i % 2 ? P.white : P.yellow), -1.8 + i * 0.45, 2.55, 1.66, 0, PI / 2));
  for (let i = 0; i < 9; i++) for (const y of [1.38, 1.88]) if (R(0, 1) < (opt.lite ? 0.4 : 0.85)) g.push(block(0.21, 0.24, 0.21, i % 3 ? P.orange : P.yellow, null, 0.95).translate(-1.35 + i * 0.34, y, -0.85), block(0.23, 0.07, 0.23, P.white).translate(-1.35 + i * 0.34, y + 0.24, -0.85));
  [P.coral, P.orange, P.green, P.yellow].forEach((c, k) => { g.push(at(G.box(0.74, 0.2, 0.7, P.wood), -1.25 + k * 0.84, 1.05, 0.65)); for (let i = 0; i < 9; i += opt.lite ? 2 : 1) g.push(blob(0.12, 0, i, 0, i % 3 ? c : shade(c, 0.12)).translate(-1.47 + k * 0.84 + (i % 3) * 0.22, 1.3, 0.43 + Math.floor(i / 3) * 0.22)); }); return join(g);
}
export function gateArch(P, w = 4.6) { // timber gate, 3.6 m clear height; board plane at y 4.35, z 0.17
  const g = []; for (const s of [-1, 1]) g.push(at(soft(1.0, 1.1, 1.0, 0.12, P.rockLight, P.rock), s * w / 2, -0.35, 0), B(0.42, 4.7, 0.42, P.wood, s * w / 2, 0.2, 0, 0, 0, 0, P.woodDark), beam([s * w / 2, 3, 0], [s * (w / 2 - 0.9), 3.75, 0], 0.2, P.wood), blob(0.34, 1, 1, 0, P.yellow).translate(s * w / 2, 5.05, 0), at(blob(0.55, 1, 3, 0.12, P.leaf, P.leafDeep), s * (w / 2 + 0.1), 0.95, 0.4), blob(0.2, 0, 1, 0, P.pink).translate(s * w / 2 + 0.2, 1.35, 0.75), blob(0.2, 0, 1, 0, P.yellow).translate(s * w / 2 - 0.3, 1.2, 0.8)); g.push(B(w + 1.2, 0.34, 0.36, P.wood, 0, 3.7, 0), at(soft(w - 0.3, 1.02, 0.26, 0.1, P.woodDark), 0, 3.95, 0)); return join(g);
}
export function roseArch(P) { // garden arch 2 m wide, 2.9 m clear
  const g = [], R = rng(12), pt = t => { const a = PI * t; return [-Math.cos(a) * 1.15, t < 0.001 || t > 0.999 ? 0 : 2.0 + Math.sin(a) * 1.0]; }; const p = [[-1.15, 0], ...[0, 0.2, 0.4, 0.6, 0.8, 1].map(t => [-Math.cos(PI * t) * 1.15, 2 + Math.sin(PI * t) * 1.05]), [1.15, 0]];
  for (const z of [-0.5, 0.5]) for (let i = 0; i < p.length - 1; i++) g.push(beam([...p[i], z], [...p[i + 1], z], 0.09, P.white)); for (let i = 1; i < p.length - 1; i++) g.push(beam([...p[i], -0.5], [...p[i], 0.5], 0.06, P.white)); for (const s of [-1, 1]) for (const y of [0.5, 1, 1.5]) g.push(beam([s * 1.15, y, -0.5], [s * 1.15, y, 0.5], 0.06, P.white));
  for (let i = 0; i < (opt.lite ? 12 : 22); i++) { const t = R(0, 1), a = PI * t, s = R(0, 1) < 0.45, x = s ? (R(0, 1) < 0.5 ? -1.2 : 1.2) : -Math.cos(a) * 1.25, y = s ? R(0.2, 2) : 2 + Math.sin(a) * 1.15; g.push(blob(R(0.2, 0.34), 0, i, 0.1, i % 2 ? P.leaf : P.leafLight, P.leafDeep).translate(x, y, R(-0.5, 0.5)), blob(0.12, 0, 1, 0, [P.pink, P.coral, P.white][i % 3]).translate(x * 1.1, y + R(-0.1, 0.25), R(-0.6, 0.6))); } return join(g);
}
export const scarecrow = P => join([B(0.12, 2.1, 0.12, P.woodDark, 0, 0, 0), B(1.9, 0.1, 0.1, P.woodDark, 0, 1.5, 0), at(soft(0.6, 0.85, 0.36, 0.1, P.teal), 0, 0.85, 0), B(1.4, 0.24, 0.24, P.teal, 0, 1.42, 0), blob(0.26, 1, 1, 0, P.cream).translate(0, 1.95, 0), G.cyl(0.5, 0.48, 0.05, 10, 0xe5b94c).translate(0, 2.1, 0), G.cone(0.28, 0.4, 8, 0xe5b94c).translate(0, 2.12, 0), B(0.66, 0.1, 0.4, P.coral, 0, 1.62, 0), blob(0.04, 0, 1, 0, P.navy).translate(-0.1, 1.98, 0.24), blob(0.04, 0, 1, 0, P.navy).translate(0.1, 1.98, 0.24), blob(0.16, 0, 1, 0, 0xe5b94c).translate(-0.8, 1.52, 0), blob(0.16, 0, 1, 0, 0xe5b94c).translate(0.8, 1.52, 0)]);
export const well = P => { const g = [G.cyl(1.05, 1.0, 1.35, 12, P.rockLight, P.rock).translate(0, -0.35, 0), G.cyl(1.15, 1.15, 0.16, 12, P.rockWarm).translate(0, 0.98, 0), G.cyl(0.8, 0.8, 0.05, 12, P.navy).translate(0, 1.13, 0)]; for (const s of [-1, 1]) g.push(B(0.16, 2.6, 0.16, P.wood, s * 0.95, 0, 0)); g.push(at(G.extrude([[-1, 0], [1, 0], [0, 0.8]], 2.7, P.roof, shade(P.roof, -0.2)), 0, 2.5, 0, PI / 2), at(G.cyl(0.12, 0.12, 1.9, 6, P.woodDark), 0.95, 1.9, 0, 0, 0, PI / 2), G.cyl(0.18, 0.22, 0.34, 8, P.wood).translate(0.2, 1.2, 0), G.cyl(0.02, 0.02, 0.5, 3, P.cream).translate(0.2, 1.5, 0)); return join(g); };
export const planter = (P, i = 0) => { const g = [block(2.2, 1.0, 0.95, P.trunkLight, P.wood, 1), B(2.3, 0.12, 1.05, P.woodDark, 0, 0.92, 0)], c = [[P.pink, P.white], [P.yellow, P.coral], [P.violet, P.pink]][i % 3]; for (let j = 0; j < 7; j += opt.lite ? 2 : 1) g.push(blob(0.28, 0, j, 0.1, P.leaf, P.leafDeep).translate(-0.9 + j * 0.3, 1.08, (j % 2 - 0.5) * 0.4), blob(0.15, 0, j, 0, c[j % 2]).translate(-0.9 + j * 0.3, 1.36, (j % 3 - 1) * 0.28)); return join(g); };
export const duck = P => join([blob(0.3, opt.lite ? 0 : 1, 2, 0.03, P.white, null, [0.75, 0.6, 1.25]).translate(0, 0.1, 0), blob(0.17, 0, 1, 0, P.white).translate(0, 0.44, 0.27), at(G.cone(0.08, 0.2, 5, P.orange), 0, 0.42, 0.4, 0, PI / 2), at(G.cone(0.14, 0.24, 5, P.white), 0, 0.16, -0.36, 0, -1.1)]);
export const bird = P => tris([[[0, 0, 0.35], [0, 0, -0.3], [0.9, 0.25, -0.15], P.white, P.white, P.metal], [[0, 0, -0.3], [0, 0, 0.35], [-0.9, 0.25, -0.15], P.white, P.white, P.metal]], [0, 1, 0], true);
