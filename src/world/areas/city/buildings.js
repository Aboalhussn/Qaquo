import { rng, G } from '../../core/kit.js';
import { rr, circle, shade } from './mesh.js';
// Building designs. Each draws in local space: front faces +z, base at y = 0, centred on its plot.
export const FH = 3.2, GH = 4.3;
export function tools(m, k, add) {
  const P = k.PAL, low = m.low, r = rng(77);
  const GL = 0x255079, GT = 0x8fd0f0;
  // ---- facades: f 0 front, 1 right, 2 back, 3 left; u along the wall (viewer's right +), v up, o out of the wall
  const fac = (w, d) => [[[0, d / 2], [1, 0], [0, 1], w], [[w / 2, 0], [0, -1], [1, 0], d], [[0, -d / 2], [-1, 0], [0, -1], w], [[-w / 2, 0], [0, 1], [-1, 0], d]].map(([c, u, n, len], f) => ({ f, len, at: (a, v, o = 0) => [c[0] + u[0] * a + n[0] * o, v, c[1] + u[1] * a + n[1] * o] }));
  const pane = (F, u, v, w, h, o, col, top = col, mat = 'solid') => m.quad(F.at(u - w / 2, v, o), F.at(u + w / 2, v, o), F.at(u + w / 2, v + h, o), F.at(u - w / 2, v + h, o), col, top, mat);
  // box standing out of a wall
  const bump = (F, u, v, w, h, o, col, { bottom = col, under = true, top = true, o0 = 0, mat = 'solid' } = {}) => {
    const a = u - w / 2, b = u + w / 2; pane(F, u, v, w, h, o, bottom, col, mat);
    m.quad(F.at(a, v, o0), F.at(a, v, o), F.at(a, v + h, o), F.at(a, v + h, o0), bottom, col, mat); m.quad(F.at(b, v, o), F.at(b, v, o0), F.at(b, v + h, o0), F.at(b, v + h, o), bottom, col, mat);
    if (top) m.quad(F.at(a, v + h, o), F.at(b, v + h, o), F.at(b, v + h, o0), F.at(a, v + h, o0), col, col, mat); if (under) m.quad(F.at(a, v, o0), F.at(b, v, o0), F.at(b, v, o), F.at(a, v, o), bottom, bottom, mat);
  };
  const glass = (F, u, v, w, h, o) => { const t = r(-0.12, 0.12); pane(F, u, v, w, h, o, shade(GL, t), shade(GT, t * 0.6), 'shiny'); };
  const arc = (F, u, v, w, h, o, col, top, mat, n = 5) => { const pts = [[u - w / 2, v], [u + w / 2, v]], hh = h - w / 2; for (let i = 0; i <= n; i++) { const t = (i / n) * Math.PI; pts.push([u + Math.cos(t) * w / 2, v + hh + Math.sin(t) * w / 2]); } for (let i = 1; i < pts.length - 1; i++) m.tri(F.at(...pts[0], o), F.at(...pts[i], o), F.at(...pts[i + 1], o), col, i === 1 ? col : top, top, mat); };
  const win = (F, u, v, w, h, { frame = P.white, sill = true, shutter = null, arch = false, curtain = true, split = false, dark = null } = {}) => {
    if (arch) { arc(F, u, v - 0.12, w + 0.36, h + 0.3, 0.05, frame, frame, 'solid', low ? 2 : 4); arc(F, u, v, w, h, 0.09, GL, GT, 'shiny', low ? 2 : 4); }
    else { if (dark) pane(F, u, v + h + 0.14, w + 0.4, 0.2, 0.045, dark); pane(F, u, v - 0.14, w + 0.32, h + 0.28, 0.05, frame); glass(F, u, v, w, h, 0.09); }
    if (split && !low) pane(F, u, v, 0.1, h, 0.12, frame);
    if (curtain && !low && !arch && r() < 0.2) { const c = r() < 0.4 ? 0xffe2a0 : P.white; if (r() < 0.5) pane(F, u, v + h * 0.55, w, h * 0.45, 0.11, shade(c, -0.12), c); else pane(F, u - w * 0.33, v, w * 0.34, h, 0.11, shade(c, -0.15), c); }
    if (sill && !low && F.f === 0) { m.quad(F.at(u - w / 2 - 0.28, v - 0.3, 0.26), F.at(u + w / 2 + 0.28, v - 0.3, 0.26), F.at(u + w / 2 + 0.28, v - 0.12, 0.26), F.at(u - w / 2 - 0.28, v - 0.12, 0.26), shade(frame, -0.18), frame); m.quad(F.at(u - w / 2 - 0.28, v - 0.12, 0.26), F.at(u + w / 2 + 0.28, v - 0.12, 0.26), F.at(u + w / 2 + 0.28, v - 0.12, 0), F.at(u - w / 2 - 0.28, v - 0.12, 0), frame); }
    if (shutter && !low) for (const g of [-1, 1]) pane(F, u + g * (w * 0.75 + 0.2), v - 0.06, w * 0.46, h + 0.12, 0.1, shade(shutter, -0.15), shutter);
  };
  const grid = (F, bays, floors, w, h, opt = {}, v0 = GH, fh = FH, skip = null) => { const g = F.len / bays; for (let i = 0; i < floors; i++) for (let j = 0; j < bays; j++) { if (skip?.(i, j)) continue; win(F, (j + 0.5) * g - F.len / 2, v0 + i * fh + (fh - h) * 0.42, w, h, opt); } };
  const balcony = (F, u, v, w, dep, col, rail, { plant = false, solid = true } = {}) => {
    bump(F, u, v - 0.22, w, 0.24, dep, col, { bottom: shade(col, -0.22) }); const y = v + 0.05, H = 0.95, a = u - w / 2 + 0.06, b = u + w / 2 - 0.06, o = dep - 0.08;
    const side = (p, q, y0, y1, c) => { m.quad([p[0], y0, p[2]], [q[0], y0, q[2]], [q[0], y1, q[2]], [p[0], y1, p[2]], shade(c, -0.14), c); m.quad([q[0], y0, q[2]], [p[0], y0, p[2]], [p[0], y1, p[2]], [q[0], y1, q[2]], shade(c, -0.25), shade(c, -0.1)); };
    const run = (p, q) => { if (solid) side(p, q, y, y + H * 0.78, rail); else { side(p, q, y + 0.2, y + 0.3, rail); side(p, q, y + 0.5, y + 0.6, rail); } side(p, q, y + H - 0.1, y + H, solid ? P.white : rail); };
    run(F.at(a, 0, o), F.at(b, 0, o)); if (!low) { run(F.at(a, 0, 0), F.at(a, 0, o)); run(F.at(b, 0, o), F.at(b, 0, 0)); }
    if (plant && !low) add('bush', F.at(u + (r() - 0.5) * w * 0.5, y + H * 0.75, dep - 0.35), 0.42 + r() * 0.2);
  };
  const awning = (F, u, v, w, dep, a, b = P.white) => {
    const n = Math.max(3, Math.round(w / (low ? 1.6 : 0.9))), s = w / n;
    for (let i = 0; i < n; i++) { const x0 = u - w / 2 + i * s, x1 = x0 + s, c = i % 2 ? b : a; m.quad(F.at(x0, v - 0.75, dep), F.at(x1, v - 0.75, dep), F.at(x1, v, 0.05), F.at(x0, v, 0.05), shade(c, -0.04), c); m.quad(F.at(x0, v - 1.1, dep), F.at(x1, v - 1.1, dep), F.at(x1, v - 0.75, dep), F.at(x0, v - 0.75, dep), c); }
    m.quad(F.at(u - w / 2, v - 0.02, 0.05), F.at(u + w / 2, v - 0.02, 0.05), F.at(u + w / 2, v - 0.8, dep), F.at(u - w / 2, v - 0.8, dep), shade(a, -0.45));
  };
  const door = (F, u, w = 1.5, col = P.woodDark, h = 2.5) => { bump(F, u, 0, w + 0.5, h + 0.3, 0.14, P.white, { bottom: shade(P.white, -0.25), under: false }); pane(F, u, 0.1, w, h - 0.1, 0.17, shade(col, -0.2), col); pane(F, u, 1.2, w * 0.6, h - 1.55, 0.2, GL, GT, 'shiny'); bump(F, u, 0, w + 0.9, 0.12, 0.9, P.pavement, { under: false }); };
  // shop: glass front, frame posts, door, goods, sign and awning
  const shop = (F, u, w, sign, a, { aw = true, h = 2.7 } = {}) => {
    pane(F, u, 0.05, w, h + 0.35, 0.05, shade(a, -0.4), shade(a, -0.2)); glass(F, u, 0.55, w - 0.4, h - 0.35, 0.1); pane(F, u, 0.55, w - 0.4, 0.7, 0.12, P.woodDark, P.wood);
    const n = Math.max(2, Math.round(w / 1.7)); for (let i = 0; i <= n; i++) pane(F, u - w / 2 + 0.2 + (i / n) * (w - 0.4), 0.05, 0.16, h + 0.2, 0.14, shade(P.white, -0.2), P.white);
    if (!low) for (let i = 0; i < n * 2; i++) pane(F, u - w / 2 + 0.45 + ((i + 0.5) / (n * 2)) * (w - 0.9), 1.25, 0.36, r(0.25, 0.6), 0.13, [P.yellow, P.coral, P.green, P.orange, P.pink][i % 5]);
    const du = u + w / 2 - 1.05; pane(F, du, 0.05, 1.25, 2.4, 0.16, shade(a, -0.15), a); pane(F, du, 0.75, 0.85, 1.45, 0.19, GL, GT, 'shiny');
    if (sign) { const sw = Math.min(w, 4.4), sh = sw / 4; bump(F, u, h + 0.42, sw + 0.24, sh + 0.2, 0.2, P.white, { bottom: shade(P.white, -0.15) }); add('sign', F.at(u, h + 0.52 + sh / 2, 0.24), sign, sw, sh, m.ry + [0, Math.PI / 2, Math.PI, -Math.PI / 2][F.f]); }
    if (aw) awning(F, u, h + 0.36, w, 1.5, a);
  };
  const band = (w, d, rad, y, h, o, col, seg = 2, under = true) => m.slab(rr(w + o * 2, d + o * 2, rad ? rad + o : 0, seg), y, y + h, col, shade(col, -0.16), { under, smooth: rad > 0.8 });
  // walls with soft dark foot, then roof floor and parapet
  const shell = (w, d, rad, y0, y1, col, { seg = 2, foot = true, roof = true } = {}) => { const pl = rr(w, d, rad, seg), sm = rad > 0; if (foot) { m.prism(pl, y0 - 1.2, y0, shade(col, -0.34), shade(col, -0.4), 'solid', sm); m.prism(pl, y0, y0 + 2.6, shade(col, -0.05), shade(col, -0.32), 'solid', sm); m.prism(pl, y0 + 2.6, y1, col, shade(col, -0.05), 'solid', sm); } else m.prism(pl, y0, y1, col, shade(col, -0.08), 'solid', sm); if (roof) m.cap(pl, y1, 0xcdbfb4); };
  const parapet = (w, d, rad, y, h, col, seg = 2) => { const a = rr(w, d, rad, seg), b = rr(w - 0.6, d - 0.6, Math.max(rad > 0 ? 0.02 : 0, rad - 0.3), seg); m.prism(a, y, y + h, col, col, 'solid', rad > 0); m.prism([...b].reverse(), y, y + h, shade(col, -0.2), shade(col, -0.3)); for (let i = 0; i < a.length; i++) { const j = (i + 1) % a.length; m.quad([a[i][0], y + h, a[i][1]], [a[j][0], y + h, a[j][1]], [b[j][0], y + h, b[j][1]], [b[i][0], y + h, b[i][1]], shade(col, 0.1)); } };
  const roofKit = (w, d, y, { hut = true, n = 2 } = {}) => {
    if (hut) { const x = w * (r() < 0.5 ? -0.22 : 0.22); m.box(x - 1.6, y, -d * 0.2 - 1.5, x + 1.6, y + 2.5, -d * 0.2 + 1.5, P.cream, shade(P.cream, -0.2)); m.box(x - 1.85, y + 2.5, -d * 0.2 - 1.75, x + 1.85, y + 2.72, -d * 0.2 + 1.75, P.white, shade(P.white, -0.2)); add('tank', [-x, y, -d * 0.12], 1, r(0, 6)); if (n > 1 && r() < 0.5) add('tank', [-x * 0.35, y, -d * 0.25], 0.8, r(0, 6)); }
    for (let i = 0; i < n; i++) add('ac', [r(-w * 0.32, w * 0.32), y, r(d * 0.05, d * 0.32)], 1.25, r() < 0.5 ? 0 : Math.PI / 2);
    if (!low) { if (r() < 0.7) add('antenna', [r(-w * 0.3, w * 0.3), y, r(-d * 0.35, 0)], r(0.8, 1.2), r(0, 6)); if (r() < 0.7) add('dish', [r(-w * 0.35, w * 0.35), y, r(0, d * 0.3)], 1, m.ry * 0 + 2.4); }
  };
  const acs = (F, n, floors) => { if (low) return; for (let i = 0; i < n; i++) add('ac', F.at((r() - 0.5) * F.len * 0.75, GH + Math.floor(r(0, floors)) * FH + 0.25, 0.36), 0.8, [0, Math.PI / 2, Math.PI, -Math.PI / 2][F.f]); };
  return { P, r, low, add, quad: (...q) => m.quad(...q), tri: (...q) => m.tri(...q), fac, pane, bump, glass, win, arc, grid, balcony, awning, door, shop, band, shell, parapet, roofKit, acs };
}

