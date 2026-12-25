// Drivers: sculpted heads, painted faces, bodies and hands. Each driver file adds its own
// headgear, hair, clothes and shape. Head space: centre at 0, face toward -Z.
import * as THREE from 'three';
import { KartBuilder } from './kit.js';

const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const css = hex => '#' + (hex >>> 0).toString(16).padStart(6, '0').slice(-6);
export const shade = (hex, k) => { const c = new THREE.Color(hex); k < 1 ? c.multiplyScalar(k) : c.lerp(new THREE.Color(0xffffff), k - 1); return c.getHex(); };

// A head as one smooth mesh, denser at the face.
//   size: half sizes [x, y, z].  shape(p): last change to a point { x, y, z } (metres).
//   bumps: [{ at: [x, y, z] direction, r: angular size, push: metres, both }]  + out, - in
export function sculpt({ size = [0.215, 0.25, 0.225], bumps = [], shape = null, U = 34, V = 24, front = 0.5 } = {}) {
  const p = [], uv = [], ix = [], d = new THREE.Vector3(), all = [];
  for (const b of bumps) { all.push({ ...b, v: new THREE.Vector3(...b.at).normalize() }); if (b.both) all.push({ ...b, v: new THREE.Vector3(-b.at[0], b.at[1], b.at[2]).normalize() }); }
  for (let j = 0; j <= V; j++) for (let i = 0; i <= U; i++) {
    const t = (i / U * 2 - 1) * Math.PI, a = t - front * Math.sin(t), e = (0.5 - j / V) * Math.PI;
    d.set(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e));
    const q = { x: d.x * size[0], y: d.y * size[1], z: d.z * size[2] };
    for (const b of all) { const g = Math.acos(Math.min(1, Math.max(-1, d.dot(b.v)))) / b.r; if (g < 3) { const k = b.push * Math.exp(-g * g); const dir = b.dir; q.x += (dir ? dir[0] : d.x) * k; q.y += (dir ? dir[1] : d.y) * k; q.z += (dir ? dir[2] : d.z) * k; } }
    shape?.(q, d); p.push(q.x, q.y, q.z);
    uv.push(0.5 + q.x, d.z < 0.25 ? 0.5 + q.y : 0.5 + q.y); // painted from the front: 1 unit = 1 metre
  }
  const W = U + 1;
  for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) { const a = j * W + i, b = a + 1, c = a + W, e = c + 1; ix.push(a, b, c, b, e, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
  const n = g.attributes.normal; // close the seam at the back
  for (let j = 0; j <= V; j++) { const a = j * W, b = a + U; const x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1; n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l); }
  return g;
}
// A handsome human head. jaw 0..1 = narrow..square, chin = metres forward.
export const humanHead = ({ size = [0.2, 0.245, 0.215], jaw = 0.4, chin = 0.014, nose = 0.05, cheek = 0.008, bumps = [] } = {}) => sculpt({
  size, shape: (q, d) => { const low = Math.max(0, -d.y); q.x *= 1 - (0.42 - 0.3 * jaw) * low ** 1.7; if (d.z < 0) q.z *= 1 - 0.1 * low ** 2; if (d.z > 0) q.y += 0.02 * d.z * low; },
  bumps: [
    { at: [0.4, 0.06, -0.9], r: 0.27, push: -0.013, both: true }, { at: [0.36, 0.3, -0.88], r: 0.26, push: 0.006, both: true },
    { at: [0.62, -0.28, -0.74], r: 0.34, push: cheek, both: true }, { at: [0, -0.86, -0.52], r: 0.26, push: chin, dir: [0, -0.2, -1] },
    { at: [0, 0.02, -1], r: 0.13, push: nose * 0.4, dir: [0, 0, -1] }, { at: [0, -0.2, -1], r: 0.125, push: nose * 0.75, dir: [0, -0.05, -1] }, { at: [0.09, -0.25, -0.98], r: 0.075, push: nose * 0.28, both: true, dir: [0.3, 0, -1] },
    { at: [0, -0.52, -0.86], r: 0.15, push: 0.008, dir: [0, 0, -1] }, { at: [0.98, 0.0, 0.05], r: 0.1, push: 0, both: true }, ...bumps,
  ],
});

