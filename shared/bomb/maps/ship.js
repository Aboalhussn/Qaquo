// سفينة دجلة: the wide deck of an old river ferry in Baghdad, just after sunset. A saloon with half drawn blinds, the wheelhouse on its roof, a striped funnel and over it all the crow's nest on the mast, nine and a half metres high. East: a cargo crane whose arm is a bridge to the wheelhouse. North: containers and the engine house with its long hatch cover. West: more containers, a lifeboat on stands. South: awnings, a masgouf grill. x to the right (the bow), z towards the south. Layout 'b' takes the easy ways away.
// Some kinds (t) carry the names of the first map (shutter, belt, gatebar, column ...) because the tools know by them what one slides under; `as` says what it is here.
import { Plan } from '../../battle/maps/plan.js';
import { RULES } from '../config.js';
export const R = 25, ROOF = 3.2, BRIDGE = 5.9, FUNNEL = 7.5, SPAR = 7.5, NEST = 9.5, BOX = 2.5, STACK = 5, ENGINE = 2.6, SHADE = 2.9, BOAT = 2.35, CRANE = 2.6, CAB = 5, MX = -0.4, MZ = -5.4; // MX, MZ: the mast
export default function ship(layout) {
  const P = new Plan({ id: 'ship', r: R }), hard = layout === 'b', pads = []; P.extra.pads = pads;
  const box = (x, z, w, d, y, h, t, o = {}) => P.box(x, z, w, d, y, h, { t, ...o }), pad = (x, z, v, y = 0) => { box(x, z, 1.7, 1.7, y - 0.2, 0.6, 'tyres', { pad: true }); pads.push({ x, y: y + 0.4, z, r: 0.95, v }); };
  const ramp = (x, z, w, len, y0, y1, dir, t, o = {}) => { const alongX = !!dir[0]; return P.box(x, z, alongX ? len : w, alongX ? w : len, Math.min(y0, y1) - (o.thick ?? 0.25), Math.abs(y1 - y0) / 2 + (o.thick ?? 0.25), { t, ...o, dir, tilt: Math.abs(y1 - y0) / 2, along: alongX ? 'x' : 'z', sign: alongX ? Math.sign(dir[0]) : Math.sign(dir[1]) }); };
  const kerb = (x, z, w, d, h, at, dir) => box(x, z, w, d, -0.2, h + 0.2, 'kerb', { at, dir });
  // ---- the saloon: 12 x 7.6, two blinds half down to slide under, two open sides, the tea counter inside; a skylight right over the counter
  box(-1.75, -2.5, 8.5, 7.6, ROOF - 0.3, 0.3, 'roof'); box(5.35, -2.5, 1.3, 7.6, ROOF - 0.3, 0.3, 'roof'); box(3.6, -4.1, 2.2, 4.4, ROOF - 0.3, 0.3, 'roof'); box(3.6, 0.8, 2.2, 1, ROOF - 0.3, 0.3, 'roof');
  for (const [x, z] of [[-5.7, -6], [5.7, -6], [-5.7, 1], [5.7, 1]]) box(x, z, 0.6, 0.6, -0.3, ROOF, 'column');
  for (const [z, s] of [[-6.05, -1], [1.05, 1]]) { box(-4.05, z, 2.7, 0.3, -0.3, ROOF, 'hallwall', { dir: [0, s] }); box(4.05, z, 2.7, 0.3, -0.3, ROOF, 'hallwall', { dir: [0, s] }); box(0, z, 5.4, 0.25, 1, ROOF - 1.3, 'shutter', { dir: [0, s] }); }
  for (const e of [-1, 1]) { box(e * 5.8, -5.05, 0.3, 1.3, -0.3, ROOF, 'hallwall', { dir: [e, 0], small: true }); box(e * 5.8, 0.05, 0.3, 1.3, -0.3, ROOF, 'hallwall', { dir: [e, 0], small: true }); }
  box(3.3, -0.8, 3, 0.9, -0.2, 1.25, 'counter'); box(-3.8, -2.6, 0.8, 2.4, -0.2, 0.7, 'bench');
  // ---- on its roof: the wheelhouse, a locker for life vests as a step, the funnel, the mast with its spar and the crow's nest. All this stands to the end
  box(-1.3, -1.6, 4.6, 3.6, ROOF, BRIDGE - ROOF, 'office', { dir: [0, 1] }); if (!hard) box(-2.75, -3.95, 1.4, 1.1, ROOF, 1.1, 'cooler');
  P.drum(3.6, -4.3, 1.05, ROOF, FUNNEL - ROOF, { t: 'tank' }); box(4.37, -5.22, 0.34, 0.34, ROOF, FUNNEL - ROOF, 'pipe');
  box(MX, MZ, 0.5, 0.5, -0.3, NEST, 'shaft'); if (!hard) box(-2.8, MZ, 4.4, 1, SPAR - 0.2, 0.2, 'spar'); P.drum(MX, MZ, 1.5, NEST - 0.25, 0.25, { t: 'balcony', at: undefined });
  // ways up and down: the canvas slide from the wheelhouse to the western container, stairs, the big hatch cover in the east
  const W1 = [-11.8, -2.6]; box(...W1, 2.4, 5.2, -0.2, BOX + 0.2, 'container', { tint: 0 });
  ramp(-7.1, -2.6, 1.4, 7, BOX, BRIDGE, [1, 0], 'chute', { thick: 0.2, hang: true });
  if (!hard) P.stairs(-7.1, 5.2, 1.9, [0, -1], 0, ROOF, { base: -0.3, rise: 0.31, run: 0.44 }); else { box(-7.1, 2.4, 1.9, 1.9, -0.2, 1.8, 'crates'); box(-7.1, 0.55, 1.9, 1.8, -0.2, 2.6, 'crates'); }
  ramp(9.05, -4.6, 2.2, 6.1, 0, ROOF, [-1, 0], 'chute'); for (const s of [-1, 1]) kerb(11.55, -4.6 + s * 1.25, 1.1, 0.4, 0.3, [9.05, -4.6], [0, s]); if (!hard) for (const s of [-1, 1]) kerb(-7.1 + s * 1.15, 4.8, 0.4, 0.8, 0.42, [-7.1, 4.98], [s, 0]);
  // ---- the crane in the east: a step, its round base, the cabin, and the arm over to the wheelhouse
  const CR = [16.9, -1.6]; box(...CR, 4.2, 4.2, -0.2, CRANE + 0.2, 'cranebase'); box(17.7, -1.6, 2.2, 2.4, CRANE, CAB - CRANE, 'cab', { at: CR }); ramp(8.8, -1.6, hard ? 0.7 : 1, 15.6, CAB, BRIDGE, [-1, 0], 'arm', { thick: 0.2, at: CR }); if (!hard) box(13.7, 0.2, 1.6, 1.6, -0.2, 1.5, 'crates');
  // ---- north: a container with a smaller one on top, one that is open at both ends, the engine house with its hatch cover leaning on it
  box(3.4, -13.4, 6, 2.4, -0.2, BOX + 0.2, 'container', { tint: 1 }); box(5.2, -13.4, 2.4, 2.4, BOX, STACK - BOX, 'container', { tint: 2, at: [3.4, -13.4] });
  if (!hard) ramp(5.2, -9.25, 1.3, 6, ROOF, STACK, [0, -1], 'plank', { thick: 0.18, at: [3.4, -13.4] });
  const TU = [11.7, -12.4]; box(...TU, 2.8, 6, BOX - 0.2, 0.2, 'tunnel', { tint: 3 }); for (const e of [-1, 1]) box(TU[0] + e * 1.3, TU[1], 0.2, 6, -0.2, BOX, 'tunnelwall', { at: TU, dir: [e, 0], tint: 3 }); box(TU[0], TU[1] + 2.85, 2.4, 0.2, 1, BOX - 1.2, 'shutter', { at: TU, as: 'flap', dir: [0, 1] });
  box(-4.4, -13.5, 4.4, 3, -0.2, ENGINE + 0.2, 'engine'); ramp(-9.1, -13.5, 2.2, 5, 0, ENGINE, [1, 0], 'chute', { cover: true }); for (const s of [-1, 1]) kerb(-11.05, -13.5 + s * 1.25, 1.1, 0.4, 0.3, [-9.1, -13.5], [0, s]);
  box(15.9, -7.4, 1.7, 1.7, -0.2, 1.75, 'crates'); box(18.4, -12, 1.8, 1.8, -0.2, 1.4, 'fish');
  // ---- west: two containers in a row, a small one on top; crates; the lifeboat on its stands with room to slide under
  box(-18.2, -3.4, 2.4, 6, -0.2, BOX + 0.2, 'container', { tint: 3 }); box(-18.2, -5.2, 2.4, 2.4, BOX, STACK - BOX, 'container', { tint: 0, at: [-18.2, -3.4] }); if (!hard) box(-15.1, -4.5, 1.6, 1.6, -0.2, 1.5, 'barrels'); box(-14.6, -10, 1.7, 1.7, -0.2, 1.7, 'crates');
  box(-14.4, 9.8, 2.3, 6.4, 1, BOAT - 1, 'belt', { as: 'lifeboat' }); for (const e of [-1, 1]) box(-14.4, 9.8 + e * 2.3, 1.7, 0.35, -0.2, 1.25, 'beltleg', { at: [-14.4, 9.8] });
  box(-18.6, 9.8, 1.6, 1.6, -0.2, 1.2, 'nets'); box(-14, 3, 1.6, 1.6, -0.2, 1.35, 'fish');
  // ---- south: two awnings over benches, the masgouf grill under a third
  for (const [x, z, w, d, k] of [[-7.4, 16.4, 6.2, 3, 0], [1.2, 17.2, 6, 3, 1], [10.8, 14.2, 5.2, 4, 2]]) { box(x, z, w, d, SHADE - 0.18, 0.18, 'shade', { tint: k }); for (const a of [-1, 1]) for (const e of k === 2 ? [-1, 1] : [0]) box(x + a * (w / 2 - 0.3), z + e * (d / 2 - 0.3), 0.24, 0.24, -0.3, SHADE + 0.1, 'pole', { at: [x, z] }); }
  P.drum(10.8, 14.2, 1.15, -0.2, 0.95, { t: 'grill' }); box(-7.4, 16.4, 2.8, 0.8, -0.2, 0.7, 'bench', { at: [-7.4, 16.4] }); box(1.2, 17.2, 2.8, 0.8, -0.2, 0.7, 'bench', { at: [1.2, 17.2] });
  if (!hard) box(6.2, 16.2, 4.2, 0.9, SHADE - 0.16, 0.16, 'plank', { at: [1.2, 17.2] }); box(6.1, 19.2, 1.7, 1.7, -0.2, 1.5, 'barrels'); box(-3, 20.6, 2.6, 1.5, -0.2, 1.1, 'nets');
  box(16.4, 11.3, 1.6, 1.6, -0.2, 1.6, 'fish'); box(18.4, 6.4, 2.4, 6, -0.2, BOX + 0.2, 'container', { tint: 1 });
  // ---- low things in the open: a rolled net on trestles, a spare boom on two posts, winch, ventilators, crates
  for (const [x, z, w, d, as] of [[11.4, 6.4, 0.7, 3.6, 'net'], [-9.4, 9, 3.8, 0.7, 'boom'], [-1.2, -9.4, 3.8, 0.7, 'boom']]) { box(x, z, w, d, 0.95, 0.4, 'gatebar', { as }); for (const s of [-1, 1]) box(x + (w > d ? s * 1.8 : 0), z + (w > d ? 0 : s * 1.7), w > d ? 0.3 : 0.6, w > d ? 0.6 : 0.3, -0.2, 1.55, 'gatepost', { at: [x, z] }); }
  box(21.4, -6.6, 1.6, 2.4, -0.2, 1.2, 'winch'); box(8.4, 9, 1.5, 1.5, -0.2, 1.45, 'crates'); box(-10.2, -8.8, 1.5, 1.5, -0.2, 1.4, 'barrels'); box(9.4, 1.6, 2.4, 0.7, -0.2, 1.1, 'barrier'); box(-4.6, 11.6, 0.7, 2.6, -0.2, 1.1, 'barrier');
  // ---- coils of rope that throw people up: behind the engine house, beside the western containers, next to the saloon
  pad(-1, -17.6, 12.2); pad(-18, 3.4, 11.8); if (!hard) pad(8.3, 4.4, 11.4);
  // the railing all around (its solid goes higher than what is drawn)
  const n = 26; for (let k = 0; k < n; k++) { const a = (k + 0.5) / n * Math.PI * 2; P.box(Math.sin(a) * (R + 0.2), Math.cos(a) * (R + 0.2), 6.4, 0.9, -1, 6.4, { t: 'rim', rot: a, k }); }
  for (const [x, z] of [[-8.4, -10.6], [13.6, 3.8], [-10.8, 5.4], [4, 21.6], [21.4, 1.6], [16.2, -16], [-11, 19.4], [4.6, 11.6]]) P.spawn(x, z);
  // ---- the last twenty seconds: whatever reaches out of the small circle falls, the furthest first. Pieces with the same `at` go together.
  const reach = new Map(), key = b => (b.at ? b.at.join() : `${b.x},${b.z}`);
  for (const b of P.items) { const c = Math.abs(Math.cos(b.rot)), n = Math.abs(Math.sin(b.rot)); reach.set(key(b), Math.max(reach.get(key(b)) || 0, Math.hypot(Math.abs(b.x) + b.hx * c + b.hz * n, Math.abs(b.z) + b.hz * c + b.hx * n))); }
  for (const b of P.items) { const d = reach.get(key(b)); b.wave = b.t === 'rim' || d < RULES.small - 0.7 ? 0 : d > 21.5 ? 1 : d > 18 ? 2 : 3; }
  // stars: high places only. boxes: on the ground
  const top = (x, z, y) => ({ x, z, y: P.top(x, z, y) }), out = P.finish(), stars = [[MX, MZ + 0.7, NEST], [-2.6, -1, BRIDGE], [3.6, -4.3, FUNNEL], [-4.9, -4.9, ROOF], [5.3, 0.6, ROOF], [-11.8, -0.8, BOX], [5.2, -13.4, STACK], [1.6, -13.4, BOX], [11.7, -13.8, BOX], [-4.4, -13.5, ENGINE], [-18.2, -5.2, STACK], [-18.2, -1.2, BOX], [-14.4, 9.8, BOAT], [-7.4, 16.4, SHADE], [1.2, 17.2, SHADE], [11, 14.4, SHADE], [17.8, -1.6, CAB], [18.4, 6.4, BOX]].map(s => top(...s)),
    boxes = [[-14.6, -6.8], [14.2, -4.9], [6.4, 6.4], [-9.6, 12.6], [0, 4.4], [1.4, -10.6], [11.7, -12.4], [-9.2, 0.4], [-2, -3.4]].map(([x, z]) => top(x, z, 0));
  for (const s of [...stars, ...boxes]) { const on = P.items.find(b => Math.abs(s.x - b.x) <= b.hx && Math.abs(s.z - b.z) <= b.hz && Math.abs(b.y1 - s.y) < 0.02); s.wave = on ? on.wave : Math.hypot(s.x, s.z) > RULES.small - 1.5 ? 1 : 0; }
  const solids = P.items.filter(b => b.solid !== false).map(b => ({ x: b.x, z: b.z, hx: b.hx, hz: b.hz, rot: b.rot, y0: b.y0, y1: b.y1, tilt: b.tilt || 0, along: b.along, sign: b.sign || 0, wave: b.wave, t: b.t }));
  return { ...out, solids, pads: pads.map(p => ({ ...p, wave: P.items.find(b => b.pad && b.x === p.x && b.z === p.z).wave })), stars, boxes, podium: { x: 0, y: 0, z: 8.6, yaw: Math.PI, r: 2.8 }, layout };
}