export const DESIGNS = {
  // Cream street house: shutters, middle balconies, chunky cornice
  classic(m, t, b) {
    const { P } = t, { w, d, n, c, a } = b, H = GH + n * FH, F = t.fac(w, d); t.shell(w, d, 0.5, 0, H, c); t.band(w, d, 0.5, GH - 0.35, 0.35, 0.22, P.white); t.band(w, d, 0.5, H - 0.35, 0.3, 0.3, P.white); t.band(w, d, 0.5, H - 0.05, 0.4, 0.62, P.white); t.parapet(w, d, 0.5, H + 0.35, 0.8, c);
    const bays = Math.max(3, Math.round(w / 3.4)), mid = Math.floor(bays / 2), g = w / bays; t.grid(F[0], bays, n, 1.25, 1.75, { shutter: a }, GH, FH, (i, j) => j === mid); t.grid(F[3], 3, n, 1.2, 1.7, { shutter: a }); t.grid(F[1], 3, n, 1.2, 1.7, {}); if (!t.low && !b.court) t.grid(F[2], 3, n, 1.2, 1.6, {});
    const u = (mid + 0.5) * g - w / 2; for (let i = 0; i < n; i++) { const v = GH + i * FH; t.pane(F[0], u, v + 0.05, 2, 2.4, 0.06, P.white); t.glass(F[0], u, v + 0.1, 1.6, 2.2, 0.1); t.pane(F[0], u, v + 0.1, 0.1, 2.2, 0.13, P.white); t.balcony(F[0], u, v, 3, 1.25, P.white, a, { plant: true }); }
    shops(t, F, w, b); t.roofKit(w, d, H + 0.35); t.acs(F[1], 3, n); return H;
  },
  // Rounded-corner block with ribbons of glass running round it
  deco(m, t, b) {
    const { P } = t, { w, d, n, c, a } = b, R = Math.min(w, d) * 0.36, H = GH + n * FH, sg = t.low ? 2 : 4; t.shell(w, d, R, 0, H, c, { seg: sg });
    for (let i = 0; i < n; i++) { const y = GH + i * FH, pl = rr(w + 0.08, d + 0.08, R, sg); m.prism(pl, y + 0.85, y + 2.45, 0x8fd0f0, 0x255079, 'shiny', true); t.band(w, d, R, y + 0.55, 0.3, 0.32, P.white, sg, !t.low); m.prism(rr(w + 0.24, d + 0.24, R, sg), y + 2.42, y + 2.66, a, a, 'solid', true); }
    if (!t.low) for (const f of t.fac(w, d)) if (f.f !== 2) for (let i = 0; i < n; i++) for (let j = -1; j <= 1; j++) t.pane(f, j * (f.len - R * 2) / 2.2, GH + i * FH + 0.85, 0.16, 1.6, 0.1, P.white);
    const F = t.fac(w, d); for (const g of [-1, 0, 1]) t.bump(F[0], g * 1.2, GH - 0.2, 0.45, H - GH + 3.4 - Math.abs(g) * 1.2, 0.7, a, { bottom: shade(a, -0.2) });
    t.band(w, d, R, GH - 0.6, 0.35, 0.9, P.white, sg); t.parapet(w, d, R, H, 1, c, sg); t.shop(F[0], 0, w - R * 2, b.sign?.[0], a, { aw: false }); t.shop(F[3], 0, d - R * 2, null, a, { aw: false }); m.slab(rr(w * 0.45, d * 0.45, 1.4, 3), H, H + 3, c, shade(c, -0.15), { smooth: true, under: false }); t.roofKit(w * 0.9, d * 0.9, H, { hut: false }); return H;
  },
  // Apartments: wide balconies with panels in changing colours
  flats(m, t, b) {
    const { P } = t, { w, d, n, c, a } = b, H = GH + n * FH, F = t.fac(w, d), cols = [a, P.white, shade(a, 0.22), P.yellow]; t.shell(w, d, 0.35, 0, H, c); t.parapet(w, d, 0.35, H, 0.9, P.white);
    const core = 2.8; t.bump(F[0], 0, GH, core, H - GH + 2.6, 0.5, a, { bottom: shade(a, -0.15) }); for (let i = 0; i < n; i++) t.glass(F[0], 0, GH + i * FH + 0.6, 1, 2, 0.55);
    const bw = (w - core) / 2 - 0.7; for (let i = 0; i < n; i++) for (const g of [-1, 1]) { const u = g * (core / 2 + 0.35 + bw / 2), v = GH + i * FH; t.pane(F[0], u, v + 0.02, bw * 0.84, 2.55, 0.05, P.white); t.glass(F[0], u, v + 0.08, bw * 0.78, 2.35, 0.09); if (!t.low) t.pane(F[0], u, v + 0.08, 0.12, 2.35, 0.12, P.white); t.balcony(F[0], u, v, bw, 1.5, P.white, cols[(i + (g > 0 ? 2 : 0)) % 4], { plant: (i + g) % 3 === 0 }); }
    if (b.mural !== 3) t.grid(F[3], 3, n, 1.8, 1.7, { split: true }); if (b.mural !== 1) t.grid(F[1], 3, n, 1.8, 1.7, { split: true }); if (!t.low && !b.court) t.grid(F[2], 3, n, 1.6, 1.5, {}); shops(t, F, w, b); t.roofKit(w, d, H); t.acs(F[1], 4, n); return H;
  },
  // Terraces stepping back, full of plants
  steps(m, t, b) {
    const { P } = t, { w, d, n, c, a } = b; let y = 0, z = 0, ww = w, dd = d, H = 0; const lev = Math.min(4, Math.max(3, Math.round(n / 2)));
    for (let i = 0; i < lev; i++) {
      const fl = i === 0 ? GH + FH : FH * 2, col = i % 2 ? shade(c, 0.05) : c, pl = rr(ww, dd, 0.6); m.prism(pl.map(p => [p[0], p[1] + z]), y - (i ? 0 : 1.2), y + (i ? 0.01 : 0), col, shade(col, -0.35), 'solid', true); m.prism(pl, y, y + fl, col, shade(col, i ? -0.1 : -0.25), 'solid', true, 0, z); m.slab(rr(ww + 0.5, dd + 0.5, 0.8), y + fl, y + fl + 0.35, P.white, shade(P.white, -0.2), { z });
      const F = t.fac(ww, dd).map(f => ({ ...f, at: (u, v, o) => { const p = f.at(u, v, o); p[2] += z; return p; } })), v0 = y + (i ? 0 : GH);
      const fln = i ? 2 : 1; for (let q = 0; q < fln; q++) { t.grid(F[0], Math.max(2, Math.round(ww / 3.2)), 1, 1.9, 1.9, { split: true }, v0 + q * FH); for (const s of [1, 3]) t.grid(F[s], Math.max(2, Math.round(dd / 4)), 1, 1.6, 1.8, {}, v0 + q * FH); if (b.seen) t.grid(F[2], 4, 1, 1.9, 1.8, {}, v0 + q * FH); }
      if (i === 0) shops(t, F, w, b); y += fl + 0.35; H = y;
      if (i < lev - 1) { const nd = dd * 0.76, nz = z - (dd - nd) / 2 + 0.2; t.bump({ at: (u, v, o) => [u, v, z + dd / 2 - 0.5 + o] }, 0, y, ww - 0.4, 0.8, 0.5, a, { bottom: shade(a, -0.2), under: false }); const nb = Math.round(ww / (t.low ? 3.4 : 2.2)); for (let j = 0; j < nb; j++) t.add('bush', [-ww / 2 + 1 + j * (ww - 2) / (nb - 1), y + 0.95, z + dd / 2 - 0.35], t.r(0.55, 0.85)); dd = nd; z = nz; ww *= 0.9; }
    }
    // pergola on top
    for (const x of [-1, 1]) for (const q of [-1, 1]) m.box(x * ww * 0.36 - 0.12, y, z + q * dd * 0.3 - 0.12, x * ww * 0.36 + 0.12, y + 2.5, z + q * dd * 0.3 + 0.12, P.wood); for (let j = 0; j < (t.low ? 3 : 6); j++) { const x = -ww * 0.4 + j * ww * 0.8 / (t.low ? 2 : 5); m.box(x - 0.1, y + 2.5, z - dd * 0.4, x + 0.1, y + 2.7, z + dd * 0.4, P.wood, P.woodDark, 'fbrltu'); } return H;
  },
  // Walk-through arches below, arched windows above
  arcade(m, t, b) {
    const { P } = t, { w, d, n, c, a } = b, H = 5 + n * FH, F = t.fac(w, d), g = Math.round(w / 4.2), s = w / g, dep = 3.4, inner = d - dep;
    m.prism(rr(w, inner).map(p => [p[0], p[1] - dep / 2]), -1.2, 5, c, shade(c, -0.4)); const up = rr(w, d, 0.2); m.prism(up, 5, H, c, shade(c, -0.06)); m.cap(up, H, P.concrete); m.cap(up, 4.98, shade(c, -0.3), 'solid', true);
    const wall = (y0, zz) => { for (let i = 0; i < g; i++) { const u = (i + 0.5) * s - w / 2, rad = s / 2 - 0.45, N = t.low ? 4 : 8, sp = 2.9; for (const [o, dir] of [[0, 1], [-0.6, -1]]) { const col = o ? shade(c, -0.25) : c; for (const e of [-1, 1]) { const x0 = u + e * s / 2, x1 = u + e * rad, l = Math.min(x0, x1), h = Math.max(x0, x1); const q = [F[0].at(l, 0, o), F[0].at(h, 0, o), F[0].at(h, sp, o), F[0].at(l, sp, o)]; dir > 0 ? m.quad(...q, shade(col, -0.25), col) : m.quad(q[1], q[0], q[3], q[2], shade(col, -0.25), col); }
      for (let j = 0; j < N; j++) { const t0 = (j / N) * Math.PI, t1 = ((j + 1) / N) * Math.PI, p = q => [u - Math.cos(q) * rad, sp + Math.sin(q) * rad], [xa, ya] = p(t0), [xb, yb] = p(t1), l = j === 0 ? u - s / 2 : xa, h = j === N - 1 ? u + s / 2 : xb; const q = [F[0].at(xa, ya, o), F[0].at(xb, yb, o), F[0].at(h, 5, o), F[0].at(l, 5, o)]; dir > 0 ? m.quad(...q, col) : m.quad(q[1], q[0], q[3], q[2], col); if (dir > 0) { const A = F[0].at(xa, ya, 0), B = F[0].at(xb, yb, 0), C = F[0].at(xb, yb, -0.6), D = F[0].at(xa, ya, -0.6); m.quad(B, A, D, C, shade(c, -0.12)); if (j === 0) { const L0 = u - s / 2, R0 = u + s / 2; m.tri(F[0].at(L0, sp, o), F[0].at(u - rad, sp, o), F[0].at(L0, 5, o), col, col, col); m.tri(F[0].at(u + rad, sp, o), F[0].at(R0, sp, o), F[0].at(R0, 5, o), col, col, col); } } } }
      for (const e of [-1, 1]) { const x = u + e * rad, A = F[0].at(x, 0, 0), B = F[0].at(x, 0, -0.6), y = v => p => [p[0], v, p[2]]; e < 0 ? m.quad(A, B, y(sp)(B), y(sp)(A), shade(c, -0.35), shade(c, -0.12)) : m.quad(B, A, y(sp)(A), y(sp)(B), shade(c, -0.35), shade(c, -0.12)); } t.bump(F[0], u + s / 2, sp - 0.25, 1.15, 0.3, 0.12, P.white); } }; wall();
    for (const f of [1, 3]) { const F2 = F[f]; const e = f === 1 ? -1 : 1; t.bump(F2, e * (d / 2 - 0.3), 0, 0.6, 5, 0, c, { o0: -0.9, bottom: shade(c, -0.3), under: false, top: false }); }
    const I = { ...F[0], at: (u, v, o) => F[0].at(u, v, o - dep) }; const list = b.sign || []; for (let i = 0; i < g; i++) { const u = (i + 0.5) * s - w / 2; if (i === Math.floor(g / 2)) t.door(I, u, 1.8, a); else t.shop(I, u, s - 0.9, list[i % list.length], [a, P.teal, P.coral][i % 3], { aw: false }); }
    for (const f of [1, 3]) { const q = { ...F[f], at: (u, v, o) => F[f].at(u + (f === 1 ? 1.7 : -1.7), v, o) }; t.shop(q, 0, 6.4, list[f % list.length], a); } t.band(w, d, 0.2, 5, 0.35, 0.2, P.white); t.grid(F[0], g, n, 1.7, 2.2, { arch: true }, 5.2); t.grid(F[3], 3, n, 1.4, 2, { arch: true }, 5.2); t.grid(F[1], 3, n, 1.4, 2, { arch: true }, 5.2); if (!t.low) t.grid(F[2], Math.ceil(g / 2), n, 2, 1.8, {}, 5.2);
    t.band(w, d, 0.2, H - 0.1, 0.45, 0.5, a); t.parapet(w, d, 0.2, H + 0.35, 0.7, c); t.roofKit(w, d, H + 0.35); return H;
  },
  // Slim office tower: white frame, glass bays, slanted crown
  office(m, t, b) {
    const { P } = t, { w, d, n, c, a } = b, H = 5 + n * FH, sg = t.low ? 1 : 2, pl = rr(w - 0.7, d - 0.7, 1.1, sg); m.prism(pl, -1, 5, 0x3f7299, 0x1c3d60, 'shiny', true);
    for (let i = 0; i < n; i++) { const y = 5 + i * FH; m.prism(pl, y, y + FH, i % 3 === 1 ? 0xa5dcf5 : 0x86c9ec, 0x2b5f8c, 'shiny', true); if (t.low) m.prism(rr(w - 0.38, d - 0.38, 1.2, sg), y - 0.2, y + 0.22, c, c, 'solid', true); else t.band(w - 0.7, d - 0.7, 1.1, y - 0.2, 0.42, 0.16, c, sg); }
    const F = t.fac(w, d); for (const f of F) { const nb = Math.round(f.len / (t.low ? 5 : 3)); for (let i = 0; i <= nb; i++) { const u = -f.len / 2 + 0.9 + i * (f.len - 1.8) / nb; t.bump(f, u, 0, 0.32, H, 0.08, c, { o0: -0.5, under: false, bottom: shade(c, -0.2), top: false }); } }
    t.band(w, d, 1.2, 4.1, 0.7, 0.5, a); t.band(w, d, 1.2, H, 0.6, 0.15, c); // crown: two sloping sails
    const y = H + 0.6; for (const [z, h, col] of [[-d * 0.3, 7, a], [d * 0.12, 4.4, c]]) { const A = -w * 0.42, B = w * 0.42; m.quad([A, y, z + 0.5], [B, y, z + 0.5], [B, y + h, z + 0.5], [A, y + 1, z + 0.5], shade(col, -0.12), col); m.quad([B, y, z], [A, y, z], [A, y + 1, z], [B, y + h, z], shade(col, -0.2), shade(col, -0.1)); m.quad([A, y + 1, z + 0.5], [B, y + h, z + 0.5], [B, y + h, z], [A, y + 1, z], shade(col, 0.1)); m.quad([B, y, z + 0.5], [B, y, z], [B, y + h, z], [B, y + h, z + 0.5], col); }
    t.door(F[0], 0, 2.4, a, 2.8); if (b.sign) t.add('sign', F[0].at(0, 4.45, 0.62), b.sign[0], 5, 1.25, m.ry); if (!t.low) t.add('antenna', [w * 0.2, y, d * 0.3], 2, 0); return H + 4;
  },
  // Projecting timber bays with lattice, an old idea on a new house
  bays(m, t, b) {
    const { P } = t, { w, d, n, c, a } = b, H = GH + n * FH, F = t.fac(w, d); t.shell(w, d, 0.3, 0, H, c); t.band(w, d, 0.3, GH - 0.3, 0.3, 0.2, P.wood); const g = Math.max(2, Math.round(w / 5.2)), s = w / g;
    for (const [f, cnt] of [[F[0], g], [F[3], 2]]) { const S = f.len / cnt; for (let j = 0; j < cnt; j++) { const u = (j + 0.5) * S - f.len / 2, bw = Math.min(3.2, S - 1), top = GH + n * FH - 1.2; t.bump(f, u, GH - 0.1, bw, top - GH, 1.15, a, { bottom: shade(a, -0.22) }); t.bump(f, u, top - 0.15, bw + 0.5, 0.35, 1.45, P.wood, { bottom: P.woodDark });
      for (const e of [-1, 1]) m.quad(f.at(u + e * bw * 0.36 - 0.12, GH - 0.62, 0.02), f.at(u + e * bw * 0.36 + 0.12, GH - 0.62, 0.02), f.at(u + e * bw * 0.36 + 0.12, GH - 0.1, 0.62), f.at(u + e * bw * 0.36 - 0.12, GH - 0.1, 0.62), P.woodDark, P.wood);
      for (let i = 0; i < n; i++) { const v = GH + i * FH, hh = i === n - 1 ? 1.3 : 1.75; const q = t.low ? 2 : 3; for (let z = 0; z < q; z++) { const x = u + (z - (q - 1) / 2) * (bw / q); t.pane(f, x, v + 0.5, bw / q - 0.18, hh, 1.18, P.wood); t.glass(f, x, v + 0.62, bw / q - 0.42, hh - 0.24, 1.21); if (!t.low) { t.pane(f, x, v + 0.62, 0.07, hh - 0.24, 1.24, P.wood); t.pane(f, x, v + 1.15, bw / q - 0.42, 0.07, 1.24, P.wood); } } if (!t.low && i < n - 1) for (let z = 0; z < 5; z++) t.pane(f, u + (z - 2) * bw / 5.3, v + 2.55, 0.32, 0.6, 1.18, shade(a, 0.25)); } } }
    for (let i = 0; i < n; i++) for (let j = 1; j < g; j++) t.win(F[0], j * s - w / 2, GH + i * FH + 0.8, 0.8, 1.6, {}); t.grid(F[1], 3, n, 1.2, 1.7, {}); if (!b.court && !t.low) t.grid(F[2], 3, n, 1.5, 1.6, {}); shops(t, F, w, b);
    t.band(w, d, 0.3, H, 0.35, 0.45, P.wood); t.parapet(w, d, 0.3, H + 0.35, 1, c); if (!t.low) for (let i = 0; i < Math.round(w / 1.6); i++) t.pane(F[0], -w / 2 + 0.8 + i * (w - 1.6) / (Math.round(w / 1.6) - 1), H + 0.55, 0.45, 0.55, 0.04, a); t.roofKit(w, d, H + 0.35); return H;
  },
  // Seaside hotel: balconies that ripple like water
  wave(m, t, b) {
    const { P } = t, { w, d, n, c, a } = b, H = 5 + n * FH, F = t.fac(w, d), N = t.low ? 6 : 12; t.shell(w, d, 0.8, 0, H, c); t.grid(F[3], 3, n, 2.7, 1.9, { split: true }, 5); t.grid(F[1], 3, n, 2.7, 1.9, { split: true }, 5); for (const f of [1, 3]) for (const e of [-1, 1]) t.bump(F[f], e * d / 6, 4.6, 0.5, H - 4.6, 0.3, a, { bottom: shade(a, -0.2), top: false }); 
    for (let i = 0; i < n; i++) { const y = 5 + i * FH, bay = t.low ? 2 : 4; for (let j = 0; j < bay; j++) { const u = (j + 0.5) * (w - 0.8) / bay - (w - 0.8) / 2; t.pane(F[0], u, y + 0.03, (w - 0.8) / bay - 0.3, 2.6, 0.05, P.white); t.glass(F[0], u, y + 0.08, (w - 0.8) / bay - 0.7, 2.4, 0.09); }
      const e = q => 1.55 + Math.sin(q * 9.2 + i * 0.62) * 0.85, X = q => (q - 0.5) * (w - 0.3), z = d / 2, col = i % 3 === 1 ? a : P.white; for (let j = 0; j < N; j++) { const q0 = j / N, q1 = (j + 1) / N, x0 = X(q0), x1 = X(q1), z0 = z + e(q0), z1 = z + e(q1); m.quad([x0, y, z0], [x1, y, z1], [x1, y, z], [x0, y, z], P.white); m.quad([x0, y - 0.22, z], [x1, y - 0.22, z], [x1, y - 0.22, z1], [x0, y - 0.22, z0], shade(P.white, -0.25)); m.quad([x0, y - 0.24, z0], [x1, y - 0.24, z1], [x1, y + 0.85, z1], [x0, y + 0.85, z0], shade(col, -0.12), col); m.quad([x1, y, z1 - 0.12], [x0, y, z0 - 0.12], [x0, y + 0.85, z0 - 0.12], [x1, y + 0.85, z1 - 0.12], shade(col, -0.3)); m.quad([x0, y + 0.85, z0], [x1, y + 0.85, z1], [x1, y + 0.85, z1 - 0.12], [x0, y + 0.85, z0 - 0.12], P.white); } }
    mural(t, F[2], w, H, a); t.bump(F[0], 0, 3.9, w * 0.5, 0.45, 4, a, { bottom: shade(a, -0.3) }); for (const e of [-1, 1]) m.geo(G.cyl(0.25, 0.25, 3.9, 8, P.white, shade(P.white, -0.3)), e * w * 0.2, 0, d / 2 + 3.4); t.door(F[0], 0, 3, a, 2.8); for (const e of [-1, 1]) t.glass(F[0], e * w * 0.32, 0.6, w * 0.25, 2.8, 0.08);
    t.band(w, d, 0.8, H, 0.5, 0.7, P.white); t.bump(F[0], 0, H + 0.5, 10.6, 3, -0.6, a, { o0: -1.2 }); if (b.sign) t.add('sign', F[0].at(0, H + 2, -0.55), b.sign[0], 10, 2.5, m.ry); t.roofKit(w, d * 0.7, H + 0.5); return H;
  },
  // Cinema: blind walls, tall lit fin, marquee
  cinema(m, t, b) {
    const { P } = t, { w, d, c, a } = b, H = 13, F = t.fac(w, d); t.shell(w, d, 2.4, 0, H, c, { seg: 4 }); t.band(w, d, 2.4, H, 0.6, 0.4, P.white, 4); for (let i = 0; i < 9; i++) t.bump(F[0], (i - 4) * (w - 6) / 8, 6, 0.55, 6, 0.35, i % 2 ? P.white : a, { under: true });
    t.bump(F[0], -w * 0.36, 5.4, 1.5, 13, 2.2, a, { bottom: shade(a, -0.2) }); for (let i = 0; i < 6; i++) t.bump(F[0], -w * 0.36, 6.4 + i * 2, 1.7, 0.5, 2.35, P.yellow, { mat: 'glow' });
    t.bump(F[0], 0, 4, w * 0.82, 1.7, 2.8, P.white, { bottom: shade(P.white, -0.15) }); t.bump(F[0], 0, 3.86, w * 0.84, 0.16, 2.9, P.lamp, { mat: 'glow' }); if (b.sign) t.add('sign', F[0].at(0, 4.85, 2.84), b.sign[0], 6, 1.5, m.ry); t.glass(F[0], 0, 0.3, w * 0.7, 3, 0.08); for (let i = -3; i <= 3; i++) t.pane(F[0], i * w * 0.1, 0.1, 0.18, 3.4, 0.12, P.yellow);
    for (const e of [-1, 1]) { t.pane(F[0], e * w * 0.42, 0.9, 1.5, 2.2, 0.08, P.white); t.pane(F[0], e * w * 0.42, 1, 1.3, 2, 0.12, e < 0 ? P.violet : P.teal, e < 0 ? P.pink : P.yellow); } for (const f of [F[1], F[3]]) for (let i = -1; i <= 1; i++) { t.pane(f, i * 3.6, 5.5, 2.6, 5.5, 0.06, shade(c, -0.12), shade(c, -0.05)); t.pane(f, i * 3.6, 6.2, 1.2, 1.2, 0.1, a); } t.roofKit(w, d, H + 0.6); return H;
  },
  // Stacked blocks pushed out of line
  stack(m, t, b) {
    const { P } = t, { w, d, n, c, a } = b, cols = [c, a, P.white, shade(c, 0.12)]; let y = 0; const per = Math.max(2, Math.round(n / 3)); let i = 0;
    while (i * per < n) { const fl = Math.min(per, n - i * per), h = fl * FH + (i ? 0 : GH), ox = [0, 1.3, -1.1, 0.6][i % 4], oz = [0, 1.2, 0.3, 1][i % 4], W = w - 1.6, D = d - 1.6, col = cols[i % 4], pl = rr(W, D, 0.45); if (!i) m.prism(pl, -1.2, 0, shade(col, -0.4)); m.prism(pl, y, y + h, col, shade(col, i ? -0.1 : -0.25), 'solid', true, ox, oz); m.cap(pl, y + h, P.pavement, 'solid', false, ox, oz); if (i) m.cap(pl, y, shade(col, -0.35), 'solid', true, ox, oz);
      const F = t.fac(W, D).map(f => ({ ...f, at: (u, v, o) => { const p = f.at(u, v, o); p[0] += ox; p[2] += oz; return p; } })), v0 = y + (i ? 0 : GH); const big = i % 2; for (const f of F) { if ((t.low || b.court) && f.f === 2) continue; const bays = Math.round(f.len / (big ? 4 : 3)); t.grid(f, bays, fl, big ? 2.7 : 1.3, big ? 1.9 : 2, { frame: big ? P.navy : P.white, split: big }, v0); } if (!i) shops(t, F, W, b); y += h; i++; }
    m.box(-w * 0.3, y, -d * 0.3, w * 0.1, y + 2.6, d * 0.1, P.cream, shade(P.cream, -0.2)); t.roofKit(w * 0.7, d * 0.7, y, { hut: false, n: 2 }); return y;
  },
  // Round tower with ring balconies
  drum(m, t, b) {
    const { P } = t, { w, n, c, a } = b, R = w / 2 - 1.2, H = GH + n * FH, sg = t.low ? 10 : 16, pl = circle(R, sg); m.prism(pl, -1.2, GH, c, shade(c, -0.4), 'solid', true); for (let i = 0; i < n; i++) { const y = GH + i * FH; m.prism(pl, y, y + 2.75, 0x86c9ec, 0x255079, 'shiny', true); m.prism(pl, y + 2.75, y + FH, c, c, 'solid', true); m.slab(circle(R + 1.2, sg), y - 0.12, y + 0.14, P.white, shade(P.white, -0.25)); const ra = circle(R + 1.12, sg), col = i % 2 ? a : P.white; m.prism(ra, y + 0.14, y + 0.95, col, shade(col, -0.12), 'solid', true); }
    if (!t.low) for (let j = 0; j < 10; j++) { const an = (j / 10) * Math.PI * 2, x = Math.sin(an) * (R + 0.08), z = Math.cos(an) * (R + 0.08); m.geo(G.box(0.7, H - GH, 0.35, c, shade(c, -0.1)), x, GH, z, an); }
    m.slab(circle(R + 1.5, sg), H, H + 0.5, a, shade(a, -0.2), { smooth: true }); m.slab(circle(R * 0.55, sg), H + 0.5, H + 3.6, c, shade(c, -0.15), { smooth: true, under: false }); m.geo(G.cone(R * 0.7, 2.6, sg, a, shade(a, -0.2)), 0, H + 3.5, 0); const F = [{ f: 0, len: 6, at: (u, v, o) => [u, v, R - 0.3 + o] }]; m.box(-3.4, -1, R - 2.4, 3.4, 4.1, R - 0.3, c, shade(c, -0.3)); t.shop(F[0], 0, 5.6, b.sign?.[0], a); t.roofKit(R, R, H + 0.5, { hut: false, n: 2 }); return H;
  },
  // Simple block with long windows: second-row houses, and the back streets on weak phones
  plain(m, t, b) {
    const { P } = t, { w, d, n, c, a } = b, H = GH + n * FH, F = t.fac(w, d); t.shell(w, d, t.low ? 0 : 0.4, 0, H, c); m.slab(rr(w + 0.7, d + 0.7), H, H + 0.45, P.white, shade(P.white, -0.2), { under: !t.low });
    for (const f of F) { if (b.court && f.f === 2) continue; const L = f.len * 0.42; for (let i = 0; i < n; i++) for (const e of [-1, 1]) { const u = e * f.len * 0.24, y = GH + i * FH + 0.65; t.pane(f, u, y - 0.15, L + 0.3, 2, 0.05, P.white); t.glass(f, u, y, L, 1.7, 0.09); if (!t.low) for (const q of [-1, 1]) t.pane(f, u + q * L / 6, y, 0.12, 1.7, 0.12, P.white); } }
    t.pane(F[0], 0, GH, 0.9, H - GH, 0.07, shade(a, -0.1), a); t.pane(F[3], 0, GH, 0.9, H - GH, 0.07, shade(a, -0.1), a); t.shop(F[0], 0, w - 3, b.sign?.[0], a); m.box(-1.8, H + 0.45, -d * 0.3, 1.8, H + 2.9, -d * 0.02, P.cream, shade(P.cream, -0.2)); if (!t.low) t.roofKit(w, d, H + 0.45, { hut: false }); return H;
  },
  // Covered market with three barrel vaults
  market(m, t, b) {
    const { P } = t, { w, d, c, a } = b, H = 5.4, F = t.fac(w, d), v = 3, s = w / v, N = t.low ? 5 : 9, rad = s / 2; t.shell(w, d, 0, 0, H, c, { roof: false });
    for (let i = 0; i < v; i++) { const u = (i + 0.5) * s - w / 2, p = j => { const q = (j / N) * Math.PI; return [u - Math.cos(q) * rad, H + Math.sin(q) * rad * 0.8]; }; for (let j = 0; j < N; j++) { const [xa, ya] = p(j), [xb, yb] = p(j + 1), z = d / 2 + 0.7, col = [a, P.white, a][i]; m.quad([xb, yb, z], [xa, ya, z], [xa, ya, -z], [xb, yb, -z], j % 2 ? col : shade(col, -0.07)); m.tri([u, H, d / 2 + 0.1], [xb, yb, d / 2 + 0.1], [xa, ya, d / 2 + 0.1], 0x255079, 0x8fd0f0, 0x8fd0f0, 'shiny'); m.tri([u, H, -d / 2], [xa, ya, -d / 2], [xb, yb, -d / 2], c, c, c); m.quad([xb * 1 + (u - xb) * 0.1, yb - 0.45, z], [xa + (u - xa) * 0.1, ya - 0.45, z], [xa, ya, z], [xb, yb, z], P.white); } t.shop(F[0], u, s - 1.2, b.sign?.[i], [P.coral, P.teal, P.yellow][i]); }
    t.band(w, d, 0, H - 0.25, 0.35, 0.25, P.white); t.grid(F[3], 3, 1, 2.4, 1.6, { arch: false }, 1); t.grid(F[1], 3, 1, 2.4, 1.6, {}, 1); return H + 3;
  },
};
function shops(t, F, w, b) {
  const n = Math.max(1, Math.round((w - 3) / 6)), s = (w - 2.9) / n, cols = [b.a, t.P.teal, t.P.coral, t.P.yellow]; t.door(F[0], w / 2 - 1.6, 1.4, shade(b.a, -0.35)); for (let i = 0; i < n; i++) t.shop(F[0], -w / 2 + 0.4 + (i + 0.5) * s, s - 0.6, b.sign?.[i], cols[i % 4]);
  if (F[3].len > 9) t.shop(F[3], 0, 5, null, cols[1]); if (b.mural) mural(t, F[b.mural], F[b.mural].len, b.n * 3.2 + 4.3, b.a); if (!t.low) for (const u of [-3, 0, 3]) t.win(F[1], u, 1.1, 1.6, 1.8, {});
}

