// The four paint weapons, the bomb and the tank. Our own designs: long off-white shells over a graphite frame, one light line, one glass cell.
import * as THREE from 'three';
import { T, part, merge, plate, lathe, bar, chunk } from './kit.js';
const both = (l, fn) => { for (const s of [-1, 1]) l.push(fn(s)); };
// n thin dark cuts on both sides, leaning forward
const vents = (l, f, u, x, n, step, h, lean = 0.5, w = 0.007) => { for (let i = 0; i < n; i++) both(l, s => part(bar(0.004, h, w), T.dark, { x: s * x, u, f: f + i * step, rx: -lean })); };
const strip = (l, f0, f1, u, x, h = 0.006, tone = T.glow, o = {}) => both(l, s => part(bar(0.004, h, f1 - f0), tone, { x: s * x, u, f: (f0 + f1) / 2, ...o }));
const rail = (l, f0, f1, u, w, low) => { l.push(part(bar(w * 0.72, 0.008, f1 - f0), T.dark, { u: u + 0.002, f: (f0 + f1) / 2 })); if (low) return; const n = Math.round((f1 - f0) / 0.017); for (let i = 0; i < n; i++) l.push(part(chunk(w, 0.008, 0.009, 0.0018), T.graphite, { u: u + 0.009, f: f0 + (i + 0.5) * ((f1 - f0) / n) })); };
const bolts = (l, list, x, low) => { if (!low) for (const [f, u, r = 0.0055] of list) both(l, s => part(lathe([[r, 0], [r, 0.004], [r * 0.55, 0.004], [r * 0.45, 0.002], [0, 0.002]], 6), T.steel, { x: s * x, u, f, ry: -s * Math.PI / 2 })); };
const grip = (l, low, k = 1) => { l.push(part(plate([[0.036, 0.062], [0.03, 0.01], [0.014, -0.078], [0.002, -0.092], [-0.04, -0.086], [-0.036, -0.03], [-0.044, 0.01], [-0.034, 0.062]], 0.04 * k, 0.009), T.rubber)); l.push(part(chunk(0.044 * k, 0.012, 0.05, 0.004), T.graphite, { u: -0.092, f: -0.018, rx: 0.14 })); if (!low) for (let i = 0; i < 4; i++) both(l, s => part(bar(0.003, 0.005, 0.034), T.graphite, { x: s * 0.0205 * k, u: -0.012 - i * 0.016, f: -0.004 - i * 0.004, rx: 0.1 })); };
// open sight: a leaning frame with a lit mark in it
const frame = (f, u, w, h) => [part(bar(0.004, h, 0.02), T.graphite, { x: -w / 2, u: u + h / 2, f, rx: -0.25 }), part(bar(0.004, h, 0.02), T.graphite, { x: w / 2, u: u + h / 2, f, rx: -0.25 }), part(bar(w + 0.004, 0.004, 0.02), T.graphite, { u: u + h, f: f + h * 0.125 }), part(bar(w, 0.006, 0.03), T.graphite, { u: u + 0.003, f }), part(bar(0.003, h * 0.45, 0.003), T.lens, { u: u + h * 0.3, f })];
const guard = (l, low, f = 0.03) => { if (low) return; l.push(part(plate([[f, 0.056], [f + 0.082, 0.056], [f + 0.07, 0.006], [f + 0.055, -0.008], [f - 0.004, -0.004]], 0.012, 0.002, { hole: [[[f + 0.008, 0.05], [f + 0.012, 0.006], [f + 0.051, 0.002], [f + 0.062, 0.012], [f + 0.071, 0.05]]] }), T.graphite)); l.push(part(plate([[f + 0.03, 0.054], [f + 0.042, 0.054], [f + 0.036, 0.03], [f + 0.044, 0.014], [f + 0.036, 0.012], [f + 0.026, 0.03]], 0.008, 0.0015), T.team)); };
const cell = (l, r, f0, f1, u, low, caps = T.graphite) => { const s = low ? 10 : 24, e = 0.016; l.push(part(lathe([[r, f0], [r, f1]], s), T.cell, { u }), part(lathe([[0, f0 - e], [r * 0.7, f0 - e], [r * 1.09, f0 - e * 0.5], [r * 1.09, f0 + 0.004], [r, f0 + 0.004]], s), caps, { u }), part(lathe([[r, f1 - 0.004], [r * 1.09, f1 - 0.004], [r * 1.09, f1 + e * 0.5], [r * 0.7, f1 + e], [0, f1 + e]], s), caps, { u })); };

