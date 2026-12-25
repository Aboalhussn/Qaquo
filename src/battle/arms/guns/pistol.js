// «برق», the starting sidearm: a low angular slide with a light line that jogs like a lightning bolt.
import * as THREE from 'three';
import { merge, plate, block, box, pipe, rod, P, INK, GRAPH, SLATE, STEEL, PALE, HP, matte, satin, metal, glow } from './kit.js';
const CYAN = 0x2fd6ff, RAKE = 0.25, SLIDE = 0.062, SLIDE_DARK = 0x3f4862; // RAKE = lean of the grip, SLIDE = travel of the slide in metres
// Hard-edged hull through cross sections, front to back: { z, w half width, lo, hi, c top cut, b bottom cut, lean: how far the top edge sits behind the bottom one }.
function hull(list) {
  const pos = [], ring = ({ z, w, lo, hi, c = 0.012, b = 0.004, lean = 0 }) => [[w - b, lo], [w, lo + b], [w, hi - c], [w - c, hi], [c - w, hi], [-w, hi - c], [-w, lo + b], [b - w, lo]].map(([x, y]) => [x, y, z + lean * (y - lo) / (hi - lo)]), R = list.map(ring), tri = (a, b, c) => pos.push(...a, ...b, ...c);
  for (let j = 0; j < R.length - 1; j++) for (let i = 0; i < 8; i++) { const k = (i + 1) % 8, A = R[j], B = R[j + 1]; tri(A[i], B[k], B[i]); tri(A[i], A[k], B[k]); }
  for (let i = 1; i < 7; i++) { const A = R[0], B = R[R.length - 1]; tri(A[0], A[i + 1], A[i]); tri(B[0], B[i], B[i + 1]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
}
const both = f => [f(1), f(-1)];
export default function pistol() {
  const slide = merge([
    // dark core: low angular nose, a step up to the taller rear
    P(hull([{ z: -0.334, w: 0.02, lo: 0.094, hi: 0.134, lean: 0.034, c: 0.01 }, { z: -0.296, w: 0.03, lo: 0.09, hi: 0.146, lean: 0.024, c: 0.016 }, { z: -0.205, w: 0.03, lo: 0.09, hi: 0.146, lean: 0.03, c: 0.016 }, { z: -0.19, w: 0.03, lo: 0.09, hi: 0.158, lean: 0.03, c: 0.016 }, { z: 0.052, w: 0.03, lo: 0.09, hi: 0.158, c: 0.016, lean: 0.018 }, { z: 0.078, w: 0.022, lo: 0.097, hi: 0.15, c: 0.012, lean: 0.01 }]), SLIDE_DARK, satin),
    // pale shell folded over the top of the rear, open at the port
    P(hull([{ z: -0.235, w: 0.0325, lo: 0.128, hi: 0.1615, lean: 0.062, c: 0.0165, b: 0.001 }, { z: -0.125, w: 0.0325, lo: 0.128, hi: 0.1615, lean: 0.012, c: 0.0165, b: 0.001 }, { z: 0.03, w: 0.0325, lo: 0.128, hi: 0.1615, lean: 0.014, c: 0.0165, b: 0.001 }]), PALE, satin),
    P(hull([{ z: -0.13, w: 0.02, lo: 0.15, hi: 0.1628, c: 0.001, lean: 0.004 }, { z: -0.045, w: 0.02, lo: 0.15, hi: 0.1628, c: 0.001, lean: -0.004 }]), INK, matte), P(hull([{ z: -0.122, w: 0.0135, lo: 0.15, hi: 0.1638, c: 0.004 }, { z: -0.055, w: 0.0135, lo: 0.15, hi: 0.1638, c: 0.004 }]), STEEL, metal),
    plate([[-0.056, 0.116], [0.108, 0.116], [0.128, 0.1], [0.292, 0.1], [0.288, 0.106], [0.1305, 0.106], [0.1105, 0.1225], [-0.056, 0.1225]], 0.0635, CYAN, glow, 0.001), // the light line with its lightning jog
    ...[0, 1, 2, 3].map(i => plate([[-0.052 + i * 0.017, 0.094], [-0.043 + i * 0.017, 0.094], [-0.038 + i * 0.017, 0.111], [-0.047 + i * 0.017, 0.111]], 0.0625, INK, matte, 0.001)), // grip cuts
    ...[0, 1, 2].map(i => plate([[0.215 + i * 0.021, 0.114], [0.226 + i * 0.021, 0.114], [0.217 + i * 0.021, 0.131], [0.206 + i * 0.021, 0.131]], 0.0625, INK, matte, 0.001)), // nose vents
    plate([[0.248, 0.144], [0.274, 0.144], [0.258, 0.16], [0.252, 0.16]], 0.009, INK, matte, 0.002),
    ...both(s => plate([[-0.056, 0.152], [-0.022, 0.158], [-0.036, 0.173], [-0.052, 0.173]], 0.012, INK, matte, 0.002).translate(s * 0.0125, 0, 0)),
  ]);
  const body = merge([
    P(pipe([[0, 0], [0.0145, 0], [0.0145, 0.325], [0.0105, 0.329], [0.0105, 0.31], [0, 0.31]], 8), STEEL, { y: 0.118, z: -0.012, ...metal }),
    // frame: the nose runs back under the slide like an arrow head
    P(hull([{ z: -0.318, w: 0.02, lo: 0.074, hi: 0.089, c: 0.002, lean: -0.012 }, { z: -0.27, w: 0.028, lo: 0.046, hi: 0.089, c: 0.002, b: 0.012, lean: -0.045 }, { z: -0.165, w: 0.028, lo: 0.042, hi: 0.089, c: 0.002, b: 0.012 }, { z: -0.115, w: 0.026, lo: 0.058, hi: 0.089, c: 0.002, b: 0.006 }, { z: 0.055, w: 0.026, lo: 0.05, hi: 0.089, c: 0.002, b: 0.006 }, { z: 0.1, w: 0.016, lo: 0.078, hi: 0.089, c: 0.002 }]), INK, satin),
    plate([[0.14, 0.066], [0.158, 0.052], [0.262, 0.056], [0.292, 0.08], [0.15, 0.08]], 0.0605, SLATE, satin, 0.002),
    // grip: waist under the frame, flared foot
    plate([[0.036, 0.06], [-0.062, 0.062], [-0.05, 0.026], [-0.054, -0.02], [-0.088, -0.115], [-0.015, -0.133], [0.014, -0.03], [0.02, 0.02]], 0.052, INK, matte, 0.009),
    plate([[0.004, 0.028], [-0.04, 0.028], [-0.044, -0.02], [-0.068, -0.091], [-0.025, -0.102], [0.0, -0.028]], 0.057, SLATE, matte, 0.003),
    ...[0, 1, 2].map(i => plate([[-0.012 - i * 0.008, -0.03 - i * 0.022], [-0.045 - i * 0.008, -0.022 - i * 0.022], [-0.047 - i * 0.008, -0.028 - i * 0.022], [-0.014 - i * 0.008, -0.036 - i * 0.022]], 0.0585, INK, matte, 0.001)),
    // guard and trigger
    plate([[0.13, 0.055], [0.15, 0.055], [0.128, -0.004], [0.112, -0.018], [0.0, -0.018], [0.002, -0.005], [0.104, -0.005], [0.114, 0.006]], 0.02, INK, satin, 0.003),
    plate([[0.05, 0.058], [0.068, 0.058], [0.059, 0.032], [0.068, 0.008], [0.056, 0.008], [0.046, 0.032]], 0.012, STEEL, metal, 0.002),
    ...both(s => P(rod(0.0065, [s * 0.024, 0.07, 0.026], [s * 0.0285, 0.07, 0.026], 6), STEEL, metal)),
    plate([[0.02, 0.066], [0.07, 0.066], [0.076, 0.074], [0.026, 0.074]], 0.056, STEEL, metal, 0.002), // slide catch
  ]);
  const mag = merge([
    P(box(0.03, 0.145, 0.044), STEEL, { y: 0.0725, ...metal }),
    P(box(0.032, 0.09, 0.008), CYAN, { y: 0.075, z: -0.004, ...glow }),
    block(0.06, 0.022, 0.096, SLATE, { y: -0.009, ...satin }, 0.006),
  ]).rotateX(-RAKE);
  const charge = P(box(0.026, 0.006, 0.004), CYAN, glow), at = [0, -0.1245, 0.0515], tail = [0, 0.138, 0.086], dn = [-Math.cos(RAKE), Math.sin(RAKE)];
  return {
    len: 0.42, muzzle: [0, 0.118, -0.345], fore: [-0.03, -0.03, -0.045], recoil: [0.045, 0.075], body,
    moves: [{ geo: slide, at: [0, 0, 0] }, { geo: mag, at }, { geo: charge, at: tail }],
    act(mv, { shot, re, left, ease }) {
      const open = re < 1 ? (re < 0.84 ? 1 : 1 - Math.min(1, (re - 0.84) / 0.05)) : left <= 0.001 ? 1 : 0; // stays open while empty and while reloading
      const snap = shot < 0.018 ? shot / 0.018 : shot < 0.04 ? 1 : 1 - ease(Math.min(1, (shot - 0.04) / 0.09)), z = SLIDE * Math.max(open, snap);
      mv[0].position.z = z;
      let d = 0; if (re < 0.36) d = 0.42 * (Math.max(0, re - 0.08) / 0.3) ** 2; else if (re < 0.5) d = 0.366 - 0.086 * ease((re - 0.36) / 0.14); else if (re < 0.72) d = 0.26 * (1 - ease((re - 0.5) / 0.22)) + 0.02; else if (re < 0.76) d = 0.02 * (1 - (re - 0.72) / 0.04);
      mv[1].visible = !(re > 0.36 && re < 0.5); mv[1].position.set(0, at[1] + dn[0] * d, at[2] + dn[1] * d);
      const q = re < 1 ? (re < 0.76 ? 0 : 1) : left; mv[2].visible = q > 0.001; mv[2].scale.x = Math.max(0.05, q); mv[2].position.z = tail[2] + z; // charge bar faces the shooter, shrinks with the clip
    },
  };
}
