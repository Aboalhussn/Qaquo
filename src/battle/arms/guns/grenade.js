// «رمانة»: faceted dark ball canister split by an orange light band, clamped cap on top. Centred on the origin.
import * as THREE from 'three';
import { P, merge, block, box, INK, GRAPH, SLATE, STEEL, PALE, matte, satin, metal, glow } from './kit.js';
const HEAT = 0xff4d00;
// Eight-sided flat-faced turned shape: [radius, up] from the bottom.
const cut = (pts, colour, o = {}, seg = 8) => { const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg).rotateY(Math.PI / seg).toNonIndexed(); g.computeVertexNormals(); return P(g, colour, o); };
export default () => ({
  len: 0.15, muzzle: [0, 0, -0.07], fore: [0, 0, 0], recoil: [0, 0], moves: [], act() {},
  body: merge([
    cut([[0, -0.068], [0.034, -0.066], [0.062, -0.038], [0.069, -0.009], [0.063, -0.009]], SLATE, satin),
    cut([[0.062, -0.0095], [0.062, 0.0095]], HEAT, glow),
    cut([[0.063, 0.009], [0.069, 0.009], [0.062, 0.036], [0.036, 0.06], [0, 0.062]], INK, satin),
    ...[0, 1, 2, 3].map(i => P(box(0.022, 0.036, 0.01), i % 2 ? STEEL : PALE, { x: Math.sin(i * Math.PI / 2) * 0.066, z: Math.cos(i * Math.PI / 2) * 0.066, ry: i * Math.PI / 2, ...satin })), // clamps over the band
    cut([[0.026, 0.056], [0.026, 0.07], [0.018, 0.078], [0, 0.078]], STEEL, metal, 6),
    P(box(0.014, 0.007, 0.05), PALE, { y: 0.079, z: 0.018, rx: 0.12, ...satin }), P(box(0.014, 0.05, 0.007), PALE, { y: 0.055, z: 0.052, rx: -0.55, ...satin }), // lever
  ]),
});
