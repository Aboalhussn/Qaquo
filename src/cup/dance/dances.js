// The dances themselves. Each: R (lengths of this body, see rig.js) -> { beats, turns, feet: [right, left], pose(b, P) }. Our own moves; the first one walks like the chobi of our weddings.
import { armOf } from './rig.js';
import { TAU, clamp, sm, mix, pulse, wave, hit, flow, foot } from './tracks.js';
const set = (o, x, y, z) => { o[0] = x; o[1] = y; o[2] = z; }, still = [[0, 0, 0, 0]];
// arms everybody uses
const poses = A => ({
  hip: A([0.32, -0.66, 0], { pole: [1, 0.1, 0.75], f: [-0.42, -0.52, -0.75], p: [-0.9, 0.1, 0.35], c: 0.35 }), up: A([0.68, 0.72, -0.12], { pole: [1, -0.25, 0.25], c: 1.05 }), high: A([0.5, 0.86, -0.12], { pole: [1, -0.1, 0.3], c: 1.05 }),
  low: A([0.42, -0.86, -0.08], { pole: [0.6, -0.4, 0.8], c: 0.5 }), side: A([0.94, 0.06, -0.12], { pole: [0.2, -1, 0.4], c: 0.1 }), run: A([0.34, -0.3, -0.52], { pole: [0.8, -0.8, 0.5], c: 1.05 }), rear: A([0.42, -0.7, 0.36], { pole: [0.9, 0.2, 0.8], c: 1.05 }),
  flex: A([0.72, 0.42, -0.14], { pole: [0.7, -1, 0.15], c: 1.1, f: [-0.55, 0.8, 0.1], p: [-0.5, -0.4, 0.75] }), open: A([0.16, -0.22, -0.72], { mid: true, pole: [1, -0.5, 0.2] }),
  clap: A([0.13, -0.18, -0.74], { mid: true, pole: [1, -0.55, 0.2], f: [-0.1, 0.8, -0.6], p: [-1, 0, 0], c: 0.12 }), wide: A([0.62, -0.1, -0.66], { mid: true, pole: [1, -0.55, 0.2], f: [0.25, 0.8, -0.5], p: [-1, 0, -0.1], c: 0.08 }),
});
// cloth: the dancer swings a cloth in the right hand
export const DANCES = {
  // the line dance: step, cross, step, kick, and back; then stomps with trembling shoulders. The right hand whirls overhead
  chobi(R) {
    const A = armOf(R), p = poses(A), big = R.war, cx = big ? 0.3 : 0.04, cz = big ? -0.3 : -0.2, kick = { y: 0.24, heel: -0.35, lift: 0.1 }, knee = { y: big ? 0.42 : 0.34, heel: 0.25, lift: 0.04 }, st = { stomp: true, lift: 0.12 };
    const right = foot(16, [[0.45, 1, 0, 0], [2.5, 3, 0.4, 0], [5.45, 6, 0 - cx, cz], [7.5, 8, -0.36, -0.5, kick], [8.45, 9, -0.36, 0, st], [11.45, 12, -0.36, -0.28, knee], [12.5, 13, -0.36, 0, st], [15.45, 16, -0.36, -0.5, kick]]);
    const left = foot(16, [[1.45, 2, 0 + cx, cz], [3.5, 4, 0.36, -0.5, kick], [4.45, 5, 0, 0], [6.5, 7, -0.4, 0], [9.45, 10, -0.36, -0.28, knee], [10.5, 11, -0.36, 0, st], [13.45, 14, -0.36, 0, { stomp: true, lift: 0.22 }]]);
    const go = hit(16, [[1, 1], [3, 1], [4, -0.6], [5, -1], [7, -1], [8, 0.5], [9, 0], [10, 0.5], [11, 0], [12, -0.5], [13, 0], [15, 0], [16, 0.5]]), L = hit(16, [[1, A([0.92, -0.02, -0.12], { pole: [0.3, -1, 0.5], c: 0.4 })], [8, A([0.92, -0.02, -0.12], { pole: [0.3, -1, 0.5], c: 0.4 })], [9, p.hip], [15.6, p.hip]], 0);
    return { beats: 16, cloth: true, feet: [right, left], pose(b, P) {
      const g = go(b), shake = sm(12.9, 13.4, b) * sm(15.4, 14.9, b), z = Math.sin(b * TAU * 2), down = pulse(b), a = b * TAU, still = 1 - shake; L(b, P.armL); for (let i = 0; i < 14; i++) P.armR[i] = p.up[i];
      P.armR[0] = (0.66 + 0.17 * Math.cos(a)) * R.A + R.wide * 0.3; P.armR[1] = (0.7 + 0.08 * Math.sin(a * 2)) * R.A; P.armR[2] = (-0.12 + 0.22 * Math.sin(a)) * R.A; P.armR[13] = 0.95;
      P.hy = -0.075 - 0.075 * down - 0.05 * shake; P.hx = 0; set(P.hr, 0.04, -g * 0.12 + z * 0.05 * shake, g * 0.06); set(P.cr, 0.05 + 0.06 * down + 0.12 * shake, -g * 0.24 - z * 0.13 * shake, -g * 0.1 + 0.05); set(P.hd, 0.02 + 0.1 * down - 0.06 * shake, -g * 0.42 * still, g * 0.08 + 0.1 * shake * Math.sin(b * Math.PI));
      P.shR = 0.012 + 0.02 * z * shake + 0.012 * pulse(b + 0.5) * still; P.shL = -0.02 * z * shake + 0.016 * down * still; P.wag = Math.sin(b * Math.PI) * 0.35; P.lid = 0.4 * shake;
    } };
  },
  // happy hops: twice on one leg, twice on the other, then star jumps with a clap
  hop(R) {
    const A = armOf(R), p = poses(A), big = R.war, k = { y: big ? 0.5 : 0.42, heel: 0.45, lift: 0 }, w = big ? 0.42 : 0.34;
    const right = foot(8, [[2.05, 2.75, 0.05, -0.3, k], [4.15, 4.9, w, 0, { lift: 0 }], [5.15, 5.9, 0, 0, { lift: 0 }], [6.15, 6.9, w, 0, { lift: 0 }], [7.15, 7.9, 0, 0, { lift: 0 }]]);
    const left = foot(8, [[0.05, 0.75, -0.05, -0.3, k], [2.05, 2.75, 0, 0, { lift: 0 }], [4.15, 4.9, -w, 0, { lift: 0 }], [5.15, 5.9, 0, 0, { lift: 0 }], [6.15, 6.9, -w, 0, { lift: 0 }], [7.15, 7.9, 0, 0, { lift: 0 }]]);
    const arm = (a, c) => hit(8, [[0.7, a], [1.7, a], [2.7, c], [3.8, c], [4.8, p.up], [5.95, p.clap], [6.8, p.up], [7.95, p.clap]], 0.04), RA = arm(p.high, p.rear), LA = arm(p.rear, p.high), side = hit(8, [[0.7, 1], [1.7, 1], [2.7, -1], [3.8, -1], [4.8, 0], [7.9, 0]]);
    return { beats: 8, feet: [right, left], pose(b, P) {
      const s = side(b), up = Math.abs(Math.sin(b * Math.PI)), down = pulse(b, 1, 3), four = sm(3.9, 4.4, b) * sm(8, 7.8, b); RA(b, P.armR); LA(b, P.armL); P.air = (0.17 + 0.08 * four) * Math.pow(up, 0.9); P.hy = -0.05 - 0.13 * down; P.hx = s * 0.03;
      set(P.hr, 0.02, s * 0.16, s * 0.1); set(P.cr, 0.07 * down - 0.05 * up * four, -s * 0.2, -s * 0.12); set(P.hd, 0.1 * down - 0.08 * up, s * 0.12, -s * 0.16 + four * 0.12 * Math.sin(b * Math.PI / 2)); P.shR = P.shL = 0.014 * up; P.wag = Math.sin(b * TAU) * 0.3; P.lid = 0.35 * up;
    } };
  },
  // the cool one: hips and shoulders, dust off the shoulders, then a finger that draws across the sky
  groove(R) {
    const A = armOf(R), p = poses(A), w = 0.2, big = R.war;
    const bR = A([0.4, -0.42, -0.5], { pole: [1, -0.4, 0.4], c: 0.95 }), bL = A([0.46, -0.5, 0.0], { pole: [1, 0, 0.7], c: 0.95 }), far = y => A([big ? -0.42 : -0.3, y, big ? -0.52 : -0.62], { pole: [1, -0.2, -0.1], c: 0.3 }), off = A([0.5, 0.1, -0.66], { pole: [1, -0.4, 0.1], c: 0.1 });
    const point = A([0.62, 0.78, -0.1], { pole: [1, -0.2, 0.2], c: 0.75 }), cross = A([-0.2, -0.62, -0.62], { pole: [1, -0.1, 0.1], c: 0.75 });
    const RA = hit(16, [[0, bR], [1, bL], [2, bR], [3, bL], [4, far(0.02), 0.6], [4.5, off, 0.35], [5, far(0.02), 0.45], [5.6, off, 0.4], [6.3, p.hip], [8, p.hip], [9, point], [10, cross, 0.8], [11, point, 0.8], [12, cross, 0.8], [13, point, 0.9], [14.6, point], [15.4, bL]], 0.03);
    const LA = hit(16, [[0, bL], [1, bR], [2, bL], [3, bR], [4, p.hip], [5.6, p.hip], [6.2, far(0.02), 0.6], [6.7, off, 0.35], [7.2, far(0.02), 0.45], [7.8, off, 0.4], [8.6, p.hip], [14, p.hip], [15, bR]], 0.03);
    const hips = hit(16, [[0, 1], [1, -1], [2, 1], [3, -1], [4, 0.7], [5.6, 0.7], [6.2, -0.7], [7.8, -0.7], [9, 1], [10, -1], [11, 1], [12, -1], [13, 1.15], [14.6, 1.15], [15.3, -1]], 0.12), look = hit(16, [[0, 0], [3, 0], [4, 0.5], [5.8, 0.5], [6.2, -0.5], [7.8, -0.5], [9, -0.45], [10, 0.3], [11, -0.45], [12, 0.3], [13, -0.5], [14.6, -0.5], [15.4, 0]]), tap = { lift: 0.1 }, F = [foot(16, [[4.05, 4.5, w + 0.1, 0, tap], [8.5, 9, w + 0.2, -0.05, tap], [15.4, 15.9, w, 0, tap]]), foot(16, [[5.7, 6.2, -w - 0.12, 0, tap], [14.8, 15.3, -w, 0, tap]])];
    return { beats: 16, feet: F, pose(b, P) {
      const h = hips(b), y = look(b), nod = pulse(b, 1, 1.6), half = pulse(b, 2, 1.2); RA(b, P.armR); LA(b, P.armL); P.hx = h * 0.24; P.hy = -0.11 - 0.06 * nod - 0.03 * Math.abs(h); set(P.hr, -0.03, h * 0.12, h * 0.22); set(P.cr, 0.02 + 0.05 * nod, -h * 0.18 + y * 0.2, -h * 0.17); set(P.hd, -0.04 + 0.13 * nod, y, h * 0.1);
      P.shR = (h > 0 ? 0.02 * h : 0) + 0.006 * half; P.shL = (h < 0 ? -0.02 * h : 0) + 0.006 * half; P.footR.heel = Math.max(0, -h) * 0.42; P.footL.heel = Math.max(0, h) * 0.42; P.footR.twist = -Math.max(0, -h) * 0.22; P.footL.twist = Math.max(0, h) * 0.22; P.wag = -h * 0.4; P.lid = 0.38;
    } };
  },
  // the mill: fists roll round each other while the knees twist, then everything is thrown up to one side
  roll(R) {
    const A = armOf(R), big = R.war, T = A([0.62, 0.74, -0.18], { pole: [1, -0.2, 0.2], c: 0.05, f: [0.4, 1, -0.1], p: [0, 0.1, -1] }), T2 = A([-0.36, big ? 0.05 : -0.14, -0.64], { pole: [1, -0.5, 0.1], c: 0.05, f: [-1, 0.45, -0.2], p: [-0.1, -0.3, -1] }), M = A([0.3, -0.24, -0.7], { mid: true, pole: [1, -0.3, 0.2], f: [-1, 0.1, -0.1], p: [0, 0, 1], c: 1.1 });
    const thr = hit(8, [[0.6, 0, 0.5], [2.95, 0], [3.5, 1, 0.5], [4.1, 1], [4.6, 0, 0.5], [6.95, 0], [7.5, 1, 0.5], [8, 1]]), side = hit(8, [[0.6, -1], [2.7, 0.55, 2], [3.5, 1], [4.1, 1], [4.6, 1], [6.7, -0.55, 2], [7.5, -1], [8, -1]]), F = [foot(8, [[0, 0, 0.12, 0]]), foot(8, [[0, 0, -0.12, 0]])];
    return { beats: 8, feet: F, pose(b, P) {
      const t = thr(b), s = side(b), a = b * TAU * 1.5, tw = Math.sin(b * Math.PI) * (1 - t), rd = R.A * 0.29, d = pulse(b, 1, 1.5); for (let i = 0; i < 2; i++) { const sd = i ? -1 : 1, q = i ? P.armL : P.armR, up = sd * s > 0 ? T : T2, ph = a + (i ? Math.PI : 0); for (let k = 0; k < 14; k++) q[k] = mix(M[k], up[k], t); q[1] += Math.sin(ph) * rd * (1 - t); q[2] += Math.cos(ph) * rd * (1 - t); q[0] += sd * s * 0.12 * R.A * (1 - t); }
      P.hx = s * 0.1 * t; P.hy = -0.17 - 0.05 * d + 0.12 * t; set(P.hr, 0.05 * (1 - t), tw * 0.42 - s * 0.1 * t, s * 0.12 * t); set(P.cr, 0.14 * (1 - t) - 0.08 * t, -tw * 0.16 - s * 0.24, -s * 0.12 * (1 - t) - s * 0.16 * t); set(P.hd, 0.08 * d * (1 - t) - 0.14 * t, -s * 0.36, -s * 0.1);
      for (const [f, sd] of [[P.footR, 1], [P.footL, -1]]) { f.heel = 0.2 * Math.abs(tw) + 0.35 * t * Math.max(0, -sd * s); f.twist = tw * 0.5; } P.shR = P.shL = 0.018 * t; P.wag = tw * 0.4; P.lid = 0.3 * t;
    } };
  },
  // the boat of the marshes: push the long pole twice on each side, then a hand over the eyes: where is the shore? There!
  mashoof(R) {
    const A = armOf(R), p = poses(A), big = R.war, w = 0.24, near = A([0.6, big ? 0.16 : 0.12, -0.6], { pole: [1, -0.4, 0.3], c: 1.1, f: [-0.55, 0.6, -0.5], p: [-0.7, -0.6, 0] }), nearD = A([0.5, -0.5, -0.1], { pole: [1, 0.1, 0.8], c: 1.1, f: [-0.2, -0.3, -1], p: [-1, 0, 0] }), far = A([-0.16, -0.08, -0.72], { pole: [1, -0.3, 0.2], c: 1.1, f: [-0.8, 0.5, -0.4], p: [-0.4, -0.5, 0.6] }), farD = A([-0.3, -0.56, -0.56], { pole: [1, 0, 0.2], c: 1.1, f: [-0.7, -0.3, -0.6], p: [-0.4, 0.1, 0.8] });
    const brow = A([0.36, 0.84, -0.36], { pole: [1, 0, 0.1], f: [-1, 0.2, -0.25], p: [0, -1, 0.2], c: 0.05 }), there = A([0.9, 0.3, -0.3], { pole: [0.3, -1, 0.3], c: 0.7 }), look1 = big ? brow : p.hip, look2 = there;
    const RA = hit(16, [[0, near], [1.2, nearD, 0.9], [2, near, 0.7], [3.2, nearD, 0.9], [4, far, 0.7], [5.2, farD, 0.9], [6, far, 0.7], [7.2, farD, 0.9], [8, look1, 0.7], [10.3, look1], [11, look2, 0.6], [12.5, look2], [13.2, p.high, 0.6], [14, p.up, 0.5], [14.6, p.high, 0.5], [15.2, p.high]], 0.03), LA = hit(16, [[0, far], [1.2, farD, 0.9], [2, far, 0.7], [3.2, farD, 0.9], [4, near, 0.7], [5.2, nearD, 0.9], [6, near, 0.7], [7.2, nearD, 0.9], [8, p.hip, 0.7], [9, big ? p.hip : there, 0.6], [10.3, big ? p.hip : there], [11, p.hip, 0.6], [12.5, p.hip], [13.2, p.high, 0.6], [14, p.up, 0.5], [14.6, p.high, 0.5], [15.2, p.high]], 0.03);
    const push = hit(16, [[0, 0], [1.2, 1, 0.9], [2, 0, 0.7], [3.2, 1, 0.9], [4, 0, 0.7], [5.2, 1, 0.9], [6, 0, 0.7], [7.2, 1, 0.9], [8, 0, 0.7], [15.5, 0]]), side = hit(16, [[0, 1], [3.3, 1], [4, -1], [7.3, -1], [8, 0], [15.2, 0]]), look = hit(16, [[0, 0], [8, 0], [9, 0.7], [10, 0.7], [11, -0.7], [12.4, -0.7], [13.2, 0]]), joy = hit(16, [[0, 0], [12.6, 0], [13.2, 1], [15.2, 1]]);
    const F = [foot(16, [[3.4, 4, w, 0.2], [7.4, 8, w, 0], [12.7, 13.2, w * 0.6, 0], [15.4, 16, w, -0.2]]), foot(16, [[0, 0, -w, 0.2], [3.4 + 0.02, 4, -w, -0.2], [7.42, 8, -w, 0], [12.7, 13.2, -w * 0.6, 0], [15.42, 16, -w, 0.2]].slice(1))];
    return { beats: 16, feet: F, pose(b, P) {
      const u = push(b), s = side(b), y = look(b), j = joy(b), d = pulse(b, 1, 1.5), sway = Math.sin(b * Math.PI / 2) * sm(8, 9, b) * sm(13, 12.5, b); RA(b, P.armR); LA(b, P.armL); const hop = j * Math.abs(Math.sin(b * Math.PI)); P.air = 0.13 * hop * sm(13.2, 13.6, b) * sm(15.05, 15, b);
      P.hx = s * 0.05 * u + sway * 0.1; P.hz = -0.06 + 0.16 * u * Math.abs(s); P.hy = -0.1 - 0.17 * u - 0.04 * d; set(P.hr, 0.06 + 0.1 * u, -s * (0.05 + 0.3 * u), s * 0.05); set(P.cr, 0.02 + 0.36 * u * Math.abs(s) + Math.abs(y) * 0.12 - j * 0.06, -s * (-0.12 + 0.5 * u) + y * 0.4, -s * 0.12 * u - y * 0.1); set(P.hd, 0.12 * u + 0.04 * d - 0.05 * Math.abs(y) - j * 0.06, -s * 0.22 + y * 0.95, -s * 0.05 + 0.08 * Math.sin(b * Math.PI) * j);
      P.shR = P.shL = 0.012 * j; P.wag = Math.sin(b * Math.PI) * (0.2 + 0.3 * j); P.lid = 0.3 * j;
    } };
  },
  // the winner: star jumps, proud arms to both sides, a full turn in the air, and up with the crowd
  champion(R) {
    const A = armOf(R), p = poses(A), big = R.war, w = big ? 0.5 : 0.42, hi = big ? 0.5 : 0.62, S = 0.16, air = { lift: 0 };
    const wind = A([0.5, -0.62, 0.3], { pole: [1, 0.2, 0.7], c: 1.05 }), flexUp = A([0.7, 0.5, -0.1], { pole: [0.7, -1, 0.1], c: 1.1, f: [-0.55, 0.8, 0.1], p: [-0.5, -0.4, 0.75] }), long = A([0.86, 0.5, -0.08], { pole: [0.6, -1, 0.2], c: 1.05 }), tuck = A([0.3, -0.3, -0.62], { mid: true, pole: [1, -0.5, 0.2], c: 1.1 }), one = A([0.42, 0.9, -0.14], { pole: [1, 0, 0.2], c: 0.75 }), palms = y => A([0.72, y, -0.2], { pole: [0.7, -1, 0.3], f: [0.35, 0.35, 0.85], p: [0, 1, 0.1], c: 0 });
    const RA = hit(16, [[0.75, wind, 0.6], [1.5, p.up, 0.6], [2.1, p.up], [2.8, wind, 0.6], [3.5, p.up, 0.6], [4.1, p.up], [5, p.flex, 0.6], [6, long, 0.6], [7, p.flex, 0.6], [8, long, 0.6], [9, wind, 0.7], [9.6, tuck, 0.45], [10.4, one, 0.6], [11.8, one], [12.5, palms(0.0), 0.5], [13, palms(0.66), 0.4], [13.5, palms(0.0), 0.45], [14, palms(0.66), 0.4], [14.75, wind, 0.6], [15.5, p.up, 0.6], [16, p.up]], 0.05);
    const LA = hit(16, [[0.75, wind, 0.6], [1.5, p.up, 0.6], [2.1, p.up], [2.8, wind, 0.6], [3.5, p.up, 0.6], [4.1, p.up], [5, long, 0.6], [6, p.flex, 0.6], [7, long, 0.6], [8, p.flex, 0.6], [9, wind, 0.7], [9.6, tuck, 0.45], [10.4, p.hip, 0.6], [11.8, p.hip], [12.5, palms(0.0), 0.5], [13, palms(0.66), 0.4], [13.5, palms(0.0), 0.45], [14, palms(0.66), 0.4], [14.75, wind, 0.6], [15.5, p.up, 0.6], [16, p.up]], 0.05);
    const lean = hit(16, [[0.5, 0], [4.3, 0], [5, -1], [6, 1], [7, -1], [8, 1], [9, 0], [10.4, 0.8], [11.8, 0.8], [12.4, 0], [16, 0]], 0.1), jump = (b, a, c, h) => (b > a && b < c ? 4 * h * (b - a) * (c - b) / ((c - a) * (c - a)) : 0), low = hit(16, [[0.2, 0.17, 0.22], [0.85, 0.24, 0.5], [1.15, 0, 0.25], [1.95, 0], [2.2, 0.17, 0.22], [2.85, 0.24, 0.5], [3.15, 0, 0.25], [3.95, 0], [4.2, 0.17, 0.22], [4.9, 0.06], [8.2, 0.06], [9, 0.27, 0.6], [9.25, 0, 0.25], [10, 0], [10.25, 0.2, 0.22], [10.9, 0.02, 0.5], [12, 0.05], [14.2, 0.05], [14.85, 0.24, 0.5], [15.15, 0, 0.25], [15.95, 0]], 0);
    const st = sd => [[1.05, 1.5, sd * w, 0, { lift: 0.08 }], [1.5, 1.98, sd * S, 0, air], [3.05, 3.5, sd * w, 0, { lift: 0.08 }], [3.5, 3.98, sd * S, 0, air], ...(sd > 0 ? [[5.5, 6, S + 0.14, 0], [7.5, 8, S + 0.14, 0]] : [[4.5, 5, -S - 0.14, 0], [6.5, 7, -S - 0.14, 0]]), [9.1, 9.98, sd * 0.22, 0, { turn: 1, lift: 0.06 }], sd > 0 ? [12.5, 13, S, 0, { turn: 1, lift: 0.34 }] : [13.5, 14, -S, 0, { turn: 1, lift: 0.34 }], [15.05, 15.5, sd * w, 0, { turn: 1, lift: 0.08 }], [15.5, 15.98, sd * S, 0, { turn: 1, lift: 0 }]];
    const turn = hit(1e3, [[8.9, 0], [10.05, 1, 1.05], [999, 1]], 0), wound = hit(16, [[8.3, 0], [9, 1, 0.6], [9.5, 0, 0.5], [16, 0]], 0);
    return { beats: 16, turns: 1, feet: [foot(16, st(1), 1), foot(16, st(-1), 1)], pose(b, P) {
      const l = lean(b), v = wound(b), j = jump(b, 1, 2, hi) + jump(b, 3, 4, hi) + jump(b, 9.05, 10, hi + 0.05) + jump(b, 15, 16, hi), d = pulse(b, 1, 1.4), crowd = sm(12, 12.6, b) * sm(14.9, 14.4, b), q = low(b); RA(b, P.armR); LA(b, P.armL); P.spin = b < 8.95 ? 0 : turn(b); P.air = j; P.hy = -0.04 - q - 0.045 * d * (j ? 0 : 1); P.hx = l * 0.12;
      set(P.hr, q * 0.35, -v * 0.3, l * 0.13); set(P.cr, q * 1.1 - j * 0.24 - Math.abs(l) * 0.05 - 0.05 * crowd, -v * 0.55 - l * 0.1, -l * 0.2 + 0.07 * crowd * Math.sin(b * Math.PI)); set(P.hd, q * 0.5 - j * 0.3 - 0.06 - 0.04 * Math.abs(l) + 0.09 * d * (j ? 0 : 1), l * -0.3 + v * 0.3, l * 0.1 + crowd * 0.1 * Math.sin(b * Math.PI));
      P.shR = P.shL = 0.02 * Math.min(1, j * 3) + 0.014 * crowd * pulse(b, 1, 1); P.wag = Math.sin(b * TAU) * 0.35; P.lid = 0.45 * Math.min(1, j * 3 + Math.abs(l) * 0.7);
    } };
  },
  // beside the podium: clap and sway
  clap(R) {
    const A = armOf(R), p = poses(A), arm = hit(2, [[0, p.clap, 0.42], [1, p.wide, 0.6]], 0), F = [foot(4, [[1.5, 2, 0.16, 0, { lift: 0.07 }], [3.55, 4, 0.02, 0, { lift: 0.07 }]]), foot(4, [[1.55, 2, -0.02, 0, { lift: 0.07 }], [3.5, 4, -0.16, 0, { lift: 0.07 }]])], sw = flow(4, [[0, -1], [2, 1]]);
    return { beats: 4, feet: F, pose(b, P) { const s = sw(b), d = pulse(b, 1, 1.4), bob = pulse(b, 0.5, 2); arm(b, P.armR); arm(b, P.armL); P.hx = s * 0.05; P.hy = -0.07 - 0.05 * d; set(P.hr, 0.02, 0, s * 0.07); set(P.cr, 0.04 + 0.04 * bob, -s * 0.1, -s * 0.09); set(P.hd, 0.02 + 0.09 * bob, s * 0.12, -s * 0.13); P.shR = P.shL = 0.012 * bob; P.wag = s * 0.35; P.lid = 0.3 * bob; } };
  },
};
