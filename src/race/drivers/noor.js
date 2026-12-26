// نور (Noor): young mechanic. A big cloud of curls held by a patterned scarf, ink overalls with lime straps, rolled sleeves.
import * as THREE from 'three';
import { humanHead, paintFace, skinTone, twice, soft, eye, brow, hand, arm, torso } from '../karts/driver.js';
import { COLORS } from '../karts/kit.js';

const SKIN = 0xd99a6c, HAIR = [0x2c1613, 0x3d2019, 0x53301f], LASH = 0x1a0d0b, INK = 0x262f4a, INK2 = 0x35406a, LIME = 0x8fdd2f, SHIRT = 0xfdf8ee, GLOVE = 0xffb02e, GOLD = 0xffc53a;
const PINK = 0xff3f78, SUN = 0xffd23c, AQUA = 0x1fc8c4, DARK = COLORS.dark, SILVER = COLORS.silver, SOLE = 0xf4efe4, BOOT = 0x8a4a2a;
const SIZE = [0.196, 0.24, 0.212];

// Two small aids for a builder: sheets of one colour get coarser in low quality, and tubes always face outward (a closed mesh
// with a negative volume is inside out, so it gets turned). No effect on correct ones.
export function tidy(b) {
  const add = b.add, sweep = b.sweep; let on = false;
  if (b.quality === 'low') { const sheet = b.sheet; b.sheet = (n, at, o = {}) => sheet.call(b, n, at, o.color ? o : { ...o, nu: Math.ceil((o.nu ?? 6) * 0.6), nv: Math.ceil((o.nv ?? 4) * 0.6) }); }
  b.sweep = function (...a) { on = true; sweep.apply(b, a); on = false; return b; };
  b.add = function (name, g) {
    if (on && g.index) {
      const p = g.attributes.position.array, I = g.index.array; let v = 0;
      for (let i = 0; i < I.length; i += 3) { const a = I[i] * 3, c = I[i + 1] * 3, d = I[i + 2] * 3; v += p[a] * (p[c + 1] * p[d + 2] - p[c + 2] * p[d + 1]) - p[a + 1] * (p[c] * p[d + 2] - p[c + 2] * p[d]) + p[a + 2] * (p[c] * p[d + 1] - p[c + 1] * p[d]); }
      if (v < 0) { for (let i = 0; i < I.length; i += 3) [I[i], I[i + 1]] = [I[i + 1], I[i]]; const n = g.attributes.normal.array; for (let i = 0; i < n.length; i++) n[i] = -n[i]; }
    }
    return add.call(b, name, g);
  };
  return b;
}

// The scarf runs from the top of the forehead, behind the ears, to the nape. a: 0 = top, PI = nape. w = across the band.
const scarf = (a, w, lift) => {
  const at = q => { const c = Math.cos(q), s = Math.sin(q); return new THREE.Vector3(s, 0.86 * c, -0.5 * c + 0.4 * (1 - c)).normalize(); };
  const d = at(a), side = at(a + 0.01).sub(at(a - 0.01)).normalize().cross(d).normalize();
  d.addScaledVector(side, w).normalize();
  return new THREE.Vector3(d.x * (SIZE[0] + lift), d.y * (SIZE[1] + lift), d.z * (SIZE[2] + lift));
};

