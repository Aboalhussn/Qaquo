// The six paint weapons, the bomb and the tank. Our own designs: long off-white shells over a graphite frame, one light line, one glass cell.
import * as THREE from 'three';
import { T, part, merge, plate, lathe, bar, chunk, hose, loft, soften, detail } from './kit.js';
const both = (l, fn) => { for (const s of [-1, 1]) l.push(fn(s)); };
// n thin dark cuts on both sides, leaning forward
const vents = (l, f, u, x, n, step, h, lean = 0.5, w = 0.007) => { for (let i = 0; i < n; i++) both(l, s => part(bar(0.004, h, w), T.dark, { x: s * x, u, f: f + i * step, rx: -lean })); };
const strip = (l, f0, f1, u, x, h = 0.006, tone = T.glow, o = {}) => both(l, s => part(bar(0.004, h, f1 - f0), tone, { x: s * x, u, f: (f0 + f1) / 2, ...o }));
const rail = (l, f0, f1, u, w, low) => { l.push(part(bar(w * 0.72, 0.008, f1 - f0), T.dark, { u: u + 0.002, f: (f0 + f1) / 2 })); if (low) return; const n = Math.round((f1 - f0) / 0.017); for (let i = 0; i < n; i++) l.push(part(chunk(w, 0.008, 0.009, 0.0018), T.graphite, { u: u + 0.009, f: f0 + (i + 0.5) * ((f1 - f0) / n) })); };
const bolts = (l, list, x, low) => { if (!low) for (const [f, u, r = 0.0055] of list) both(l, s => part(lathe([[r, 0], [r, 0.004], [r * 0.55, 0.004], [r * 0.45, 0.002], [0, 0.002]], 6), T.steel, { x: s * x, u, f, ry: -s * Math.PI / 2 })); };
const grip = (l, low, k = 1, face = T.rubber, trim = T.graphite) => { l.push(part(plate([[0.036, 0.062], [0.03, 0.01], [0.014, -0.078], [0.002, -0.092], [-0.04, -0.086], [-0.036, -0.03], [-0.044, 0.01], [-0.034, 0.062]], 0.04 * k, 0.009), face)); l.push(part(chunk(0.044 * k, 0.012, 0.05, 0.004), trim, { u: -0.092, f: -0.018, rx: 0.14 })); if (!low) for (let i = 0; i < 4; i++) both(l, s => part(bar(0.003, 0.005, 0.034), trim, { x: s * 0.0205 * k, u: -0.012 - i * 0.016, f: -0.004 - i * 0.004, rx: 0.1 })); };
// open sight: a leaning frame with a lit mark in it
const frame = (f, u, w, h) => [part(bar(0.004, h, 0.02), T.graphite, { x: -w / 2, u: u + h / 2, f, rx: -0.25 }), part(bar(0.004, h, 0.02), T.graphite, { x: w / 2, u: u + h / 2, f, rx: -0.25 }), part(bar(w + 0.004, 0.004, 0.02), T.graphite, { u: u + h, f: f + h * 0.125 }), part(bar(w, 0.006, 0.03), T.graphite, { u: u + 0.003, f }), part(bar(0.003, h * 0.45, 0.003), T.lens, { u: u + h * 0.3, f })];
const guard = (l, low, f = 0.03, tone = T.graphite) => { if (low) return; l.push(part(plate([[f, 0.056], [f + 0.082, 0.056], [f + 0.07, 0.006], [f + 0.055, -0.008], [f - 0.004, -0.004]], 0.012, 0.002, { hole: [[[f + 0.008, 0.05], [f + 0.012, 0.006], [f + 0.051, 0.002], [f + 0.062, 0.012], [f + 0.071, 0.05]]] }), tone)); l.push(part(plate([[f + 0.03, 0.054], [f + 0.042, 0.054], [f + 0.036, 0.03], [f + 0.044, 0.014], [f + 0.036, 0.012], [f + 0.026, 0.03]], 0.008, 0.0015), T.team)); };
const cell = (l, r, f0, f1, u, low, caps = T.graphite) => { const s = low ? 10 : 24, e = 0.016; l.push(part(lathe([[r, f0], [r, f1]], s), T.cell, { u }), part(lathe([[0, f0 - e], [r * 0.7, f0 - e], [r * 1.09, f0 - e * 0.5], [r * 1.09, f0 + 0.004], [r, f0 + 0.004]], s), caps, { u }), part(lathe([[r, f1 - 0.004], [r * 1.09, f1 - 0.004], [r * 1.09, f1 + e * 0.5], [r * 0.7, f1 + e], [0, f1 + e]], s), caps, { u })); };

// a panel that shows on both sides of a shell: a hair wider than it, cut with the same taper
const inlay = (l, pts, thick, tone, slim) => l.push(part(plate(pts, thick, 0.0016, { slim }), tone));
const ring = (l, r, f, w, u, tone, n) => l.push(part(lathe([[r * 0.93, f], [r, f + 0.0015], [r, f + w - 0.0015], [r * 0.93, f + w]], n), tone, { u }));