function sprayer(low) {
  const l = [], n = low ? 8 : 20;
  l.push(part(plate([[-0.11, 0.056], [0.31, 0.046], [0.35, 0.074], [0.35, 0.122], [-0.09, 0.126], [-0.13, 0.1]], 0.05, 0.006), T.graphite));
  // rear shell, saddle for the cell, nose shell: separate plates, the gaps are the cut lines
  l.push(part(plate([[-0.168, 0.078], [-0.142, 0.142], [-0.05, 0.156], [-0.022, 0.13], [0.012, 0.124], [0.012, 0.072], [-0.04, 0.06], [-0.12, 0.062]], 0.07, 0.011, { slim: u => 1.1 - (u - 0.06) * 4 }), T.white));
  l.push(part(plate([[0.018, 0.072], [0.018, 0.12], [0.176, 0.12], [0.176, 0.07]], 0.062, 0.006), T.shade));
  l.push(part(plate([[0.182, 0.064], [0.182, 0.124], [0.206, 0.152], [0.30, 0.15], [0.405, 0.124], [0.418, 0.108], [0.37, 0.084], [0.27, 0.06]], 0.072, 0.011, { slim: (u, f) => 1.1 - (u - 0.06) * 4 - (f - 0.18) * 1.0 }), T.white));
  l.push(part(plate([[0.115, 0.05], [0.30, 0.044], [0.325, 0.012], [0.305, 0.004], [0.275, 0.026], [0.14, 0.03]], 0.044, 0.007), T.graphite)); // hand rest with a stop
  cell(l, 0.034, 0.0, 0.158, 0.158, low); if (!low) both(l, s => part(plate([[0.066, 0.115], [0.092, 0.115], [0.088, 0.16], [0.07, 0.16]], 0.006, 0.0015), T.graphite, { x: s * 0.0355 }));
  // barrel: vented sleeve, wide nozzle
  l.push(part(lathe([[0.024, 0.34], [0.027, 0.40], [0.027, 0.482], [0.022, 0.488]], n), T.graphite, { u: 0.1 }), part(lathe([[0.031, 0.488], [0.031, 0.494]], n), T.glow, { u: 0.1 }), part(lathe([[0.022, 0.486], [0.031, 0.488], [0.031, 0.494], [0.034, 0.497], [0.036, 0.51], [0.031, 0.552], [0.023, 0.556], [0.019, 0.53], [0, 0.528]], n), T.graphite, { u: 0.1 }));
  if (!low) { for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2 + 0.52; for (let i = 0; i < 2; i++) l.push(part(bar(0.008, 0.003, 0.028), T.dark, { x: Math.sin(a) * 0.0266, u: 0.1 + Math.cos(a) * 0.0266, f: 0.42 + i * 0.038, rz: -a })); } l.push(part(lathe([[0.0195, 0.53], [0, 0.531]], 12), T.lens, { u: 0.1 })); }
  // folded frame stock with a soft pad
  l.push(part(plate([[-0.13, 0.13], [-0.205, 0.128], [-0.222, 0.045], [-0.208, 0.004], [-0.186, 0.004], [-0.16, 0.07], [-0.13, 0.078]], 0.03, 0.006, { hole: [[[-0.146, 0.112], [-0.15, 0.092], [-0.178, 0.074], [-0.196, 0.06], [-0.19, 0.112]]] }), T.graphite), part(plate([[-0.203, 0.134], [-0.217, 0.13], [-0.236, 0.045], [-0.22, -0.004], [-0.206, -0.002], [-0.222, 0.046]], 0.036, 0.004), T.rubber));
  grip(l, low); guard(l, low, 0.028); strip(l, 0.215, 0.36, 0.106, 0.0335, 0.0055); vents(l, -0.105, 0.1, 0.0355, 4, 0.02, 0.03); rail(l, 0.206, 0.296, 0.15, 0.022, low);
  l.push(...frame(0.236, 0.162, 0.04, 0.036)); bolts(l, [[-0.09, 0.128], [0.35, 0.11], [0.2, 0.082]], 0.0345, low); both(l, s => part(plate([[0.03, 0.082], [0.03, 0.094], [0.166, 0.094], [0.172, 0.082]], 0.003, 0.001), T.team, { x: s * 0.0315 }));
  return { body: merge(l), muzzle: [0, 0.1, -0.56], fore: [0, 0.024, -0.23] };
}

