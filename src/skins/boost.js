// What a kart in a skin does when it boosts, drifts and shows off. Only looks: speeds and times never change, and the light at the pipes and on the road keeps the colour that tells which boost it is.
//   boostOf(of, n) -> the recipe, or null for the usual flame.   Drawn by src/race/render/fx-skins.js.
//   const show = createBoostShow(scene, { quality }); show.play(await makeModel('racer', of, n), of, n, 2.5); show.update(dt) every picture; show.clear(); show.dispose()
// A recipe:
//   flame    { form (fx-flames.js), a, b: colours, wide, long: times the usual, solid: 1 paints over what is behind, 0 only adds light }
//   from     [[x, y, z, size, length]] where the flames leave, when not at the pipes; both sides unless x = 0
//   ribbons  [{ kind (fx-ribbons.js), x, y, z, wide, life: seconds, a, b, tilt: 0 flat .. PI/2 upright, ground: lies on the road, rich: not on weak phones }]
//   trail    [{ pic (fx-pictures.js or SHAPE), rate a second, size, life, color, move, up, out, keep: how much of the kart's speed, fall, light, at: 'pipe' | 'wheel' | 'wide', rich }]
//   smoke    colour of the drift smoke;  bit: what flies among the drift sparks, in the colour of the level
//   show     legends: what flies for a trick, a rocket start (start) and the finish; trick: 'wing' | 'ring' | 'spring' | 'fountain'
import * as THREE from 'three';
import { createEffects } from '../race/render/effects.js';

const GOLD = 0xffc22e, CREAM = 0xfff4d8, WHITE = 0xffffff;
const NIGHT = { smoke: 0x4d4656, bit: { pic: 'chip', move: 'flip' }, flame: { form: 'needle', a: 0xff1730, b: 0xff5a2a, wide: 0.9, solid: 0.55 },
  ribbons: [{ kind: 'light', x: 0.52, y: 0.46, z: 0.9, wide: 0.07, life: 0.55, a: 0xff1226, b: 0xffc9b8 }, { kind: 'light', x: 0.26, y: 0.22, z: 1, wide: 0.035, life: 0.4, a: 0xff1226, b: 0xffb0a0, rich: true }],
  trail: [{ pic: 'streak', long: 0.05, rate: 30, size: [0.018, 0.032], life: [0.25, 0.45], color: [0xff2a3c, 0xff6a4a], light: 0.6, up: [-0.2, 0.9], fall: 0 }, { pic: 'chip', move: 'flip', rate: 7, size: [0.05, 0.08], life: [0.35, 0.55], color: [0xff2a3c, 0x3a3f52], up: [0.4, 1.8] }] };
const FALCON = { smoke: 0xfbe7bb, bit: { pic: 'feather', move: 'flip' }, flame: { form: 'wing', a: 0xffb31a, b: 0xe22436, solid: 0.95 },
  ribbons: [{ kind: 'barbs', x: 0.36, y: 0.42, z: 1.1, wide: 0.13, life: 0.5, a: 0xffb31a, b: 0xe22436 }],
  trail: [{ pic: 'feather', move: 'flip', rate: 20, size: [0.12, 0.19], life: [0.6, 0.95], color: [GOLD, GOLD, CREAM, 0xe8303c], up: [0.2, 1.7], out: 1.8, fall: 1.4, grow: 1 }, { pic: 'star', rate: 14, size: [0.05, 0.1], life: [0.3, 0.5], color: [0xffe07a], light: 0.5, rich: true }],
  show: [{ pic: 'feather', move: 'flip', size: [0.17, 0.26], life: [0.8, 1.2], color: [GOLD, CREAM, 0xe8303c, GOLD], fall: 2.4, drag: 2.2, grow: 1 }], trick: 'wing', start: 'wing' };
