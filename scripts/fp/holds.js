// Where each hand goes on each weapon, for bake-grips.mjs. Metres in the space of the weapon: grip at the origin, muzzle towards -Z.
// at = where the middle of the palm touches · turn = [pitch, yaw, roll] in degrees on top of the usual way to hold · trigger = front of the trigger · thumb = where its pad should rest
// way (left hand): 'under' (palm up, default) or 'side' (like the right hand) · over = lies over the right hand · more = holds on moving parts, in the space of that part
const g = k => async () => { const m = (await import(`../../src/battle/arms/guns/${k}.js`)).default(true), d = (await import('../../src/battle/fp/details.js')).DETAILS[k]; return { ...m, fp: d?.solid?.() }; };
const R = (x, y, z, trigger, o = {}) => ({ at: [x, y, z], turn: [-13, -50, 0], trigger, thumb: [-0.027, 0.012, 0.002], wrap: true, pull: 0.02, ...o });
const under = (x, y, z, o = {}) => ({ at: [x, y, z], turn: [0, 32, -24], ...o }), side = (x, y, z, o = {}) => ({ way: 'side', at: [x, y, z], turn: [-6, 14, 0], ...o });
const FREE = { stay: 0.12, turn: 0.35 };
export const HOLDS = {
  pistol: { model: g('pistol'), R: R(0.012, -0.044, 0.066, [0, 0.026, -0.063], { thumb: [-0.031, 0.026, -0.012] }), L: side(-0.05, -0.045, -0.012, { over: true, turn: [-28, -8, 6], thumb: [-0.032, 0.022, -0.07], weight: { stay: 0.1, turn: 0.3 } }), more: { mag: { move: 1, ...under(0, -0.02, 0, { turn: [0, 40, -10], weight: FREE }) } } },
  sniper: { model: g('sniper'), R: R(0.013, -0.036, 0.071, [0, 0.014, -0.058]), L: under(-0.012, 0.055, -0.41), more: { mag: { move: 1, ...under(0, -0.074, 0, { weight: FREE }) } } },
  launcher: { model: g('launcher'), R: R(0.013, -0.036, 0.056, [0, 0.018, -0.063]), L: under(-0.012, 0.008, -0.455), more: { mag: { move: 2, ...under(0, -0.079, 0, { weight: FREE }) } } },
  shotgun: { model: g('shotgun'), R: R(0.013, -0.036, 0.056, [0, 0.018, -0.063]), L: under(-0.02, 0.024, -0.335) },
  shock: { model: g('shock'), R: R(0.013, -0.036, 0.056, [0, 0.018, -0.05]), L: under(-0.01, 0.003, -0.2), more: { mag: { move: 2, ...under(0, -0.0245, 0, { weight: FREE }) } } },
  rifle: { model: g('rifle'), R: R(0.013, -0.036, 0.054, [0, 0.012, -0.058]), L: under(-0.012, 0.042, -0.37), more: { mag: { move: 1, ...side(-0.017, -0.085, -0.03, { turn: [-20, 8, 0], weight: FREE }) } } },
  frost: { model: g('frost'), R: R(0.013, -0.036, 0.056, [0, 0.018, -0.05]), L: under(-0.012, 0.05, -0.46), more: { mag: { move: 1, ...under(0, -0.032, 0, { weight: FREE }) } } },
  ricochet: { model: g('ricochet'), R: R(0.013, -0.036, 0.061, [0, 0.028, -0.065]), L: side(-0.018, -0.018, -0.255, { turn: [-22, 16, 0] }), more: { mag: { move: 2, ...under(0, -0.032, 0.0, { weight: FREE }) } } },
  blade: { model: g('blade'), R: R(0.013, -0.036, 0.048, [0, 0.03, -0.065]), L: under(-0.02, 0.0, -0.285, { turn: [0, 30, -48] }), more: { mag: { move: 2, ...under(0, -0.086, 0, { weight: FREE }) } } },
  smg: { model: g('smg'), R: R(0.013, -0.036, 0.052, [0, 0.018, -0.058]), L: side(-0.017, -0.06, -0.112, { turn: [-8, 12, 0] }), more: { mag: { move: 1, ...side(-0.017, -0.13, 0.008, { turn: [-10, 12, 0], weight: FREE }) } } },
};