function sprayer(low) {
  const l = [], n = low ? 8 : 24, sl = (u, f) => 1.1 - Math.max(0, u - 0.06) * 3.6 - Math.max(0, f - 0.2) * 1.1, sr = u => 1.12 - Math.max(0, u - 0.06) * 3.4;
  l.push(part(plate([[-0.12, 0.054], [0.30, 0.05], [0.342, 0.076], [0.342, 0.118], [-0.10, 0.122], [-0.13, 0.096]], 0.05, 0.005), T.gun));
  // rear shell with a coloured wedge, saddle for the cell, nose shell: separate plates, the gaps are the cut lines
  l.push(part(plate([[-0.178, 0.084], [-0.15, 0.138], [-0.066, 0.152], [-0.026, 0.12], [-0.026, 0.066], [-0.06, 0.054], [-0.135, 0.058]], 0.07, 0.009, { slim: sr }), T.white));
  inlay(l, [[-0.142, 0.108], [-0.128, 0.13], [-0.072, 0.139], [-0.044, 0.117], [-0.05, 0.108]], 0.0722, T.coat, sr);
  l.push(part(plate([[-0.02, 0.066], [-0.02, 0.118], [0.176, 0.118], [0.176, 0.062]], 0.058, 0.005), T.carbon));
  l.push(part(plate([[0.182, 0.06], [0.182, 0.122], [0.206, 0.15], [0.312, 0.146], [0.408, 0.12], [0.414, 0.098], [0.352, 0.07], [0.29, 0.056]], 0.072, 0.009, { slim: sl }), T.white));
  inlay(l, [[0.222, 0.112], [0.244, 0.134], [0.31, 0.131], [0.392, 0.111], [0.384, 0.102]], 0.0745, T.coat, sl);
  // hand rest: a leaning blade with a stop, rubber face
  l.push(part(plate([[0.10, 0.05], [0.31, 0.048], [0.338, 0.006], [0.318, -0.006], [0.29, 0.006], [0.272, 0.026], [0.13, 0.028]], 0.042, 0.006), T.gun), part(plate([[0.15, 0.0275], [0.268, 0.0255], [0.262, 0.017], [0.16, 0.018]], 0.034, 0.003), T.rubber));
  // the cell in two collars and a cradle, a hose down to the barrel
  cell(l, 0.039, 0.0, 0.152, 0.163, low, T.gun); if (!low) { ring(l, 0.0412, 0.012, 0.01, 0.163, T.alloy, n); ring(l, 0.0412, 0.128, 0.01, 0.163, T.alloy, n); l.push(part(lathe([[0.012, 0.166], [0.014, 0.17], [0.014, 0.18], [0.009, 0.184], [0, 0.184]], 12), T.alloy, { u: 0.163 })); both(l, s => part(hose([[0, 0.163, 0.18], [s * 0.012, 0.166, 0.197], [s * 0.030, 0.152, 0.206], [s * 0.034, 0.134, 0.224]], 0.0052, 12, 7), T.rubber)); both(l, s => part(plate([[0.052, 0.112], [0.1, 0.112], [0.09, 0.152], [0.064, 0.152]], 0.007, 0.002), T.gun, { x: s * 0.038 })); }
  // barrel: vented sleeve, wide nozzle with a lit throat
  l.push(part(lathe([[0.0245, 0.34], [0.0285, 0.404], [0.0285, 0.478], [0.024, 0.484]], n), T.graphite, { u: 0.1 }), part(lathe([[0.0316, 0.4875], [0.0316, 0.4965]], n), T.glow, { u: 0.1 }), part(lathe([[0.024, 0.484], [0.031, 0.486], [0.031, 0.498], [0.0355, 0.501], [0.0385, 0.512], [0.0335, 0.556], [0.031, 0.56], [0.025, 0.56], [0.019, 0.528], [0, 0.526]], n), T.gun, { u: 0.1 }));
  if (!low) { ring(l, 0.0392, 0.5085, 0.007, 0.1, T.alloy, n); for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2 + 0.52; for (let i = 0; i < 2; i++) l.push(part(chunk(0.0085, 0.003, 0.027, 0.0012), T.dark, { x: Math.sin(a) * 0.0278, u: 0.1 + Math.cos(a) * 0.0278, f: 0.424 + i * 0.036, rz: -a })); } l.push(part(lathe([[0.0195, 0.53], [0, 0.531]], 12), T.lens, { u: 0.1 })); }
  // open stock with a soft pad
  l.push(part(plate([[-0.125, 0.128], [-0.207, 0.126], [-0.222, 0.045], [-0.208, 0.002], [-0.184, 0.002], [-0.158, 0.066], [-0.125, 0.076]], 0.03, 0.005, { hole: [[[-0.142, 0.111], [-0.148, 0.09], [-0.176, 0.07], [-0.197, 0.045], [-0.191, 0.111]]] }), T.carbon), part(plate([[-0.203, 0.134], [-0.218, 0.13], [-0.238, 0.045], [-0.222, -0.006], [-0.206, -0.004], [-0.222, 0.046]], 0.038, 0.004), T.rubber));
  grip(l, low); guard(l, low, 0.028); strip(l, 0.0, 0.156, 0.092, 0.0296, 0.005); vents(l, -0.125, 0.084, 0.0355, 4, 0.021, 0.026); rail(l, 0.214, 0.3, 0.146, 0.022, low);
  l.push(...frame(0.24, 0.158, 0.04, 0.034)); bolts(l, [[0.206, 0.076], [0.32, 0.08], [-0.046, 0.074]], 0.0365, low);
  return { body: merge(l), muzzle: [0, 0.1, -0.565], fore: [0, 0.024, -0.23] };
}

