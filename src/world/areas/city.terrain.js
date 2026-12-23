// Natural ground height of this area before the road, river and coast are cut in. Pure maths, no imports from layout.js.
// The city stands on level ground so that streets, plazas and foundations meet cleanly; the pavement meshes sit just above it.
export const height = (x, z) => 1.15;
const n = (x, z) => Math.sin(x * 0.11 + Math.sin(z * 0.07) * 1.7) * Math.cos(z * 0.09 - x * 0.03);
export const tint = (x, z, y, slope, roadDist) => (y < 0.95 && x < -240 ? 0xf0d795 : n(x, z) > 0.35 ? 0x86c948 : null);