function charger(low) {
  const l = [], n = low ? 8 : 20;
  l.push(part(plate([[-0.07, 0.05], [0.30, 0.05], [0.36, 0.07], [0.36, 0.11], [-0.05, 0.112]], 0.044, 0.006), T.graphite));
  l.push(part(plate([[-0.03, 0.08], [-0.012, 0.122], [0.09, 0.13], [0.24, 0.13], [0.24, 0.074], [0.06, 0.07]], 0.06, 0.01, { slim: u => 1.08 - (u - 0.07) * 4.5 }), T.white));
  l.push(part(plate([[0.246, 0.074], [0.246, 0.13], [0.33, 0.126], [0.455, 0.112], [0.47, 0.1], [0.43, 0.082], [0.34, 0.07]], 0.06, 0.01, { slim: (u, f) => 1.08 - (u - 0.07) * 4.5 - (f - 0.246) * 1.5 }), T.white));
  l.push(part(plate([[0.15, 0.056], [0.44, 0.074], [0.42, 0.058], [0.33, 0.044], [0.17, 0.04]], 0.038, 0.006), T.graphite));
  // open stock: one long line over the cell
  l.push(part(plate([[-0.05, 0.106], [-0.226, 0.1], [-0.238, 0.02], [-0.222, -0.03], [-0.2, -0.03], [-0.13, 0.03], [-0.05, 0.05]], 0.036, 0.008, { hole: [[[-0.075, 0.084], [-0.078, 0.066], [-0.135, 0.05], [-0.196, 0.004], [-0.21, 0.02], [-0.203, 0.08]]] }), T.white), part(plate([[-0.226, 0.11], [-0.238, 0.106], [-0.252, 0.02], [-0.234, -0.038], [-0.22, -0.036], [-0.238, 0.02]], 0.04, 0.004), T.rubber));
  cell(l, 0.0245, -0.188, -0.036, 0.131, low);
  // split barrel: two rails with the light core between them, held by collars
  for (const [a, b, c] of [[0.112, 0.13, 0.121], [0.088, 0.07, 0.076]]) l.push(part(plate([[0.38, a], [0.38, b], [0.60, b], [0.875, c], [0.885, a]].map(([f, u]) => [f, u]), 0.026, 0.004), T.graphite));
  l.push(part(bar(0.011, 0.013, 0.46), T.glow, { u: 0.1, f: 0.645 }));
  for (const [f, k] of [[0.5, 1], [0.64, 0.95], [0.77, 0.88]]) l.push(part(plate([[f - 0.013, 0.1 - 0.036 * k], [f - 0.02, 0.1], [f - 0.013, 0.1 + 0.036 * k], [f + 0.012, 0.1 + 0.036 * k], [f + 0.018, 0.1], [f + 0.012, 0.1 - 0.036 * k]], 0.036 * k, 0.005), f === 0.64 ? T.shade : T.graphite));
  l.push(part(lathe([[0.017, 0.845], [0.024, 0.852], [0.024, 0.888], [0.019, 0.905], [0.012, 0.905], [0.011, 0.88], [0, 0.88]], low ? 6 : 8, true), T.graphite, { u: 0.1 }), part(lathe([[0.0245, 0.862], [0.0255, 0.864], [0.0255, 0.872], [0.0245, 0.874]], low ? 6 : 8, true), T.white, { u: 0.1 }));
  // scope
  l.push(part(lathe([[0.012, 0.036], [0.02, 0.036], [0.022, 0.044], [0.022, 0.07], [0.0165, 0.082], [0.0165, 0.17], [0.025, 0.196], [0.026, 0.24], [0.0215, 0.243], [0.021, 0.234]], n), T.graphite, { u: 0.182 }), part(lathe([[0.021, 0.234], [0, 0.236]], n), T.lens, { u: 0.182 }), part(lathe([[0, 0.04], [0.0125, 0.041]], n), T.lens, { u: 0.182 }));
  for (const f of [0.1, 0.165]) l.push(part(plate([[f - 0.016, 0.128], [f - 0.01, 0.17], [f + 0.01, 0.17], [f + 0.016, 0.128]], 0.02, 0.003), T.shade)); if (!low) l.push(part(lathe([[0.009, 0], [0.009, 0.012], [0.007, 0.014], [0, 0.014]], 10), T.steel, { x: 0.016, u: 0.184, f: 0.126, ry: -Math.PI / 2 }), part(lathe([[0.009, 0], [0.009, 0.012], [0.007, 0.014], [0, 0.014]], 10), T.steel, { u: 0.198, f: 0.126, rx: Math.PI / 2 }));
  grip(l, low, 0.94); guard(l, low, 0.028); strip(l, 0.262, 0.42, 0.1, 0.0265, 0.005, T.team); vents(l, 0.02, 0.098, 0.0305, 6, 0.016, 0.026); rail(l, 0.03, 0.236, 0.129, 0.02, low); bolts(l, [[0.2, 0.088], [0.2, 0.112], [-0.01, 0.102]], 0.03, low);
  return { body: merge(l), muzzle: [0, 0.1, -0.91], fore: [0, 0.04, -0.29] };
}