// ---- face painting. The canvas covers 1 m x 1 m seen from the front: x right on screen = the driver's left (-x is mirrored for you).
export function paintFace(skin, draw, { res = 1024, crop = 0.5 } = {}) {
  const cv = document.createElement('canvas'); cv.width = cv.height = res; const g = cv.getContext('2d');
  g.fillStyle = css(skin); g.fillRect(0, 0, res, res);
  g.setTransform(res / crop, 0, 0, -res / crop, res / 2, res / 2); g.lineCap = g.lineJoin = 'round'; draw(g);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  t.repeat.setScalar(1 / crop); t.offset.setScalar(0.5 - 0.5 / crop); return t;
}
export const twice = (g, f) => { g.save(); f(1); g.restore(); g.save(); g.scale(-1, 1); f(-1); g.restore(); };
export function soft(g, x, y, rx, ry, hex, alpha) { // airbrush
  g.save(); g.translate(x, y); g.scale(1, ry / rx); const r = g.createRadialGradient(0, 0, 0, 0, 0, rx), c = css(hex); r.addColorStop(0, c + Math.round(alpha * 255).toString(16).padStart(2, '0')); r.addColorStop(1, c + '00');
  g.fillStyle = r; g.beginPath(); g.arc(0, 0, rx, 0, 7); g.fill(); g.restore();
}
// Expressive eye. side comes from twice(); highlights stay on the same side for both eyes.
export function eye(g, side, { x = 0.082, y = 0.012, w = 0.041, h = 0.036, iris = 0x7a4a22, tilt = 0.1, lid = 0.32, lash = 0x1a0f0b, skin = 0xd9976a, look = 0, lashes = 0, size = 0.8 } = {}) {
  g.save(); g.translate(x, y); g.rotate(tilt);
  soft(g, 0, 0.004, w * 1.7, h * 1.7, shade(skin, 0.62), 0.55);
  const shape = () => { g.beginPath(); g.moveTo(-w, -h * 0.12); g.bezierCurveTo(-w * 0.72, h * 1.12, w * 0.5, h * 1.25, w, h * 0.22); g.bezierCurveTo(w * 0.72, -h * 0.95, -w * 0.5, -h * 1.12, -w, -h * 0.12); };
  shape(); g.fillStyle = '#fffdf8'; g.fill(); g.save(); shape(); g.clip();
  const R = h * size, ix = look * side * w * 0.3 - w * 0.06, iy = h * 0.02, r = g.createRadialGradient(ix, iy - R * 0.35, R * 0.1, ix, iy, R);
  r.addColorStop(0, css(shade(iris, 1.45))); r.addColorStop(0.55, css(iris)); r.addColorStop(1, css(shade(iris, 0.4))); g.fillStyle = r; g.beginPath(); g.arc(ix, iy, R, 0, 7); g.fill();
  g.fillStyle = '#0b0708'; g.beginPath(); g.arc(ix, iy, R * 0.52, 0, 7); g.fill();
  g.fillStyle = '#fff'; g.beginPath(); g.arc(ix + side * R * 0.36, iy + R * 0.4, R * 0.25, 0, 7); g.arc(ix - side * R * 0.35, iy - R * 0.4, R * 0.11, 0, 7); g.fill();
  g.fillStyle = css(shade(skin, 0.45)) + '66'; g.fillRect(-w, h * (1 - lid), w * 2, h); g.restore();
  g.strokeStyle = css(lash); g.lineWidth = h * 0.24; g.beginPath(); g.moveTo(-w * 1.02, -h * 0.1); g.bezierCurveTo(-w * 0.72, h * 1.14, w * 0.5, h * 1.27, w * 1.1, h * 0.3); g.stroke();
  for (let i = 0; i < lashes; i++) { const t = i / Math.max(1, lashes - 1); g.lineWidth = h * 0.13; g.beginPath(); g.moveTo(w * (0.45 + 0.55 * t), h * (0.98 - 0.62 * t)); g.lineTo(w * (0.68 + 0.78 * t), h * (1.5 - 0.72 * t)); g.stroke(); }
  g.strokeStyle = css(shade(skin, 0.55)); g.lineWidth = h * 0.07; g.beginPath(); g.moveTo(-w * 0.75, -h * 0.62); g.bezierCurveTo(-w * 0.3, -h * 1.1, w * 0.45, -h * 1.0, w * 0.85, -h * 0.35); g.stroke();
  g.restore();
}
export function brow(g, { x = 0.084, y = 0.074, w = 0.05, thick = 0.017, tilt = 0.18, color = 0x1d120d } = {}) {
  g.save(); g.translate(x, y); g.rotate(tilt); g.fillStyle = css(color); g.beginPath(); g.moveTo(-w, -thick * 0.55); g.quadraticCurveTo(-w * 0.95, thick * 0.6, -w * 0.6, thick * 0.65); g.quadraticCurveTo(w * 0.35, thick * 1.25, w * 1.1, -thick * 0.1); g.quadraticCurveTo(w * 0.3, thick * 0.2, -w, -thick * 0.55); g.fill(); g.restore();
}
export function mouth(g, { y = -0.118, w = 0.052, smile = 0.016, color = 0x7a2f2a, lip = 0xb9604f, teeth = false, side = 0.006 } = {}) {
  if (teeth) { g.fillStyle = css(shade(color, 0.6)); g.beginPath(); g.moveTo(-w, y + smile); g.quadraticCurveTo(0, y - smile * 0.4, w, y + smile + side); g.quadraticCurveTo(0, y - smile * 3.2, -w, y + smile); g.fill(); g.fillStyle = '#fffaf2'; g.beginPath(); g.moveTo(-w * 0.86, y + smile * 0.72); g.quadraticCurveTo(0, y - smile * 0.5, w * 0.86, y + smile * 0.72 + side); g.quadraticCurveTo(0, y - smile * 1.7, -w * 0.86, y + smile * 0.72); g.fill(); }
  else { soft(g, 0, y - 0.013, w * 0.7, 0.012, lip, 0.7); g.strokeStyle = css(color); g.lineWidth = 0.0065; g.beginPath(); g.moveTo(-w, y + smile * 0.7); g.quadraticCurveTo(0, y - smile * 0.9, w, y + smile + side); g.stroke(); }
}
// Soft light and shadow every face shares.
export function skinTone(g, skin, { blush = 0xd8553f, amount = 0.28 } = {}) {
  soft(g, 0, 0.17, 0.2, 0.09, shade(skin, 1.25), 0.45); soft(g, 0, -0.21, 0.17, 0.07, shade(skin, 0.7), 0.5); soft(g, 0, -0.078, 0.034, 0.012, shade(skin, 0.5), 0.55);
  twice(g, () => soft(g, 0.125, -0.052, 0.055, 0.036, blush, amount));
}

