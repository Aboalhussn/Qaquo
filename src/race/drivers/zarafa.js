// زرّوفة (Zarroufa): a stylish giraffe. The whole neck and head are one textured piece that turns at the
// shoulders; one small atlas holds the coat, the head, both eyes and the number band.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { soft, torso } from '../karts/driver.js';
import { KartBuilder, COLORS, curve } from '../karts/kit.js';

const COAT = 0xfbd592, PATCH = 0xb4581f, PATCH2 = 0x95421a, CREAM = 0xfff3dc, HOOF = 0x4a2a20, MANE = 0x8e3f18, MANE2 = 0xb9591f, TIP = 0x3a2019;
const TEAL = 0x12b3ac, TEAL2 = 0x0b8d8c, CORAL = 0xff4d6d, WHITE = 0xfdf8ee, GOLD = 0xffb81f, INK = 0x1d1420, LID = 0xe0a05c;
const V = (x, y, z) => new THREE.Vector3(x, y, z), css = h => '#' + h.toString(16).padStart(6, '0'), TAU = Math.PI * 2;
const lerp = (a, b, k) => a + (b - a) * k;
const rng = s => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };

// ---- atlas: [u, v, width, height] of each region (v up)
const R = { neck: [0, 0, 0.25, 1], head: [0.25, 0, 0.5, 1], eyeR: [0.75, 0.75, 0.125, 0.25], eyeL: [0.875, 0.75, 0.125, 0.25], band: [0.75, 0.4, 0.25, 0.2] };
const uvIn = (r, a, b) => [r[0] + r[2] * lerp(0.004, 0.996, a), r[1] + r[3] * lerp(0.004, 0.996, b)];

// ---- neck: a gentle S. t = 0 at the shoulders, 1 inside the skull. phi = 0 at the throat (front), pi at the mane.
const LINE = new THREE.CatmullRomCurve3([V(0, -0.035, 0), V(0, 0.13, 0.035), V(0, 0.36, 0.09), V(0, 0.62, 0.085), V(0, 0.86, 0.02), V(0, 1.07, -0.035)]);
const THICK = curve([0, 0.104], [0.16, 0.103], [0.4, 0.09], [0.7, 0.078], [0.88, 0.082], [1, 0.09]);
export function neckAt(t, phi, lift = 0) {
  const c = LINE.getPoint(t), d = LINE.getTangent(t), f = V(0, d.z, -d.y).normalize(), r = THICK(t) + lift; // f points forward
  return c.add(V(-Math.sin(phi) * r, 0, 0)).addScaledVector(f, Math.cos(phi) * r * 1.1);
}
function grid(at, uv, U, W) {
  const p = [], q = [], ix = [];
  for (let j = 0; j <= W; j++) for (let i = 0; i <= U; i++) { const v = at(i / U, j / W); p.push(v.x, v.y, v.z); q.push(...uv(i / U, j / W, v)); }
  for (let j = 0; j < W; j++) for (let i = 0; i < U; i++) { const a = j * (U + 1) + i, b = a + 1, c = a + U + 1, d = c + 1; ix.push(a, c, b, b, c, d); }
  const m = V(0, 0, 0), P = i => V(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]); for (let i = 0; i < p.length / 3; i++) m.addScaledVector(P(i), 3 / p.length);
  let vol = 0; for (let i = 0; i < ix.length; i += 3) vol += P(ix[i]).sub(m).dot(P(ix[i + 1]).sub(m).cross(P(ix[i + 2]).sub(m))); if (vol < 0) ix.reverse(); // faces outward
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(q, 2)); g.setIndex(ix); g.computeVertexNormals();
  const n = g.attributes.normal; // close the seam
  for (let j = 0; j <= W; j++) { const a = j * (U + 1), b = a + U; if (V(p[a * 3], p[a * 3 + 1], p[a * 3 + 2]).distanceTo(V(p[b * 3], p[b * 3 + 1], p[b * 3 + 2])) > 1e-4) continue; const e = V(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, e.x, e.y, e.z); n.setXYZ(b, e.x, e.y, e.z); }
  return g;
}

