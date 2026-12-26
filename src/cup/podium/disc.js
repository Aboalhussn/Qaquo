// What the steps stand on: a round stage with a star carpet and small lamps. Its skirt goes a metre down, so it stands well on uneven ground.
// createDisc({ quality }) -> { root, U, free() }. Lit by the sun of the map it stands in.
import * as THREE from 'three';
import { Build, stuffMaterial, GLOW } from '../../paint/arena/build.js';
import { noiseTexture } from '../../paint/arena/textures.js';
import { starTips } from './trophy.js';
export const RADIUS = 3.5, TOP = 0.2;
const star = r => new THREE.Shape(starTips(r).map(p => new THREE.Vector2(...p))), slab = (shape, depth) => new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 4 }), CREAM = 0xf0d9b2, NAVY = 0x33408f, DEEP = 0x283372, GOLD = 0xf2b53a, TEAL = 0x16a79b;
export function starPlate(b, x, y, z, r, color, depth = 0.05, o = {}) { const g = slab(star(r), depth); b.geo(g, color, x, y, z, o); g.dispose(); }
export function createDisc({ quality = 'high' } = {}) {
  const low = quality === 'low', noise = noiseTexture(), U = { uNoise: { value: noise }, uTime: { value: 0 } }, b = new Build(), seg = low ? 40 : 72, flat = { rx: -Math.PI / 2 };
  const ring = (pts, color, o) => { const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), seg); b.geo(g, color, 0, 0, 0, o); g.dispose(); }, disc = (r, y, color) => { const g = new THREE.CircleGeometry(r, seg); b.geo(g, color, 0, y, 0, flat); g.dispose(); };
  ring([[RADIUS - 0.02, -1], [RADIUS - 0.02, 0.02]], 0xc9a072); ring([[RADIUS + 0.03, 0.02], [RADIUS + 0.03, 0.09]], TEAL); ring([[RADIUS - 0.02, 0.02], [RADIUS + 0.03, 0.02]], TEAL); ring([[RADIUS + 0.03, 0.09], [RADIUS - 0.03, 0.09]], TEAL);
  ring([[RADIUS - 0.03, 0.09], [RADIUS - 0.03, TOP - 0.02]], CREAM); ring([[RADIUS - 0.03, TOP - 0.02], [RADIUS - 0.05, TOP]], 0xfff1d2); disc(RADIUS - 0.05, TOP, CREAM);
  // the carpet: thin plates a few millimetres apart, so nothing flickers through a long lens
  disc(3.22, TOP + 0.006, DEEP); { const o = { ...flat }; starPlate(b, 0, TOP + 0.004, 0, 3.16, GOLD, 0.01, o); starPlate(b, 0, TOP + 0.006, 0, 3.02, NAVY, 0.016, o); starPlate(b, 0, TOP + 0.008, 0, 2.62, 0x8f3b62, 0.022, o); }
  const lamps = low ? 16 : 24, ball = new THREE.SphereGeometry(0.055, low ? 6 : 10, low ? 4 : 6); for (let i = 0; i < lamps; i++) { const a = (i + 0.5) / lamps * Math.PI * 2; b.geo(ball, i % 2 ? 0xfff0c0 : 0xffc45a, Math.sin(a) * (RADIUS - 0.14), TOP + 0.03, Math.cos(a) * (RADIUS - 0.14), { stuff: GLOW }); } ball.dispose();
  const mat = stuffMaterial(U, low), root = b.mesh(mat, { cast: true, name: 'stage' }); return { root, U, mat, free() { root.geometry.dispose(); mat.dispose(); noise.dispose(); } };
}
