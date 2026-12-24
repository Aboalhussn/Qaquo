// The paint arena "مرسى دجلة": plain boxes and ramps, whole metres where possible. One half is written down, the other is the same turned by half a circle, so both teams have the same way to go.
// A solid: { x0, x1, y0, y1, z0, z1, kind, paint, team?, ramp? }. ramp 'x+' 'x-' 'z+' 'z-' = the side to which the top rises, from yl up to y1. team = solid for the other team only.
const S = (kind, x0, x1, z0, z1, y1, o = {}) => ({ kind, x0, x1, z0, z1, y0: o.y0 ?? -3, y1, paint: o.paint ?? !['grate', 'rail', 'deck', 'back', 'gate'].includes(kind), ...(o.ramp ? { ramp: o.ramp, yl: o.yl ?? 0 } : {}), ...(o.team !== undefined ? { team: o.team } : {}), tag: o.tag || kind });
const HALF = [ // team 0's side, z > 0; it starts at z 43 and looks towards -z
  S('floor', -18, 18, 24, 47, 2, { tag: 'plaza' }), S('deck', -6, 6, 39, 47, 3.5, { y0: 2 }), S('floor', -26, 12, 10, 24, 0, { tag: 'field' }),
  S('floor', -26, -18, 24, 42, 0, { tag: 'flank' }), S('floor', -26, -18, 42, 47, 2, { tag: 'landing' }), S('ramp', -26, -18, 34, 42, 2, { y0: 0, ramp: 'z+', yl: 0 }),
  S('ramp', -4, 4, 17, 24, 2, { y0: 0, ramp: 'z+', yl: 0 }), S('floor', 12, 18, 8, 21, 2.4, { tag: 'balcony' }), S('floor', 12, 18, 21, 24, 2, { tag: 'balconyFoot' }), S('ramp', 12, 18, 21, 24, 2.4, { y0: 2, ramp: 'z-', yl: 2 }),
  S('grate', 4, 12, 10, 12.5, 2.4, { y0: 2.28 }),
  S('back', -26.5, 18.5, 47, 49, 9), S('rail', -26.5, -26, -10, 47, 1.1, { tag: 'rail' }), S('rail', 17.75, 18, 27, 47, 3, { y0: 2 }), S('rail', -26.5, -26, 34, 47, 3.1, { y0: 1.1 }),
  S('ramp', 4, 9, -2, 2, 1.6, { y0: 0, ramp: 'x-', yl: 0 }),
  S('container', -21, -14, 12, 14.5, 2.6, { y0: 0 }), S('crate', -14, -11, 3, 6, 1.4, { y0: 0 }), S('crate', -22, -19, 1.5, 4, 1.4, { y0: 0 }), S('crate', -22, -20.5, 2, 3.5, 2.6, { y0: 1.4 }), S('wall', -24, -20, 22.5, 23.5, 2.2, { y0: 0 }),
  S('crate', 6, 8.5, 17.5, 20, 1.3, { y0: 0 }), S('wall', -12, -7, 30, 31, 3.4, { y0: 2 }), S('crate', 8, 11, 29, 32, 3.6, { y0: 2 }), S('block', -17, -13, 25, 28, 4.4, { y0: 2 }), S('crate', 13, 15, 10, 12, 3.7, { y0: 2.4 }),
  S('gate', -6.2, 6.2, 38.8, 47, 9, { y0: 2, team: 0 }),
];
const MID = [S('floor', -26, 26, -10, 10, 0, { tag: 'mid' }), S('block', -4, 4, -4, 4, 1.6, { y0: 0 }), S('tower', -1.25, 1.25, -1.25, 1.25, 4.6, { y0: 1.6 })];
const FLIP = { 'x+': 'x-', 'x-': 'x+', 'z+': 'z-', 'z-': 'z+' };
export const turned = s => ({ ...s, x0: -s.x1, x1: -s.x0, z0: -s.z1, z1: -s.z0, ...(s.ramp ? { ramp: FLIP[s.ramp] } : {}), ...(s.team !== undefined ? { team: 1 - s.team } : {}) });
export const MAP = {
  id: 'marsa', name: 'مرسى دجلة', water: -2.1, // lower than this = in the river, out
  box: { x0: -26, x1: 26, z0: -47, z1: 47 },
  solids: [...MID, ...HALF, ...HALF.map(turned)].map((s, id) => ({ id, ...s })),
  spawns: [[-3.5, 43], [0, 42], [3.5, 43]].flatMap(([x, z]) => [{ team: 0, x, y: 3.5, z, yaw: 0 }, { team: 1, x: -x, y: 3.5, z: -z, yaw: Math.PI }]),
};
// Height of a solid's top at a place (inside its outline).
export function topAt(s, x, z) {
  if (!s.ramp) return s.y1; const a = s.ramp[0] === 'x' ? (x - s.x0) / (s.x1 - s.x0) : (z - s.z0) / (s.z1 - s.z0), k = Math.max(0, Math.min(1, a)); return s.yl + (s.y1 - s.yl) * (s.ramp[1] === '+' ? k : 1 - k);
}
export const inside = (s, x, y, z, e = 0) => x > s.x0 + e && x < s.x1 - e && z > s.z0 + e && z < s.z1 - e && y > s.y0 + e && y < topAt(s, x, z) - e;