function curls(h) {
  const C = [0, 0.06, 0.105], R = [0.33, 0.292, 0.25], n = h.quality === 'low' ? 34 : 54, golden = Math.PI * (3 - Math.sqrt(5));
  h.ball(HAIR[0], 0.3, 0.27, 0.222, ...C, { segs: 12 });
  const X = new THREE.Vector3(), Y = new THREE.Vector3();
  const curl = (p, N, big, col, i, tube = 0.042, turn = 6.6, out = 0.05) => { // one fat coil lying on the cloud, its tip rising
    X.set(0, 1, 0).cross(N).normalize(); Y.crossVectors(N, X);
    const s = i % 2 ? 1 : -1, t0 = i * 2.1, pts = [];
    for (let k = 0; k <= 9; k++) {
      const q = k / 9, th = t0 + s * q * turn, rr = big * (1 - 0.82 * q), o = out * (1.5 * q - 0.5);
      pts.push([0, 1, 2].map(j => p[j] + (X.getComponent(j) * Math.cos(th) + Y.getComponent(j) * Math.sin(th)) * rr + N.getComponent(j) * o));
    }
    h.sweep(col, pts, [tube * 0.5, tube, tube, tube * 0.85, tube * 0.4], { segs: h.quality === 'low' ? 11 : 9, sides: 5, up: N.toArray() });
  };
  const N = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    const y = 1 - 2 * (i + 0.5) / n, r = Math.sqrt(1 - y * y), a = i * golden; N.set(Math.sin(a) * r, y, Math.cos(a) * r);
    const wob = 1 + 0.06 * Math.sin(i * 2.7), p = [C[0] + N.x * R[0] * wob, C[1] + N.y * R[1] * wob, C[2] + N.z * R[2] * wob];
    if (p[2] < (Math.abs(p[0]) > 0.23 && p[1] < 0.05 ? -0.11 : 0.03 - 0.33 * p[1]) || y < -0.8) continue; // face and neck stay free
    curl(p, N, 0.084 + 0.014 * Math.sin(i * 1.9), HAIR[i % 5 === 0 ? 2 : i % 2], i);
  }
  for (const s of [-1, 1]) for (const [a, w, c] of [[1.22, 0.36, 0]]) { const p = scarf(s * a, w, 0.075); curl(p.toArray(), N.copy(p).normalize(), 0.062, HAIR[c], s > 0 ? 3 : 2, 0.036); } // fill in behind the scarf
  // small loose curls in front of the scarf
  for (const [a, w, big, c] of [[-1.28, -0.34, 0.034, 1], [1.28, -0.34, 0.034, 2]]) { const p = scarf(a, w, 0.012); curl(p.toArray(), N.copy(p).normalize(), big, HAIR[c], c + 1, 0.017, 6.6, 0.02); }
  // springy ringlets under the cloud and beside the face
  const ring = (x, y, z, len, r, col, turns = 2.6, dx = 0, dz = 0) => {
    const pts = []; for (let k = 0; k <= 16; k++) { const q = k / 16, a = q * turns * Math.PI * 2 + x * 9; pts.push([x + dx * q + Math.cos(a) * r * (1 - 0.35 * q), y - len * q, z + dz * q + Math.sin(a) * r * (1 - 0.35 * q)]); }
    h.sweep(col, pts, [r * 0.7, r * 0.95, r * 0.9, r * 0.75, 0.004], { segs: 12, sides: 5 });
  };
  for (const [x, y, z, l, c] of [[-0.245, -0.07, 0.11, 0.2, 1], [0.245, -0.07, 0.11, 0.2, 0], [-0.15, -0.12, 0.23, 0.19, 2], [0.15, -0.12, 0.23, 0.2, 1], [0, -0.13, 0.27, 0.2, 0]]) ring(x, y, z, l, 0.038, HAIR[c], 1.9, x * 0.15, 0.02);
  ring(-0.212, 0.03, -0.075, 0.22, 0.024, HAIR[1], 2.2, -0.008, -0.012); ring(0.212, 0.04, -0.075, 0.19, 0.024, HAIR[2], 2, 0.008, -0.012);
}