// Painted wall: sun over the sea, for sides without windows
function mural(t, F, w, H, a) {
  const P = t.P, W = w * 0.82, h = H * 0.68, y0 = H * 0.24, x0 = -W / 2, sx = W * 0.12, sy = y0 + h * 0.58, R = Math.min(W * 0.24, h * 0.2); t.pane(F, 0, y0 - 0.3, W + 0.6, h + 0.6, 0.04, P.white); t.pane(F, 0, y0, W, h, 0.07, 0xffb98a, 0x8fd6ee);
  const n = t.low ? 10 : 18; for (let i = 0; i < n; i++) { const p = q => { const an = (q / n) * 6.283; return [sx + Math.cos(an) * R, sy + Math.sin(an) * R]; }; t.tri(F.at(sx, sy, 0.1), F.at(...p(i), 0.1), F.at(...p(i + 1), 0.1), P.yellow, P.orange, P.orange); if (i % 2 === 0) { const e = (q, k) => { const an = (q / n) * 6.283; return [Math.max(x0, Math.min(-x0, sx + Math.cos(an) * R * k)), sy + Math.sin(an) * R * k]; }; t.tri(F.at(...e(i, 1.15), 0.1), F.at(...e(i + 1, 1.15), 0.1), F.at(...e(i + 0.5, 1.6), 0.1), P.yellow, P.yellow, P.yellow); } }
  [[0.42, P.blue, 0], [0.3, P.teal, 1.7], [0.17, a, 3.1]].forEach(([q, c, ph], j) => { const N = t.low ? 6 : 12, y = i => y0 + h * (q + Math.sin((i / N) * 11 + ph) * 0.035); for (let i = 0; i < N; i++) { const xa = x0 + (i / N) * W, xb = x0 + ((i + 1) / N) * W, o = 0.12 + j * 0.02; t.quad(F.at(xa, y0, o), F.at(xb, y0, o), F.at(xb, y(i + 1), o), F.at(xa, y(i), o), shade(c, -0.1), c); t.quad(F.at(xa, y(i) - 0.35, o + 0.01), F.at(xb, y(i + 1) - 0.35, o + 0.01), F.at(xb, y(i + 1), o + 0.01), F.at(xa, y(i), o + 0.01), P.white); } });
}