function blaster(low) {
  const l = [], n = low ? 10 : 24;
  l.push(part(plate([[-0.13, 0.05], [0.28, 0.04], [0.32, 0.08], [0.32, 0.172], [-0.1, 0.18], [-0.15, 0.13]], 0.062, 0.008), T.graphite));
  l.push(part(plate([[-0.186, 0.082], [-0.166, 0.172], [-0.11, 0.206], [-0.036, 0.206], [-0.036, 0.052], [-0.13, 0.056]], 0.106, 0.018, { slim: (u, f) => 1.12 - (u - 0.05) * 2.2 + (f + 0.036) * 0.7 }), T.white));
  l.push(part(plate([[0.156, 0.046], [0.156, 0.198], [0.2, 0.21], [0.33, 0.202], [0.40, 0.166], [0.414, 0.12], [0.396, 0.074], [0.33, 0.044]], 0.124, 0.02, { slim: (u, f) => 1.12 - (u - 0.046) * 2.2 - (f - 0.156) * 0.55 }), T.white));
  // the cartridge between the shells, in a cage
  cell(l, 0.06, -0.018, 0.138, 0.122, low); for (const a of low ? [0.9, -0.9] : [0.75, -0.75, 2.3, -2.3]) l.push(part(chunk(0.012, 0.01, 0.176, 0.003), T.graphite, { x: Math.sin(a) * 0.064, u: 0.122 + Math.cos(a) * 0.064, f: 0.06, rz: -a }));
  // eight-sided barrel with a deep bore
  l.push(part(lathe([[0.05, 0.38], [0.054, 0.40], [0.054, 0.452], [0.048, 0.458], [0.048, 0.474], [0.06, 0.482], [0.063, 0.54], [0.056, 0.556], [0.044, 0.556], [0.04, 0.45], [0, 0.45]], 8, true), T.graphite, { u: 0.12 }), part(lathe([[0.0485, 0.4585], [0.0495, 0.46], [0.0495, 0.472], [0.0485, 0.4735]], 8, true), T.glow, { u: 0.12 }), part(lathe([[0.04, 0.452], [0.016, 0.455]], n), T.lens, { u: 0.12 }), part(lathe([[0.016, 0.455], [0, 0.47]], n), T.dark, { u: 0.12 }));
  if (!low) for (let k = 0; k < 4; k++) { const a = (k / 4) * Math.PI * 2 + Math.PI / 4; l.push(part(chunk(0.02, 0.006, 0.042, 0.002), T.shade, { x: Math.sin(a) * 0.0585, u: 0.12 + Math.cos(a) * 0.0585, f: 0.511, rz: -a, rx: 0 })); }
  l.push(part(plate([[-0.09, 0.2], [-0.075, 0.232], [-0.04, 0.25], [0.2, 0.25], [0.262, 0.204], [0.23, 0.204], [0.186, 0.234], [-0.03, 0.234], [-0.05, 0.224], [-0.058, 0.2]], 0.024, 0.005), T.graphite)); rail(l, 0.02, 0.17, 0.25, 0.022, low);
  l.push(...frame(0.13, 0.262, 0.038, 0.032));
  l.push(part(plate([[0.13, 0.05], [0.31, 0.05], [0.335, 0.02], [0.315, -0.004], [0.285, 0.012], [0.15, 0.014]], 0.058, 0.009), T.graphite), part(plate([[0.17, 0.017], [0.27, 0.017], [0.27, 0.006], [0.17, 0.006]], 0.04, 0.003), T.rubber));
  l.push(part(plate([[-0.165, 0.17], [-0.2, 0.162], [-0.214, 0.09], [-0.204, 0.03], [-0.17, 0.034], [-0.13, 0.062], [-0.15, 0.09]], 0.05, 0.008), T.graphite), part(plate([[-0.2, 0.172], [-0.216, 0.168], [-0.232, 0.09], [-0.22, 0.02], [-0.204, 0.022], [-0.214, 0.09]], 0.058, 0.004), T.rubber));
  grip(l, low, 1.05); guard(l, low, 0.03); vents(l, -0.142, 0.118, 0.0525, 4, 0.024, 0.05, 0.45, 0.01); strip(l, 0.19, 0.365, 0.1, 0.0605, 0.007); strip(l, 0.19, 0.30, 0.083, 0.0605, 0.004, T.team); bolts(l, [[0.18, 0.15], [0.34, 0.14]], 0.0615, low); bolts(l, [[-0.06, 0.15], [-0.06, 0.09]], 0.0525, low);
  return { body: merge(l), muzzle: [0, 0.12, -0.56], fore: [0, 0.0, -0.225] };
}