function charger(low) {
  const l = [], n = low ? 8 : 22, sa = (u, f) => 1.1 - Math.max(0, u - 0.07) * 4.2 - Math.max(0, f - 0.25) * 1.3;
  l.push(part(plate([[-0.07, 0.05], [0.30, 0.05], [0.36, 0.07], [0.36, 0.11], [-0.05, 0.112]], 0.044, 0.005), T.gun));
  l.push(part(plate([[-0.036, 0.082], [-0.014, 0.12], [0.02, 0.13], [0.238, 0.13], [0.238, 0.072], [0.06, 0.068], [-0.01, 0.07]], 0.062, 0.008, { slim: sa }), T.white));
  l.push(part(plate([[0.246, 0.072], [0.246, 0.131], [0.33, 0.128], [0.47, 0.112], [0.476, 0.098], [0.43, 0.08], [0.34, 0.068]], 0.062, 0.008, { slim: sa }), T.white));
  inlay(l, [[0.262, 0.094], [0.262, 0.12], [0.322, 0.119], [0.45, 0.106], [0.44, 0.094]], 0.0642, T.coat, sa);
  l.push(part(plate([[0.14, 0.054], [0.45, 0.074], [0.43, 0.054], [0.34, 0.036], [0.17, 0.034]], 0.04, 0.005), T.carbon));
  // open stock: one long line under the cell, a cheek plate in the team colour
  l.push(part(plate([[-0.045, 0.108], [-0.226, 0.1], [-0.238, 0.02], [-0.222, -0.034], [-0.198, -0.034], [-0.125, 0.03], [-0.045, 0.05]], 0.036, 0.006, { hole: [[[-0.07, 0.086], [-0.072, 0.066], [-0.132, 0.05], [-0.196, -0.004], [-0.212, 0.02], [-0.204, 0.08]]] }), T.carbon), part(plate([[-0.226, 0.11], [-0.239, 0.106], [-0.254, 0.02], [-0.236, -0.042], [-0.22, -0.04], [-0.238, 0.02]], 0.042, 0.004), T.rubber));
  inlay(l, [[-0.075, 0.103], [-0.19, 0.0985], [-0.19, 0.09], [-0.085, 0.091]], 0.0385, T.coat);
  cell(l, 0.028, -0.182, -0.04, 0.138, low, T.gun); if (!low) { ring(l, 0.0297, -0.172, 0.008, 0.138, T.alloy, n); ring(l, 0.0297, -0.058, 0.008, 0.138, T.alloy, n); l.push(part(hose([[0, 0.138, -0.03], [0, 0.141, -0.004], [0, 0.136, 0.016]], 0.006, 8, 8), T.rubber)); }
  // split barrel: two rails with the light core between them, held by collars
  for (const [a, b, c] of [[0.1125, 0.134, 0.1235], [0.0875, 0.066, 0.0745]]) l.push(part(plate([[0.38, a], [0.38, b], [0.60, b], [0.882, c], [0.888, a]], 0.028, 0.004), T.gun));
  l.push(part(bar(0.013, 0.015, 0.46), T.glow, { u: 0.1, f: 0.645 })); if (!low) both(l, s => part(bar(0.0024, 0.0024, 0.44), T.alloy, { x: s * 0.0118, u: 0.1, f: 0.64 }));
  for (const [f, k] of [[0.5, 1], [0.64, 0.95], [0.77, 0.88]]) l.push(part(plate([[f - 0.014, 0.1 - 0.038 * k], [f - 0.022, 0.1], [f - 0.014, 0.1 + 0.038 * k], [f + 0.012, 0.1 + 0.038 * k], [f + 0.02, 0.1], [f + 0.012, 0.1 - 0.038 * k]], 0.038 * k, 0.005), f === 0.64 ? T.white : T.graphite));
  // muzzle: two prongs around the lit mouth
  l.push(part(lathe([[0.019, 0.842], [0.026, 0.85], [0.026, 0.876], [0.02, 0.882], [0.013, 0.882], [0.011, 0.866], [0, 0.866]], low ? 6 : 8, true), T.gun, { u: 0.1 }), part(lathe([[0.0262, 0.856], [0.0275, 0.858], [0.0275, 0.866], [0.0262, 0.868]], low ? 6 : 8, true), T.alloy, { u: 0.1 })); for (const s of [1, -1]) l.push(part(plate([[0.872, 0.1 + s * 0.012], [0.872, 0.1 + s * 0.0255], [0.905, 0.1 + s * 0.0255], [0.928, 0.1 + s * 0.013], [0.908, 0.1 + s * 0.012]], 0.022, 0.003), T.gun)); l.push(part(lathe([[0.0105, 0.8665], [0, 0.868]], 12), T.lens, { u: 0.1 }));
  // scope
  l.push(part(lathe([[0.012, 0.032], [0.021, 0.032], [0.0235, 0.04], [0.0235, 0.07], [0.017, 0.084], [0.017, 0.166], [0.026, 0.196], [0.028, 0.206], [0.028, 0.246], [0.0235, 0.249], [0.0225, 0.238]], n), T.gun, { u: 0.187 }), part(lathe([[0.0225, 0.238], [0, 0.24]], n), T.lens, { u: 0.187 }), part(lathe([[0, 0.036], [0.0125, 0.037]], n), T.lens, { u: 0.187 })); if (!low) { ring(l, 0.0285, 0.212, 0.006, 0.187, T.coat, n); ring(l, 0.0242, 0.05, 0.012, 0.187, T.rubber, n); }
  for (const f of [0.096, 0.16]) l.push(part(plate([[f - 0.018, 0.128], [f - 0.011, 0.174], [f + 0.011, 0.174], [f + 0.018, 0.128]], 0.02, 0.003), T.graphite)); if (!low) l.push(part(lathe([[0.009, 0], [0.009, 0.012], [0.007, 0.014], [0, 0.014]], 12), T.alloy, { x: 0.016, u: 0.188, f: 0.126, ry: -Math.PI / 2 }), part(lathe([[0.009, 0], [0.009, 0.012], [0.007, 0.014], [0, 0.014]], 12), T.alloy, { u: 0.203, f: 0.126, rx: Math.PI / 2 }));
  grip(l, low, 0.94); guard(l, low, 0.028); vents(l, 0.03, 0.1, 0.031, 6, 0.016, 0.024); rail(l, 0.03, 0.236, 0.129, 0.02, low); bolts(l, [[0.21, 0.086], [0.21, 0.112], [-0.004, 0.09]], 0.0315, low);
  return { body: merge(l), muzzle: [0, 0.1, -0.93], fore: [0, 0.04, -0.29] };
}

