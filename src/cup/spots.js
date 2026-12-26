// Where the podium stands in every place: found with the maps' own collision numbers, then picked by eye with the real podium (740x360, both languages, the whole walk of the camera).
//   spotOf(kind, id) -> { x, y, z, yaw, back, side? }
// yaw: the podium's own turn about Y (root.rotation.y): its front, towards the camera, is (sin yaw, cos yaw), and the camera's walk starts at its own +x side.
// (Not the yaw of the war's people: those look along -Z at 0.) y: the foot of the round stage, a little above low ground where reeds, planks or grass stand.
// back: metres free in front for the camera, all the way from -2 to +38 degrees. side: -1 where the camera's walk must start at the -x side instead (a tent or a tree stands in the way).
// A mode with places of its own registers them with its places: addSpots('bomb', { yard: { x, y, z, yaw, back } }). Without that spotOf looks for the spot in the
// map itself (third argument: the arena, its `podium`), and last takes its middle.
const at = (x, y, z, yaw, back = 13) => ({ x, y, z, yaw, back });
const SPOTS = {
  race: { // on the road (nobody drives then), the start gate behind, on the side of it that has the sun in its face
    island: at(-240, 1.5, 92, 0), marsh: at(-224.9, 2, 212, 4.63), desert: at(-184.5, 3.1, 225.8, 4.3), fair: at(-215.7, 1.5, 181.6, 4.415), snow: at(20, 5.95, 237.6, 4.745),
  },
  war: {
    city: at(-198.5, 1.35, 157.5, 5.105),     // fountain, tea glass tower, mountain
    oldtown: { ...at(38.3, 1.19, 84.5, 5.105), side: -1 },   // old houses, sunflowers, windmill
    meadow: { ...at(274.8, 6.2, 207.8, 5.7), side: -1 }, // the red barn
    forest: at(-177.9, 5.15, -118.1, 5.105),  // the way to the lookout, tents
    mountain: at(174, 18.65, -58.1, 5.105),   // the cable car house
    ziggurat: at(-1, 0.26, 26, 0),            // the stairs of the temple
    marsh: at(13.4, 0.62, 1.4, 1.3),          // the end of the great reed hall
    station: { ...at(11, 0.06, -16.7, 1.96), bright: 1.8 },     // between wagon and footbridge, the platform's lights
    funfair: at(22.9, 7, -23, 2.356),         // on the roof, roller coaster and city lights
  },
  paint: {
    marsa: at(0.7, 2, 33, 4.32),              // dome, bridge, the old front
    alaab: at(8.4, 2, 22, 0.785),             // tents, big wheel, carousel
    thalj: at(2.7, 2.46, -23.55, 0.38),      // the station house
    sutooh: at(1.2, 3, 30.1, 4.5),            // dome and palms over the roofs
    ahwar: at(6.8, 0, -18.7, 2.356),          // the ribs of the reed hall
  },
};
const ok = s => !!s && [s.x, s.y, s.z, s.yaw].every(Number.isFinite);
export const addSpots = (kind, spots) => Object.assign(SPOTS[kind] ||= {}, spots);
export const hasSpot = (kind, id) => ok(SPOTS[kind]?.[id]);
export function spotOf(kind, id, map = null) {
  const s = SPOTS[kind]?.[id] || map?.podium; if (ok(s)) return { back: 12, ...s };
  if (Number.isFinite(map?.x) && Number.isFinite(map?.z)) return at(map.x, map.y || 0, map.z, 0, 9); return { ...(Object.values(SPOTS[kind] || {})[0] || at(0, 0, 0, 0, 9)) }; // a place nobody knows is played as the first one
}