export const ROLL = { r: 0.13, len: 1.3, pivot: [0.085, 0.082] }; // drum radius, joint to axle, joint as [forward, up]
function roller(low) {
  // the part in the hand: grip, cell and the joint
  const h = [], n = low ? 8 : 20, W = 0.75;
  h.push(part(plate([[-0.075, 0.05], [0.05, 0.05], [0.09, 0.056], [0.11, 0.08], [0.095, 0.11], [0.05, 0.12], [-0.06, 0.12], [-0.09, 0.09]], 0.05, 0.008), T.graphite), part(plate([[-0.1, 0.082], [-0.086, 0.13], [0.02, 0.138], [0.055, 0.112], [0.03, 0.078], [-0.03, 0.07]], 0.066, 0.01, { slim: u => 1.1 - (u - 0.07) * 5 }), T.white));
  cell(h, 0.031, -0.245, -0.098, 0.1, low); h.push(part(lathe([[0, -0.04], [0.027, -0.04], [0.032, -0.036], [0.032, 0.036], [0.027, 0.04], [0, 0.04]], n), T.steel, { u: ROLL.pivot[1], f: ROLL.pivot[0], ry: Math.PI / 2 }), part(lathe([[0.0335, -0.012], [0.0335, 0.012]], n), T.dark, { u: ROLL.pivot[1], f: ROLL.pivot[0], ry: Math.PI / 2 })); both(h, s => part(lathe([[0.02, 0.0412], [0.012, 0.0412]], n), T.glow, { u: ROLL.pivot[1], f: ROLL.pivot[0], ry: -s * Math.PI / 2, flip: s > 0 }));
  grip(h, low); guard(h, low, 0.028); vents(h, -0.065, 0.104, 0.0335, 4, 0.018, 0.024); bolts(h, [[0.025, 0.1]], 0.033, low);
  // the long part, from the joint to the axle: written around the joint
  const a = [], L = ROLL.len;
  a.push(part(plate([[-0.03, -0.016], [-0.03, 0.016], [0.06, 0.024], [0.12, 0.024], [0.12, -0.024], [0.06, -0.024]], 0.05, 0.006), T.graphite), part(lathe([[0.021, 0.1], [0.021, 0.55], [0.017, 0.56], [0.017, 1.04]], 8, true), T.graphite));
  a.push(part(plate([[0.13, -0.026], [0.13, 0.028], [0.50, 0.032], [0.56, 0.022], [0.56, -0.016], [0.48, -0.026]], 0.05, 0.009), T.white), part(plate([[0.17, -0.028], [0.36, -0.028], [0.34, -0.036], [0.19, -0.036]], 0.034, 0.003), T.rubber)); strip(a, 0.2, 0.52, 0.004, 0.0245, 0.0055); a.push(part(lathe([[0.0225, 0.575], [0.0245, 0.58], [0.0245, 0.61], [0.0225, 0.615]], 8, true), T.shade), part(lathe([[0.018, 0.64], [0.018, 0.9]], 8, true), T.steel));
  // gear head: a blade that goes down between the two halves of the drum
  a.push(part(plate([[0.95, -0.032], [0.93, 0.0], [0.95, 0.04], [1.05, 0.075], [1.12, 0.14], [L - 0.04, 0.172], [L + 0.03, 0.15], [L + 0.052, 0.03], [L + 0.03, -0.045], [L - 0.05, -0.05], [1.12, -0.03]], 0.058, 0.01), T.graphite), part(plate([[0.98, 0.03], [1.055, 0.085], [1.13, 0.16], [L - 0.04, 0.19], [L - 0.02, 0.17], [1.14, 0.13], [1.06, 0.055], [1.0, 0.012]], 0.074, 0.007), T.white)); both(a, s => part(lathe([[0.03, 0.0305], [0.017, 0.0305]], n), T.glow, { f: L, ry: -s * Math.PI / 2 }));
  // cowl: a long swept wing over the drum, thinner towards its ends
  const arc = (r, d0, d1, k) => Array.from({ length: k + 1 }, (_, i) => { const q = (d0 + (d1 - d0) * i / k) * Math.PI / 180; return [L + Math.cos(q) * r, Math.sin(q) * r]; }), k = low ? 3 : 7;
  both(a, s => { const g = plate([...arc(0.172, 62, 172, k), ...arc(0.152, 176, 56, k)], W - 0.045, 0.005), p = g.attributes.position; g.translate(s * (W - 0.045) / 2 + s * 0.036, 0, 0); for (let i = 0; i < p.count; i++) { const x = Math.abs(p.getX(i)) / W, w = Math.max(0, x - 0.3) / 0.7, f = -p.getZ(i) - L, u = p.getY(i), an = Math.atan2(u, f), t = an + (1.95 - an) * w * w * 0.5, r = Math.hypot(f, u); p.setZ(i, -(L + Math.cos(t) * r)); p.setY(i, Math.sin(t) * r); } g.computeVertexNormals(); return part(g, T.white); });
  both(a, s => part(bar(0.56, 0.0045, 0.012), T.glow, { x: s * 0.36, f: L + Math.cos(1.95) * 0.1735, u: Math.sin(1.95) * 0.1735, rx: -(Math.PI / 2 - 1.95), fill: 'x', flip: s < 0 })); if (!low) both(a, s => part(bar(0.6, 0.004, 0.006), T.dark, { x: s * 0.37, f: L + Math.cos(2.4) * 0.173, u: Math.sin(2.4) * 0.173, rx: -(Math.PI / 2 - 2.4) }));
  // drum: two halves with a slanting tread, turned about x; written around the axle
  const d = []; both(d, s => { const N = low ? 24 : 60, R = low ? 2 : 7, pos = [], P = (i, j) => { const x = 0.04 + (W - 0.075) * (j / R), q = (i / N) * Math.PI * 2 + (x - 0.04) * 1.5, e = j === 0 || j === R ? 0.985 : 1, r = ROLL.r * (low ? 1 : i % 5 < 3 ? 1 : 0.935) * e; return [s * x, Math.sin(q) * r, Math.cos(q) * r]; };
    for (let i = 0; i < N; i++) for (let j = 0; j < R; j++) { const A = P(i, j), B = P(i + 1, j), C = P(i + 1, j + 1), D = P(i, j + 1); s > 0 ? pos.push(...A, ...C, ...B, ...A, ...D, ...C) : pos.push(...A, ...B, ...C, ...A, ...C, ...D); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); if (g.attributes.normal.getY(0) * pos[1] + g.attributes.normal.getZ(0) * pos[2] < 0) throw new Error('drum inside out'); return part(g, T.coat, { by: (x, u, f) => (Math.hypot(u, f) < ROLL.r * 0.965 && !low ? 0.8 : 1) }); });
  both(d, s => part(lathe([[0, W - 0.004], [0.05, W - 0.004], [0.062, W - 0.012], [0.1, W - 0.02], [0.127, W - 0.028], [0.133, W - 0.036], [0.133, W - 0.05], [0.12, W - 0.05]].reverse(), low ? 12 : 28), T.graphite, { ry: -s * Math.PI / 2 })); both(d, s => part(lathe([[0.078, W - 0.012], [0.066, W - 0.0095]], n), T.glow, { ry: -s * Math.PI / 2 }));
  if (!low) for (let i = 0; i < 6; i++) both(d, s => part(bar(0.004, 0.034, 0.012), T.shade, { x: s * (W - 0.016), u: Math.sin(i * 1.047) * 0.098, f: Math.cos(i * 1.047) * 0.098, rx: i * 1.047 - Math.PI / 2 }));
  return { body: merge(h), arm: merge(a), drum: merge(d), muzzle: [0, 0, -L], fore: [0, 0.05, -0.32] };
}
// Paint bomb: a glass drop of paint between two graphite shells with three feet; about 26 cm.
function bomb(low) {
  const l = [], n = low ? 9 : 24, half = () => lathe([[0.108, 0.046], [0.118, 0.052], [0.112, 0.07], [0.082, 0.112], [0.066, 0.128]], low ? 9 : 24);
  l.push(part(lathe([[0.104, -0.05], [0.113, -0.025], [0.115, 0], [0.113, 0.025], [0.104, 0.05]], n, false, true), T.cell, { rx: Math.PI / 2, fill: 'y' })); for (const s of [-1, 1]) { l.push(part(half(), s > 0 ? T.white : T.graphite, { rx: s * Math.PI / 2 }), part(lathe([[0.066, 0.128], [0.05, 0.128]], n), T.glow, { rx: s * Math.PI / 2, fill: 'x' }), part(lathe([[0.05, 0.128], [0.046, 0.134], [0.0, 0.134]], n), T.graphite, { rx: s * Math.PI / 2 })); }
  for (let i = 0; i < 3; i++) { const a = i * 2.0944; l.push(part(plate([[0.1, -0.062], [0.128, -0.05], [0.134, 0], [0.128, 0.05], [0.1, 0.062], [0.112, 0]], 0.03, 0.005), T.graphite, { ry: a })); }
  return { body: merge(l), muzzle: [0, 0, 0], fore: null };
}
// Tank for the back: glass column in an open frame. Origin = the middle of the back, +Z points away from the person.
function tank(low) {
  const l = [], n = low ? 10 : 26, z = 0.1, up = { rx: Math.PI / 2 }; // lathe forward -> up
  const col = (p, t, o = {}) => l.push(part(lathe(p, n), t, { ...up, f: -z, ...o }));
  col([[0.066, -0.135], [0.074, -0.12], [0.074, 0.115], [0.066, 0.13]], T.cell, { fill: 'y' }); col([[0, 0.178], [0.03, 0.178], [0.034, 0.166], [0.062, 0.15], [0.08, 0.13], [0.08, 0.108], [0.074, 0.108]].reverse(), T.white); col([[0, -0.182], [0.05, -0.182], [0.07, -0.168], [0.08, -0.14], [0.08, -0.114], [0.074, -0.114]], T.graphite); col([[0.0805, 0.112], [0.0805, 0.118]], T.glow, { fill: 'x' }); col([[0.02, 0.176], [0.02, 0.196], [0.014, 0.2], [0, 0.2]], T.steel);
  // spine and side blades; plates are cut in the side view, here forward = towards the person
  l.push(part(plate([[-0.0, -0.16], [-0.03, -0.17], [-0.045, -0.1], [-0.045, 0.1], [-0.03, 0.16], [0, 0.15]], 0.1, 0.012), T.graphite));
  both(l, s => part(plate([[-0.015, 0.165], [-0.075, 0.175], [-0.125, 0.13], [-0.075, 0.135], [-0.045, 0.1], [-0.042, -0.09], [-0.09, -0.155], [-0.12, -0.15], [-0.08, -0.185], [-0.015, -0.165]], 0.014, 0.004), T.white, { x: s * 0.083 }));
  if (!low) both(l, s => part(bar(0.003, 0.15, 0.006), T.glow, { x: s * 0.0915, u: 0, f: -0.028, fill: 'y' })); if (!low) for (let i = 0; i < 5; i++) l.push(part(bar(0.02, 0.0025, 0.003), T.shade, { u: -0.09 + i * 0.045, f: -z - 0.0745 }));
  return { body: merge(l), muzzle: [0, 0, 0], fore: null };
}
const made = new Map(), MAKE = [sprayer, roller, charger, blaster]; MAKE[8] = bomb; MAKE[9] = tank;
export function model(id, low = false) { const k = id + (low ? 'l' : 'h'); let m = made.get(k); if (!m) made.set(k, m = MAKE[id](low)); return m; }
