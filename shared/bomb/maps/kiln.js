// معمل الطابوگ: an old brick works at the edge of a village. In the middle the round kiln: one runs round the chimney inside it, under the open sky in its roof; a walkway round the chimney over nine metres high. North of it
// the water tank on legs and the loaded lorry, east the hoist and the drying racks, west the conveyor, the clay pit and the tractor, south the office, a shade and the donkey. x to the right, z towards the south. Layout 'b' takes the easy ways away.
import { Plan } from '../../battle/maps/plan.js';
import { RULES } from '../config.js';
export const R = 25, KX = 0, KZ = -2, ROOF = 3.4, WALK = 9.2, WALL = 6.3, HOLE = 2.9, EAVE = 6.6, WR = 3.05, N = 10, T18 = Math.tan(Math.PI / 10); // WALL, HOLE, EAVE: from the middle of the kiln to the middle of a side
export const LEDGE = 4, TANK = 6.4, QX = 1.4, QZ = -14, DECK = 4.7, HX = 11.6, HZ = -2, RACK = 2.85, OFFICE = 2.95, SHADE = 2.7; // QX, QZ: the tank; HX, HZ: the hoist
export const DOORS = [0, 3, 7], LOW = [5, 9]; // sides of the kiln (0 = south, then on to the east) with an open arch, and those with a hatch half down
export default function kiln(layout) {
  const P = new Plan({ id: 'kiln', r: R }), hard = layout === 'b', pads = []; P.extra.pads = pads;
  const box = (x, z, w, d, y, h, t, o = {}) => P.box(x, z, w, d, y, h, { t, ...o }), pad = (x, z, v) => { box(x, z, 1.7, 1.7, -0.2, 0.6, 'tyres', { pad: true }); pads.push({ x, y: 0.4, z, r: 0.95, v }); };
  // a ramp: the top rises from one end to the other. dir: which way is up
  const ramp = (x, z, w, len, y0, y1, dir, t, o = {}) => { const alongX = !!dir[0]; return P.box(x, z, alongX ? len : w, alongX ? w : len, Math.min(y0, y1) - (o.thick ?? 0.25), Math.abs(y1 - y0) / 2 + (o.thick ?? 0.25), { t, ...o, dir, tilt: Math.abs(y1 - y0) / 2, along: alongX ? 'x' : 'z', sign: alongX ? Math.sign(dir[0]) : Math.sign(dir[1]) }); };
  const stack = (x, z, w, d, h, tint = 0, y = 0, o = {}) => box(x, z, w, d, y ? y : -0.2, y ? h : h + 0.2, 'stack', { tint, ...o });
  // ---- the kiln: ten sides, three open arches, two hatches to slide under, a roof with a wide hole round the chimney
  const side = 2 * WALL * T18, at = (k, q, u = 0) => { const a = k * Math.PI * 2 / N; return [KX + Math.sin(a) * q + Math.cos(a) * u, KZ + Math.cos(a) * q - Math.sin(a) * u, a]; }, ring = (k, q, u, w, d, y, h, t, o) => { const [x, z, rot] = at(k, q, u); return box(x, z, w, d, y, h, t, { rot, k, ...o }); };
  for (let k = 0; k < N; k++) {
    const open = DOORS.includes(k), low = LOW.includes(k); if (!open && !low) ring(k, WALL - 0.35, 0, side + 0.02, 0.7, -0.3, ROOF, 'hallwall', { part3: 'wall' }); else { for (const s of [-1, 1]) ring(k, WALL - 0.35, s * (side / 2 + 1.2) / 2, side / 2 - 1.2, 0.7, -0.3, ROOF, 'hallwall', { part3: 'pier', s }); if (open) ring(k, WALL - 0.35, 0, 2.4, 0.7, 2.4, ROOF - 0.3 - 2.4, 'hallwall', { part3: 'arch' }); else ring(k, WALL - 0.35, 0, 2.4, 0.3, 1, ROOF - 0.3 - 1, 'shutter', { tint: k === 9 ? 0 : 1 }); }
    ring(k, (HOLE + EAVE) / 2, 0, 2 * EAVE * T18, EAVE - HOLE, ROOF - 0.3, 0.3, 'roof');
  }
  P.drum(KX, KZ, 1.45, -0.3, 5, { t: 'shaft', n: 3 }); P.drum(KX, KZ, 1.2, 4.7, 9.5, { t: 'shaft', n: 3, up: true }); P.drum(KX, KZ, WR, WALK - 0.25, 0.25, { t: 'balcony', n: 5 });
  // bricks at the foot of the chimney: up through the hole onto the roof. Two beams out of the chimney are the hard way to the walkway
  { const [x, z, rot] = at(8.6, 2.05); stack(x, z, 1.3, 1.3, 1.3, 1, 0, { rot }); } if (!hard) { const [x, z, rot] = at(3.6, 2.05); stack(x, z, 1.3, 1.3, 1.3, 0, 0, { rot }); }
  for (const [k, y] of [[6.2, 5.25], [7.9, 7.05]]) { const [x, z, rot] = at(k, 2.65); box(x, z, 1.15, 3.1, y - 0.3, 0.3, 'corbel', { rot, k }); }
  box(0, 4.05, 4.4, 0.3, ROOF, 1.2, 'sign', { dir: [0, 1] });
  // ---- the conveyor in the west carries clay onto the roof
  ramp(-10, -0.3, 1.8, 7.8, 0, ROOF, [1, 0], 'conveyor', { thick: 0.28 }); const kerb = (x, z, w, d, h, o) => box(x, z, w, d, -0.2, h + 0.2, 'kerb', o); for (const s of [-1, 1]) kerb(-13.05, -0.3 + s * 1.05, 1, 0.4, 0.32, { dir: [0, s], at: [-10, -0.3] });
  // ---- the tank on legs in the north, a ledge all round it, the long plank from its top up to the walkway
  const Q = [QX, QZ]; box(QX, QZ, 4.5, 4.5, LEDGE - 0.25, 0.25, 'ledge'); for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(QX + u * 1.75, QZ + v * 1.75, 0.34, 0.34, -0.3, LEDGE + 0.05, 'post', { of: 'tank', at: Q, u, v }); P.drum(QX, QZ, 1.45, LEDGE, TANK - LEDGE, { t: 'tank', n: 3, at: Q });
  if (!hard) ramp(QX, -8.55, 1.3, 8.5, TANK, WALK, [0, 1], 'plank', { thick: 0.18, at: Q }); else ramp(QX, -10.3, 1, 5, TANK, 8.05, [0, 1], 'plank', { thick: 0.18, at: Q });
  if (!hard) box(-0.35, -9.95, 1, 3.6, ROOF - 0.05, 0.2, 'plank', { at: Q });
  // ---- the lorry loaded with bricks in the north west, stacks between it and the tank
  const L = [-10.6, -15.6]; box(-14, -15.6, 1.9, 2.2, 0.4, 1.9, 'truckcab', { dir: [-1, 0], at: L }); box(-9.95, -15.6, 6.1, 2.2, 0.4, 0.9, 'truckbed', { dir: [-1, 0], at: L }); box(-10.3, -15.6, 4.8, 1.9, 1.3, 1.45, 'load', { at: L }); box(-10.8, -15.6, 7, 1.8, -0.2, 0.6, 'under', { of: 'truck', at: L });
  stack(-4.6, -14.8, 1.9, 1.9, 2.6, 0); stack(-4.6, -11.9, 1.6, 1.6, 1.35, 2);
  // ---- the hoist in the east; a chute comes down from the walkway onto its deck
  const H = [HX, HZ]; box(HX, HZ, 3, 3.4, DECK - 0.22, 0.22, 'deck'); for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(HX + u * 1.3, HZ + v * 1.5, 0.26, 0.26, -0.3, DECK + 0.05, 'post', { of: 'hoist', at: H, u, v });
  ramp(6.52, HZ, 1.5, 7.3, DECK, WALK, [-1, 0], 'chute', { thick: 0.2, hang: true }); stack(10.8, -6.2, 1.7, 1.7, 2.5, 1); if (!hard) stack(10.6, -9.7, 1.7, 1.7, 1.3, 0); else stack(9, -9.4, 1.4, 1.4, 1.3, 0);
  // ---- drying racks: one runs along their roofs, slides under the shelf, hides between the raw bricks
  for (const [x, z, len, w, j] of [[16.3, -3.2, 10.6, 2.8, 0], [20.7, -1, 8.6, 2.5, 1]]) { const A = [x, z]; box(x, z, w, len, RACK - 0.18, 0.18, 'shade', { is: 'rack', tint: j }); for (const s of [-1, 1]) { for (const e of [-1, 1]) box(x + e * (w / 2 - 0.2), z + s * (len / 2 - 0.25), 0.22, 0.22, -0.3, RACK + 0.1, 'post', { of: 'rack', at: A }); box(x, z + s * (len / 2 - 1.85), 1.9, j ? 2.2 : 2.6, -0.2, 1.5, 'raw', { at: A, s }); } if (!j) box(x, z, 1.7, 4.3, 0.98, 0.32, 'gatebar', { is: 'shelf', at: A }); }
  const SE = { at: [15.4, 11.6] }, SW = { at: [-13.6, 14.8] }, NE = { at: [14.6, -13] };
  // ---- the south east: stacks of burnt bricks like big steps, a low wall, the generator in the north east
  if (!hard) stack(13.2, 10.2, 2.2, 2.2, 1.25, 1, 0, SE); stack(15.4, 10.2, 2.2, 2.2, 2.5, 0, 0, SE); stack(15.4, 13.6, 2.2, 2, 2.5, 2, 0, SE); stack(18.6, 10.4, 1.2, 4.4, 1.3, 3, 0, SE); stack(14.6, 5.6, 1.7, 1.7, 1.5, 0); stack(7.6, -13.4, 2.2, 2.2, 2.4, 3); stack(12.2, -14.4, 3, 1.4, 1.2, 1, 0, NE);
  box(16.4, -12, 3.2, 1.6, -0.2, 1.9, 'generator', { dir: [0, 1], ...NE });
  // ---- the clay pit in the south west: low banks one steps over, a plank walk across it to slide under. Two corners are open: when the banks have fallen, computer players still know a way out. The mixer and the tractor north of it
  const C = [-16.4, 6.4]; for (const s of [-1, 1]) { box(-16.4 + s * 1.25, 6.4 + s * 2.9, 5.5, 0.9, -0.2, 0.52, 'bank', { at: C, s }); box(-16.4 + s * 3.55, 6.4, 0.9, 5, -0.2, 0.52, 'bank', { at: C, s }); box(-16.4 + s * 2.95, 6.4, 0.5, 0.9, -0.2, 1.2, 'gatepost', { is: 'pile', at: C, s }); } box(-16.4, 6.4, 6.6, 1.05, 1, 0.24, 'gatebar', { is: 'walk', at: C });
  P.drum(-18.4, -2.9, 1.35, -0.2, 2.4, { t: 'mixer', n: 3 }); const V = [-14.6, -7.6]; box(-15.35, -7.6, 1.7, 1.8, 0.3, 2, 'truckcab', { is: 'tractor', dir: [1, 0], at: V }); box(-13.55, -7.6, 1.9, 1, 0.45, 1, 'hood', { dir: [1, 0], at: V }); box(-14.4, -7.6, 3.2, 1, -0.2, 0.7, 'under', { of: 'tractor', at: V });
  stack(-10.6, -6.2, 0.8, 3, 1.15, 3); stack(-13.6, 13.4, 2, 2, 2.4, 0, 0, SW); stack(-13.6, 16.7, 1.7, 1.7, 1.3, 1, 0, SW);
  // ---- donkey and cart, a shade with a bench, the office
  const D = [-8.4, 16.3]; box(-7.4, 16.3, 3, 1.7, 0.6, 0.62, 'van', { is: 'cart', dir: [-1, 0], at: D }); box(-7.1, 16.3, 1.9, 1.4, 1.22, 0.55, 'load', { is: 'cart', at: D }); box(-7.4, 16.3, 2.4, 1.2, -0.2, 0.8, 'under', { of: 'cart', at: D }); box(-9.75, 16.3, 1.7, 0.75, -0.2, 1.5, 'donkey', { dir: [-1, 0], at: D });
  const S = [1, 18.4]; box(1, 18.4, 4.6, 2.9, SHADE - 0.18, 0.18, 'shade'); for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(1 + u * 2.1, 18.4 + v * 1.25, 0.2, 0.2, -0.3, SHADE + 0.1, 'post', { of: 'shade', at: S }); box(1, 19, 2.6, 0.7, -0.2, 0.7, 'bench', { at: S }); stack(-3.9, 18.6, 1.7, 1.7, 1.4, 2, 0, { at: S });
  box(8.7, 17.2, 5, 3.2, -0.2, OFFICE + 0.2, 'office', { dir: [0, -1] }); box(13.1, 16.9, 1.6, 1.6, -0.2, 1.6, 'cans', { at: [8.7, 17.2] });
  // ---- bars to slide under near the kiln
  for (const [x, z, w, d] of [[-9.3, 6, 0.7, 3.4], [9.7, 6.4, 3.6, 0.7]]) { box(x, z, w, d, 0.96, 0.4, 'gatebar'); for (const s of [-1, 1]) box(x + (w > d ? s * 1.8 : 0), z + (w > d ? 0 : s * 1.7), w > d ? 0.3 : 0.6, w > d ? 0.6 : 0.3, -0.2, 1.56, 'gatepost', { at: [x, z] }); }
  // ---- tyres that throw people up: onto the kiln, onto the racks, onto the mixer; the ones at the kiln only when it is easy
  pad(18.5, 5.4, 11.6); pad(-20.6, -6.2, 11.4); if (!hard) pad(-6.7, -9.3, 11.9);
  // the wall round the works
  const n = 26; for (let k = 0; k < n; k++) { const a = (k + 0.5) / n * Math.PI * 2; P.box(Math.sin(a) * (R + 0.2), Math.cos(a) * (R + 0.2), 6.4, 0.9, -1, 6.4, { t: 'rim', rot: a, k }); }
  for (const [x, z] of [[-9.6, -11.6], [8.8, 2.4], [-9.6, 11.4], [5, 13.4], [21.4, 7.2], [20.2, -9.4], [-3.2, 14.8], [-20.4, 0.6]]) P.spawn(x, z);
  // ---- the last twenty seconds: whatever reaches out of the small circle falls, the furthest first. Pieces with the same `at` go together
  const reach = new Map(), key = b => (b.at ? b.at.join() : `${b.x},${b.z}`);
  for (const b of P.items) { const c = Math.abs(Math.cos(b.rot)), s = Math.abs(Math.sin(b.rot)); reach.set(key(b), Math.max(reach.get(key(b)) || 0, Math.hypot(Math.abs(b.x) + b.hx * c + b.hz * s, Math.abs(b.z) + b.hz * c + b.hx * s))); }
  for (const b of P.items) { const d = reach.get(key(b)); b.wave = b.t === 'rim' || d < RULES.small - 0.9 ? 0 : d > 21.5 ? 1 : d > 18 ? 2 : 3; }
  // stars: high places only. boxes: on the ground
  const top = (x, z, y) => ({ x, z, y: P.top(x, z, y) }), out = P.finish(), beam = k => { const [x, z] = at(k, 3.6); return [x, z]; }, stars = [[KX - 1.5, KZ + 1.5, WALK], [KX + 1.7, KZ + 1.2, WALK], [QX - 0.4, QZ - 0.4, TANK], [QX + 1.8, QZ - 1.2, LEDGE], [12.2, -1.2, DECK], [...beam(7.9), 7.05], [...beam(6.2), 5.25], [3.4, 1.4, ROOF], [-3.6, 1.2, ROOF], [4.4, -5, ROOF], [16.3, -6.8, RACK], [16.3, 0.4, RACK], [20.7, 1.6, RACK], [-10.3, -15.6, 2.75], [-4.6, -14.8, 2.6], [7.6, -13.4, 2.4], [15.4, 13.6, 2.5], [-13.6, 13.4, 2.4], [-18.4, -2.9, 2.2], [1.8, 18.4, SHADE], [9.6, 17.2, OFFICE], [15.4, 10.2, 2.5]].map(s => top(...s)),
    boxes = [[-9.8, -8.8], [12.6, 7.8], [-10.6, 9.4], [0, 6.2], [4.2, -10.6], [18.4, -2.2], [-16.6, 1.3], [3.4, -2.6], [-16.8, -11.4], [13.6, -11.4]].map(([x, z]) => top(x, z, 0));
  for (const s of [...stars, ...boxes]) { const on = P.items.find(b => { const c = Math.cos(b.rot), n = Math.sin(b.rot), x = s.x - b.x, z = s.z - b.z; return Math.abs(c * x - n * z) <= b.hx && Math.abs(n * x + c * z) <= b.hz && Math.abs(b.y1 - s.y) < 0.02; }); s.wave = on ? on.wave : Math.hypot(s.x, s.z) > RULES.small - 1.5 ? 1 : 0; }
  const solids = P.items.filter(b => b.solid !== false).map(b => ({ x: b.x, z: b.z, hx: b.hx, hz: b.hz, rot: b.rot, y0: b.y0, y1: b.y1, tilt: b.tilt || 0, along: b.along, sign: b.sign || 0, wave: b.wave, t: b.t }));
  return { ...out, solids, pads: pads.map(p => ({ ...p, wave: P.items.find(b => b.pad && b.x === p.x && b.z === p.z).wave })), stars, boxes, podium: { x: 0, y: 0, z: 9.2, yaw: Math.PI, r: 2.8 }, layout };
}
