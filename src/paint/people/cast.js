// Who is in the cast. data: made by scripts/people/bake.mjs. mats: other colours for the same body.
import zain from './zain.data.js';
import sama from './sama.data.js';
const fur = (o, a, b, g = 0.12) => ({ ...o, a, b: b ?? a, g, k: 1 });
export const CAST = {
  zain: { data: zain, accent: 0xffa114 }, sama: { data: sama, accent: 0x5b36ff },
  // Until they have bodies of their own (a softshell turtle and a marsh cat), these two are relatives in other colours.
  jad: { data: zain, accent: 0x5b36ff, iris: { ...zain.iris, c: 0xff9420 }, mats: { fur: fur({}, 0x5b6373, 0xf1f4f6), lid: fur({}, 0x4d5464, 0xe2e7ea), brow: fur({}, 0x262b38), whisk: { a: 0x2c3140, g: 0.35, k: 3 }, shorts: { a: 0xb9a27c, b: 0x8a7656, g: 0.1, k: 0 }, cord: { a: 0xff5a4d, g: 0.4, k: 3 }, lace: { a: 0xff5a4d, g: 0.3, k: 3 }, label: { a: 0xff5a4d, g: 0.5, k: 3 }, badge: { a: 0xff5a4d, g: 0.95, k: 3 } } },
  dima: { data: sama, accent: 0xffa114, iris: { ...sama.iris, c: 0x35aee6 }, mats: { skin: fur({}, 0xa83f5b, 0xfff0e0, 0.16), lid: fur({}, 0x8e334d, 0xf0dccb), brow: fur({}, 0x5c1c33), tailC: { a: 0xa83f5b, b: 0xd8637c, g: 0.6, k: 2 }, skirt: { a: 0xfff1dc, b: 0xdcc8ae, g: 0.12, k: 0 }, under: { a: 0x222a52, b: 0x1b2242, g: 0.08, k: 0 }, tuft: fur({}, 0xfff3e2, 0xffc46b, 0.3) } },
};