// ---- head: rings along the muzzle. Head space: centre of the skull at 0, nose toward -Z. phi = 0 at the crown.
const Z0 = -0.45, Z1 = 0.165;
const CY = curve([-0.45, -0.088], [-0.36, -0.085], [-0.26, -0.062], [-0.15, -0.02], [-0.04, 0.015], [0.165, 0.03]);
const RX = curve([-0.45, 0.0], [-0.446, 0.048], [-0.438, 0.064], [-0.418, 0.088], [-0.37, 0.099], [-0.31, 0.096], [-0.24, 0.092], [-0.15, 0.125], [-0.05, 0.163], [0.03, 0.166], [0.1, 0.136], [0.145, 0.075], [0.165, 0]);
const UP = curve([-0.45, 0.0], [-0.446, 0.036], [-0.438, 0.05], [-0.418, 0.067], [-0.37, 0.077], [-0.3, 0.072], [-0.24, 0.076], [-0.15, 0.112], [-0.05, 0.146], [0.03, 0.146], [0.1, 0.118], [0.145, 0.065], [0.165, 0]);
const DN = curve([-0.45, 0.0], [-0.446, 0.036], [-0.438, 0.05], [-0.418, 0.064], [-0.37, 0.07], [-0.3, 0.07], [-0.24, 0.08], [-0.15, 0.112], [-0.05, 0.14], [0.03, 0.145], [0.1, 0.12], [0.145, 0.065], [0.165, 0]);
const RINGS = 24, zs = Array.from({ length: RINGS + 1 }, (_, i) => { const k = i / RINGS, e = 0.5 - Math.cos(k * Math.PI) / 2; return lerp(Z1, Z0, lerp(k, e, 0.82)); });
const LEN = [0]; for (let i = 1; i <= RINGS; i++) LEN.push(LEN[i - 1] + Math.hypot(zs[i] - zs[i - 1], (RX(zs[i]) + UP(zs[i]) - RX(zs[i - 1]) - UP(zs[i - 1])) / 2));
const along = z => { let i = 0; while (i < RINGS - 1 && zs[i + 1] > z) i++; return LEN[i] + (LEN[i + 1] - LEN[i]) * (zs[i] - z) / (zs[i] - zs[i + 1]); }; // metres from the back pole
const headAt = (phi, z) => { const c = Math.cos(phi), s = Math.sin(phi); return V(-Math.sign(s) * Math.abs(s) ** 0.94 * RX(z), CY(z) + c * (c > 0 ? UP(z) : DN(z)), z); };

// ---- painting
function polygon(g, pts, round = 0.28) {
  g.beginPath();
  pts.forEach((p, i) => { const a = pts[(i + pts.length - 1) % pts.length], b = pts[(i + 1) % pts.length], s = [lerp(p[0], a[0], round), lerp(p[1], a[1], round)], e = [lerp(p[0], b[0], round), lerp(p[1], b[1], round)]; i ? g.lineTo(...s) : g.moveTo(...s); g.quadraticCurveTo(...p, ...e); });
  g.closePath(); g.fill();
}
// Giraffe coat: Voronoi cells with a pale net between them, wrapping around in x.
function coat(g, W, H, rand) {
  const seeds = []; let y = 0.05;
  for (let row = 0; y < H + 0.06; row++) { const n = 4, h = lerp(0.142, 0.112, y / H); for (let i = 0; i < n; i++) seeds.push([(i + (row % 2) * 0.5 + (rand() - 0.5) * 0.42) / n * W, y + (rand() - 0.5) * h * 0.55]); y += h; }
  const all = seeds.flatMap(([x, y]) => [-W, 0, W].map(o => [x + o, y]));
  for (const s of all) {
    let poly = [[-0.13, -0.13], [0.13, -0.13], [0.13, 0.13], [-0.13, 0.13]].map(p => [s[0] + p[0], s[1] + p[1]]);
    for (const o of all) {
      const dx = o[0] - s[0], dy = o[1] - s[1], l = Math.hypot(dx, dy); if (l < 1e-6 || l > 0.36) continue;
      const lim = l / 2 - 0.0085, D = p => ((p[0] - s[0]) * dx + (p[1] - s[1]) * dy) / l - lim, out = [];
      poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length], a = D(p), b = D(q); if (a <= 0) out.push(p); if (a * b < 0) out.push([lerp(p[0], q[0], a / (a - b)), lerp(p[1], q[1], a / (a - b))]); }); poly = out;
    }
    if (poly.length < 3) continue;
    g.fillStyle = css(PATCH); polygon(g, poly, 0.24);
    soft(g, s[0], s[1], 0.045, 0.045, PATCH2, 0.6);
  }
}
const blob = (g, x, y, rx, ry, turn, rand) => { const n = 6, o = rand() * 6; g.fillStyle = css(PATCH); polygon(g, Array.from({ length: n }, (_, i) => { const a = o + (i + (rand() - 0.5) * 0.45) / n * TAU, k = 0.88 + rand() * 0.28, X = Math.cos(a) * rx * k, Y = Math.sin(a) * ry * k; return [x + X * Math.cos(turn) - Y * Math.sin(turn), y + X * Math.sin(turn) + Y * Math.cos(turn)]; }), 0.3); soft(g, x, y, rx * 0.6, ry * 0.6, PATCH2, 0.5); };
const NECK_W = 0.56, NECK_H = 1.18, HEAD_W = 0.96, HEAD_H = LEN[RINGS], BAND_W = 0.38, BAND_H = 0.125;