// ---- body parts
export function hand(t, color, at, { size = 1, both = true, grip = [0, 0.3, -1] } = {}) { // closed around the wheel
  const [x, y, z] = at, s = size; t.ball(color, 0.043 * s, 0.05 * s, 0.045 * s, x, y, z, { both, segs: 10 });
  for (let i = 0; i < 4; i++) { const v = y + (0.036 - i * 0.024) * s; t.sweep(color, [[x + 0.03 * s, v, z - 0.02 * s], [x + 0.012 * s, v, z - 0.066 * s], [x - 0.03 * s, v - 0.002, z - 0.056 * s], [x - 0.04 * s, v, z - 0.02 * s]], [0.0145 * s, 0.015 * s, 0.0145 * s, 0.012 * s], { segs: 5, sides: 5, both }); }
  t.sweep(color, [[x - 0.01 * s, y + 0.035 * s, z + 0.012 * s], [x - 0.04 * s, y + 0.05 * s, z - 0.012 * s], [x - 0.056 * s, y + 0.035 * s, z - 0.045 * s]], [0.018 * s, 0.017 * s, 0.011 * s], { segs: 4, sides: 5, both });
}
export function arm(t, { shoulder, elbow, wrist, radii = [0.07, 0.062, 0.05, 0.055, 0.042], color, both = true, segs = 9, paint = null }) { // paint(ring) -> colour, for stripes and cuffs
  const m = (a, b) => a.map((v, i) => (v + b[i]) / 2); t.sweep(color, [shoulder, m(shoulder, elbow), elbow, m(elbow, wrist), wrist], radii, { segs, sides: 10, both });
}
// Hair lock that hugs the skull from front to back. x: -1..1 across the head; from/to: 0 = forehead level, 1.57 = top, 3.14 = back.
export function combLock(h, color, { x = 0, from = 0.7, to = 2.4, lift = 0.05, r = 0.05, wide = 1.5, tip = 0.03, size = [0.2, 0.245, 0.215], dx = 0 } = {}) {
  const pts = []; for (let i = 0; i <= 5; i++) { const k = i / 5, f = from + (to - from) * k, X = x + dx * k, w = Math.sqrt(Math.max(0.05, 1 - X * X)), q = 1 + (lift * Math.sin(Math.min(1, k * 1.15 + 0.12) * Math.PI) ** 0.8 + tip * k * k) / 0.23; pts.push([X * size[0] * (1 + lift), Math.sin(f) * size[1] * w * q, -Math.cos(f) * size[2] * w * q]); }
  h.sweep(color, pts, [r * 0.55, r, r * 0.95, r * 0.7, 0.003], { segs: 9, sides: 8, flat: wide, up: [1, 0, 0] });
}
// Upper body: chest at the top, waist at the bottom, open to be dressed. w = half shoulder width.
export function torso(t, { color, w = 0.17, depth = 0.115, waist = 0.125, height = 0.34, y = 0, z = 0 }) {
  t.sweep(color, [[0, y - 0.03, z + 0.02], [0, y + height * 0.35, z + 0.01], [0, y + height * 0.72, z], [0, y + height, z]], [waist, waist * 1.08, w, w * 0.62], { segs: 8, sides: 16, flat: depth / w, up: [0, 0, 1] });
}

