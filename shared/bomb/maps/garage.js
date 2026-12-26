// كراج العلاوي: a small bus station in the middle of Baghdad. The hall with its half open shutters, an old red double decker, coaches side by side, shades over the platforms, a scaffold, and over it all the clock tower, ten metres high. x to the right, z towards the south. Layout 'b' takes the easy ways away.
import { Plan } from '../../battle/maps/plan.js';
import { RULES } from '../config.js';
export const R = 25, ROOF = 3.4, OFFICE = 6, BUS = 4.3, COACH = 2.75, VAN = 2.05, SHADE = 2.9, BALCONY = 7.2, TOP = 9.8, TX = -3.6, TZ = -3; // TX, TZ: the tower
export default function garage(layout) {
  const P = new Plan({ id: 'garage', r: R }), hard = layout === 'b', pads = []; P.extra.pads = pads;
  const box = (x, z, w, d, y, h, t, o = {}) => P.box(x, z, w, d, y, h, { t, ...o }), pad = (x, z, v, y = 0) => { box(x, z, 1.7, 1.7, y - 0.2, 0.6, 'tyres', { pad: true }); pads.push({ x, y: y + 0.4, z, r: 0.95, v }); };
  // a ramp: the top rises by `up` from one end to the other. dir: which way is up
  const ramp = (x, z, w, len, y0, y1, dir, t, o = {}) => { const alongX = !!dir[0]; return P.box(x, z, alongX ? len : w, alongX ? w : len, Math.min(y0, y1) - (o.thick ?? 0.25), Math.abs(y1 - y0) / 2 + (o.thick ?? 0.25), { t, ...o, dir, tilt: Math.abs(y1 - y0) / 2, along: alongX ? 'x' : 'z', sign: alongX ? Math.sign(dir[0]) : Math.sign(dir[1]) }); };
  // ---- the hall: 13 x 9, two shutters half down to slide under, two open doors, counters inside. A hatch in the roof right over the counter: up from it, or down into it
  box(-2.95, 0, 7.1, 9, ROOF - 0.35, 0.35, 'roof'); box(4.75, 0, 3.5, 9, ROOF - 0.35, 0.35, 'roof'); box(1.8, -2.85, 2.4, 3.3, ROOF - 0.35, 0.35, 'roof'); box(1.8, 2.85, 2.4, 3.3, ROOF - 0.35, 0.35, 'roof');
  for (const [x, z] of [[-6.2, -4.2], [6.2, -4.2], [-6.2, 4.2], [6.2, 4.2]]) box(x, z, 0.6, 0.6, -0.3, ROOF - 0.05, 'column');
  for (const s of [-1, 1]) { box(-4.3, s * 4.25, 3.2, 0.35, -0.3, ROOF - 0.05, 'hallwall'); box(4.3, s * 4.25, 3.2, 0.35, -0.3, ROOF - 0.05, 'hallwall'); box(0, s * 4.25, 5.4, 0.25, 1, ROOF - 1.35, 'shutter', { dir: [0, s] }); for (const e of [-1, 1]) box(e * 6.25, s * 2.9, 0.35, 2, -0.3, ROOF - 0.05, 'hallwall'); }
  box(1.6, 0, 3.4, 0.9, -0.2, 1.25, 'counter'); box(-3.6, 1.4, 0.8, 2.2, -0.2, 0.7, 'bench'); box(4.6, 2.6, 2.2, 0.8, -0.2, 0.7, 'bench');
  // on the roof: the office, the big sign, coolers and a tank as steps
  box(-3.6, 2.3, 4.6, 3.4, ROOF, OFFICE - ROOF, 'office'); box(1.7, 4.3, 5.4, 0.3, ROOF, 1.25, 'sign', { dir: [0, 1] }); box(5.2, 1.9, 1.5, 0.9, ROOF, 0.8, 'cooler');
  if (!hard) { P.drum(0.6, -2.05, 0.8, ROOF, 2.4, { t: 'tank' }); box(2.1, -2.05, 1.3, 1.3, ROOF, 1.2, 'cooler'); } else box(3.4, -2.05, 1.3, 1.3, ROOF, 1.2, 'cooler'); // 0.8 m to the side of the chute: a body fits through
  // ---- the clock tower: a shaft up through the hall, a balcony all around, a roof on four posts. It stands to the end
  box(TX, TZ, 2.2, 2.2, -0.3, BALCONY, 'shaft'); box(TX, TZ, 4.2, 4.2, BALCONY - 0.25, 0.25, 'balcony'); for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(TX + u * 1.2, TZ + v * 1.2, 0.26, 0.26, BALCONY, TOP - 0.3 - BALCONY, 'post', { at: [TX, TZ] }); box(TX, TZ, 3, 3, TOP - 0.3, 0.3, 'towertop');
  ramp(1.9, -4.2, 1.4, 6.8, ROOF, BALCONY, [-1, 0], 'chute', { thick: 0.2, hang: true }); // sliding down from the balcony, straight on over the beam
  // stairs on the east side, the baggage chute on the west side
  if (!hard) P.stairs(7.9, 4.6, 2, [0, -1], 0, ROOF, { base: -0.3, rise: 0.31, run: 0.44 }); else { box(7.7, 1.6, 1.9, 1.9, -0.2, 1.75, 'crates'); box(7.7, -0.3, 1.9, 1.7, -0.2, 2.55, 'crates'); }
  ramp(-9.95, 1.6, 2.1, 6.9, 0, ROOF, [1, 0], 'chute');
  // kerbs where the side of a ramp or a stair is as high as a knee: who falls down beside it stands on them and steps over, instead of ending half inside
  const kerb = (x, z, w, d, h, at, dir) => box(x, z, w, d, -0.2, h + 0.2, 'kerb', { at, dir }); for (const s of [-1, 1]) kerb(-12.33, 1.6 + s * 1.2, 0.95, 0.4, 0.3, [-9.95, 1.6], [0, s]); if (!hard) kerb(9.05, 4.2, 0.4, 0.72, 0.42, [7.9, 3.94], [1, 0]);
  // ---- the red double decker in the north with a van beside it, and the way over to the hall
  box(-3, -14.6, 10.6, 2.7, 0.35, BUS - 0.35, 'redbus', { dir: [1, 0] }); box(5.6, -14.2, 4.6, 2, 0.3, VAN - 0.3, 'van', { dir: [1, 0], tint: 0 }); box(-3, -14.6, 9.6, 2.2, -0.2, 0.55, 'under', { of: 'redbus' }); box(5.6, -14.2, 4, 1.7, -0.2, 0.5, 'under', { of: 'van' });
  box(1.7, -11.5, 1.5, 1.5, -0.2, 1.4, 'crates'); if (!hard) ramp(-0.4, -8.9, 1.5, 9, ROOF, BUS, [0, -1], 'plank', { thick: 0.18, at: [-3, -14.6] }); else ramp(-0.4, -7.1, 0.9, 5.4, ROOF, ROOF + 0.5, [0, -1], 'plank', { thick: 0.18, at: [-3, -14.6] });
  box(-11.2, -13.6, 1.6, 1.6, -0.2, 2.4, 'crates');
  // ---- the melon truck in the north east: van, truck, crates, scaffold, beam, hall, bus: one round over everything
  box(12.2, -13.4, 1.7, 2.1, 0.35, VAN - 0.3, 'truckcab', { dir: [-1, 0], at: [14.6, -13.4] }); box(15.3, -13.4, 4.5, 2.1, 0.35, 0.85, 'truckbed', { dir: [-1, 0], at: [14.6, -13.4] }); box(15.9, -13.4, 2.8, 1.8, 1.2, 0.75, 'melons', { at: [14.6, -13.4] }); box(14.4, -13.4, 5.6, 1.7, -0.2, 0.55, 'under', { of: 'truck', at: [14.6, -13.4] }); box(16.6, -8.6, 1.6, 1.6, -0.2, 1.7, 'crates');
  // ---- coaches in the west: two side by side, a gap to jump; a van between them and the hall
  box(-14.8, -3.4, 2.4, 8.4, 0.35, COACH - 0.35, 'coach', { dir: [0, 1], tint: 0 }); box(-19.4, -2.2, 2.4, 8.4, 0.35, COACH - 0.35, 'coach', { dir: [0, -1], tint: 1 }); box(-14.8, -3.4, 2, 7.6, -0.2, 0.55, 'under', { of: 'coach' }); box(-19.4, -2.2, 2, 7.6, -0.2, 0.55, 'under', { of: 'coach' });
  box(-14.8, -11.1, 2, 4.6, 0.3, VAN - 0.3, 'van', { dir: [0, 1], tint: 1 }); box(-14.8, -11.1, 1.7, 4, -0.2, 0.5, 'under', { of: 'van' }); box(-17.1, -6.2, 2.2, 1.3, -0.2, 1.3, 'bags'); box(-12.2, 7, 1.7, 1.7, -0.2, 1.5, 'crates');
  box(-10.1, -4.2, 2, 4.6, 0.3, VAN - 0.3, 'van', { dir: [0, -1], tint: 3 }); box(-10.1, -4.2, 1.7, 4, -0.2, 0.5, 'under', { of: 'van' });
  if (!hard) box(-17.1, 0.4, 2.6, 0.9, COACH - 0.16, 0.16, 'plank', { at: [-19.4, -2.2] });
  // ---- shades over the platforms in the south; one can run along their tops and slide under the baggage belt
  for (const [x, w] of [[-9, 6], [-0.6, 6.4], [7.6, 5.6]]) { box(x, 14.6, w, 3, SHADE - 0.18, 0.18, 'shade', { tint: x < -5 ? 0 : x < 3 ? 1 : 2 }); for (const s of [-1, 1]) box(x + s * (w / 2 - 0.35), 14.6, 0.24, 0.24, -0.3, SHADE + 0.1, 'pole', { at: [x, 14.6] }); }
  box(-9, 14.6, 2.6, 0.8, -0.2, 0.7, 'bench', { at: [-9, 14.6] }); box(-0.6, 14.6, 3.5, 0.8, 0.95, 0.35, 'belt', { at: [-0.6, 14.6] }); for (const s of [-1, 1]) box(-0.6 + s * 1.65, 14.6, 0.25, 0.7, -0.2, 1.2, 'beltleg', { at: [-0.6, 14.6] });
  box(-15.4, 12.2, 3.2, 2.2, -0.2, 2.35, 'teahouse', { dir: [0, -1] }); box(3.7, 12, 1.4, 1.4, -0.2, 1.3, 'bags'); if (!hard) box(3.6, 14.6, 2.8, 0.8, SHADE - 0.16, 0.16, 'plank', { at: [7.6, 14.6] });
  box(-5, 19.6, 4.6, 2, 0.3, VAN - 0.3, 'van', { dir: [-1, 0], tint: 2 }); box(-5, 19.6, 4, 1.7, -0.2, 0.5, 'under', { of: 'van' }); box(2.6, 19.4, 1.8, 1.8, -0.2, 1.4, 'crates');
  // ---- the scaffold in the east: two decks, a ramp from the ground, a beam to the hall in line with the tower's chute
  const SC = [17.1, -0.5]; for (const [x, z] of [[15.6, -4.8], [15.6, 3.8], [18.6, -4.8], [18.6, 3.8], [15.6, -0.5], [18.6, -0.5]]) box(x, z, 0.16, 0.16, -0.3, 5.4, 'pipe', { at: SC });
  box(17.1, -0.5, 3.2, 8.8, 2.3, 0.14, 'deck'); box(17.1, -2.6, 3.2, 4.6, 4.7, 0.14, 'deck', { at: SC }); ramp(17.1, 7.7, 1.8, 7.6, 0, 2.44, [0, -1], 'plank', { thick: 0.16, at: SC }); for (const s of [-1, 1]) kerb(17.1 + s * 1.05, 9.72, 0.4, 1.35, 0.3, SC, [s, 0]);
  box(11, -4.2, 9.2, hard ? 0.5 : 0.9, ROOF - 0.18, 0.18, 'beam', { at: SC }); box(17.9, 2.4, 1.1, 1.1, 2.44, 0.95, 'crates', { at: SC });
  // ---- taxis in the south east, one on the lift with just enough room to slide under
  box(15.2, 13.6, 4.2, 1.9, 1.15, 1.25, 'taxi', { dir: [-1, 0], tint: 0 }); for (const s of [-1, 1]) box(15.2 + s * 1.5, 13.6, 0.4, 1.5, -0.2, 1.35, 'lift', { at: [15.2, 13.6] }); box(19.2, 16.8, 4.2, 1.9, 0.25, 1.2, 'taxi', { dir: [-1, 0], tint: 1 }); box(19.2, 16.8, 3.8, 1.6, -0.2, 0.5, 'under', { of: 'taxi' }); box(11.4, 17.6, 1.4, 1.4, -0.2, 1.4, 'bags');
  box(9.4, 8.4, 2.6, 0.7, -0.2, 1.1, 'barrier'); box(-8.4, -9.4, 0.7, 3, -0.2, 1.1, 'barrier'); box(9.2, -7.8, 1.5, 1.5, -0.2, 1.35, 'bags'); for (const [x, z, w, d] of [[-8.4, 8.7, 3.6, 0.7], [11.6, 3.4, 0.7, 3.4]]) { box(x, z, w, d, 0.95, 0.4, 'gatebar'); for (const s of [-1, 1]) box(x + (w > d ? s * 1.8 : 0), z + (w > d ? 0 : s * 1.7), w > d ? 0.3 : 0.6, w > d ? 0.6 : 0.3, -0.2, 1.55, 'gatepost', { at: [x, z] }); }
  // ---- tyres that throw people up: behind the bus onto it, between coaches and tea house, beside the stairs onto the hall
  pad(-5.4, -18.2, 12.4); pad(-19, 6.2, 11.8); if (!hard) pad(9.9, 5.8, 11.6);
  // the wall of the station all around
  const n = 26; for (let k = 0; k < n; k++) { const a = (k + 0.5) / n * Math.PI * 2; P.box(Math.sin(a) * (R + 0.2), Math.cos(a) * (R + 0.2), 6.4, 0.9, -1, 6.4, { t: 'rim', rot: a, k }); }
  for (const [x, z] of [[-7.8, -11.8], [9.9, 1], [-9.4, 5], [3, 22], [20.8, 9.4], [19.6, -10], [-9.6, 18], [-2, 9.4]]) P.spawn(x, z);
  // ---- the last twenty seconds: whatever reaches out of the small circle falls, the furthest first. Pieces with the same `at` go together.
  const reach = new Map(), key = b => (b.at ? b.at.join() : `${b.x},${b.z}`);
  for (const b of P.items) { const c = Math.abs(Math.cos(b.rot)), n = Math.abs(Math.sin(b.rot)); reach.set(key(b), Math.max(reach.get(key(b)) || 0, Math.hypot(Math.abs(b.x) + b.hx * c + b.hz * n, Math.abs(b.z) + b.hz * c + b.hx * n))); }
  for (const b of P.items) { const d = reach.get(key(b)); b.wave = b.t === 'rim' || d < RULES.small - 0.9 ? 0 : d > 21.5 ? 1 : d > 18 ? 2 : 3; }
  // stars: high places only. boxes: on the ground, about as far from each other as from the middle
  const top = (x, z, y) => ({ x, z, y: P.top(x, z, y) }), out = P.finish(), stars = [[TX, TZ, TOP], [-5.2, -3, BALCONY], [-4.6, 2.6, OFFICE], [5.4, -1.6, ROOF], [-7, -14.6, BUS], [0.6, -14.6, BUS], [-14.8, -5.6, COACH], [-19.4, 0.6, COACH], [17.1, -3.4, 4.84], [16.4, 1, 2.44], [-9, 14, SHADE], [7.6, 14, SHADE], [15.2, 13.6, 2.4], [-15.4, 12.2, 2.15], [-0.6, 14, SHADE], [11, -4.2, ROOF], [-10.1, -4.2, VAN], [12.2, -13.4, VAN + 0.05]].map(s => top(...s)),
    boxes = [[-12.2, -9], [10.6, -10.4], [9.4, 11.4], [-10.6, 11.6], [0.4, 6.4], [2.6, -7.4], [13.4, 0], [-12.4, -2.4], [-1, 0]].map(([x, z]) => top(x, z, 0));
  for (const s of [...stars, ...boxes]) { const on = P.items.find(b => Math.abs(s.x - b.x) <= b.hx && Math.abs(s.z - b.z) <= b.hz && Math.abs(b.y1 - s.y) < 0.02); s.wave = on ? on.wave : Math.hypot(s.x, s.z) > RULES.small - 1.5 ? 1 : 0; }
  const solids = P.items.filter(b => b.solid !== false).map(b => ({ x: b.x, z: b.z, hx: b.hx, hz: b.hz, rot: b.rot, y0: b.y0, y1: b.y1, tilt: b.tilt || 0, along: b.along, sign: b.sign || 0, wave: b.wave, t: b.t }));
  return { ...out, solids, pads: pads.map(p => ({ ...p, wave: P.items.find(b => b.pad && b.x === p.x && b.z === p.z).wave })), stars, boxes, podium: { x: 0, y: 0, z: 8.6, yaw: Math.PI, r: 2.8 }, layout };
}