function atlas(low) {
  const cv = document.createElement('canvas'), W = cv.width = low ? 1024 : 2048, H = cv.height = W / 2, g = cv.getContext('2d'), rand = rng(77);
  g.fillStyle = css(COAT); g.fillRect(0, 0, W, H); g.lineCap = g.lineJoin = 'round';
  const area = (r, w, h, f) => { g.save(); g.beginPath(); g.rect(r[0] * W, (1 - r[1] - r[3]) * H, r[2] * W, r[3] * H); g.clip(); g.transform(r[2] * W / w, 0, 0, -r[3] * H / h, r[0] * W, (1 - r[1]) * H); f(); g.restore(); };
  area(R.neck, NECK_W, NECK_H, () => {
    soft(g, NECK_W / 2, 0.6, 0.12, 0.75, CREAM, 0.8); coat(g, NECK_W, NECK_H, rand);
  });
  area(R.head, HEAD_W, HEAD_H, () => { // x: 0..W around, crown in the middle; y: from the back pole to the nose
    const mid = HEAD_W / 2, both = (x, f) => { f(mid + x, 1); f(mid - x, -1); }, y = along;
    g.fillStyle = css(CREAM); g.fillRect(0, y(-0.335), HEAD_W, 1);
    const f = g.createLinearGradient(0, y(-0.2), 0, y(-0.335)); f.addColorStop(0, css(CREAM) + '00'); f.addColorStop(1, css(CREAM)); g.fillStyle = f; g.fillRect(0, y(-0.2), HEAD_W, y(-0.335) - y(-0.2) + 0.002);
    both(0.48, x => soft(g, x, y(-0.1), 0.2, 0.3, CREAM, 0.95)); // pale jaw and throat
    soft(g, mid, y(-0.2), 0.1, 0.16, 0xf0b065, 0.55); // bridge of the nose
    for (const [x, z, a, b, t] of [[0.09, 0.105, 0.062, 0.04, 0.3], [0.235, 0.08, 0.06, 0.05, 0.1], [0.36, 0.1, 0.05, 0.045, 0.6], [0.29, 0.0, 0.052, 0.034, -0.3], [0.37, -0.02, 0.028, 0.034, 0.2], [0.09, 0.03, 0.03, 0.028, 0.5], [0.2, 0.146, 0.085, 0.022, 0.05], [0.41, 0.143, 0.07, 0.022, 0]]) both(x, (X, s) => blob(g, X, y(z), a, b, t * s, rand));
    blob(g, mid, y(-0.075), 0.034, 0.048, 0, rand); blob(g, mid, y(-0.165), 0.02, 0.026, 0.3, rand);
    both(0.17, (X, s) => { blob(g, X + 0.05 * s, y(-0.175), 0.02, 0.013, 0.5 * s, rand); blob(g, X + 0.09 * s, y(-0.135), 0.016, 0.02, 0.2 * s, rand); });
    both(0.24, X => soft(g, X, y(-0.2), 0.06, 0.05, 0xff7a5c, 0.42)); // blush
    both(0.17, X => soft(g, X, y(-0.075), 0.12, 0.09, 0xb86a30, 0.4)); // eye shadow
  });
  for (const [r, s] of [[R.eyeR, 1], [R.eyeL, -1]]) area(r, 2, 2, () => { // unit eye, radius 1
    g.translate(1, 1); g.fillStyle = '#fffdf8'; g.fillRect(-1, -1, 2, 2);
    const x = -0.17 * s, y0 = -0.02, r0 = 0.56, i = g.createRadialGradient(x, y0 - 0.22, 0.06, x, y0, r0);
    i.addColorStop(0, '#e79a3c'); i.addColorStop(0.55, '#a4541a'); i.addColorStop(1, '#4a1f0c'); g.fillStyle = i; g.beginPath(); g.arc(x, y0, r0, 0, 7); g.fill();
    g.strokeStyle = '#33140a'; g.lineWidth = 0.05; g.stroke();
    g.fillStyle = '#0c0708'; g.beginPath(); g.arc(x, y0, 0.32, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(x + 0.22, y0 + 0.2, 0.15, 0, 7); g.fill(); g.beginPath(); g.arc(x - 0.2, y0 - 0.24, 0.07, 0, 7); g.fill();
    const l = g.createLinearGradient(0, 0.75, 0, 0.15); l.addColorStop(0, '#6b3a1ecc'); l.addColorStop(1, '#6b3a1e00'); g.fillStyle = l; g.fillRect(-1, 0.1, 2, 0.9);
  });
  area(R.band, BAND_W, BAND_H, () => { // number ٧, twice around the neck
    g.fillStyle = css(WHITE); g.fillRect(0, 0, BAND_W, BAND_H); g.fillStyle = css(TEAL); g.fillRect(0, 0, BAND_W, 0.017); g.fillRect(0, BAND_H - 0.017, BAND_W, 1);
    g.fillStyle = css(CORAL); g.fillRect(0, 0.017, BAND_W, 0.006); g.fillRect(0, BAND_H - 0.023, BAND_W, 0.006);
    const m = BAND_W / 2, y = BAND_H / 2; g.strokeStyle = css(INK); g.lineWidth = 0.0175; g.beginPath(); g.moveTo(m - 0.03, y + 0.025); g.quadraticCurveTo(m - 0.01, y + 0.005, m, y - 0.027); g.quadraticCurveTo(m + 0.01, y + 0.005, m + 0.03, y + 0.025); g.stroke();
    for (const s of [-1, 1]) { g.fillStyle = css(CORAL); g.beginPath(); g.arc(m + s * 0.078, y, 0.011, 0, 7); g.fill(); g.fillStyle = css(TEAL); g.beginPath(); g.arc(m + s * 0.112, y, 0.008, 0, 7); g.fill(); }
  });
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

// ---- eyes: textured ball, skin lid, lashes
const EYE = { c: V(-0.108, 0.052, -0.098), r: 0.068 }; EYE.f = V(-0.5, 0.04, -0.86).normalize(); // viewer's right
EYE.x = V(0, 1, 0).cross(EYE.f).normalize(); EYE.y = EYE.f.clone().cross(EYE.x).normalize();
const eyeAt = (a, e, r = 1) => EYE.c.clone().addScaledVector(EYE.x, Math.sin(a) * Math.cos(e) * EYE.r * r).addScaledVector(EYE.y, Math.sin(e) * EYE.r * r * 1.08).addScaledVector(EYE.f, Math.cos(a) * Math.cos(e) * EYE.r * r);
const flip = p => V(-p.x, p.y, p.z);
const lidEdge = a => 1.0 - (a > 0 ? 0.62 : 0.34) * Math.abs(a / 1.5) ** 1.9 - 0.03 * a; // height of the upper lid along the eye, radians

export const zarafa = {
  neck: [0, 0.31, -0.005], seat: [0, 0.64, 0.14], scale: 1,
  head(h) {
    const low = h.quality === 'low'; tidy(h, low ? 0.52 : 0.61); const q = (a, b) => low ? b : a;
    const pose = new THREE.Matrix4().compose(V(0, 1.1, -0.075), new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.02, 0, 0)), V(1.06, 1.06, 1.06));
    // painted surfaces
    const neck = grid((u, v) => neckAt(v, (u - 0.5) * TAU), (u, v) => uvIn(R.neck, u, v), q(16, 12), q(15, 11));
    const skull = grid((u, v) => headAt((u - 0.5) * TAU, zs[Math.round(v * RINGS)]), (u, v) => uvIn(R.head, u, LEN[Math.round(v * RINGS)] / HEAD_H), q(22, 16), q(RINGS, 12));
    const eye = s => grid((u, v) => { const p = eyeAt((u - 0.5) * s * 3.3, (v - 0.5) * 3.1); return s > 0 ? p : flip(p); }, (u, v) => { const a = (u - 0.5) * 3.3, e = (v - 0.5) * 3.1; return uvIn(s > 0 ? R.eyeR : R.eyeL, 0.5 + Math.sin(a) * Math.cos(e) / 2, 0.5 + Math.sin(e) / 2); }, q(12, 9), q(9, 7));
    const bands = [0, Math.PI].map(o => grid((u, v) => neckAt(lerp(0.155, 0.27, v), (u - 0.5) * Math.PI + o, v === 0 || v === 1 ? 0.004 : 0.013), (u, v) => uvIn(R.band, u, v), q(10, 7), 3));
    skull.applyMatrix4(pose); const eyes = [eye(1), eye(-1)].map(g => g.applyMatrix4(pose));
    const geometry = mergeGeometries([neck, skull, ...eyes, ...bands]);

    // Parts on the head, built in head space.
    const k = tidy(new KartBuilder({ color: 0xffffff, quality: h.quality, look: h.look }), low ? 0.52 : 0.61);
    const solid = new THREE.Mesh(grid((u, v) => headAt((u - 0.5) * TAU, zs[Math.round(v * RINGS)]), () => [0, 0], 32, RINGS), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })), ray = new THREE.Raycaster();
    const on = (o, d, lift = 0) => { const D = V(...d).normalize(), O = V(...o); ray.set(O.clone().addScaledVector(D, 0.6), D.clone().negate()); const p = ray.intersectObject(solid)[0]?.point ?? O; return p.clone().addScaledVector(D, lift).toArray(); };
    // smile: around the lips, corners curling up on the cheeks
    k.mark('smile'); const lip = Array.from({ length: 25 }, (_, i) => { const s = i / 12 - 1, a = Math.abs(s), y = -0.109 + 0.05 * a * a * (1.3 - 0.8 * a) + 0.022 * Math.max(0, a - 0.62) ** 1.4 * 4; return a > 0.49 ? on([0, y, lerp(-0.37, -0.262, (a - 0.5) * 2)], [Math.sign(s), 0, -0.02], 0.001) : on([0, y, -0.35], [Math.sin(s * Math.PI) + 0.002, 0, -Math.cos(s * Math.PI)], 0.003); });
    k.sweep(0x9b4a35, lip, [0.002, 0.0054, 0.0048, 0.0054, 0.002], { segs: low ? 44 : 40, sides: 5 });
    for (const s of [0, 24]) k.ball(0xc9764f, 0.009, 0.011, 0.012, ...lip[s], { segs: 8 });
    // nostrils with a soft rim
    { const p = on([0.0, -0.045, -0.36], [0.5, 0.32, -0.8], 0); k.ball(0xf3d3ae, 0.024, 0.02, 0.016, ...p, { both: true, segs: 12, rot: [-0.4, -0.55, -0.5] }); k.ball(0x7a3a2c, 0.0145, 0.0105, 0.008, p[0] + 0.005, p[1] + 0.0045, p[2] - 0.0095, { both: true, segs: 13, rot: [-0.4, -0.55, -0.5] }); }
    // eyelids and lashes
    k.mark('lids'); const lid = V0 => k.sheet(LID, (u, v) => flip(eyeAt((u - 0.5) * 3.2, lerp(lidEdge((u - 0.5) * 3.2), 1.5, v), 1.07)).toArray(), { nu: q(9, 7), nv: q(3, 2), thick: 0.004, both: V0 }); lid(true);
    k.sheet(LID, (u, v) => flip(eyeAt((u - 0.5) * 3.0, lerp(-0.72 + 0.22 * Math.abs(u * 2 - 1) ** 2, -1.4, v), 1.05)).toArray(), { nu: q(8, 6), nv: 1, thick: 0.003, both: true });
    k.sweep(INK, Array.from({ length: 9 }, (_, i) => { const a = lerp(-1.45, 1.62, i / 8); return flip(eyeAt(a, lidEdge(a) - 0.02, 1.1)).toArray(); }), [0.003, 0.0062, 0.0075, 0.0085, 0.004], { segs: q(16, 10), sides: 6, both: true });
    [0.1, 0.45, 0.78, 1.08, 1.36].forEach((a, i) => { const e = lidEdge(a), L = [0.3, 0.42, 0.52, 0.56, 0.5][i], p = [[a, e, 1.08], [a + L * 0.35, e + 0.02, 1.32], [a + L * 0.62, e + 0.26, 1.5 + L * 0.2]].map(v => flip(eyeAt(...v)).toArray()); k.sweep(INK, p, [0.0068, 0.0056, 0.001], { segs: 5, sides: 5, both: true }); });
    // slim brows
    k.mark('brows'); k.sweep(MANE, [[0.045, 0.142, -0.142], [0.08, 0.157, -0.13], [0.122, 0.146, -0.098]], [0.004, 0.0085, 0.003], { segs: 7, sides: 6, both: true });
    // leaf ears, cupped forward
    k.mark('ears'); const ear = (u, v, g = 0) => { const w = (v - 0.5) * 2, B = 0.052 * Math.sin(Math.PI * Math.min(1, u * 0.9 + 0.1) ** 0.72) ** 0.8 + 0.002, a = 0.34 - 0.25 * u; return [0.135 + 0.205 * u * Math.cos(a) - w * B * Math.sin(a) * 0.6, 0.075 + 0.205 * u * Math.sin(a) + w * B * (1 - g), 0.045 + 0.05 * u + (1 - w * w) * 0.032 * Math.sin(Math.PI * Math.min(1, u + 0.12)) - g * 0.012]; };
    k.sheet(COAT, (u, v) => ear(u, v), { nu: q(8, 6), nv: q(5, 4), thick: 0.006, both: true });
    k.sheet(0xf09a7c, (u, v) => { const p = ear(lerp(0.12, 0.88, u), lerp(0.2, 0.8, v)); p[2] -= 0.0085; return p; }, { nu: q(6, 4), nv: 3, thick: 0.002, both: true });
    k.sheet(PATCH, (u, v) => { const p = ear(lerp(0.45, 0.93, u), lerp(0.22, 0.78, v)); p[2] += 0.0075; return p; }, { nu: 4, nv: 3, thick: 0.002, both: true });
    // ossicones
    k.mark('horns'); k.sweep(COAT, [[0.058, 0.12, 0.025], [0.066, 0.2, 0.032], [0.076, 0.285, 0.046]], [0.034, 0.022, 0.021], { segs: 7, sides: 11, both: true, color: null });
    k.sweep(TIP, [[0.073, 0.258, 0.041], [0.076, 0.286, 0.046], [0.0795, 0.318, 0.052], [0.081, 0.332, 0.054]], [0.021, 0.036, 0.034, 0.008], { segs: 9, sides: 18, both: true });
    // sunglasses pushed up on the forehead
    const G = tidy(new KartBuilder({ color: 0xffffff, quality: h.quality, look: h.look }), low ? 0.52 : 0.61); G.mark('glasses');
    const rim = (r, n = 14) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU, c = Math.cos(a), s = Math.sin(a), wing = Math.max(0, c * 0.7 + s * 0.7) ** 4 * 0.24; return [0.064 + c * r * (1.1 + wing), s * r * (0.92 + wing), 0.018 * (c + 0.3) ** 2 * 0.6]; });
    G.tube(WHITE, rim(0.05), 0.0095, { segs: q(24, 16), sides: 7, closed: true, both: true });
    G.ball(0x2a1c4a, 0.055, 0.047, 0.014, 0.066, 0.001, 0.004, { both: true, segs: 14 });
    for (const s of [-1, 1]) { G.ball(0xff8fa3, 0.032, 0.01, 0.004, s * 0.066 - 0.004, -0.018, -0.0085, { segs: 10, rot: [0, 0, 0.1] }); G.ball(0xffffff, 0.016, 0.005, 0.004, s * 0.066 - 0.016, 0.02, -0.0075, { segs: 8, rot: [0, 0, 0.5] }); }
    G.sweep(WHITE, [[-0.02, 0.008, 0], [0, 0.014, -0.003], [0.02, 0.008, 0]], [0.007, 0.007], { segs: 4, sides: 6 });
    G.sweep(WHITE, [[0.122, 0.02, 0.012], [0.146, 0.0, 0.05], [0.158, -0.055, 0.125]], [0.008, 0.007, 0.005], { segs: 7, sides: 6, both: true });
    move(G, k, new THREE.Matrix4().compose(V(0, 0.184, -0.098), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.62, 0, 0)), V(1, 1, 1)));
    // round earrings
    k.mark('rings'); k.ball(GOLD, 0.012, 0.012, 0.012, 0.163, 0.052, 0.03, { both: true, segs: 8 });
    k.tube(GOLD, Array.from({ length: 12 }, (_, i) => { const a = i / 12 * TAU; return [0.178 + Math.sin(a) * 0.006, 0.006 + Math.cos(a) * 0.041, 0.03 + Math.sin(a) * 0.041]; }), 0.0065, { segs: q(20, 12), sides: 6, closed: true, both: true });
    // forelock between the ossicones, then the crown
    k.mark('forelock'); for (const [x, z, a, c, L] of [[-0.022, 0.0, -0.5, MANE2, 0.075], [0.022, -0.004, 0.45, MANE, 0.07], [0, -0.012, 0.05, MANE, 0.085], [-0.014, 0.045, -0.3, MANE, 0.08], [0.016, 0.05, 0.3, MANE2, 0.08], [0, 0.09, 0, MANE, 0.075]]) { const y = CY(z) + UP(z) - 0.02; k.sweep(c, [[x, y, z], [x + a * 0.02, y + L * 0.6, z + 0.006], [x + a * 0.06, y + L, z + 0.035]], [0.02, 0.021, 0.002], { segs: 5, sides: 7, flat: 0.7 }); }
    move(k, h, pose);

    // Brush mane down the back of the neck (skips the scarf).
    h.mark('mane'); const N = low ? 11 : 13;
    for (let i = 0; i < N; i++) for (const s of [-1, 1]) {
      const t = lerp(0.99, 0.275, (i + (s > 0 ? 0.5 : 0)) / N); if (t > 0.755 && t < 0.835) continue;
      const L = 0.066 + 0.016 * Math.sin(i * 2.4 + s), ph = Math.PI + s * 0.13, a = neckAt(t, ph, -0.012), b = neckAt(Math.min(1, t + 0.016), ph + s * 0.05, L * 0.55), c = neckAt(Math.min(1, t - 0.012), ph + s * 0.1, L);
      h.sweep((i + (s > 0)) % 3 ? MANE : MANE2, [a, b, c].map(p => p.toArray()), [0.031, 0.031, 0.002], { segs: 4, sides: 5, flat: 1.15, up: [1, 0, 0] });
    }

    // Silk scarf tied high: two rolls, a side knot, two tails on the wind.
    h.mark('scarf'); const silk = (i, j) => (i + j * 2) % 7 < 2 ? WHITE : CORAL;
    const roll = (t, r, k2, tilt, o) => h.sweep(CORAL, Array.from({ length: 13 }, (_, i) => { const a = i / 12 * TAU + o; return neckAt(t + tilt * Math.cos(a), a, r).toArray(); }), [k2, k2 * 1.15, k2 * 0.95, k2 * 1.1, k2], { segs: q(24, 20), sides: q(7, 6), color: silk });
    roll(0.783, 0.012, 0.031, 0.02, 2.4); roll(0.816, 0.008, 0.027, 0.004, 2.1);
    const kn = neckAt(0.797, Math.PI - 0.5, 0.05); h.ball(CORAL, 0.04, 0.036, 0.034, kn.x, kn.y, kn.z, { segs: 11, rot: [0.3, 0.4, 0] });
    for (const [dx, L, dy, p, w] of [[-0.3, 0.5, -0.1, 0, 0.17], [-0.06, 0.42, -0.3, 1.7, 0.15]]) h.sheet(CORAL, (u, v) => {
      const s = v - 0.5, W = w * (0.2 + 0.8 * Math.min(1, u * 2.2) ** 0.7), wave = Math.sin(u * 6.5 + p) * 0.034 * u;
      return [kn.x + dx * u + s * W * 0.75 + wave * 0.6, kn.y + dy * u + s * W * 0.72 + wave + 0.02 * Math.sin(v * 7 + u * 3) * u, kn.z + 0.01 + L * u - 0.04 * s * u + 0.05 * Math.abs(s) * u];
    }, { nu: q(11, 8), nv: q(6, 5), thick: 0.0055, color: (i, j) => j === 0 || j === q(5, 4) || i === q(10, 7) ? TEAL : (i % 4 === 1 && j % 3 === 2) || (i % 4 === 3 && j % 3 === 0) ? WHITE : CORAL });
    return { geometry, texture: atlas(low) };
  },
  body(t) {
    const low = t.quality === 'low'; tidy(t, low ? 0.55 : 0.64);
    t.mark('torso'); torso(t, { color: TEAL, w: 0.152, depth: 0.13, waist: 0.12, height: 0.335 });
    // cream collar standing around the neck, chest and back stripe, gold buttons
    t.mark('collar'); t.sweep(WHITE, Array.from({ length: 13 }, (_, i) => { const a = i / 12 * TAU; return [Math.sin(a) * 0.122, 0.298 + 0.014 * Math.cos(a), -0.004 - Math.cos(a) * 0.13]; }), [0.028, 0.028], { segs: 24, sides: 8 });
    t.mark('bands'); const band = (y0, y1, col, g) => t.sheet(col, (u, v) => { const a = u * TAU, y = lerp(y0, y1, v), k = lerp(0.95, 1.02, v); return [Math.sin(a) * (0.146 * k + g), y, 0.004 - Math.cos(a) * (0.125 * k + g)]; }, { nu: low ? 12 : 16, nv: 1, thick: 0.003 });
    band(0.165, 0.225, WHITE, 0.012); band(0.182, 0.208, CORAL, 0.016);
    for (const y of [0.27, 0.14, 0.09]) t.ball(GOLD, 0.011, 0.011, 0.007, 0, y, -0.14, { segs: 8 });
    // slim arms: short sleeve with cream cuff, bare forearm with patches, two-toed hooves on the wheel
    t.mark('arms'); const S = [0.135, 0.27, 0.005], E = [0.245, 0.135, -0.105], W = [0.172, 0.27, -0.335];
    t.sweep(TEAL, [S, [0.2, 0.215, -0.045], E, [0.236, 0.158, -0.155]], [0.062, 0.058, 0.053, 0.051], { segs: 9, sides: 11, both: true });
    t.sweep(WHITE, [[0.238, 0.152, -0.143], [0.231, 0.17, -0.178]], [0.056, 0.052], { segs: 4, sides: 11, both: true });
    t.limb(COAT, E, W, 0.04, 0.031, { both: true, sides: 11 });
    const a = V(...E), d = V(...W).sub(a), n1 = d.clone().cross(V(0, 1, 0)).normalize(), n2 = n1.clone().cross(d).normalize();
    for (const [s, ph, z, r] of [[0.52, 0.2, 0.1, 0.9], [0.62, 1.9, 0.09, 0.8], [0.5, 3.6, 0.1, 0.9], [0.78, 1.0, 0.075, 0.75], [0.8, 3.0, 0.08, 0.7], [0.72, 4.8, 0.09, 0.8]]) {
      const g = new THREE.BufferGeometry(), p = [], ix = [], K = 7; for (let j = 0; j < 3; j++) for (let i = 0; i < K; i++) { const q = i / K * TAU, m = j / 2 * (1 + 0.14 * Math.sin(i * 2.6 + s * 20)), f = ph + Math.cos(q) * r * m * 0.8, u = s + Math.sin(q) * z * m, R0 = lerp(0.04, 0.031, u) + (j === 2 ? 0.0005 : 0.0022); p.push(...a.clone().addScaledVector(d, u).addScaledVector(n1, Math.cos(f) * R0).addScaledVector(n2, Math.sin(f) * R0).toArray()); }
      for (let j = 0; j < 2; j++) for (let i = 0; i < K; i++) { const A = j * K + i, B = j * K + (i + 1) % K; ix.push(A, B, A + K, B, B + K, A + K); }
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals();
      const m = g.attributes.normal, o = V(p[0], p[1], p[2]).sub(a.clone().addScaledVector(d, s)); if (o.dot(V(m.getX(0), m.getY(0), m.getZ(0))) < 0) { for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]]; g.setIndex(ix); g.computeVertexNormals(); }
      t.both(PATCH, g);
    }
    t.mark('hooves'); t.sweep(HOOF, [W, [0.17, 0.283, -0.36], [0.166, 0.292, -0.385]], [0.034, 0.041, 0.034], { segs: 5, sides: 10, both: true });
    for (const v of [0.024, -0.02]) t.sweep(v > 0 ? HOOF : 0x5d3628, [[0.182, 0.288 + v, -0.365], [0.176, 0.29 + v, -0.408], [0.142, 0.29 + v, -0.418], [0.12, 0.288 + v, -0.388]], [0.026, 0.0275, 0.026, 0.017], { segs: 8, sides: 8, both: true });
    // tail flicking out over the seat, with a dark tuft
    t.mark('tail'); t.sweep(COAT, [[-0.06, 0.06, 0.13], [-0.14, 0.2, 0.27], [-0.25, 0.27, 0.33], [-0.31, 0.22, 0.41]], [0.022, 0.017, 0.013, 0.011], { segs: 12, sides: 7 });
    for (const [x, y, z] of [[-0.35, 0.13, 0.46], [-0.375, 0.16, 0.43], [-0.32, 0.13, 0.47]]) t.sweep(TIP, [[-0.305, 0.225, 0.405], [(x - 0.32) / 2 - 0.005, 0.185, 0.45], [x, y, z]], [0.012, 0.024, 0.002], { segs: 6, sides: 7 });
  },
};

