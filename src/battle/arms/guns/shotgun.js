// placeholder
import { merge, block, GRAPH } from './kit.js';
export default () => ({ len: 0.9, muzzle: [0, 0.1, -0.54], fore: [0, 0.04, -0.3], recoil: [0.05, 0.04], body: merge([block(0.06, 0.1, 0.9, GRAPH, { y: 0.09, z: -0.1 })]), moves: [], act() {} });
