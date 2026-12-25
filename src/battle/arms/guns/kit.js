// The look shared by all guns: dark graphite and pale panels, crisp cut edges, one glowing accent colour each.
import * as THREE from 'three';
import { P, board, chunk } from '../parts.js';
export { P, merge, chunk, turn, pipe, rod, hose, donut, board } from '../parts.js';
export const INK = 0x1d2230, GRAPH = 0x2b3142, SLATE = 0x465069, STEEL = 0x8b95aa, PALE = 0xdfe4ee, HP = Math.PI / 2;
export const matte = { rough: 0.62 }, satin = { rough: 0.38, metal: 0.25 }, metal = { rough: 0.26, metal: 0.6 }, glow = { rough: 0.4, metal: 2 }; // metal 2 = the accent light, see toyMaterial
export const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
// Side view [[forward, up], ...] cut from a plate t thick, edges bevelled by b.
export const plate = (pts, t, colour, o = {}, b = 0.006) => P(board(pts, t, b), colour, o);
export const block = (w, h, d, colour, o = {}, c = 0.008) => P(chunk(w, h, d, c), colour, o);
