// معمل الحلويات: a sweets factory under a glass roof. In the middle the mixing tower with its round gallery, a syrup pipe to slide down to the copper pots, an oven one slides through, the shop, a silo, trays of baklava on their stands, a tall stand of three trays, a belt. x to the right, z towards the south. Layout 'b' takes the easy ways away.
import { Plan } from '../../battle/maps/plan.js';
import { RULES } from '../config.js';
export const R = 25, LID = 3.2, GALLERY = 6.85, TOP = 9.45, TX = 0, TZ = -2.5, SHOP = [-9.4, 1.5], ROOF = 3.1, OVEN = [9.2, -3.4], OVENTOP = 2.6, DECK = 4.6, STAND = [17.4, 3.4], SILO = [-17.6, -8.8]; // TX, TZ: the tower
export default function sweets(layout) {
  const P = new Plan({ id: 'sweets', r: R }), hard = layout === 'b', pads = []; P.extra.pads = pads;
  const box = (x, z, w, d, y, h, t, o = {}) => P.box(x, z, w, d, y, h, { t, ...o }), pad = (x, z, v, tint) => { box(x, z, 1.7, 1.7, -0.2, 0.6, 'jelly', { pad: true, tint }); pads.push({ x, y: 0.4, z, r: 0.95, v }); };
  // a ramp: the top rises by `up` from one end to the other. dir: which way is up
  const ramp = (x, z, w, len, y0, y1, dir, t, o = {}) => { const alongX = !!dir[0]; return P.box(x, z, alongX ? len : w, alongX ? w : len, Math.min(y0, y1) - (o.thick ?? 0.25), Math.abs(y1 - y0) / 2 + (o.thick ?? 0.25), { t, ...o, dir, tilt: Math.abs(y1 - y0) / 2, along: alongX ? 'x' : 'z', sign: alongX ? Math.sign(dir[0]) : Math.sign(dir[1]) }); };
  // something round: the solid is a little larger than the drawing at its corners and a little smaller between them, so that nobody's eyes get into the copper
  const drum = (x, z, r, y, h, o = {}) => { const n = o.n || (r < 2.6 ? 3 : 5), k = P.items.length; P.drum(x, z, r * (n < 3 ? 1.2 : n < 5 ? 1.06 : 1.02), y, h, { ...o, n }); for (const b of P.items.slice(k)) b.round = r; };
  const kerb = (x, z, w, d, h, at, dir) => box(x, z, w, d, -0.2, h + 0.2, 'kerb', { at, dir });
  // ---- the mixing tower: a copper vat with a lid, a neck, a gallery all around, a roof on four posts. It stands to the end
  drum(TX, TZ, 2.2, -0.3, LID + 0.3, { t: 'vat' }); drum(TX, TZ, 1.15, LID, GALLERY - 0.25 - LID, { t: 'shaft' }); drum(TX, TZ, 2.9, GALLERY - 0.25, 0.25, { t: 'balcony' });
  for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(TX + u * 1.2, TZ + v * 1.2, 0.24, 0.24, GALLERY, TOP - 0.28 - GALLERY, 'post', { at: [TX, TZ] }); drum(TX, TZ, 2.05, TOP - 0.28, 0.28, { t: 'towertop' });
  ramp(TX, -8.75, 1.5, 7, 2.6, GALLERY, [0, 1], 'chute', { thick: 0.2, hang: true, tint: 0 }); // the syrup pipe: from the gallery down to the big pot, on two posts
  for (const e of [-1, 1]) box(TX + e * 0.65, -8.1, 0.14, 0.14, -0.3, 4.95, 'strut', { at: [TX, -8.75] });
  box(-4.7, -5.7, 1.6, 1.6, -0.2, 1.7, 'crates');
  // ---- the oven in the east: a low arch from mouth to mouth, a chimney on it; stairs beside it
  { const [x, z] = OVEN; for (const s of [-1, 1]) box(x + s * 1.625, z, 1.35, 3.6, -0.3, OVENTOP + 0.3, 'ovenside', { s }); box(x, z, 1.9, 3.6, 1.05, OVENTOP - 1.05, 'gatebar', { oven: true }); box(x + 1.2, z - 1.05, 1.5, 1.5, OVENTOP, 1.8, 'chimney'); }
  if (!hard) P.stairs(12.4, 1.2, 1.8, [0, -1], 0, OVENTOP, { base: -0.3, rise: 0.31, run: 0.44 }); else box(12.35, -3.4, 1.7, 1.9, -0.2, 1.5, 'crates');
  if (!hard) for (const s of [-1, 1]) kerb(12.4 + s * 1.1, 0.55, 0.4, 0.72, 0.42, [12.4, 0.54], [s, 0]);
  // ---- the steel deck behind the oven, with the second pipe down to the ground
  { const at = [5.9, -7.9]; box(at[0], at[1], 3.8, 3.4, DECK - 0.16, 0.16, 'deck'); for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(at[0] + u * 1.75, at[1] + v * 1.55, 0.18, 0.18, -0.3, DECK + 0.14, 'pipe', { at }); }
  ramp(11.4, -8.3, 1.6, 7.2, 0, DECK, [-1, 0], 'chute', { tint: 1 }); for (const s of [-1, 1]) kerb(14.05, -8.3 + s * 0.95, 0.95, 0.4, 0.3, [11.4, -8.3], [0, s]);
  // ---- the shop in the west: a counter with scales, a shutter half down, two open doors; on its roof the sign and a sweets box as big as a room
  { const [x, z] = SHOP; box(x, z, 7, 6, ROOF - 0.3, 0.3, 'roof'); for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(x + u * 3.2, z + v * 2.7, 0.6, 0.6, -0.3, ROOF, 'column');
    for (const e of [-1, 1]) { box(x + e * 2.4, z + 2.8, 1.2, 0.3, -0.3, ROOF, 'hallwall', { dir: [0, 1] }); box(x + e * 2.15, z - 2.8, 1.7, 0.3, -0.3, ROOF, 'hallwall', { dir: [0, -1] }); box(x + 3.3, z + e * 1.8, 0.3, 1.4, -0.3, ROOF, 'hallwall', { dir: [1, 0] }); } box(x - 3.3, z, 0.3, 4.9, -0.3, ROOF, 'hallwall', { dir: [-1, 0], long: true });
    box(x, z + 2.8, 3.6, 0.24, 1, ROOF - 1.3, 'shutter', { dir: [0, 1] }); box(x - 0.5, z + 0.1, 3.2, 0.85, -0.2, 1.2, 'counter');
    box(x, z + 2.8, 5.8, 0.3, ROOF, 1.3, 'sign', { dir: [0, 1] }); box(x + 2.3, z - 1.4, 2.2, 2.2, ROOF, 1.9, 'giftbox', { tint: 0 });
    ramp(x, z + 3.42, 6.6, 0.92, 2.36, 2.72, [0, -1], 'awning', { thick: 0.08 }); }
  // ---- the pots in the north, one lid after the other
  for (const [x, z, r, h, k] of [[0, -14.3, 2, 2.5, 0], [-5.05, -14.7, 1.6, 1.6, 1], [-9.4, -12.6, 1.9, LID, 2], [5.2, -15.3, 1.7, 1.9, 3]]) drum(x, z, r, -0.3, h + 0.3, { t: 'pot', tint: k, rot: k * 0.3 });
  { const at = [10.8, -14.9]; box(at[0], at[1], 3.8, 2.6, 2.75, 0.2, 'rack'); for (const u of [-1, 1]) for (const v of [-1, 1]) box(at[0] + u * 1.75, at[1] + v * 1.15, 0.2, 0.2, -0.3, 3.1, 'pole', { at }); } box(16.2, -13, 2.2, 2.2, -0.2, 2.1, 'giftbox', { tint: 1 });
  // ---- the silo in the west with a hill of sugar sacks against it
  drum(...SILO, 1.9, -0.3, 5.5, { t: 'silo' }); box(-17.6, -6.05, 3.2, 3.5, -0.2, 3.2, 'sacks', { at: SILO }); box(-17.6, -3.25, 3.2, 2.1, -0.2, 1.8, 'sacks', { at: SILO });
  // ---- round trays on their stands in the south west: baklava, zlabia, baklava
  for (const [x, z, r, y, k] of [[-17.6, 5.8, 2, 3.2, 0], [-12.4, 11.2, 1.9, 2.4, 1], [-7.2, 14.8, 2, 3, 2]]) { drum(x, z, r, y - 0.22, 0.22, { t: 'tray', tint: k }); box(x, z, 0.5, 0.5, -0.3, y + 0.1, 'pole', { stem: true }); }
  if (!hard) ramp(-11.9, 6.9, 1.1, 4.8, 2.4, ROOF, [0, -1], 'plank', { thick: 0.16, at: [-12.4, 11.2] });
  // ---- the tall stand of three trays in the east
  { const [x, z] = STAND; for (const [r, y, k] of [[2.65, 2.2, 0], [1.85, 4.25, 1], [1.1, 6.3, 2]]) drum(x, z, r, y - 0.2, 0.2, { t: 'tier', tint: k, rot: 0.2 * k }); box(x, z, 0.6, 0.6, -0.3, 6.4, 'pole', { tall: true }); }
  if (!hard) box(14.1, -1.9, 1.6, 0.9, OVENTOP - 0.16, 0.16, 'plank', { at: STAND });
  // ---- the belt in the south with the packing machine at its end; boxes ready to go
  { const at = [15.4, 13.4]; box(9.6, 13.4, 8.4, 1.2, 0.95, 0.35, 'belt', { at }); for (const x of [5.75, 9.6]) box(x, 13.4, 0.3, 1, -0.2, 1.2, 'beltleg', { at }); box(at[0], at[1], 3.2, 2.8, -0.2, 2.7, 'machine', { dir: [-1, 0] }); } box(19.3, 9.7, 2, 2, -0.2, 1.9, 'giftbox', { tint: 2 }); box(3.2, 19.4, 2, 2, -0.2, 1.7, 'giftbox', { tint: 3 }); box(-3.6, 19.8, 3.6, 1.9, -0.2, 1.6, 'cart', { dir: [1, 0] });
  // rolling pins on two blocks: slide under or climb over
  for (const [x, z, w, d] of [[7.2, 7.2, 3.6, 0.6], [-4.7, -9.9, 3.4, 0.6], [19.4, -3.9, 0.6, 3.4], [-14.6, 16.4, 3.4, 0.6]]) { box(x, z, w, d, 0.95, 0.45, 'gatebar'); for (const s of [-1, 1]) box(x + (w > d ? s * (w / 2 - 0.1) : 0), z + (w > d ? 0 : s * (d / 2 - 0.1)), w > d ? 0.35 : 0.7, w > d ? 0.7 : 0.35, -0.2, 1.35, 'gatepost', { at: [x, z] }); }
  // baskets of dates, sacks, a trough of dough
  for (const [x, z] of [[4.4, 3.2], [-4.2, 3.6], [-14.6, -13.6], [9.8, 18.6]]) drum(x, z, 0.72, -0.2, 1.25, { t: 'basket', n: 2 }); box(-5.4, -20, 3.4, 1.3, -0.2, 1.05, 'trough'); box(9.6, -20, 2.4, 1.7, -0.2, 1.6, 'sacks'); box(-19.2, 11.4, 1.8, 2.2, -0.2, 1.6, 'sacks');
  // ---- jellies that throw people up, each beside a way people run anyway: onto the steel deck, onto the shop's roof and the tray in the west, onto the middle tray of the tall stand
  pad(3.1, -11, 14.8, 0); pad(-15, 4.4, 13.4, 1); pad(13.9, 5.2, 15, 2);
  // the wall of the hall all around
  const n = 26; for (let k = 0; k < n; k++) { const a = (k + 0.5) / n * Math.PI * 2; P.box(Math.sin(a) * (R + 0.2), Math.cos(a) * (R + 0.2), 6.4, 0.9, -1, 6.4, { t: 'rim', rot: a, k }); }
  for (const [x, z] of [[-8.6, -8.4], [11.6, 4.6], [-15.4, 1.6], [6.4, 20.6], [21.2, 6.6], [20.4, -9.4], [-9.8, 19.2], [-1.4, 14.8]]) P.spawn(x, z);
  // ---- the last twenty seconds: whatever reaches out of the small circle falls, the furthest first. Pieces with the same `at` go together.
  const reach = new Map(), key = b => (b.at ? b.at.join() : `${b.x},${b.z}`);
  for (const b of P.items) { const c = Math.abs(Math.cos(b.rot)), n = Math.abs(Math.sin(b.rot)); reach.set(key(b), Math.max(reach.get(key(b)) || 0, Math.hypot(Math.abs(b.x) + b.hx * c + b.hz * n, Math.abs(b.z) + b.hz * c + b.hx * n))); }
  for (const b of P.items) { const d = reach.get(key(b)); b.wave = b.t === 'rim' || d < RULES.small - 0.6 ? 0 : d > 21.5 ? 1 : d > 18 ? 2 : 3; }
  // stars: high places only. boxes: on the ground, about as far from each other as from the middle
  const top = (x, z, y) => ({ x, z, y: P.top(x, z, y) }), out = P.finish(), stars = [[TX, TZ, TOP], [-2.1, -1.6, GALLERY], [1.5, -0.4, GALLERY], [-1.6, -2.1, LID], [-7.1, 0.1, 5], [-11.4, 2.2, ROOF], [7.8, -2.6, OVENTOP], [10.4, -4.45, 4.4], [5.2, -8.4, DECK], [0, -14.8, 2.5], [-9.4, -12.6, LID], [-17.6, -8.8, 5.2], [-18, 6.6, 3.2], [-6.6, 15.4, 3], [18.6, 3.4, 4.25], [17.4, 3.4, 6.3], [15.4, 13.4, 2.5], [10.8, -14.9, 2.95]].map(s => top(...s)),
    boxes = [[-9.6, -4.4], [9.2, -11.4], [11.8, 9.6], [-6.6, 9.8], [0.2, 4.4], [3.6, -6.2], [15.6, -4.6], [-14.6, -0.9], [-8, -0.2]].map(([x, z]) => top(x, z, 0));
  for (const s of [...stars, ...boxes]) { const on = P.items.find(b => Math.abs(s.x - b.x) <= b.hx && Math.abs(s.z - b.z) <= b.hz && Math.abs(b.y1 - s.y) < 0.02); s.wave = on ? on.wave : Math.hypot(s.x, s.z) > RULES.small - 1.5 ? 1 : 0; }
  const solids = P.items.filter(b => b.solid !== false).map(b => ({ x: b.x, z: b.z, hx: b.hx, hz: b.hz, rot: b.rot, y0: b.y0, y1: b.y1, tilt: b.tilt || 0, along: b.along, sign: b.sign || 0, wave: b.wave, t: b.t }));
  return { ...out, solids, pads: pads.map(p => ({ ...p, wave: P.items.find(b => b.pad && b.x === p.x && b.z === p.z).wave })), stars, boxes, podium: { x: 0, y: 0, z: 8.6, yaw: Math.PI, r: 2.8 }, layout };
}
