// دحّام (Dahham, "the one who charges through"): a big gentle elephant in a marsh-carpet cape and cap.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { sculpt, paintFace, twice, soft, eye, shade } from '../karts/driver.js';

const SKIN = 0x93a7c6, DEEP = 0x64769c, LIGHT = 0xbccbe0, PINK = 0xe79a9c, NAIL = 0xf6ead2, IVORY = 0xfff4dc, GOLD = 0xffb81f, HAIR = 0x3a3f5c;
const TONES = { SKIN, DEEP, LIGHT, PINK, NAIL }; // a skin may bring its own (look.tones)
const RED = 0xd4202f, ORANGE = 0xff7d1c, YELLOW = 0xffc930, GREEN = 0x159a68, NAVY = 0x1d2348, CREAM = 0xfff2d8, TEAL = 0x18b5b0;
const css = hex => '#' + hex.toString(16).padStart(6, '0');
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const mix = (a, b, k) => new THREE.Color(a).lerp(new THREE.Color(b), clamp(k, 0, 1)).getHex();

// Soft shading: recolour the last n parts vertex by vertex. fn(x, y, z, index, normal) -> hex
function airbrush(t, n, fn) {
  const c = new THREE.Color(), N = new THREE.Vector3();
  for (const g of t.bins.trim.slice(-n)) {
    const P = g.attributes.position, C = g.attributes.color, Q = g.attributes.normal;
    for (let i = 0; i < P.count; i++) { c.set(fn(P.getX(i), P.getY(i), P.getZ(i), i, N.fromBufferAttribute(Q, i))); C.setXYZ(i, c.r, c.g, c.b); }
  }
}
// Woven cloth: a smooth surface where every little square has its own thread colour.
function weave(t, at, nu, nv, color) {
  const p = [], ix = [], W = nv + 1;
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) p.push(...at(i / nu, j / nv));
  const put = [], quad = (i, j, k) => { const a = i * W + j, b = a + k, c = a + W, d = c + k; ix.push(a, b, c, b, d, c); };
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) quad(i, j, 1);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); ix.length = 0;
  for (let i = 0; i < nu; i++) for (let j = 0, k; j < nv; j += k) { const c = color(i, j); k = j + 1 < nv && color(i, j + 1) === c ? 2 : 1; quad(i, j, k); put.push(c); } // two equal squares become one
  g.setIndex(ix); t.tint(0xffffff, g, (f, q) => put[q]);
}
// Limb or tail that bends any way without pinching. radii are spread along the length; both ends are rounded off.
export function rope(t, color, pts, radii, { segs = 12, sides = 9, both = false, flatZ = 1 } = {}) {
  if (t.quality === 'low') { segs = Math.max(4, Math.round(segs * 0.6)); sides = Math.max(5, Math.round(sides * 0.65)); }
  const cv = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), p = [], ix = [], c = new THREE.Vector3(), d = new THREE.Vector3(), n = new THREE.Vector3(0.31, 0.2, 0.93), b = new THREE.Vector3();
  const R = u => { const f = u * (radii.length - 1), i = Math.min(radii.length - 2, Math.floor(f)); return radii[i] + (radii[i + 1] - radii[i]) * (f - i); };
  for (let i = -1; i <= segs + 1; i++) {
    const u = clamp(i / segs, 0, 1), end = i < 0 ? -1 : i > segs ? 1 : 0; cv.getPoint(u, c); cv.getTangent(u, d); n.addScaledVector(d, -n.dot(d)).normalize(); b.crossVectors(d, n); const r = end ? 0.001 : R(u); if (end) c.addScaledVector(d, end * R(u) * 0.45);
    for (let j = 0; j < sides; j++) { const q = j / sides * Math.PI * 2, x = Math.cos(q) * r, y = Math.sin(q) * r; p.push(c.x + n.x * x + b.x * y, c.y + n.y * x + b.y * y, c.z + (n.z * x + b.z * y) * flatZ); }
  }
  for (let i = 0; i < segs + 2; i++) for (let j = 0; j < sides; j++) { const A = i * sides + j, B = i * sides + (j + 1) % sides, C = A + sides; ix.push(A, B, C, B, C + B - A, C); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals();
  return both ? t.both(color, g) : t.add(color, g);
}
// Marsh-carpet field: stepped diamonds with a cross in the middle, hooked triangles between them.
const carpet = (i, r) => { // i: column from the centre, r: row 0..9
  const cell = Math.floor((i + 5) / 10), x = Math.abs(((i + 5) % 10 + 10) % 10 - 4.5) - 0.5, y = Math.abs(r - 4.5) - 0.5, m = x + y, odd = cell & 1;
  if (m < 1) return YELLOW; if (m < 2) return odd ? RED : GREEN; if (m < 3) return CREAM; if (m < 4) return odd ? TEAL : ORANGE; if (m < 5) return NAVY;
  return x === 4 && y >= 3 ? YELLOW : m === 7 ? ORANGE : RED;
};
const oval = (n, f) => Array.from({ length: n }, (_, i) => f(i / n * Math.PI * 2));