// The same mesh without the triangles that lie wholly inside `where` (a tall neck that would stand in front of the driver's own eyes).
const GHOST = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }); // unseen, but it still throws its shadow
function without(g, where) {
  const p = g.attributes.position, ix = g.index, n = ix ? ix.count : p.count, keep = [], out = i => where(p.getX(i), p.getY(i), p.getZ(i));
  for (let i = 0; i < n; i += 3) { const [a, b, c] = [0, 1, 2].map(j => ix ? ix.getX(i + j) : i + j); if (!(out(a) && out(b) && out(c))) keep.push(a, b, c); }
  const r = new THREE.BufferGeometry(); for (const k in g.attributes) r.setAttribute(k, g.attributes[k]); r.setIndex(keep); return r;
}
// spec: { head(h) -> { geometry, texture } painted head, body(t), neck: [x, y, z], seat: [x, y, z], scale, tall(x, y, z) -> part of the body that goes with the head, when it is more than the collar }
export function buildDriver(spec, quality) {
  const group = new THREE.Group(), lean = new THREE.Group(), neck = new THREE.Group();
  const t = new KartBuilder({ color: 0xffffff, quality }), h = new KartBuilder({ color: 0xffffff, quality });
  spec.body(t); const face = spec.head(h);
  const skin = new THREE.Mesh(face.geometry, new THREE.MeshStandardMaterial({ map: face.texture, roughness: 0.62 })); skin.castShadow = skin.receiveShadow = true;
  neck.position.set(...(spec.neck ?? [0, 0.62, -0.02])); neck.add(skin); if (Object.keys(h.bins).length) neck.add(h.mesh());
  const paint = skin.material, body = t.mesh(), whole = body.geometry; let cut = null; lean.add(body, neck);
  const { y: ny, z: nz } = neck.position, tall = spec.tall ?? ((x, y, z) => y > ny - 0.17 && z > nz - 0.16 && Math.abs(x) < 0.22); // collar and scarf, right under the chin
  group.add(lean); group.position.set(...(spec.seat ?? [0, 0.46, 0.22])); group.scale.setScalar(spec.scale ?? 1);
  return { group, lean, head: neck,
    inside(on) { neck.traverse(o => { if (o.isMesh) { o.userData.look ??= o.material; o.material = on ? GHOST : o.userData.look; } }); body.geometry = on ? cut ??= without(whole, tall) : whole; }, // on while we look out of this driver's own eyes
    dispose() { whole.dispose(); cut?.dispose(); paint.map.dispose(); paint.dispose(); } };
}
