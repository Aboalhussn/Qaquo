// Where each hand goes on the six paint weapons, read by bake-paint-grips.mjs. Same words as holds.js of the war weapons: metres in the space of the weapon, grip at the origin, muzzle towards -Z.
// The roller and the brush turn in a joint: their left hand (more.L) is written in the space of the shaft and rides on it.
import { model } from '../../src/paint/arms/models.js';
const list = g => { if (!g.index) { const n = g.attributes.position.count; g = g.clone(); g.setIndex(Array.from({ length: n }, (_, i) => i)); } return g; };
const m = id => async () => { const M = model(id, false); return { body: list(M.body), moves: M.arm ? [{ geo: list(M.arm), at: [0, 0, 0] }] : [] }; };
const R = (x, y, z, trigger, o = {}) => ({ at: [x, y, z], turn: [-13, -50, 0], trigger, thumb: [-0.029, 0.014, 0.002], wrap: true, pull: 0.02, ...o });
const under = (x, y, z, o = {}) => ({ at: [x, y, z], turn: [0, 32, -24], ...o });
export const HOLDS = {
  sprayer: { model: m(0), R: R(0.013, -0.036, 0.056, [0, 0.026, -0.066]), L: under(-0.012, 0.018, -0.215) },
  roller: { model: m(1), skip: [0], R: R(0.013, -0.036, 0.056, [0, 0.026, -0.066]), more: { L: { move: 0, ...under(-0.012, -0.034, -0.27) } } },
  charger: { model: m(2), R: R(0.013, -0.036, 0.056, [0, 0.026, -0.066]), L: under(-0.012, 0.036, -0.262) },
  blaster: { model: m(3), R: R(0.013, -0.036, 0.056, [0, 0.026, -0.068]), L: under(-0.014, 0.004, -0.224) },
  brush: { model: m(4), skip: [0], R: R(0.013, -0.036, 0.056, [0, 0.026, -0.062]), more: { L: { move: 0, ...under(-0.006, -0.022, -0.262, { turn: [0, 28, -30] }) } } },
  bucket: { model: m(5), R: R(0.013, -0.036, 0.056, [0, 0.026, -0.066]), L: under(-0.012, -0.022, -0.196) },
};
