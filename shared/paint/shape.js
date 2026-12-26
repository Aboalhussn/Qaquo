// What a paint map is made of: plain boxes and ramps, whole metres where possible. One half is written down, the other is the same turned by half a circle, so both teams have the same way to go.
// A solid: { x0, x1, y0, y1, z0, z1, kind, paint, team?, ramp? }. ramp 'x+' 'x-' 'z+' 'z-' = the side to which the top rises, from yl up to y1. team = solid for the other team only.
const BARE = ['grate', 'rail', 'deck', 'back', 'gate'], FLIP = { 'x+': 'x-', 'x-': 'x+', 'z+': 'z-', 'z-': 'z+' };
export const S = (kind, x0, x1, z0, z1, y1, o = {}) => ({ kind, x0, x1, z0, z1, y0: o.y0 ?? -3, y1, paint: o.paint ?? !BARE.includes(kind), ...(o.ramp ? { ramp: o.ramp, yl: o.yl ?? 0 } : {}), ...(o.team !== undefined ? { team: o.team } : {}), tag: o.tag || kind });
export const turned = s => ({ ...s, x0: -s.x1, x1: -s.x0, z0: -s.z1, z1: -s.z0, ...(s.ramp ? { ramp: FLIP[s.ramp] } : {}), ...(s.team !== undefined ? { team: 1 - s.team } : {}) });
// The start of team 0: a deck 12 x 8 m around x, its far edge at z1, 1.5 m above a floor at y, behind a gate only its team can pass.
export const start = (x, z1, y) => [S('deck', x - 6, x + 6, z1 - 8, z1, y + 1.5, { y0: y }), S('gate', x - 6.2, x + 6.2, z1 - 8.2, z1, y + 7, { y0: y, team: 0 })];
// id as in shared/places/paint.js. water: lower than this = out. half: team 0's side, z > 0, it looks towards -z. mid: what is already the same after half a turn.
export function build({ id, water, box, mid = [], half }) {
  const deck = half.find(s => s.kind === 'deck'), x = (deck.x0 + deck.x1) / 2, z = deck.z1 - 4, y = deck.y1;
  return { id, water, box, solids: [...mid, ...half, ...half.map(turned)].map((s, i) => ({ id: i, ...s })),
    spawns: [[-3.5, z], [0, z - 1], [3.5, z]].flatMap(([a, b]) => [{ team: 0, x: x + a, y, z: b, yaw: 0 }, { team: 1, x: -x - a, y, z: -b, yaw: Math.PI }]) };
}
// Height of a solid's top at a place (inside its outline).
export function topAt(s, x, z) {
  if (!s.ramp) return s.y1; const a = s.ramp[0] === 'x' ? (x - s.x0) / (s.x1 - s.x0) : (z - s.z0) / (s.z1 - s.z0), k = Math.max(0, Math.min(1, a)); return s.yl + (s.y1 - s.yl) * (s.ramp[1] === '+' ? k : 1 - k);
}
export const inside = (s, x, y, z, e = 0) => x > s.x0 + e && x < s.x1 - e && z > s.z0 + e && z < s.z1 - e && y > s.y0 + e && y < topAt(s, x, z) - e;