function blaster(low) {
  const l = [], n = low ? 10 : 26, sf = (u, f) => 1.14 - Math.max(0, u - 0.046) * 2.1 - Math.max(0, f - 0.17) * 0.7, sb = (u, f) => 1.14 - Math.max(0, u - 0.05) * 2.1 + (f + 0.036) * 0.7;
  l.push(part(plate([[-0.13, 0.05], [0.28, 0.04], [0.32, 0.08], [0.32, 0.172], [-0.1, 0.18], [-0.15, 0.13]], 0.066, 0.006), T.gun));
  l.push(part(plate([[-0.19, 0.086], [-0.164, 0.172], [-0.116, 0.2], [-0.036, 0.2], [-0.036, 0.05], [-0.13, 0.054]], 0.108, 0.013, { slim: sb }), T.white));
  l.push(part(plate([[0.156, 0.046], [0.156, 0.192], [0.186, 0.208], [0.30, 0.2], [0.382, 0.164], [0.392, 0.12], [0.374, 0.076], [0.31, 0.046]], 0.124, 0.014, { slim: sf }), T.white));
  inlay(l, [[0.2, 0.068], [0.2, 0.182], [0.236, 0.182], [0.252, 0.166], [0.252, 0.084], [0.236, 0.068]], 0.1275, T.coat, sf); inlay(l, [[0.268, 0.09], [0.268, 0.16], [0.28, 0.16], [0.28, 0.09]], 0.127, T.coat, sf); inlay(l, [[-0.134, 0.15], [-0.112, 0.18], [-0.05, 0.18], [-0.05, 0.15]], 0.1115, T.coat, sb);
  // the cartridge between the shells, in a cage
  cell(l, 0.063, -0.016, 0.136, 0.122, low, T.gun); for (const a of low ? [0.9, -0.9] : [0.75, -0.75, 2.3, -2.3]) l.push(part(chunk(0.011, 0.011, 0.176, 0.003), T.alloy, { x: Math.sin(a) * 0.0675, u: 0.122 + Math.cos(a) * 0.0675, f: 0.06, rz: -a })); if (!low) for (const f of [0.004, 0.106]) l.push(part(lathe([[0.063, f], [0.0665, f + 0.001], [0.0665, f + 0.009], [0.063, f + 0.01]], n), T.gun, { u: 0.122 }));
  // eight-sided barrel: cooling fins, a lit line, a deep bore
  l.push(part(lathe([[0.05, 0.37], [0.055, 0.385], [0.055, 0.398], [0.047, 0.4], [0.047, 0.408], [0.055, 0.41], [0.055, 0.42], [0.047, 0.422], [0.047, 0.43], [0.055, 0.432], [0.055, 0.444], [0.05, 0.45], [0.05, 0.47], [0.061, 0.478], [0.066, 0.49], [0.066, 0.534], [0.058, 0.554], [0.046, 0.554], [0.041, 0.45], [0, 0.45]], 8, true), T.gun, { u: 0.12 }), part(lathe([[0.0505, 0.452], [0.0525, 0.4535], [0.0525, 0.4665], [0.0505, 0.468]], 8, true), T.glow, { u: 0.12 }), part(lathe([[0.041, 0.452], [0.016, 0.455]], n), T.lens, { u: 0.12 }), part(lathe([[0.016, 0.455], [0, 0.47]], n), T.dark, { u: 0.12 }));
  if (!low) for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; if (k % 2) l.push(part(chunk(0.024, 0.006, 0.032, 0.002), T.alloy, { x: Math.sin(a) * 0.0615, u: 0.12 + Math.cos(a) * 0.0615, f: 0.512, rz: -a })); }
  l.push(part(plate([[-0.09, 0.196], [-0.075, 0.23], [-0.04, 0.25], [0.2, 0.25], [0.262, 0.2], [0.23, 0.2], [0.186, 0.234], [-0.03, 0.234], [-0.05, 0.224], [-0.058, 0.196]], 0.024, 0.004), T.gun)); rail(l, 0.02, 0.17, 0.25, 0.022, low);
  l.push(...frame(0.13, 0.262, 0.038, 0.032));
  l.push(part(plate([[0.13, 0.05], [0.31, 0.05], [0.342, 0.012], [0.322, -0.006], [0.29, 0.008], [0.15, 0.014]], 0.058, 0.007), T.gun), part(plate([[0.17, 0.0165], [0.276, 0.0145], [0.272, 0.003], [0.176, 0.005]], 0.042, 0.003), T.rubber));
  l.push(part(plate([[-0.165, 0.17], [-0.2, 0.162], [-0.214, 0.09], [-0.204, 0.03], [-0.17, 0.034], [-0.13, 0.062], [-0.15, 0.09]], 0.05, 0.006), T.carbon), part(plate([[-0.2, 0.174], [-0.217, 0.17], [-0.234, 0.09], [-0.222, 0.018], [-0.204, 0.02], [-0.214, 0.09]], 0.06, 0.004), T.rubber));
  grip(l, low, 1.05); guard(l, low, 0.03); vents(l, -0.142, 0.112, 0.0565, 4, 0.024, 0.044, 0.45, 0.01); if (!low) { bolts(l, [[0.176, 0.15], [0.176, 0.092], [0.34, 0.12]], 0.0625, low); both(l, s => part(hose([[s * 0.05, 0.196, 0.142], [s * 0.066, 0.186, 0.152], [s * 0.066, 0.168, 0.17]], 0.006, 8, 7), T.rubber)); }
  return { body: merge(l), muzzle: [0, 0.12, -0.56], fore: [0, 0.0, -0.225] };
}