const SPRING = { smoke: 0xffd9e8, bit: { pic: 'petal', move: 'flip' }, from: [[0, 0.27, 0.95, 1.12, 0.95]], flame: { form: 'flower', a: 0xff5fa2, b: 0xffd23f, solid: 0.95 },
  ribbons: [{ kind: 'vine', x: 0.3, y: 0.26, z: 1, wide: 0.15, life: 0.6, a: 0x4fbf4a, b: 0xff8fc0 }],
  trail: [{ pic: 'petal', move: 'flip', rate: 26, size: [0.07, 0.12], life: [0.6, 1], color: [0xff8fbd, 0xffc4dc, WHITE, 0xd9a6ff], up: [0.2, 1.6], out: 1.6, fall: 1.2, grow: 1 }, { pic: 'butterfly', move: 'flap', rate: 6, size: [0.13, 0.18], life: [0.8, 1.2], color: [0xffc21f, 0x5fc4ff, 0xff8a3d], up: [0.8, 1.9], out: 1.8, fall: -0.6, grow: 1 }, { pic: 'blossom', rate: 6, size: [0.09, 0.13], life: [0.5, 0.8], color: [WHITE, 0xffe48a], grow: 1, rich: true }] };
const SPACE = { smoke: 0xcfd9ff, bit: { pic: 'planet', move: 'up' }, flame: { form: 'plume', a: 0xff9420, b: 0x3a6bff, solid: 0.6 }, from: [[0, 0.75, 1.02, 1.5, 0.95], [0.655, 0.755, 0.72, 0.72, 0.8]],
  ribbons: [{ kind: 'stars', x: 0.655, y: 0.72, z: 0.8, wide: 0.17, life: 0.6, a: 0x5a78ff, b: 0xffd76a }],
  trail: [{ pic: 'ring', rate: 7, size: [0.16, 0.2], life: [0.4, 0.55], color: [0x8fb4ff, 0xffb45a], light: 0.4, up: [0, 0], out: 0.01, keep: 0.8, fall: 0, grow: 3 }, { pic: 'star', rate: 24, size: [0.06, 0.13], life: [0.4, 0.7], color: [0xfff0a8, WHITE, 0x9fc0ff], light: 0.4, out: 1.4, fall: 0 }, { pic: 'planet', move: 'up', rate: 3.5, size: [0.12, 0.17], life: [0.6, 0.9], color: [0xffa23a, 0x7fe0d0, 0xc79bff], out: 1.6, fall: 0, grow: 1 }],
  show: [{ pic: 'planet', move: 'up', size: [0.16, 0.24], life: [0.7, 1.1], color: [0xffa23a, 0x7fe0d0, 0xc79bff, 0xff7fa8], fall: 0.5, grow: 1 }, { pic: 'star', size: [0.14, 0.26], life: [0.6, 0.9], color: [0xffe27a, WHITE, 0x8fb4ff], light: 0.3, fall: 0.5 }], trick: 'ring' };
const SNOW = { smoke: 0xe6f6ff, bit: { pic: 'flake' }, flame: { form: 'ice', a: 0x49b0f2, b: 0xd8f3ff, solid: 0.92 },
  ribbons: [{ kind: 'frost', x: 0.93, z: 1, wide: 0.3, life: 0.75, a: 0xa9e0ff, b: WHITE, ground: true }],
  trail: [{ pic: 'flake', rate: 20, size: [0.08, 0.15], life: [0.6, 1], color: [WHITE, 0xd4f0ff], up: [0.2, 1.6], out: 1.7, fall: 0.8, grow: 1 }, { pic: 'crystal', move: 'flip', rate: 8, size: [0.08, 0.14], life: [0.45, 0.75], color: [0x9fdcff, WHITE], up: [0.8, 2.4], fall: 6, grow: 1 }, { pic: 'puff', rate: 16, size: [0.14, 0.24], life: [0.35, 0.6], color: [0xf4fbff], alpha: 0.75, up: [0, 0.8], fall: 0, grow: 2.4 }] };