export const noor = {
  neck: [0, 0.6, -0.025], seat: [0, 0.5, 0.2], scale: 1,
  head(h) {
    tidy(h);
    const geometry = humanHead({ size: SIZE, jaw: 0.24, chin: 0.012, nose: 0.034, cheek: 0.011 });
    const texture = paintFace(SKIN, g => {
      skinTone(g, SKIN, { blush: 0xe0503f, amount: 0.36 });
      soft(g, 0, 0.2, 0.22, 0.05, 0x6e3d26, 0.55);
      twice(g, s => {
        soft(g, 0.082, 0.04, 0.055, 0.026, 0x8a4326, 0.35);
        eye(g, s, { x: 0.08, y: 0.008, w: 0.045, h: 0.044, iris: 0x7d4a1c, skin: SKIN, tilt: 0.13, lid: 0.2, lash: LASH, lashes: 0, size: 0.84 });
        g.save(); g.translate(0.08, 0.008); g.rotate(0.13); g.strokeStyle = '#1a0d0b'; // soft wing and three short lashes
        for (const [x0, y0, x1, y1, lw] of [[0.044, 0.012, 0.063, 0.025, 0.0085], [0.034, 0.028, 0.05, 0.042, 0.0065], [0.019, 0.039, 0.029, 0.053, 0.0055]]) { g.lineWidth = lw; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + x1) / 2 + 0.004, (y0 + y1) / 2 - 0.002, x1, y1); g.stroke(); }
        g.restore();
        brow(g, { color: 0x24120e, x: 0.084, y: 0.084 + (s > 0 ? 0.004 : 0), w: 0.05, thick: 0.0175, tilt: 0.17 });
      });
      // open confident smile with full lips
      const y = -0.112, w = 0.05;
      soft(g, 0, y - 0.034, 0.045, 0.014, 0x8a4a32, 0.4);
      g.fillStyle = '#b8433f'; g.beginPath(); g.moveTo(-w - 0.006, y + 0.012); g.quadraticCurveTo(-0.022, y + 0.009, -0.01, y + 0.009); g.quadraticCurveTo(0, y + 0.004, 0.01, y + 0.009); g.quadraticCurveTo(0.024, y + 0.01, w + 0.006, y + 0.018); g.quadraticCurveTo(0.012, y - 0.062, -w - 0.006, y + 0.012); g.fill();
      g.fillStyle = '#5a1a1c'; g.beginPath(); g.moveTo(-w * 0.9, y + 0.007); g.quadraticCurveTo(0, y - 0.008, w * 0.9, y + 0.012); g.quadraticCurveTo(0.008, y - 0.044, -w * 0.9, y + 0.007); g.fill();
      g.fillStyle = '#fffaf2'; g.beginPath(); g.moveTo(-w * 0.8, y + 0.004); g.quadraticCurveTo(0, y - 0.009, w * 0.8, y + 0.009); g.quadraticCurveTo(0.006, y - 0.031, -w * 0.8, y + 0.004); g.fill();
      soft(g, 0.004, y - 0.029, 0.018, 0.0045, 0xffb0a0, 0.7);
      twice(g, s => soft(g, w + 0.013, y + 0.014 + (s > 0 ? 0.005 : 0), 0.01, 0.01, 0x8a4a32, 0.55));
      // grease on one cheek, two quick strokes of a finger
      g.save(); g.translate(0.128, -0.05); g.rotate(0.35); g.fillStyle = '#2a2430c4';
      for (const [dx, dy, a, b] of [[0, 0, 0.03, 0.0062], [0.004, -0.014, 0.021, 0.005], [-0.016, 0.006, 0.01, 0.006]]) { g.beginPath(); g.ellipse(dx, dy, a, b, 0.08, 0, 7); g.fill(); }
      g.restore();
    });
    h.mark('ears'); h.ball(SKIN, 0.017, 0.04, 0.028, 0.194, -0.015, 0.012, { both: true, segs: 9, rot: [0.15, 0.35, 0] });
    const hoop = Array.from({ length: 10 }, (_, i) => { const a = i / 10 * Math.PI * 2; return [0.212 + Math.cos(a) * 0.008, -0.092 + Math.sin(a) * 0.034, -0.004 + Math.cos(a) * 0.034]; });
    h.tube(GOLD, hoop, 0.0065, { segs: 12, sides: 4, closed: true, both: true });
    h.mark('hair'); h.capShell(HAIR[0], { grow: 0.006, faceY: 0.165, sideY: 0.02, backY: -0.1 });
    curls(h);
    // scarf: pink with yellow edges and a row of aqua and white diamonds
    h.mark('scarf'); h.sheet(PINK, (u, v) => scarf((u * 2 - 1) * 1.75, (v - 0.5) * 0.36, 0.021 + 0.012 * Math.sin(v * Math.PI)).toArray(), { nu: 22, nv: 5, thick: 0.006, color: (i, j) => j === 0 || j === 4 ? SUN : j === 2 ? (i % 2 ? AQUA : PINK) : (i + (j === 1)) % 4 === 0 ? SHIRT : PINK });
    // knot and two perky ends on top, a little to one side
    h.mark('knot'); const k = scarf(-0.3, 0.02, 0.05), at = (x, y, z) => [k.x + x, k.y + y, k.z + z];
    h.ball(PINK, 0.036, 0.03, 0.036, k.x, k.y, k.z, { segs: 10 });
    h.sweep(SUN, [at(-0.03, 0.022, -0.02), at(0.0, 0.034, -0.03), at(0.03, 0.02, -0.02)], [0.008, 0.01, 0.008], { segs: 5, sides: 5 });
    for (const s of [-1, 1]) h.sheet(PINK, (u, v) => { const w = (v - 0.5) * (0.035 + 0.12 * Math.sin(Math.min(1, u * 1.25) * 2.3)); return at(s * (0.02 + 0.115 * u) - w * 0.5 * s, 0.01 + 0.085 * u + w * 0.75, -0.012 - 0.02 * Math.sin(u * 3) + 0.25 * w * w * 4); }, { nu: 4, nv: 4, thick: 0.009, color: (i, j) => i === 3 || j === 0 || j === 3 ? SUN : (i + j) % 2 ? AQUA : PINK });
    // the ends of the scarf fly out from under the curls
    h.mark('ends'); for (const [s, L, ph] of [[-1, 0.36, 0], [1, 0.3, 1.3]]) h.sheet(PINK, (u, v) => { const w = (v - 0.5) * (0.05 + 0.08 * u); return [s * (0.05 + 0.2 * u) + w * 0.9, -0.2 - 0.05 * u + 0.03 * Math.sin(u * 5 + ph) * u + w * 0.35 * s, 0.2 + L * u]; }, { nu: 7, nv: 4, thick: 0.007, color: (i, j) => i === 6 || j === 0 || j === 3 ? SUN : (i + j) % 2 ? AQUA : PINK });
    return { geometry, texture };
  },
  body(t) {
    tidy(t);
    const wrap = (col, y0, y1, a0, a1, grow, o = {}) => t.sheet(col, (u, v) => { // follows the torso
      const a = a0 + (a1 - a0) * u, y = y0 + (y1 - y0) * v, k = y < 0.12 ? 0.128 : y < 0.25 ? 0.128 + (y - 0.12) * 0.25 : 0.16 - (y - 0.25) * 0.5;
      return [Math.sin(a) * (k + grow), y, 0.008 - Math.cos(a) * (k * 0.7 + grow)];
    }, { nu: 8, nv: 2, thick: 0.006, ...o });
    t.mark('shirt'); torso(t, { color: SHIRT, w: 0.158, waist: 0.122, depth: 0.11 });
    // overalls: hips, bib, straps crossing at the back, belt
    t.mark('overalls'); wrap(INK, -0.04, 0.12, -Math.PI, Math.PI, 0.012, { nu: 14, nv: 1 });
    wrap(INK, 0.1, 0.27, -0.85, 0.85, 0.014); wrap(INK, 0.1, 0.19, 2.3, 3.98, 0.014);
    wrap(LIME, 0.265, 0.282, -0.8, 0.8, 0.018, { nv: 1 }); wrap(LIME, 0.14, 0.215, -0.42, 0.42, 0.021, { nu: 4, nv: 1 }); wrap(INK2, 0.2, 0.218, -0.44, 0.44, 0.024, { nu: 4, nv: 1 });
    t.mark('belt'); wrap(BOOT, 0.025, 0.062, -Math.PI, Math.PI, 0.022, { nu: 14, nv: 1 }); t.box(GOLD, 0.05, 0.042, 0.014, 0, 0.044, -0.112, { r: 0.008 });
    t.mark('straps'); for (const s of [-1, 1]) t.sweep(LIME, [[s * 0.088, 0.262, -0.108], [s * 0.097, 0.325, -0.066], [s * 0.088, 0.35, 0.01], [s * 0.04, 0.3, 0.098], [s * -0.03, 0.2, 0.116]], [0.021, 0.021, 0.021], { segs: 7, sides: 5, flat: 0.42, up: [0, 0.6, -0.8] });
    t.ball(GOLD, 0.015, 0.015, 0.008, 0.088, 0.262, -0.122, { both: true, segs: 8 });
    // shirt: open collar, rolled sleeves
    t.mark('neck'); t.sweep(SKIN, [[0, 0.3, 0.0], [0, 0.42, -0.015]], [0.062, 0.054], { segs: 2, sides: 10 });
    t.mark('collar'); t.sheet(SHIRT, (u, v) => { const a = 0.32 + u * (Math.PI * 2 - 0.64), r = 0.07 + 0.026 * v; return [Math.sin(a) * r, 0.385 - 0.045 * v - 0.02 * Math.cos(a) * v, -0.006 - Math.cos(a) * r * 0.92]; }, { nu: 10, nv: 2, thick: 0.008 });
    t.mark('arms'); const A = { shoulder: [0.142, 0.27, 0.005], elbow: [0.262, 0.125, -0.085], wrist: [0.2, 0.245, -0.3] };
    arm(t, { ...A, color: SKIN, radii: [0.05, 0.05, 0.043, 0.042, 0.034], segs: 10 });
    t.mark('sleeves'); t.sweep(SHIRT, [[0.12, 0.29, 0.008], [0.178, 0.245, -0.012], [0.232, 0.17, -0.052]], [0.062, 0.071, 0.064], { segs: 5, sides: 10, both: true });
    t.sweep(SHIRT, [[0.217, 0.188, -0.042], [0.246, 0.15, -0.064]], [0.071, 0.068], { segs: 2, sides: 10, both: true });
    t.mark('gloves'); t.sweep(GLOVE, [[0.21, 0.225, -0.262], [0.198, 0.256, -0.315]], [0.047, 0.04], { segs: 2, sides: 9, both: true });
    hand(t, GLOVE, [0.19, 0.275, -0.35], { size: 1.0 });
    // legs reach down to the pedals: rolled cuffs, stitched pocket, boots
    t.mark('legs'); t.sweep(INK, [[0.07, -0.0, 0.0], [0.105, 0.03, -0.16], [0.125, 0.035, -0.29], [0.125, -0.06, -0.37], [0.125, -0.13, -0.42]], [0.082, 0.076, 0.07, 0.058, 0.054], { segs: 6, sides: 7, both: true });
    t.ball(LIME, 0.05, 0.026, 0.055, 0.124, 0.085, -0.275, { both: true, segs: 9, rot: [0.45, 0, 0] });
    t.mark('boots'); t.sweep(BOOT, [[0.125, -0.1, -0.4], [0.125, -0.155, -0.43], [0.127, -0.16, -0.52]], [0.055, 0.052, 0.04], { segs: 3, sides: 5, both: true });
    // wrench in the hip loop
    t.mark('wrench'); const wx = 0.168, wz = 0.07;
    t.limb(SILVER, [wx, 0.0, wz], [wx + 0.03, 0.17, wz + 0.02], 0.014, 0.014, { sides: 6 });
    t.tube(SILVER, [[wx + 0.03, 0.235, wz - 0.012], [wx + 0.026, 0.195, wz - 0.012], [wx + 0.03, 0.175, wz + 0.02], [wx + 0.036, 0.195, wz + 0.052], [wx + 0.042, 0.235, wz + 0.052]], 0.0145, { segs: 7, sides: 5 });
    t.ball(DARK, 0.022, 0.03, 0.05, wx - 0.006, 0.045, wz, { segs: 8 });
  },
};