export const ROLL = { r: 0.13, len: 1.3, pivot: [0.085, 0.082] }; // drum radius, joint to axle, joint as [forward, up]
function roller(low) {
  // the part in the hand: grip, cell and the joint
  const h = [], n = low ? 8 : 20, W = 0.75;
  h.push(part(plate([[-0.075, 0.05], [0.05, 0.05], [0.09, 0.056], [0.11, 0.08], [0.095, 0.11], [0.05, 0.12], [-0.06, 0.12], [-0.09, 0.09]], 0.05, 0.006), T.gun), part(plate([[-0.1, 0.082], [-0.086, 0.13], [0.02, 0.138], [0.055, 0.112], [0.03, 0.078], [-0.03, 0.07]], 0.066, 0.01, { slim: u => 1.1 - (u - 0.07) * 5 }), T.white));
  cell(h, 0.034, -0.245, -0.098, 0.1, low, T.gun); if (!low) { ring(h, 0.0362, -0.232, 0.009, 0.1, T.alloy, n); ring(h, 0.0362, -0.12, 0.009, 0.1, T.alloy, n); } h.push(part(lathe([[0, -0.04], [0.027, -0.04], [0.032, -0.036], [0.032, 0.036], [0.027, 0.04], [0, 0.04]], n), T.steel, { u: ROLL.pivot[1], f: ROLL.pivot[0], ry: Math.PI / 2 }), part(lathe([[0.0335, -0.012], [0.0335, 0.012]], n), T.dark, { u: ROLL.pivot[1], f: ROLL.pivot[0], ry: Math.PI / 2 })); both(h, s => part(lathe([[0.02, 0.0412], [0.012, 0.0412]], n), T.glow, { u: ROLL.pivot[1], f: ROLL.pivot[0], ry: -s * Math.PI / 2, flip: s > 0 }));
  grip(h, low); guard(h, low, 0.028); vents(h, -0.065, 0.104, 0.0335, 4, 0.018, 0.024); bolts(h, [[0.025, 0.1]], 0.033, low);
  // the long part, from the joint to the axle: written around the joint
  const a = [], L = ROLL.len;
  a.push(part(plate([[-0.03, -0.016], [-0.03, 0.016], [0.06, 0.024], [0.12, 0.024], [0.12, -0.024], [0.06, -0.024]], 0.05, 0.006), T.graphite), part(lathe([[0.021, 0.1], [0.021, 0.55], [0.017, 0.56], [0.017, 1.04]], low ? 8 : 18), T.carbon));
  a.push(part(plate([[0.13, -0.026], [0.13, 0.028], [0.50, 0.032], [0.56, 0.022], [0.56, -0.016], [0.48, -0.026]], 0.05, 0.007), T.white), part(plate([[0.17, -0.028], [0.36, -0.028], [0.34, -0.036], [0.19, -0.036]], 0.034, 0.003), T.rubber)); strip(a, 0.2, 0.52, 0.004, 0.0245, 0.0055); a.push(part(lathe([[0.0225, 0.575], [0.0245, 0.58], [0.0245, 0.61], [0.0225, 0.615]], 8, true), T.shade), part(lathe([[0.017, 0.72], [0.0215, 0.728], [0.0215, 0.79], [0.017, 0.798]], low ? 8 : 18), T.alloy), part(lathe([[0.0218, 0.75], [0.0228, 0.752], [0.0228, 0.766], [0.0218, 0.768]], low ? 8 : 18), T.coat));
  // gear head: a blade that goes down between the two halves of the drum
  a.push(part(plate([[0.95, -0.032], [0.93, 0.0], [0.95, 0.04], [1.05, 0.075], [1.12, 0.14], [L - 0.04, 0.172], [L + 0.03, 0.15], [L + 0.052, 0.03], [L + 0.03, -0.045], [L - 0.05, -0.05], [1.12, -0.03]], 0.058, 0.007), T.gun), part(plate([[0.98, 0.03], [1.055, 0.085], [1.13, 0.16], [L - 0.04, 0.19], [L - 0.02, 0.17], [1.14, 0.13], [1.06, 0.055], [1.0, 0.012]], 0.074, 0.005), T.coat)); both(a, s => part(lathe([[0.03, 0.0305], [0.017, 0.0305]], n), T.glow, { f: L, ry: -s * Math.PI / 2 }));
  // cowl: a long swept wing over the drum, thinner towards its ends
  const arc = (r, d0, d1, k) => Array.from({ length: k + 1 }, (_, i) => { const q = (d0 + (d1 - d0) * i / k) * Math.PI / 180; return [L + Math.cos(q) * r, Math.sin(q) * r]; }), k = low ? 3 : 9;
  both(a, s => { const g = plate([...arc(0.172, 62, 172, k), ...arc(0.152, 176, 56, k)], W - 0.045, 0.005), p = g.attributes.position; g.translate(s * (W - 0.045) / 2 + s * 0.036, 0, 0); for (let i = 0; i < p.count; i++) { const x = Math.abs(p.getX(i)) / W, w = Math.max(0, x - 0.3) / 0.7, f = -p.getZ(i) - L, u = p.getY(i), an = Math.atan2(u, f), t = an + (1.95 - an) * w * w * 0.5, r = Math.hypot(f, u); p.setZ(i, -(L + Math.cos(t) * r)); p.setY(i, Math.sin(t) * r); } return part(low ? (g.computeVertexNormals(), g) : soften(g), T.white); });
  both(a, s => part(bar(0.56, 0.0045, 0.012), T.glow, { x: s * 0.36, f: L + Math.cos(1.95) * 0.1735, u: Math.sin(1.95) * 0.1735, rx: -(Math.PI / 2 - 1.95), fill: 'x', flip: s < 0 })); if (!low) both(a, s => part(bar(0.6, 0.004, 0.006), T.dark, { x: s * 0.37, f: L + Math.cos(2.4) * 0.173, u: Math.sin(2.4) * 0.173, rx: -(Math.PI / 2 - 2.4) }));
  // drum: two halves with a slanting tread, turned about x; written around the axle
  const d = []; both(d, s => { const N = low ? 24 : 40, R = low ? 2 : 5, pos = [], P = (i, j) => { const x = 0.04 + (W - 0.075) * (j / R), q = (i / N) * Math.PI * 2 + (x - 0.04) * 1.5, e = j === 0 || j === R ? 0.985 : 1, r = ROLL.r * (low ? 1 : i % 5 < 3 ? 1 : 0.935) * e; return [s * x, Math.sin(q) * r, Math.cos(q) * r]; };
    for (let i = 0; i < N; i++) for (let j = 0; j < R; j++) { const A = P(i, j), B = P(i + 1, j), C = P(i + 1, j + 1), D = P(i, j + 1); s > 0 ? pos.push(...A, ...C, ...B, ...A, ...D, ...C) : pos.push(...A, ...B, ...C, ...A, ...C, ...D); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); if (g.attributes.normal.getY(0) * pos[1] + g.attributes.normal.getZ(0) * pos[2] < 0) throw new Error('drum inside out'); return part(low ? g : soften(g, 0.4), T.coat, { by: (x, u, f) => (Math.hypot(u, f) < ROLL.r * 0.965 && !low ? 0.8 : 1) }); });
  both(d, s => part(lathe([[0, W - 0.004], [0.05, W - 0.004], [0.062, W - 0.012], [0.1, W - 0.02], [0.127, W - 0.028], [0.133, W - 0.036], [0.133, W - 0.05], [0.12, W - 0.05]].reverse(), low ? 12 : 28), T.graphite, { ry: -s * Math.PI / 2 })); both(d, s => part(lathe([[0.078, W - 0.012], [0.066, W - 0.0095]], n), T.glow, { ry: -s * Math.PI / 2 }));
  d.push(part(lathe([[0.104, -0.045], [0.104, 0.045]], low ? 10 : 20), T.gun, { ry: Math.PI / 2 }));
  if (!low) for (let i = 0; i < 6; i++) both(d, s => part(bar(0.004, 0.034, 0.012), T.shade, { x: s * (W - 0.016), u: Math.sin(i * 1.047) * 0.098, f: Math.cos(i * 1.047) * 0.098, rx: i * 1.047 - Math.PI / 2 }));
  return { body: merge(h), arm: merge(a), drum: merge(d), muzzle: [0, 0, -L], fore: [0, 0.05, -0.32] };
}
// The brush: a carbon staff that turns in the hand, a flattened head and a thick tuft that is dipped in paint and bends.
export const BRUSH = { r: 0.09, len: 1.2, pivot: [0.075, 0.07], root: 1.03 };
function brush(low) {
  const h = [], n = low ? 8 : 20, P = BRUSH.pivot, J = { u: P[1], f: P[0], ry: Math.PI / 2 };
  h.push(part(plate([[-0.062, 0.046], [0.07, 0.044], [0.112, 0.058], [0.112, 0.084], [0.08, 0.1], [-0.03, 0.1], [-0.07, 0.078]], 0.056, 0.007), T.gun), part(plate([[-0.082, 0.074], [-0.06, 0.106], [0.03, 0.112], [0.04, 0.096], [0.0, 0.07], [-0.05, 0.062]], 0.066, 0.006), T.white)); inlay(h, [[-0.056, 0.084], [-0.046, 0.1], [0.022, 0.104], [0.012, 0.09]], 0.0685, T.coat);
  h.push(part(lathe([[0, -0.041], [0.026, -0.041], [0.031, -0.036], [0.031, 0.036], [0.026, 0.041], [0, 0.041]], n), T.alloy, J)); both(h, s => part(lathe([[0.02, 0.0422], [0.012, 0.0422]], n), T.glow, { ...J, ry: -s * Math.PI / 2, flip: s > 0 })); grip(h, low); guard(h, low, 0.024);
  // staff, written around the joint. The end behind the hand is the paint cell and a weight
  const a = [], R = 0.0165, tube = (p, t, m = low ? 8 : 18) => a.push(part(lathe(p, m), t));
  tube([[R, -0.2], [R, 0.93]], T.carbon); cell(a, 0.0265, -0.335, -0.2, 0, low, T.gun); tube([[0.012, -0.35], [0.02, -0.352], [0.022, -0.366], [0.013, -0.384], [0, -0.386]], T.alloy);
  a.push(part(plate([[-0.055, -0.024], [-0.055, 0.024], [-0.02, 0.03], [0.05, 0.03], [0.085, 0.02], [0.085, -0.02], [0.05, -0.03], [-0.02, -0.03]], 0.05, 0.007), T.gun));
  tube([[R, 0.13], [0.0212, 0.138], [0.0212, 0.37], [R, 0.378]], T.rubber); if (!low) for (let i = 0; i < 9; i++) ring(a, 0.0224, 0.15 + i * 0.025, 0.007, 0, T.graphite, 14); tube([[R, 0.398], [0.0222, 0.404], [0.0222, 0.422], [R, 0.428]], T.alloy);
  // long spine blades in white with a light line, down to the head
  a.push(part(plate([[0.46, -0.012], [0.5, 0.027], [0.76, 0.03], [0.9, 0.022], [0.9, -0.022], [0.76, -0.026], [0.52, -0.024]], 0.03, 0.005), T.white)); strip(a, 0.52, 0.86, 0.002, 0.0148, 0.0055); inlay(a, [[0.6, 0.012], [0.62, 0.024], [0.76, 0.0265], [0.84, 0.021], [0.83, 0.012]], 0.032, T.coat);
  // the head: round at the staff, flat and wide where the tuft begins
  const K = low ? 10 : 28, oval = (x, y, q = 2.6) => Array.from({ length: K }, (_, i) => { const t = (i / K) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t); return [Math.sign(c) * Math.abs(c) ** (2 / q) * x, Math.sign(s) * Math.abs(s) ** (2 / q) * y]; });
  const E0 = BRUSH.root; a.push(part(loft([[0.88, oval(0.019, 0.019, 2)], [0.905, oval(0.028, 0.026, 2.2)], [0.955, oval(0.072, 0.035)], [0.972, oval(0.08, 0.0375)]]), T.gun), part(loft([[0.972, oval(0.0835, 0.041)], [0.975, oval(0.0855, 0.043)], [1.0, oval(0.0875, 0.0445)], [1.003, oval(0.0855, 0.0425)]]), T.alloy), part(loft([[1.003, oval(0.0835, 0.0405)], [1.014, oval(0.0838, 0.0408)]]), T.glow, { fill: 'x' }), part(loft([[1.014, oval(0.086, 0.043)], [1.017, oval(0.088, 0.045)], [E0 + 0.012, oval(0.089, 0.046)], [E0 + 0.016, oval(0.086, 0.043)], [E0 + 0.004, oval(0.05, 0.02)]], { closed: true }), T.gun));
  both(a, s => part(plate([[-0.055, -0.013], [-0.05, 0.013], [0.005, 0.026], [0.046, 0.02], [0.046, -0.02], [0.005, -0.026]], 0.014, 0.004), T.white, { x: s * 0.086, f: 0.978, ry: -s * 0.16 }));
  // the tuft: a full body with grooves, and locks standing out of it; written around its root, forward -Z
  const L = 0.3, rows = low ? 5 : 11, M = low ? 12 : 44, wide = [[0, 0.08, 0.038], [0.22, 0.112, 0.06], [0.48, 0.124, 0.066], [0.72, 0.112, 0.055], [0.88, 0.082, 0.035], [1, 0.034, 0.009]], at = q => { let i = 0; while (i < wide.length - 2 && wide[i + 1][0] < q) i++; const A = wide[i], B = wide[i + 1], t = Math.min(1, (q - A[0]) / (B[0] - A[0])), e = t * t * (3 - 2 * t); return [A[1] + (B[1] - A[1]) * e, A[2] + (B[2] - A[2]) * e]; };
  const tuft = loft(Array.from({ length: rows + 1 }, (_, i) => { const q = i / rows, [x, y] = at(q); return [q * L * 0.97, Array.from({ length: M }, (_, k) => { const t = (k / M) * Math.PI * 2, g = low ? 1 : 1 - (k % 4 === 0 ? 0.13 : k % 4 === 2 ? 0 : 0.035) * Math.min(1, q * 3), end = 0.028 * Math.sin(k * 2.4) * q * q; return [Math.cos(t) * x * g, Math.sin(t) * y * g, end]; })]; }), { closed: true, crease: 1.1 });
  const locks = []; if (!low) { let sd = 9; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647; for (let k = 0; k < 46; k++) { const t = (k / 46) * Math.PI * 2 + rnd() * 0.1, w = 0.0055 + rnd() * 0.004, len = 0.82 + rnd() * 0.24, out = 1.0 + rnd() * 0.07, st = 5, ringAt = i => { const q = 0.04 + (i / st) * (len - 0.04), [x, y] = at(Math.min(1, q)), cx = Math.cos(t) * x * out, cy = Math.sin(t) * y * out, s = w * (1 - (i / st) ** 2.2) + 0.0004, nx = Math.cos(t), ny = Math.sin(t); return [cx + nx * s * 0.7, cy + ny * s * 0.7, -q * L, cx - ny * s, cy + nx * s, -q * L, cx + ny * s, cy - nx * s, -q * L]; };
    for (let i = 0; i < st; i++) { const A = ringAt(i), B = ringAt(i + 1), v = (o, j) => o.slice(j * 3, j * 3 + 3); for (const [j, m] of [[0, 1], [2, 0]]) locks.push(...v(A, j), ...v(B, m), ...v(A, m), ...v(A, j), ...v(B, j), ...v(B, m)); } } }
  const all = [...tuft.attributes.position.array, ...locks], g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(all, 3)); if (low) g.computeVertexNormals(); else soften(g, 1.1);
  return { body: merge(h), arm: merge(a), drum: part(g, T.hair), swing: BRUSH, muzzle: [0, 0, -BRUSH.len], fore: [0, 0.04, -0.32] };
}
// The bucket: a carbon scoop with a cut lip, thrown by a pressure cell behind it; two pistons, a rail over it and one under it for the left hand.
export const SCOOP = { tilt: 0.2, base: [0.062, 0.112], pool: [0.05, 0.262] }; // where the scoop sits, how deep the paint in it stands (empty, full)
const scoopR = f => (f < 0.03 ? 0.075 + f * 0.6 : 0.093 + (f - 0.03) * 0.2);
function bucket(low) {
  const l = [], n = low ? 10 : 26, K = low ? 12 : 32, [bf, bu] = SCOOP.base, G = { u: bu, f: bf, rx: SCOOP.tilt };
  // section: a wide shape with a flatter floor; lip = how far the floor runs out in front
  const sec = (r, lip = 0) => Array.from({ length: K }, (_, i) => { const t = (i / K) * Math.PI * 2 + Math.PI / K, c = Math.cos(t), s = Math.sin(t), q = 2.7, x = Math.sign(c) * Math.abs(c) ** (2 / q) * r * 1.06, u = Math.sign(s) * Math.abs(s) ** (2 / q) * r * (s < 0 ? 0.92 : 0.98), k = Math.max(0, Math.min(1, 0.45 - u / r * 0.62)); return [x, u, lip * k * k * (3 - 2 * k)]; }), R = scoopR;
  l.push(part(loft([[-0.004, sec(0.05)], [0, sec(0.066)], [0.012, sec(0.079)], [0.03, sec(R(0.03))]]), T.gun, G), part(loft([[0.03, sec(R(0.03))], [0.12, sec(R(0.12))], [0.2, sec(R(0.2), 0.012)]]), T.carbon, G));
  // collar in white with a coloured band, then the bright cutting lip
  l.push(part(loft([[0.196, sec(R(0.2) + 0.001, 0.012)], [0.199, sec(R(0.2) + 0.006, 0.013)], [0.262, sec(R(0.262) + 0.006, 0.05)], [0.265, sec(R(0.262) + 0.003, 0.051)]]), T.white, G), part(loft([[0.213, sec(R(0.213) + 0.0072, 0.02)], [0.2345, sec(R(0.2345) + 0.0072, 0.033)]]), T.coat, G));
  l.push(part(loft([[0.264, sec(R(0.262) + 0.002, 0.051)], [0.286, sec(R(0.286) + 0.004, 0.072)], [0.290, sec(R(0.286) + 0.001, 0.075)], [0.286, sec(R(0.286) - 0.004, 0.073)], [0.262, sec(R(0.262) - 0.005, 0.052)]]), T.alloy, G), part(loft([[0.262, sec(R(0.262) - 0.005, 0.052)], [0.2, sec(R(0.2) - 0.005, 0.012)], [0.05, sec(R(0.05) - 0.005)], [0.03, sec(0.07)]], { closed: true }), T.dark, G)); if (!low) l.push(part(loft([[0.24, sec(R(0.24) - 0.0058, 0.036)], [0.234, sec(R(0.234) - 0.0058, 0.032)]]), T.glow, G));
  // ribs along the carbon and pistons at both sides
  if (!low) for (const t of [0.95, 2.19, -0.5, Math.PI + 0.5]) l.push(part(chunk(0.012, 0.008, 0.15, 0.003), T.gun, { x: Math.cos(t) * 0.108, u: bu + Math.sin(t) * 0.1 + 0.022, f: bf + 0.115, rx: SCOOP.tilt + (Math.sin(t) > 0 ? 0.13 : -0.12), ry: -Math.cos(t) * 0.16, rz: t - Math.PI / 2 }));
  both(l, s => part(lathe([[0.0, -0.075], [0.0135, -0.075], [0.0155, -0.07], [0.0155, 0.055], [0.011, 0.06], [0.0075, 0.061], [0.0075, 0.158], [0.0125, 0.16], [0.0125, 0.178], [0, 0.18]], low ? 6 : 14), T.alloy, { x: s * 0.11, u: 0.118, f: 0.062, rx: SCOOP.tilt, ry: -s * 0.215 })); both(l, s => part(lathe([[0.0162, -0.052], [0.0162, 0.036]], low ? 6 : 14), T.gun, { x: s * 0.11, u: 0.118, f: 0.062, rx: SCOOP.tilt, ry: -s * 0.215 })); if (!low) both(l, s => part(lathe([[0.0168, 0.04], [0.0168, 0.046]], 14), T.glow, { x: s * 0.11, u: 0.118, f: 0.062, rx: SCOOP.tilt, ry: -s * 0.215 }));
  // frame, pressure cell and its valve
  l.push(part(plate([[-0.17, 0.062], [-0.15, 0.042], [0.02, 0.046], [0.15, 0.03], [0.21, 0.052], [0.17, 0.066], [0.075, 0.066], [0.075, 0.15], [0.03, 0.168], [0.0, 0.15], [-0.01, 0.074], [-0.16, 0.078]], 0.06, 0.006), T.gun)); both(l, s => part(plate([[-0.01, 0.058], [0.012, 0.152], [0.052, 0.166], [0.068, 0.15], [0.068, 0.062]], 0.022, 0.005), T.white, { x: s * 0.072 })); both(l, s => part(chunk(0.1, 0.03, 0.044, 0.004), T.gun, { x: s * 0.062, u: 0.1, f: 0.036 }));
  cell(l, 0.043, -0.158, -0.02, 0.122, low, T.gun); if (!low) { ring(l, 0.0455, -0.146, 0.01, 0.122, T.alloy, n); ring(l, 0.0455, -0.042, 0.01, 0.122, T.alloy, n); l.push(part(lathe([[0.016, 0], [0.018, 0.003], [0.018, 0.013], [0.0145, 0.015]], 16), T.alloy, { u: 0.166, f: -0.036, rx: Math.PI / 2 - 0.5 }), part(lathe([[0.0145, 0.0135], [0, 0.0145]], 16), T.lens, { u: 0.166, f: -0.036, rx: Math.PI / 2 - 0.5 })); both(l, s => part(hose([[s * 0.02, 0.142, -0.178], [s * 0.054, 0.146, -0.182], [s * 0.076, 0.122, -0.12], [s * 0.094, 0.098, -0.03]], 0.0058, 16, 7), T.rubber)); }
  l.push(part(plate([[-0.172, 0.17], [-0.19, 0.164], [-0.206, 0.1], [-0.19, 0.044], [-0.168, 0.046], [-0.178, 0.1]], 0.06, 0.004), T.rubber));
  // rail over the scoop
  l.push(part(plate([[-0.005, 0.162], [0.012, 0.23], [0.045, 0.254], [0.2, 0.286], [0.262, 0.274], [0.27, 0.25], [0.25, 0.25], [0.2, 0.268], [0.052, 0.236], [0.034, 0.222], [0.034, 0.162]], 0.024, 0.004), T.carbon)); inlay(l, [[0.07, 0.247], [0.18, 0.27], [0.178, 0.276], [0.068, 0.253]], 0.0262, T.coat);
  // the left hand's bow under it
  l.push(part(plate([[0.10, 0.044], [0.118, 0.0], [0.142, -0.022], [0.262, -0.008], [0.3, 0.05], [0.276, 0.06], [0.246, 0.014], [0.15, 0.002], [0.134, 0.014], [0.126, 0.044]], 0.026, 0.004), T.gun), part(plate([[0.148, 0.006], [0.244, 0.018], [0.25, -0.012], [0.142, -0.026]], 0.034, 0.006), T.rubber));
  grip(l, low, 1.02); guard(l, low, 0.028); if (!low) vents(l, -0.13, 0.06, 0.0305, 4, 0.018, 0.012);
  // the paint that stands in it: a full, slightly raised face
  const pool = loft([[-0.008, sec(1, 0)], [0, sec(0.985, 0)], [0.03, sec(0.8, 0)], [0.04, sec(0.45, 0)]].map(([f, q]) => [f, q.map(([x, u]) => [x, u, 0.007 * Math.sin(x * 4 + 1) * Math.cos(u * 3)])]), { closed: true, crease: 1.4 });
  return { body: merge(l), pool: part(pool, T.coat), muzzle: [0, 0.19, -0.4], fore: [0, 0.004, -0.2] };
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
const made = new Map(), MAKE = [sprayer, roller, charger, blaster, brush, bucket]; MAKE[8] = bomb; MAKE[9] = tank;
export { both, strip, bolts, grip, guard, cell, ring };
// more: the shapes of the skins, SKINS[id][n](low); n = 0 is the original
export function model(id, low = false, n = 0, more = null) { const make = (n && more?.[id]?.[n]) || MAKE[id], k = id + (low ? 'l' : 'h') + (make === MAKE[id] ? '' : n); let m = made.get(k); if (!m) { detail(!low); made.set(k, m = make(low)); detail(true); } return m; }