// The trunk in head space: down the face, forward, then a happy curl up beside the wheel.
const TRUNK = [[0, -0.005, -0.175], [0, -0.09, -0.262], [0.006, -0.2, -0.33], [0.05, -0.297, -0.392], [0.15, -0.333, -0.445], [0.262, -0.285, -0.475], [0.322, -0.17, -0.475], [0.3, -0.062, -0.475], [0.235, -0.045, -0.48]];
const trunkR = u => { const k = [0.112, 0.103, 0.09, 0.08, 0.071, 0.063, 0.056, 0.05, 0.048], f = u * 8, i = Math.min(7, Math.floor(f)); return k[i] + (k[i + 1] - k[i]) * (f - i); };
function trunk(low) { // same painted skin as the face, so the join is invisible. Its paint lives in a strip right of the face.
  const segs = low ? 24 : 35, sides = low ? 7 : 9, cv = new THREE.CatmullRomCurve3(TRUNK.map(p => new THREE.Vector3(...p))), p = [], uv = [], ix = [];
  const c = new THREE.Vector3(), t = new THREE.Vector3(), n = new THREE.Vector3(0, 0.6, -1), b = new THREE.Vector3();
  for (let i = 0; i <= segs + 1; i++) {
    const u = Math.min(1, i / segs); cv.getPoint(u, c); cv.getTangent(u, t); n.addScaledVector(t, -n.dot(t)).normalize(); b.crossVectors(t, n);
    const wr = ss(0.1, 0.25, u) * (1 - ss(0.93, 0.97, u)), lip = ss(0.92, 1, u) * 0.13, r = i > segs ? 0.02 : trunkR(u) * (1 + wr * 0.045 * Math.sin(i / segs * 23 * Math.PI) + lip);
    if (i > segs) c.addScaledVector(t, -0.028); // nostril hollow
    for (let j = 0; j <= sides; j++) {
      const q = j / sides * Math.PI * 2 + Math.PI, x = Math.sin(q) * r, y = Math.cos(q) * r * 0.95; // j in the middle = outer side
      p.push(c.x + b.x * x + n.x * y, c.y + b.y * x + n.y * y, c.z + b.z * x + n.z * y); uv.push(0.5 + 0.31 + 0.08 * j / sides, 0.5 + 0.38 - 0.72 * u - (i > segs ? 0.03 : 0));
    }
  }
  const W = sides + 1; for (let i = 0; i <= segs; i++) for (let j = 0; j < sides; j++) { const a = i * W + j, d = a + W; ix.push(a, a + 1, d, a + 1, d + 1, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
  const N = g.attributes.normal; for (let i = 0; i <= segs + 1; i++) { const a = i * W, e = a + sides; b.fromBufferAttribute(N, a).add(c.fromBufferAttribute(N, e)).normalize(); N.setXYZ(a, b.x, b.y, b.z); N.setXYZ(e, b.x, b.y, b.z); }
  const P = g.attributes.position; // near the face the light follows the skull, which hides the join
  for (let i = 0; i <= segs; i++) for (let j = 0, k = ss(0.05, 0.2, i / segs); k < 1 && j <= sides; j++) { const a = i * W + j; c.set(P.getX(a) / 0.0625, P.getY(a) / 0.0686, P.getZ(a) / 0.0552).normalize(); b.fromBufferAttribute(N, a).lerp(c, 1 - k).normalize(); N.setXYZ(a, b.x, b.y, b.z); }
  return g;
}

export const dahham = {
  neck: [0, 0.812, -0.06], seat: [0, 0.99, 0.2], scale: 1,
  head(h) {
    const low = h.quality === 'low', { SKIN, DEEP, LIGHT, PINK } = h.look?.tones ?? TONES;
    const skull = sculpt({
      size: [0.25, 0.262, 0.235], U: low ? 20 : 27, V: low ? 15 : 19,
      shape: (q, d) => { const dn = Math.max(0, -d.y); q.x *= 1 - 0.2 * dn ** 1.6; },
      bumps: [
        { at: [0.42, 0.8, -0.4], r: 0.42, push: 0.026, both: true }, // two domes of the forehead
        { at: [0.5, 0.3, -0.82], r: 0.2, push: 0.03, both: true, dir: [0.1, 0.15, -1] }, // heavy brow
        { at: [0.52, 0.02, -0.85], r: 0.2, push: -0.012, both: true }, // eye socket
        { at: [0, -0.12, -1], r: 0.4, push: 0.045, dir: [0, -0.1, -1] }, // trunk root
        { at: [0.62, -0.4, -0.7], r: 0.32, push: 0.032, both: true }, // cheeks
        { at: [0, -0.86, -0.5], r: 0.3, push: 0.03, dir: [0, -0.4, -1] }, // chin
        { at: [0.95, 0.35, -0.2], r: 0.3, push: -0.016, both: true },
      ],
    });
    // The back of the head gets its own points in a plain corner of the painting, so no eyes at the back.
    const P = skull.attributes.position, T = skull.attributes.uv, Q = skull.attributes.normal, X = [...skull.index.array], pos = [...P.array], uvs = [...T.array], nor = [...Q.array], twin = new Map();
    for (let i = 0; i < X.length; i += 3) if (P.getZ(X[i]) + P.getZ(X[i + 1]) + P.getZ(X[i + 2]) > 0.06) for (let k = i; k < i + 3; k++) { const v = X[k]; if (!twin.has(v)) { twin.set(v, pos.length / 3); pos.push(P.getX(v), P.getY(v), P.getZ(v)); nor.push(Q.getX(v), Q.getY(v), Q.getZ(v)); uvs.push(0.13, 0.87); } X[k] = twin.get(v); }
    skull.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); skull.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); skull.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); skull.setIndex(X);
    const geometry = mergeGeometries([skull, trunk(low)]);
    const texture = paintFace(SKIN, g => {
      soft(g, 0, 0.18, 0.2, 0.09, LIGHT, 0.55); soft(g, 0, -0.25, 0.2, 0.07, DEEP, 0.5);
      twice(g, () => {
        soft(g, 0.15, -0.075, 0.075, 0.05, 0xf08a94, 0.42); soft(g, 0.125, 0.02, 0.095, 0.075, DEEP, 0.55); soft(g, 0.13, 0.095, 0.07, 0.022, LIGHT, 0.6);
        g.strokeStyle = css(DEEP) + 'aa'; g.lineWidth = 0.0035; // brow and under-eye creases
        for (const [y, w] of [[0.172, 0.036]]) { g.beginPath(); g.moveTo(0.13 - w, y - 0.004); g.quadraticCurveTo(0.13, y + 0.014, 0.13 + w, y - 0.012); g.stroke(); }
      });
      twice(g, s => {
        eye(g, s, { x: 0.138, y: 0.036, w: 0.054, h: 0.055, iris: 0xc46a14, skin: SKIN, tilt: 0.03, lid: 0.24, lash: 0x252a44, size: 0.8 });
        // heavy eyelid with a soft fold, and a wise dark brow
        g.translate(0.138, 0.036); g.rotate(0.03); g.fillStyle = css(shade(SKIN, 0.88)); g.beginPath(); g.moveTo(-0.058, 0.01); g.bezierCurveTo(-0.04, 0.078, 0.032, 0.084, 0.063, 0.02); g.bezierCurveTo(0.036, 0.047, -0.03, 0.045, -0.058, 0.01); g.fill();
        g.strokeStyle = '#252a44'; g.lineWidth = 0.0085; g.beginPath(); g.moveTo(-0.058, 0.007); g.bezierCurveTo(-0.032, 0.046, 0.034, 0.049, 0.062, 0.018); g.stroke();
        g.fillStyle = '#4b5680'; g.beginPath(); g.moveTo(-0.056, 0.066); g.quadraticCurveTo(-0.01, 0.094, 0.066, 0.074); g.quadraticCurveTo(0.03, 0.122, -0.03, 0.108); g.quadraticCurveTo(-0.058, 0.098, -0.056, 0.066); g.fill();
      });
      twice(g, () => { // smile in the cheeks, either side of the trunk
        g.strokeStyle = '#3c4568'; g.lineWidth = 0.0075; g.beginPath(); g.moveTo(0.03, -0.19); g.quadraticCurveTo(0.135, -0.18, 0.178, -0.088); g.stroke();
        g.lineWidth = 0.005; g.beginPath(); g.moveTo(0.164, -0.083); g.quadraticCurveTo(0.18, -0.077, 0.192, -0.092); g.stroke();
      });
      // trunk strip: lighter outside, darker inside, wrinkle rings
      const x0 = 0.3, x1 = 0.4, y0 = 0.4, y1 = -0.4, gr = g.createLinearGradient(x0 + 0.01, 0, x1 - 0.01, 0);
      gr.addColorStop(0, css(shade(SKIN, 0.8))); gr.addColorStop(0.28, css(SKIN)); gr.addColorStop(0.5, css(mix(SKIN, LIGHT, 0.55))); gr.addColorStop(0.72, css(SKIN)); gr.addColorStop(1, css(shade(SKIN, 0.8)));
      g.fillStyle = css(SKIN); g.fillRect(x0, y1, x1 - x0, y0 - y1); 
      const m = g.createLinearGradient(0, 0.36, 0, 0.26); for (let i = 0; i < 40; i++) { g.globalAlpha = clamp(i / 14, 0, 1); g.fillStyle = gr; g.fillRect(x0, 0.36 - (i + 1) * 0.0195, x1 - x0, 0.0196); } g.globalAlpha = 1;
      for (let i = 0; i < 11; i++) { const y = 0.38 - 0.72 * (1.5 + 2 * (i + 1)) / 23; if (y < -0.3) break; g.strokeStyle = css(DEEP) + (i < 2 ? '88' : 'cc'); g.lineWidth = 0.0048; g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke(); }
      g.fillStyle = css(PINK); g.fillRect(x0, y1, x1 - x0, 0.068); g.fillStyle = css(0x7a4a63); g.fillRect(x0, y1, x1 - x0, 0.042);
    }, { crop: 0.8 });

    // ears: wide fans with a folded top edge, waves along the rim and a small notch in one
    h.mark('ears'); const nu = low ? 4 : 5, nv = low ? 15 : 22;
    const edge = new THREE.CatmullRomCurve3([[0.255, 0.215], [0.4, 0.315], [0.56, 0.3], [0.672, 0.17], [0.69, -0.02], [0.63, -0.175], [0.5, -0.275], [0.375, -0.275], [0.235, -0.135]].map(([x, y]) => new THREE.Vector3(x, y, 0)));
    for (const s of [-1, 1]) {
      h.sheet(SKIN, (u, vv) => {
        const v = s > 0 ? vv : 1 - vv, e = edge.getPoint(v), rx = 0.185 - 0.03 * v, ry = 0.15 - 0.25 * v, nt = s > 0 && Math.abs(v * nv - Math.round(nv * 0.6)) < 0.2 ? 0.1 : 0, k = u * (1 - nt * ss(0.6, 1, u));
        const x = rx + (e.x - rx) * k, y = ry + (e.y - ry) * k + 0.03 * Math.sin(k * 3) * (1 - v), fold = ss(0.72, 1, u) * (1 - ss(0.2, 0.46, v));
        const z = 0.045 + 0.145 * k * k - 0.085 * Math.sin(k * Math.PI) - 0.075 * fold + 0.028 * Math.sin(v * 15) * k * k * ss(0.3, 0.6, v) - 0.06 * ss(0.75, 1, v) * k;
        return [s * x, y - 0.03 * fold, z];
      }, { nu, nv, thick: 0.015 });
      airbrush(h, 1, (x, y, z, i, n) => {
        const u = Math.floor((i % ((nu + 1) * (nv + 1))) / (nv + 1)) / nu; if (n.z > 0.05) return mix(SKIN, DEEP, 0.55 * (1 - u) + 0.12);
        const inner = ss(0.95, 0.72, u) * ss(0.0, 0.3, u); return mix(mix(SKIN, DEEP, 0.7 * (1 - ss(0, 0.3, u))), mix(PINK, 0xc9708a, 0.75 * (1 - ss(0.25, 0.75, u))), inner);
      });
    }
    // tusks with polished tips, one with gold bands
    for (const s of [-1, 1]) {
      h.mark('tusks'); const a = [[s * 0.105, -0.165, -0.15], [s * 0.138, -0.235, -0.23], [s * 0.168, -0.265, -0.325], [s * 0.185, -0.215, -0.42]];
      rope(h, IVORY, a, [0.038, 0.04, 0.032, 0.005], { segs: 7, sides: 8 });
      airbrush(h, 1, (x, y, z) => mix(0xe8c48e, IVORY, ss(-0.2, -0.29, z)));
      rope(h, SKIN, [[s * 0.09, -0.12, -0.12], [s * 0.115, -0.19, -0.175], [s * 0.128, -0.217, -0.206]], [0.066, 0.055, 0.047], { segs: 3, sides: 8 }); airbrush(h, 1, () => shade(SKIN, 0.93));
    }
    h.mark('bands'); const cv = new THREE.CatmullRomCurve3([[-0.105, -0.165, -0.15], [-0.138, -0.235, -0.23], [-0.168, -0.265, -0.325], [-0.185, -0.215, -0.42]].map(p => new THREE.Vector3(...p)));
    for (const [u, w, r] of [[0.5, 0.05, 0.0425], [0.64, 0.016, 0.0355]]) rope(h, GOLD, [cv.getPoint(u - w).toArray(), cv.getPoint(u).toArray(), cv.getPoint(u + w).toArray()], [r, r * 1.04, r * 0.95], { segs: 2, sides: 10 });
    h.ball(RED, 0.012, 0.012, 0.012, ...cv.getPoint(0.5).add(new THREE.Vector3(-0.03, 0.022, -0.004)).toArray(), { segs: 7 });

    // small round embroidered cap, tipped to one side, with a tassel
    h.mark('cap'); const M = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.16, 0, -0.1)).setPosition(0.012, 0.205, 0.045), v3 = new THREE.Vector3(), nc = low ? 20 : 32, cr = 8;
    const dome = (u, v) => { const a = -u * Math.PI * 2, wall = v > 0.5, r = wall ? 0.168 + 0.012 * (v - 0.5) * 2 : 0.168 * Math.sin(v * Math.PI) ** 0.8, y = wall ? 0.075 - 0.095 * (v - 0.5) * 2 : 0.075 + 0.034 * Math.cos(v * Math.PI); return v3.set(Math.sin(a) * r, y, -Math.cos(a) * r).applyMatrix4(M).toArray(); };
    weave(h, dome, nc, cr, (i, q) => { const k = i % 4, d = k === 1 || k === 2; return [GOLD, i % 8 < 4 ? RED : ORANGE, d ? CREAM : RED, GOLD, d ? NAVY : TEAL, d ? CREAM : NAVY, d ? RED : NAVY, NAVY][q]; });
    const W = p => v3.set(...p).applyMatrix4(M).toArray();
    h.tube(GOLD, oval(20, a => W([Math.sin(a) * 0.181, -0.022, -Math.cos(a) * 0.181])), 0.0105, { segs: 22, sides: 4, closed: true });
    h.ball(GOLD, 0.02, 0.016, 0.02, ...W([0, 0.114, 0]), { segs: 9 });
    rope(h, YELLOW, [W([0, 0.12, 0]), W([-0.05, 0.13, 0.06]), W([-0.09, 0.1, 0.13]), W([-0.11, 0.045, 0.178])], [0.007, 0.006, 0.006, 0.007], { segs: 8, sides: 5 });
    rope(h, ORANGE, [W([-0.11, 0.05, 0.178]), W([-0.117, 0.005, 0.193]), W([-0.122, -0.055, 0.2])], [0.013, 0.02, 0.026], { segs: 4, sides: 8 });
    // tuft of hair escaping in front of the cap
    h.mark('tuft'); for (const [x, dx, up, l] of [[0, 0.02, 0.075, 0.05], [-0.028, -0.055, 0.058, 0.04], [0.03, 0.07, 0.05, 0.035], [-0.012, -0.02, 0.05, 0.075], [0.016, 0.045, 0.035, 0.07]]) rope(h, HAIR, [[x, 0.235, -0.105], [x + dx * 0.4, 0.25 + up * 0.7, -0.135 - l * 0.4], [x + dx, 0.235 + up, -0.14 - l]], [0.015, 0.013, 0.001], { segs: 4, sides: 5 });
    return { geometry, texture };
  },

  body(t) {
    const { SKIN, DEEP, LIGHT, NAIL } = t.look?.tones ?? TONES, low = t.quality === 'low', B = { y: 0.34, rx: 0.335, ry: 0.375, rz: 0.3 };
    // round belly, lighter in front
    t.mark('belly'); t.ball(SKIN, B.rx, B.ry, B.rz, 0, B.y, 0, { segs: 13 });
    airbrush(t, 1, (x, y, z) => mix(mix(SKIN, DEEP, ss(0.3, 0.02, y)), LIGHT, ss(-0.1, -0.29, z) * 0.75));
    rope(t, SKIN, [[0, 0.58, 0.01], [0, 0.74, -0.04]], [0.165, 0.16], { segs: 2, sides: 12 }); airbrush(t, 1, () => shade(SKIN, 0.8));
    // cape: saddle cloth over the shoulders and back, open in front
    t.mark('cape'); const cols = low ? 30 : 40, rows = 15, open = 0.62;
    const drape = (u, v, off = 0) => {
      const a = open + (Math.PI * 2 - 2 * open) * u, y = 0.665 - (0.385 + 0.03 * Math.cos(a)) * v, e = clamp((y - B.y) / B.ry, 0, 0.99), k = Math.sqrt(1 - e * e), hang = ss(0.5, 1, v);
      const r = k * 1.0 + 0.055 + 0.05 * hang + 0.018 * hang * Math.sin(a * 12); return [Math.sin(a) * (B.rx * r + off), y, -Math.cos(a) * (B.rz * r + off)];
    };
    weave(t, (u, v) => drape(1 - u, v), cols, rows, (i, r) => {
      const c = i - cols / 2, e = Math.min(i, cols - 1 - i); if (e === 0 || r === 0 || r === 14) return GOLD; if (e === 1) return r % 2 ? NAVY : CREAM;
      if (r === 1) return NAVY; if (r === 12) return i % 2 ? CREAM : NAVY; if (r === 13) return i % 4 < 2 ? GREEN : ORANGE;
      return carpet(c, r - 2);
    });
    weave(t, (u, v) => { const p = drape(u, v); return [p[0] * 0.985, p[1], p[2] * 0.985]; }, 16, 2, () => 0x8c1626); // lining
    t.tube(GOLD, Array.from({ length: 21 }, (_, i) => drape(i / 20, 1)), 0.009, { segs: 22, sides: 4 });
    t.tube(GOLD, Array.from({ length: 21 }, (_, i) => drape(i / 20, 0)), 0.017, { segs: 18, sides: 5 });
    t.mark('fringe'); const nt = low ? 11 : 18; for (let i = 0; i <= nt; i++) { const p = drape(i / nt, 1), q = drape(i / nt, 1, 0.012), col = [RED, YELLOW, TEAL, ORANGE][i % 4]; const cone = new THREE.ConeGeometry(0.026, 0.08, 5); cone.translate(q[0], q[1] - 0.042, q[2]); t.add(col, cone); }
    // clasp: gold disc with a turquoise stone and a chain
    t.mark('clasp'); for (const s of [-1, 1]) t.ball(GOLD, 0.03, 0.03, 0.016, s * 0.15, 0.6, -0.225, { segs: 9, rot: [0.6, s * -0.5, 0] });
    t.tube(GOLD, [[-0.15, 0.6, -0.23], [-0.07, 0.545, -0.268], [0, 0.53, -0.276], [0.07, 0.545, -0.268], [0.15, 0.6, -0.23]], 0.009, { segs: 12, sides: 5 });
    t.ball(GOLD, 0.04, 0.04, 0.014, 0, 0.5, -0.286, { segs: 12, rot: [0.35, 0, 0] }); t.ball(TEAL, 0.026, 0.026, 0.014, 0, 0.501, -0.296, { segs: 10, rot: [0.35, 0, 0] });
    // arms with soft creases, bracelets, big hands with toenails around the wheel
    t.mark('arms'); const n0 = t.bins.trim.length;
    rope(t, SKIN, [[0.235, 0.46, -0.04], [0.355, 0.39, -0.1], [0.385, 0.33, -0.22], [0.31, 0.32, -0.36], [0.215, 0.345, -0.47]], [0.09, 0.1, 0.094, 0.08, 0.068], { segs: 9, sides: 9, both: true });
    t.ball(SKIN, 0.078, 0.07, 0.085, 0.2, 0.348, -0.525, { both: true, segs: 9 });
    rope(t, SKIN, [[0.16, 0.4, -0.5], [0.125, 0.4, -0.54], [0.12, 0.365, -0.575]], [0.03, 0.03, 0.02], { segs: 5, sides: 7, both: true });
    airbrush(t, t.bins.trim.length - n0, (x, y, z) => mix(mix(SKIN, DEEP, ss(0.42, 0.24, y) * 0.75), LIGHT, ss(0.38, 0.5, y) * 0.45));
    t.mark('nails'); for (const [x, y, z, ry] of [[0.268, 0.352, -0.548, -1.0], [0.248, 0.346, -0.585, -0.55], [0.208, 0.342, -0.606, -0.08], [0.168, 0.34, -0.598, 0.4]]) t.ball(NAIL, 0.0205, 0.026, 0.013, x, y, z, { both: true, segs: 6, rot: [-0.1, ry, 0] });
    t.mark('cuffs'); const cuff = (col, u, r, k) => { const c = new THREE.CatmullRomCurve3([[0.31, 0.32, -0.36], [0.215, 0.345, -0.47]].map(p => new THREE.Vector3(...p))), a = c.getPoint(u), d = new THREE.Vector3(-0.095, 0.035, -0.095).normalize(), s = new THREE.Vector3().crossVectors(d, new THREE.Vector3(0, 1, 0)).normalize(), w = new THREE.Vector3().crossVectors(s, d); t.tube(col, oval(12, q => a.clone().addScaledVector(s, Math.cos(q) * r).addScaledVector(w, Math.sin(q) * r).toArray()), k, { segs: 10, sides: 4, closed: true, both: true }); };
    cuff(GOLD, 0.5, 0.076, 0.012); cuff(RED, 0.27, 0.079, 0.012);
    // tail over the load bed, with a tuft
    t.mark('tail'); rope(t, SKIN, [[-0.08, 0.22, 0.24], [-0.12, 0.36, 0.4], [-0.19, 0.5, 0.5], [-0.3, 0.53, 0.6], [-0.365, 0.46, 0.7], [-0.375, 0.36, 0.77]], [0.04, 0.03, 0.026, 0.023, 0.02, 0.018], { segs: 11, sides: 6 });
    airbrush(t, 1, (x, y) => mix(SKIN, DEEP, ss(-0.2, -0.38, x) * 0.6));
    for (const [dx, dz, l, r] of [[0, 0.07, 0.15, 0.04], [-0.045, 0.04, 0.12, 0.028], [0.04, 0.085, 0.115, 0.026]]) rope(t, HAIR, [[-0.375, 0.355, 0.78], [-0.375 + dx * 0.7, 0.355 - l * 0.5, 0.79 + dz * 0.5], [-0.375 + dx, 0.355 - l, 0.79 + dz]], [0.018, r, 0.002], { segs: 5, sides: 6 });
    t.ball(RED, 0.026, 0.02, 0.026, -0.376, 0.37, 0.765, { segs: 9 });
  },
};
