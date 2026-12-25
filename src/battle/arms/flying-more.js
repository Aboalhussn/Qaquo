// What leaves a weapon as a solid thing: the launcher's shell, the frost shard, the crescent blade, the grenade. Forward is -Z, one mesh each.
// Everything else (bolts, pellets, the ball of pressed air) is pure light, see glow.js.
import * as THREE from 'three';
import { P, merge, pipe, chunk } from './parts.js';
import { INK, GRAPH, STEEL, matte, satin, metal, glow } from './guns/kit.js';
import { grenadeModel } from './models.js';
import { crescent } from './guns/blade.js';
// Fat six sided shell: dark nose and tail, a burning belt between them, four small fins.
const shell = () => merge([
  P(pipe([[0, -0.12], [0.052, -0.12], [0.07, -0.09], [0.07, 0.0]], 8), GRAPH, { ...satin }),
  P(pipe([[0.064, 0.0], [0.064, 0.035]], 8), 0xff7a14, { ...glow }),
  P(pipe([[0.0, 0.035], [0.074, 0.035], [0.074, 0.075], [0.05, 0.13], [0.022, 0.155], [0, 0.155]], 8), INK, { ...satin }),
  P(pipe([[0, -0.124], [0.034, -0.124]], 8).rotateY(Math.PI).translate(0, 0, 0.248), 0xffa040, { ...glow }),
  ...[0, 1, 2, 3].map(i => P(chunk(0.012, 0.05, 0.07, 0.004).translate(0, 0.078, 0.09).rotateZ(i * Math.PI / 2 + Math.PI / 4), STEEL, { ...metal })),
]);
// Frost shard: three cut crystals grown together, one long, two short, their faces in different blues.
const spike = (r, tip, tail, seg = 5) => pipe([[0, -tail], [r, -tail * 0.35], [r * 0.8, tip * 0.45], [0, tip]], seg);
const shard = () => { const lit = [0xc9efff, 0x4db8f5, 0x8bdcff, 0x2f95e0, 0xeefaff], o = { rough: 0.3, by: (x, y, z, i) => lit[(i >> 1) % 5] };
  return merge([P(spike(0.048, 0.4, 0.2), 0xffffff, o), P(spike(0.03, 0.2, 0.17, 4).rotateY(-0.16).rotateX(0.12).translate(0.04, 0.02, 0.07), 0xffffff, o), P(spike(0.026, 0.13, 0.16, 4).rotateY(0.2).rotateX(-0.2).translate(-0.036, -0.022, 0.11), 0xffffff, o)]); };
let list; // by pool id
export const flying = () => (list ||= { 2: shell(), 5: grenadeModel().body, 7: shard(), 9: crescent() });
