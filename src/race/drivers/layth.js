// ليث (Layth): young falcon racer. Swept dark hair, goggles pushed up, racing jacket, red shemagh.
import { humanHead, paintFace, skinTone, twice, soft, eye, brow, mouth, hand, arm, torso, combLock } from '../karts/driver.js';
import { COLORS } from '../karts/kit.js';

const SKIN = 0xe0a075, HAIR = 0x2a1a14, HAIR2 = 0x412a1e, NAVY = 0x25345f, RED = 0xe3121f, WHITE = 0xfdf8ee, GOLD = 0xffb81f, GLOVE = 0x3a2a26, CHECK = 0xd8202c, DARK = COLORS.dark;

export const layth = {
  neck: [0, 0.615, -0.025], seat: [0, 0.45, 0.22], scale: 1,
  head(h) {
    const geometry = humanHead({ jaw: 0.45 });
    const texture = paintFace(SKIN, g => {
      skinTone(g, SKIN);
      soft(g, 0, 0.21, 0.24, 0.05, 0x7a4a30, 0.6);
      twice(g, s => { eye(g, s, { iris: 0x8a4f1d, skin: SKIN, tilt: 0.12 }); brow(g, { color: HAIR, tilt: 0.2, thick: 0.018 }); });
      mouth(g, { smile: 0.016, side: 0.01 });
    });
    // ears
    h.mark('ears'); h.ball(SKIN, 0.018, 0.042, 0.03, 0.198, -0.01, 0.015, { both: true, segs: 10, rot: [0.15, 0.35, 0] });
    // hair: close cap, then big locks swept up and back
    h.mark('hair'); h.capShell(HAIR, { grow: 0.012, faceY: 0.15, sideY: 0.02, backY: -0.13 });
    const R = [0.205, 0.25, 0.225];
    const lock = (az, el, len, lift, r, col = HAIR, drop = 0) => {
      const ce = Math.cos(el), d = [Math.sin(az) * ce, Math.sin(el), -Math.cos(az) * ce], a = d.map((v, i) => v * R[i] * 0.94);
      const n = [d[0] * 0.55, Math.max(0.15, d[1]), d[2] * 0.3];
      const at = k => [a[0] + n[0] * lift * Math.sin(k * 2.2) + d[0] * 0.02 * k, a[1] + n[1] * lift * Math.sin(k * 2.4) - drop * k * k, a[2] + len * k];
      h.sweep(col, [at(0), at(0.3), at(0.65), at(1)], [r * 0.75, r, r * 0.8, 0.002], { segs: 7, sides: 7, flat: 0.62 });
    };
    // top: thick locks combed back from the forehead, raised at the front
    for (const [x, r, lift, c, to] of [[-0.72, 0.034, 0.02, HAIR2, 2.3], [0.72, 0.034, 0.02, HAIR2, 2.3], [-0.46, 0.04, 0.045, HAIR, 2.5], [0.46, 0.04, 0.045, HAIR, 2.5], [-0.17, 0.042, 0.068, HAIR2, 2.35], [0.2, 0.044, 0.072, HAIR, 2.6]]) combLock(h, c, { x, from: 0.72, to, lift, r, tip: 0.035, dx: x * -0.15 });
    combLock(h, HAIR, { x: 0.02, from: 1.0, to: 2.7, lift: 0.075, r: 0.04, tip: 0.05 });
    for (const s of [-1, 1]) { lock(s * 1.45, 0.62, 0.26, 0.05, 0.058, HAIR, 0.1); lock(s * 1.75, 0.35, 0.2, 0.03, 0.05, HAIR2, 0.12); lock(s * 1.3, 0.3, 0.2, 0.02, 0.04, HAIR, 0.05); }
    // back of the head, layered down to the nape
    for (const [az, el, len, c] of [[2.3, 0.75, 0.12, HAIR], [-2.3, 0.75, 0.12, HAIR], [Math.PI, 0.8, 0.12, HAIR2], [2.75, 0.35, 0.09, HAIR2], [-2.75, 0.35, 0.09, HAIR2], [2.2, 0.2, 0.1, HAIR], [-2.2, 0.2, 0.1, HAIR], [Math.PI, 0.1, 0.07, HAIR], [2.7, -0.12, 0.05, HAIR], [-2.7, -0.12, 0.05, HAIR]]) lock(az, el, len, 0.03, 0.062, c, 0.17);
    // goggles on the forehead
    h.mark('goggles'); const ring = Array.from({ length: 16 }, (_, i) => { const a = i / 16 * Math.PI * 2; return [Math.sin(a) * 0.222, 0.118 - Math.cos(a) * -0.022, -Math.cos(a) * 0.232]; });
    h.tube(0x7a4425, ring, 0.0165, { segs: 24, sides: 6, closed: true });
    for (const s of [-1, 1]) {
      const c = [s * 0.075, 0.15, -0.212], loop = Array.from({ length: 10 }, (_, i) => { const a = i / 10 * Math.PI * 2; return [c[0] + Math.cos(a) * 0.056, c[1] + Math.sin(a) * 0.045, c[2] + Math.sin(a) * 0.022 + Math.abs(c[0] + Math.cos(a) * 0.056) * 0.28 - 0.028]; });
      h.tube(GOLD, loop, 0.0135, { segs: 16, sides: 6, closed: true });
      h.ball(0x36c9f2, 0.054, 0.044, 0.02, c[0], c[1], c[2] - 0.012, { segs: 12, rot: [0.45, -s * 0.3, 0] });
      h.ball(0xe9fbff, 0.02, 0.008, 0.006, c[0] - 0.014, c[1] + 0.02, c[2] - 0.027, { segs: 8, rot: [0.45, -s * 0.3, 0.5] });
    }
    return { geometry, texture };
  },
  body(t) {
    t.mark('jacket'); torso(t, { color: NAVY, w: 0.175 });
    // jacket: red chest band with white edges, zip, collar, belt
    const band = (y0, y1, col, g) => t.sheet(col, (u, v) => { const a = (u * 2 - 1) * 2.0, y = y0 + (y1 - y0) * v, k = y > 0.24 ? 1 - (y - 0.24) * 1.6 : 0.8 + (y / 0.24) * 0.2; return [Math.sin(a) * (0.172 * k + g), y, -Math.cos(a) * (0.113 * k + g)]; }, { nu: 14, nv: 2, thick: 0.004 });
    band(0.13, 0.215, RED, 0.008); band(0.215, 0.232, WHITE, 0.01); band(0.113, 0.13, WHITE, 0.01);
    t.box(COLORS.silver, 0.012, 0.25, 0.012, 0, 0.14, -0.118, { r: 0.004 });
    // arms: shoulder pads, stripe, cuffs, gloves with fingers
    t.mark('arms'); const A = { shoulder: [0.165, 0.275, 0.005], elbow: [0.275, 0.125, -0.1], wrist: [0.175, 0.26, -0.325] };
    arm(t, { ...A, color: NAVY, radii: [0.072, 0.068, 0.057, 0.054, 0.046], segs: 14, paint: i => i === 2 || i === 4 ? WHITE : i === 3 || i === 13 ? RED : null });
    t.ball(NAVY, 0.074, 0.062, 0.074, 0.166, 0.284, 0.003, { both: true, segs: 12 });
    t.mark('gloves'); hand(t, GLOVE, [0.158, 0.285, -0.365], { size: 1.05 });
    t.mark('neck'); t.sweep(SKIN, [[0, 0.32, 0.005], [0, 0.45, -0.015]], [0.066, 0.06], { segs: 2, sides: 10 });
    // shemagh wrapped twice, checked, with two ends flying behind
    t.mark('shemagh'); const wrap = (y, r, k, ph) => t.sweep(WHITE, Array.from({ length: 13 }, (_, i) => { const a = i / 12 * Math.PI * 2 + ph; return [Math.sin(a) * r, y + Math.cos(a) * 0.022 + Math.sin(a * 2 + ph) * 0.008, -0.005 - Math.cos(a) * r * 0.93]; }), [k, k * 1.12, k, k * 1.1, k], { segs: 34, sides: 9, color: (i, j) => (i + j) % 2 ? CHECK : WHITE });
    wrap(0.355, 0.125, 0.045, Math.PI); wrap(0.405, 0.108, 0.04, Math.PI + 0.6);
    t.mark('bib'); t.sheet(WHITE, (u, v) => { const w = (v - 0.5) * (0.17 + 0.05 * u); return [w * (1 - 0.2 * u), 0.36 - u * 0.13 - Math.abs(w) * 0.35 * (1 - u), -0.135 - 0.02 * Math.sin(u * 3)]; }, { nu: 5, nv: 6, thick: 0.007, color: (i, j) => (i + j) % 2 ? CHECK : WHITE });
    t.mark('ends'); for (const [x, dx, L, p] of [[0.05, 0.13, 0.6, 0], [-0.05, -0.12, 0.5, 1.4]]) t.sheet(WHITE, (u, v) => { const w = (v - 0.5) * (0.1 + 0.07 * u); return [x + dx * u + w, 0.4 + 0.045 * Math.sin(u * 6 + p) * u + 0.03 * u + 0.02 * Math.sin(v * 5 + u * 4), 0.1 + L * u]; }, { nu: 13, nv: 4, thick: 0.007, color: (i, j) => i === 12 ? CHECK : (i + j) % 2 ? CHECK : WHITE });
  },
};