const MAMMOTH = { smoke: 0xb58a62, bit: { pic: 'tuft', move: 'flip' }, thump: 0xb0845c, flame: { form: 'breath', a: 0x2f9cff, b: 0xd6f1ff, wide: 1.2, solid: 0.85 },
  ribbons: [{ kind: 'tracks', x: 0.93, z: 0.9, wide: 0.24, life: 0.8, a: 0x5a3a26, b: 0x5a3a26, ground: true }],
  trail: [{ pic: 'puff', at: 'wheel', rate: 26, size: [0.2, 0.3], life: [0.45, 0.75], color: [0xb98c62, 0x9c7350], alpha: 0.7, up: [0.4, 1.2], out: 1.6, fall: -0.3, grow: 2.4 }, { pic: 'tuft', move: 'flip', rate: 11, size: [0.09, 0.14], life: [0.5, 0.8], color: [0x8a5634, 0xa86c42, 0x6a4028], up: [0.3, 1.8], out: 1.8, at: 'wide', fall: 2, grow: 1 }, { pic: 'crystal', rate: 13, size: [0.06, 0.12], life: [0.4, 0.7], color: [0x7fd0ff, 0xd8f4ff], up: [0, 1.4], fall: 3, grow: 1 }],
  show: [{ pic: 'crystal', move: 'flip', size: [0.16, 0.25], life: [0.7, 1.1], color: [0x6cc6ff, 0xc6eeff, WHITE], fall: 6, grow: 1 }, { pic: 'tuft', move: 'flip', size: [0.14, 0.2], life: [0.7, 1.1], color: [0x8a5634, 0xb57848], fall: 4, grow: 1 }], trick: 'fountain' };
const WEDDING = { smoke: 0xffe0ea, bit: { pic: 'heart', move: 'up' }, flame: { form: 'heart', a: 0xff3f7c, b: 0xffd3e2, wide: 1.05, solid: 0.93 },
  ribbons: [{ kind: 'bulbs', x: 0.55, y: 0.98, z: 0.85, wide: 0.17, life: 0.55, a: 0xff5f96, b: 0x8df04a, tilt: 0.6 }],
  trail: [{ pic: 'confetti', move: 'flip', rate: 32, size: [0.045, 0.075], life: [0.6, 1], color: [0xff5f96, GOLD, WHITE, 0x8df04a, 0x6fd0ff], up: [0.2, 2], out: 2, fall: 1.8, grow: 1 }, { pic: 'heart', move: 'up', rate: 8, size: [0.09, 0.14], life: [0.6, 0.9], color: [0xff4f86, 0xff8fb4], up: [0.6, 1.6], out: 1.4, fall: -0.4, grow: 1 }, { pic: 'can', rate: 4, size: [0.1, 0.13], life: [0.7, 1], color: [WHITE], up: [1.2, 2.6], out: 1.2, keep: 0.84, fall: 14, grow: 1 }] };
const NEON = { smoke: 0xa88cff, bit: { pic: 'bolt', move: 'up' }, flame: { form: 'neon', a: 0xff24c8, b: 0x21e6ff, solid: 0.25 },
  ribbons: [{ kind: 'neon', x: 0.5, y: 0.5, z: 0.95, wide: 0.1, life: 0.6, a: 0xff24c8, b: 0x21e6ff }, { kind: 'bars', x: 0.82, y: 0.42, z: 0.75, wide: 0.26, life: 0.45, a: 0x7dff2a, b: 0xff24c8, tilt: 0.9 }],
  trail: [{ pic: 'bolt', move: 'up', rate: 9, size: [0.1, 0.15], life: [0.4, 0.65], color: [0x9dff3a, 0xff4fd8, 0x4feaff], out: 1.7, fall: 0, grow: 1 }, { pic: 'streak', long: 0.04, rate: 20, size: [0.02, 0.034], life: [0.25, 0.4], color: [0x9dff3a, 0xff4fd8, 0x4feaff], light: 0.6, fall: 0 }],
  show: [{ pic: 'bolt', move: 'up', size: [0.16, 0.26], life: [0.6, 1], color: [0x9dff3a, 0xff4fd8, 0x4feaff], fall: 1, grow: 1 }, { pic: 'ring', size: [0.1, 0.16], life: [0.4, 0.7], color: [0xff4fd8, 0x4feaff, 0x9dff3a], light: 0.5, fall: 0, grow: 3 }], trick: 'ring' };