// Local care for a builder: fewer segments where they do not show, and tubes that always face outward.
export function tidy(c, k) {
  const { sweep, tube, ball, tint } = c, n = (v, m) => Math.max(m, Math.round(v * k));
  c.sweep = (name, pts, rr, o = {}) => sweep.call(c, name, pts, rr, { ...o, segs: n(o.segs ?? 10, 4), sides: o.color ? o.sides ?? 8 : n(o.sides ?? 8, 5) });
  c.tube = (name, pts, rr, o = {}) => tube.call(c, name, pts, rr, { ...o, segs: n(o.segs ?? 16, 8), sides: n(o.sides ?? 6, 5) });
  c.ball = (name, a, b, d, x, y, z, o = {}) => ball.call(c, name, a, b, d, x, y, z, { ...o, segs: n(o.segs ?? 11, 7) });
  c.tint = (name, g, color, both) => {
    const p = g.attributes.position, ix = g.index.array, A = V(0, 0, 0), B = V(0, 0, 0), C = V(0, 0, 0); let vol = 0;
    for (let i = 0; i < ix.length; i += 3) vol += A.fromBufferAttribute(p, ix[i]).dot(B.fromBufferAttribute(p, ix[i + 1]).cross(C.fromBufferAttribute(p, ix[i + 2])));
    if (vol < 0) { for (let i = 0; i < ix.length; i += 3) [ix[i + 1], ix[i + 2]] = [ix[i + 2], ix[i + 1]]; g.computeVertexNormals(); }
    return tint.call(c, name, g, color, both);
  };
  return c;
}
// Move everything made in one builder into another.
function move(from, to, m) { for (const g of Object.values(from.bins).flat()) { g.applyMatrix4(m); (to.bins.trim ??= []).push(g); } }
