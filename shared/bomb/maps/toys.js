// غرفة الألعاب: a child's bedroom in Baghdad, seen by toys the size of a hand (one metre here is about eight centimetres there). In the middle a
// bookcase like a stair with an alarm clock on it, west the bed, north the desk, east a chest of drawers half pulled out, south letter cubes and a
// wooden train. x to the right, z towards the south. Layout 'b' takes the easy ways away.
import { Plan } from '../../battle/maps/plan.js';
import { RULES } from '../config.js';
export const R = 25, SX = 0, SZ = -1.6, L1 = 2.9, L2 = 5.65, L3 = 8.4, BED = 4.1, DESK = 5.2, CHEST = 6.3, CUBE = 2, AT = { bed: [-19.4, -1.5], desk: [-1, -17], chest: [17.6, -1], train: [7, 17], bag: [15.6, 9.6], castle: [-10.2, 17.2] };
export default function toys(layout) {
  const P = new Plan({ id: 'toys', r: R }), hard = layout === 'b', pads = []; P.extra.pads = pads;
  const box = (x, z, w, d, y, h, t, o = {}) => P.box(x, z, w, d, y, h, { t, ...o }), pad = (x, z, v) => { box(x, z, 1.7, 1.7, -0.2, 0.6, 'drum', { pad: true }); pads.push({ x, y: 0.4, z, r: 0.95, v }); };
  // a ramp: the top rises from y0 to y1. dir: which way is up
  const ramp = (x, z, w, len, y0, y1, dir, t, o = {}) => { const alongX = !!dir[0]; return P.box(x, z, alongX ? len : w, alongX ? w : len, Math.min(y0, y1) - (o.thick ?? 0.25), Math.abs(y1 - y0) / 2 + (o.thick ?? 0.25), { t, ...o, dir, tilt: Math.abs(y1 - y0) / 2, along: alongX ? 'x' : 'z', sign: alongX ? Math.sign(dir[0]) : Math.sign(dir[1]) }); };
  // ---- the bookcase: three columns, the right one lower. Every wall between them has an arch to run through. It stands to the end
  const S = [SX, SZ], D = 3.6, X = [-6.4, -2.2, 2.2, 6.4], board = (x0, x1, y) => box((x0 + x1) / 2, SZ, x1 - x0, D, y - 0.3, 0.3, 'board', { at: S }), books = (x, z, w, d, y, h, o) => box(x, z, w, d, y, h, 'books', o);
  board(-6.58, 6.58, L1); board(-6.58, -2.02, L2); board(2.02, 6.58, L2); board(-6.58, 2.38, L3);
  X.forEach((x, i) => { box(x, SZ, 0.36, D, -0.2, L1 - 0.1, 'side', { at: S, i, floor: 0 }); for (const [n, y0, y1] of [[1, L1, L2], [2, L2, L3]]) if (n === 1 || i < 3) for (const s of [-1, 1]) box(x, SZ + s * 1.4, 0.36, 0.8, y0, y1 - y0 - 0.3, 'post', { at: S, i, floor: n, s }); });
  box(4.3, SZ, 3.84, 3.3, -0.2, L1 - 0.1, 'column', { kind: 'cupboard', at: S }); box(-4.3, SZ, 3.84, 3.5, 1.02, 0.53, 'gatebar', { kind: 'drawer', at: S }); box(-4.3, SZ, 3.84, 3.5, 1.55, L1 - 1.85, 'column', { kind: 'boxes', at: S }); // under the drawer one slides through the whole bookcase
  books(4.3, 1.15, 2.6, 1.7, -0.2, 1.65, { at: S, seed: 1 }); if (!hard) books(4.4, -4.3, 2.4, 1.6, -0.2, 1.65, { at: S, seed: 2 }); // steps to the first board
  books(0, -2.62, 2.5, 1.5, L1, 1.35, { at: S, seed: 3 }); box(3.3, -2.62, 1.6, 1.5, L2, 1.35, 'tin', { at: S }); books(-5.3, -2.5, 1.7, 1.5, L3, 1.15, { at: S, seed: 4 });
  box(-1.3, SZ, 3, 1.1, L3, 4.6, 'shaft', { at: S, clock: true });
  ramp(-10.35, SZ, 1.4, 7.6, BED, L3, [1, 0], 'chute', { thick: 0.2, at: AT.bed }); // the marble run: from the clock down onto the bed, on two towers of toy blocks
  for (const u of [-0.42, 0.6]) box(-10.35 + u * 3.8, SZ, 0.5, 0.5, -0.2, 6.2 + u * 2.15, 'column', { kind: 'tower', u, at: AT.bed });
  // ---- the bed in the west: a high frame, three gaps to slide under it, a blanket hanging down in the south, a headboard in the north
  const B = AT.bed, bed = (...a) => box(...a.slice(0, 7), { at: B, how: 'crush', ...a[7] }); bed(B[0], B[1], 11, 14, 2.35, BED - 2.35, 'mattress');
  for (const z of [-8.15, -3.72, 0.72, 5.15]) bed(-14.25, z, 0.7, 0.7, -0.2, 2.55, 'bedleg'); for (const z of [-5.94, -1.5, 2.94]) bed(-14.25, z, 0.4, 3.8, 1, 1.35, 'gatebar', { kind: 'rail' });
  bed(B[0], 5.75, 11, 0.5, -0.2, 4.6, 'footboard'); bed(B[0], -8.75, 11, 0.5, -0.2, 6.9, 'headboard'); bed(-17.6, -7.1, 4.4, 2.6, BED, 1.05, 'pillow');
  if (!hard) { ramp(-17.4, 9.6, 3.2, 7.2, 0, 4.4, [0, -1], 'blanket', { at: B, thick: 0.3 }); for (const s of [-1, 1]) bed(-17.4 + s * 1.8, 12.3, 0.44, 1.8, -0.2, 0.55, 'kerb'); } else books(-12.9, 5.4, 1.7, 1.7, -0.2, 2.2, { seed: 5, at: B });
  // ---- the desk in the north: high enough to run under. Books beside it are the way up, a stool the other one, a long pencil leads over to the clock
  const T = AT.desk, desk = (...a) => box(...a.slice(0, 7), { at: T, how: 'crush', ...a[7] }); desk(T[0], T[1], 12.4, 5.8, DESK - 0.4, 0.4, 'desk'); for (const s of [-1, 1]) { desk(T[0] + s * 5.8, -19.5, 0.7, 0.7, -0.2, DESK - 0.2, 'column', { kind: 'deskleg' }); desk(T[0] + s * 5.8, -14.5, 0.7, 0.7, -0.2, DESK - 0.2, 'column', { kind: 'deskleg' }); } desk(T[0], -19.5, 11.4, 0.3, 3, 1.4, 'deskback');
  books(9.2, -13.2, 2.4, 2.2, -0.2, 1.7, { seed: 6 }); books(6.7, -15.6, 2.4, 2.4, -0.2, 3.4, { seed: 7, at: T });
  desk(-6.4, -11.6, 2.8, 2.6, 2.1, 0.4, 'stool'); for (const a of [-1, 1]) for (const b of [-1, 1]) desk(-6.4 + a * 1.15, -11.6 + b * 1.05, 0.36, 0.36, -0.2, 2.3, 'stoolleg'); if (!hard) books(-6.4, -12, 2, 1.6, 2.5, 0.95, { seed: 8, at: T });
  P.drum(2.9, -18.3, 0.95, DESK, 2.1, { t: 'cup', at: T }); desk(-6, -18.6, 1.6, 1.6, DESK, 0.4, 'lampfoot'); books(-1.6, -18.7, 2.6, 1.5, DESK, 1, { seed: 9, at: T });
  if (!hard) ramp(-4.4, -8.75, 1.1, 10.7, DESK, L3, [0, 1], 'pencil', { at: T, thick: 0.24 }); else ramp(-4.4, -10.9, 1, 6.4, DESK, DESK + 1.4, [0, 1], 'pencil', { at: T, thick: 0.24 });
  // ---- the chest in the east: pulled out drawers make its stairs, a ruler leads over to the bookcase
  const C = AT.chest, chest = (...a) => box(...a.slice(0, 7), { at: C, ...a[7] }), drawer = (row, z, out) => chest(14.6 - out / 2, z, out, 5.4, [0.2, 1.75, 3.3][row], 1.4, 'drawer', { row, dir: [-1, 0] }); chest(17.6, -1, 6, 11, -0.2, CHEST + 0.2, 'chest');
  drawer(0, -3.75, 4.4); if (!hard) drawer(1, -3.75, 2.9); drawer(2, -3.75, 1.45); drawer(0, 1.75, 3); drawer(1, 1.75, 1.5);
  chest(18.6, -5, 2.4, 2.2, CHEST, 1.6, 'jewel'); ramp(10.55, -0.2, hard ? 0.8 : 1.2, 8.1, L2, CHEST, [1, 0], 'ruler', { at: C, thick: 0.16 });
  // ---- letter cubes in the south west: a stair of three, six metres high
  const K = AT.castle, cube = (x, z, k, l, o = {}) => box(x, z, CUBE, CUBE, k * CUBE - (k ? 0 : 0.2), CUBE + (k ? 0 : 0.2), 'cube', { l, ...o }); [[-12.2, 0], [-10.2, 1], [-8.2, 2]].forEach(([x, l]) => cube(x, 17.2, 0, l, { at: K })); cube(-12.2, 17.2, 1, 3, { at: K }); cube(-10.2, 17.2, 1, 4, { at: K }); cube(-12.2, 17.2, 2, 5, { at: K }); if (!hard) cube(-6, 18.4, 0, 6);
  // ---- the wooden train in the south
  const Z = AT.train[1], train = (x, ...a) => box(x - 1.4, ...a.slice(0, 6), { at: AT.train, how: 'drive', dir: [-1, 0], ...a[6] }); /* behind the last wagon there is a way through along the fence */ train(2.9, Z, 4.6, 2.2, 0.3, 1.75, 'loco'); train(1.35, Z, 0.55, 0.55, 2.05, 1, 'post', { kind: 'chimney' }); train(4.3, Z, 1.8, 2.3, 2.05, 1.05, 'cab'); train(8.5, Z, 4.4, 2.3, 0.3, 1.2, 'wagon', { tint: 0 }); train(8.9, Z, 2.4, 1.7, 1.5, 1.1, 'load'); train(13.9, Z, 4.4, 2.3, 0.3, 1.3, 'wagon', { tint: 1 });
  for (const x of [2.9, 8.5, 13.9]) train(x, Z, 4, 1.7, -0.2, 0.52, 'under'); for (const x of [5.75, 11.2]) train(x, Z, 1.2, 0.6, 0, 0.4, 'hook');
  // ---- the school bag in the south east lies open on both sides: one slides right through
  const G = AT.bag, bag = (...a) => box(...a.slice(0, 7), { at: G, how: 'crush', ...a[7] }); for (const s of [-1, 1]) bag(G[0] + s * 2.25, G[1], 0.9, 4.6, -0.2, 1.5, 'bagside', { s }); bag(G[0], G[1], 5.4, 4.6, 1.28, 1.42, 'belt', { kind: 'bag' });
  // ---- the box of marbles in the north east
  box(14.2, -13.4, 4.4, 4.4, -0.2, 1.75, 'marbles'); 
  // ---- the wind-up robot in the north west, a shoe box, crayons, two gates, a book over two blocks
  const Q = [-13.2, -14.6]; box(...Q, 2.6, 1.7, 1, 1.35, 'robot', { at: Q }); for (const s of [-1, 1]) box(Q[0] + s * 0.75, Q[1], 0.8, 1.5, -0.2, 1.22, 'robotleg', { at: Q }); box(...Q, 1.5, 1.3, 2.35, 1.1, 'robothead', { at: Q });
  box(-10, -7.4, 2.6, 1.7, -0.2, 1.5, 'shoebox'); box(9.3, -7.6, 2, 1.5, -0.2, 1.5, 'crayons');
  const gate = (x, z, w, d, kind) => { const ax = w > d; box(x, z, w, d, 0.98, 0.42, 'gatebar', { kind }); for (const s of [-1, 1]) box(x + (ax ? s * (w / 2 + 0.3) : 0), z + (ax ? 0 : s * (d / 2 + 0.3)), ax ? 0.6 : 1.1, ax ? 1.1 : 0.6, -0.2, 1.6, 'domino', { at: [x, z], k: s + (ax ? 1 : 4), ax }); };
  gate(-8.6, 6.9, 3.6, 0.6, 'crayon'); gate(9.2, 6.6, 0.6, 3.2, 'crayon'); box(0.6, -8.6, 3.4, 2.4, 0.98, 0.42, 'belt', { kind: 'book' }); for (const s of [-1, 1]) box(0.6 + s * 1.4, -8.6, 0.6, 2, -0.2, 1.2, 'brick', { at: [0.6, -8.6], s }); if (!hard) books(-10.1, 1.9, 1.7, 1.9, -0.2, 1.55, { seed: 10 }); box(-3.4, 14.2, 2.4, 1.1, -0.2, 1.3, 'dominos');
  // ---- toy drums that throw people up: onto the bed, the cubes, the bag and the drawers
  pad(-11.7, -4.4, 11.8); pad(-14.6, 14.4, 12.2); if (!hard) pad(11.9, 6.3, 11.8);
  // the fence around it all
  const n = 26; for (let k = 0; k < n; k++) { const a = (k + 0.5) / n * Math.PI * 2; P.box(Math.sin(a) * (R + 0.2), Math.cos(a) * (R + 0.2), 6.4, 0.9, -1, 6.4, { t: 'rim', rot: a, k }); }
  for (const [x, z, yaw] of [[-9.6, 10.6], [6.2, 11.6], [20, 5.9, Math.PI / 2], [11.4, -10.6], [-10.4, -11], [20.4, -10.6], [-3, 21], [9, 2.9]]) P.spawn(x, z, yaw);
  // ---- the last twenty seconds: whatever reaches out of the small circle falls, the furthest first. Pieces with the same `at` go together.
  const reach = new Map(), key = b => (b.at ? b.at.join() : `${b.x},${b.z}`);
  for (const b of P.items) { const c = Math.abs(Math.cos(b.rot)), s = Math.abs(Math.sin(b.rot)); reach.set(key(b), Math.max(reach.get(key(b)) || 0, Math.hypot(Math.abs(b.x) + b.hx * c + b.hz * s, Math.abs(b.z) + b.hz * c + b.hx * s))); }
  for (const b of P.items) { const d = reach.get(key(b)); b.wave = b.t === 'rim' || d < RULES.small - 0.9 ? 0 : d > 22.2 ? 1 : d > 18 ? 2 : 3; }
  // stars: high places only. boxes: on the ground, about as far from each other as from the middle
  const top = (x, z, y) => ({ x, z, y: P.top(x, z, y) }), out = P.finish(), stars = [[1.4, SZ, L3], [-5.3, -2.5, L3 + 1.15], [-4.3, SZ, L2], [5.4, SZ, L2], [-4.3, SZ, L1], [-17.6, -7.1, BED + 1.05], [-18.6, 2.6, BED], [-21.5, -4, BED], [2.4, -15.6, DESK], [-4.6, -17, DESK], [16.6, 2.4, CHEST], [18.6, -5, CHEST + 1.6], [-12.2, 17.2, 6], [-10.2, 17.2, 4], [15.6, 9.6, 2.7], [7.5, 17, 2.6], [2.9, 17, 3.1], [-13.2, -14.6, 3.45], [6.7, -15.6, 3.2]].map(s => top(...s)),
    boxes = [[-9, -1.6], [0, SZ], [10.4, 10.6], [-3.4, 11.4], [-17.6, -1.5], [-1, -16.6], [5.4, -10.4], [19.6, -13.6], [12.6, -9.2]].map(([x, z]) => top(x, z, 0));
  for (const s of [...stars, ...boxes]) { const on = P.items.find(b => Math.abs(s.x - b.x) <= b.hx && Math.abs(s.z - b.z) <= b.hz && Math.abs(b.y1 - s.y) < 0.02); s.wave = on ? on.wave : Math.hypot(s.x, s.z) > RULES.small - 1.5 ? 1 : 0; }
  const solids = P.items.filter(b => b.solid !== false).map(b => ({ x: b.x, z: b.z, hx: b.hx, hz: b.hz, rot: b.rot, y0: b.y0, y1: b.y1, tilt: b.tilt || 0, along: b.along, sign: b.sign || 0, wave: b.wave, t: b.t }));
  return { ...out, solids, pads: pads.map(p => ({ ...p, wave: P.items.find(b => b.pad && b.x === p.x && b.z === p.z).wave })), stars, boxes, podium: { x: 0, y: 0, z: 8.6, yaw: Math.PI, r: 2.8 }, layout };
}