const SADU = { smoke: 0xf0c79a, bit: { pic: 'diamond' }, flame: { form: 'woven', a: 0xc4122c, b: 0xfff3de, wide: 0.75, solid: 0.95 },
  ribbons: [{ kind: 'sadu', x: 0, z: 1, wide: 0.42, life: 0.7, a: 0xb8142c, b: 0xe8641c, ground: true }],
  trail: [{ pic: 'diamond', move: 'flip', rate: 13, size: [0.09, 0.13], life: [0.5, 0.8], color: [0xe0263a, 0xff8a1f, CREAM], out: 1.5, fall: 1, grow: 1 }, { pic: 'tassel', move: 'up', rate: 7, size: [0.1, 0.14], life: [0.5, 0.8], color: [0xe0263a, 0xff8a1f, CREAM], up: [0.2, 1.4], out: 1.6, fall: 2, grow: 1 }] };
const CARAVAN = { smoke: 0xffe2a2, bit: { pic: 'coin', move: 'flip' }, flame: { form: 'genie', a: 0x12c2b0, b: 0x7a45f0, wide: 0.9, solid: 0.94 },
  ribbons: [{ kind: 'beads', x: 0.5, y: 0.7, z: 1.35, wide: 0.055, life: 0.6, a: GOLD, b: 0x19c5b4 }],
  trail: [{ pic: 'coin', move: 'flip', rate: 17, size: [0.09, 0.13], life: [0.7, 1.05], color: [0xffc42e, 0xffdc6a], up: [0.8, 2.4], out: 1.6, keep: 0.76, fall: 8, grow: 1 }, { pic: 'bead', rate: 9, size: [0.05, 0.075], life: [0.5, 0.8], color: [0x19c5b4, 0xff5a3c, 0x4f7bff], up: [0.6, 2], out: 1.6, fall: 7, grow: 1 }, { pic: 'curl', rate: 7, size: [0.13, 0.18], life: [0.5, 0.8], color: [0x55dccd, 0xa27cff], alpha: 0.85, up: [0.2, 1.2], fall: -0.5, grow: 1.9 }],
  show: [{ pic: 'coin', move: 'flip', size: [0.14, 0.2], life: [0.9, 1.3], color: [0xffc42e, 0xffdc6a], fall: 8, grow: 1 }, { pic: 'coin', move: 'flip', size: [0.12, 0.17], life: [0.8, 1.2], color: [0xffb31a], fall: 8, grow: 1 }, { pic: 'bead', size: [0.08, 0.12], life: [0.8, 1.1], color: [0x19c5b4, 0xff5a3c, 0x7a45f0], fall: 8, grow: 1 }], trick: 'spring' };
const CLASSIC = { smoke: 0xf4effc, bit: { pic: 'note', move: 'up' }, flame: { form: 'licks', a: 0xff6a1a, b: 0x9a63ff, wide: 1, long: 1.25, solid: 0.96 },
  ribbons: [{ kind: 'pin', x: 0.6, y: 0.3, z: 0.95, wide: 0.12, life: 0.55, a: 0xff7a1f, b: 0x9a63ff }],
  trail: [{ pic: 'record', move: 'flip', rate: 8, size: [0.13, 0.19], life: [0.6, 0.9], color: [0xff8a3a, 0xb58bff, 0xffe07a], up: [0.5, 1.7], out: 1.6, fall: 1.2, grow: 1 }, { pic: 'note', move: 'up', rate: 13, size: [0.09, 0.13], life: [0.5, 0.85], color: [0xc9a6ff, 0xffa24a, WHITE], up: [0.4, 1.5], out: 1.5, fall: -0.4, grow: 1 }] };
const KNIGHT = { smoke: 0xd3d8e6, bit: { pic: 'chip', move: 'flip' }, flame: { form: 'lance', a: 0xc6d2e6, b: 0x6a2ee6, wide: 0.72, long: 1.1, solid: 0.95 },
  ribbons: [{ kind: 'cloth', x: 0.42, y: 0.98, z: 0.95, wide: 0.13, life: 0.42, power: 0.86, a: 0x6a2ee6, b: 0xffb81f, tilt: 0.7 }],
  trail: [{ pic: 'chip', move: 'flip', rate: 12, size: [0.06, 0.1], life: [0.4, 0.65], color: [0xe6ecf8, 0xb8c4da], up: [0.4, 2.2], out: 1.7, fall: 6, grow: 1 }, { pic: 'streak', long: 0.05, rate: 34, size: [0.02, 0.036], life: [0.25, 0.45], color: [0xfff2c4, 0xcfe0ff], light: 0.5, up: [0.2, 2.6], out: 2.2, fall: 9 }, { pic: 'pennant', move: 'up', rate: 5, size: [0.12, 0.16], life: [0.5, 0.8], color: [0x8a55ff, GOLD], out: 1.5, fall: 0.5, grow: 1 }],
  show: [{ pic: 'pennant', move: 'up', size: [0.18, 0.26], life: [0.7, 1.1], color: [0x8a55ff, GOLD, 0xe6ecf8], fall: 2, grow: 1 }, { pic: 'chip', move: 'flip', size: [0.1, 0.16], life: [0.6, 1], color: [0xe6ecf8, 0xffd76a], fall: 5, grow: 1 }], trick: 'wing' };
// [of][n - 1], of = the order of shared/skins/racers.js
const LIST = [[NIGHT, FALCON], [SPRING, SPACE], [SNOW, MAMMOTH], [WEDDING, NEON], [SADU, CARAVAN], [CLASSIC, KNIGHT]];
export const boostOf = (of, n) => LIST[of]?.[n - 1] ?? null;

// The same effects behind a kart that stands still on a stage: what they leave on the road flows away behind it. They follow the kart's root however it is turned or scaled.
export function createBoostShow(parent, { quality = 'high', speed = 9 } = {}) {
  const box = new THREE.Group(), back = new THREE.Matrix4(), nobody = new THREE.PerspectiveCamera(), env = { ground: () => ({ x: 0, y: 0, z: 0, i: 0 }) }; box.name = 'boost-show'; box.matrixAutoUpdate = false; parent.add(box);
  let fx = null, left = 0, car = null, state = null, events = [];
  const show = {
    get playing() { return left > -1.6; },
    // Boosts for so many seconds; n = 0 shows the usual flame. The last bits are gone about 1.5 s later.
    play(model, of, n, seconds = 2.4) {
      show.clear(); const look = boostOf(of, n), q = new THREE.Quaternion(); car = model.root; left = seconds;
      const k = { id: 0, position: new THREE.Vector3(), quaternion: q, heading: 0, travel: 0, speed, grounded: true, respawn: 0, spin: 0, hint: 0, vy: 0, airTime: 0, surface: 'road', push: { x: 0, z: 0 }, drift: { on: false, side: 0, level: 0 }, boost: { time: seconds, mult: 1.4, kind: 'item' } };
      state = { karts: [k], views: new Map([[0, { position: k.position, group: { quaternion: q }, model: { rig: model.rig }, boost: look }]]) }; events = [{ type: 'boost', kart: 0, kind: look?.show ? 'rocket' : 'item' }];
      fx = createEffects({ scene: box, camera: nobody, env, quality, skins: true, eyes: [{ id: -1, camera: nobody }] }); fx.still(new THREE.Vector3(0, 0, -speed)); show.update(0);
    },
    update(dt) {
      if (!fx) return; left -= dt; if (left < -1.6) return show.clear();
      const k = state.karts[0]; k.boost.time = Math.max(0, left); if (left <= 0) k.boost.kind = null;
      car.updateWorldMatrix(true, false); parent.updateWorldMatrix(true, false); box.matrix.multiplyMatrices(back.copy(parent.matrixWorld).invert(), car.matrixWorld); box.matrixWorldNeedsUpdate = true;
      fx.update(dt, state, state.views, events, 0); if (dt > 0) events = [];
    },
    clear() { fx?.dispose(); fx = car = state = null; left = -9; },
    dispose() { show.clear(); box.removeFromParent(); },
  };
  return show;
}
