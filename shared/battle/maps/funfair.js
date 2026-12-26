// مدينة الألعاب: an amusement park of lights at night. A giant gumball machine in the middle, two raised walks that lead onto the roofs
// of the game halls, bumper cars under a roof, a crane game as big as a house and a heap of giant blocks to climb. Turned half around the middle.
import { Plan } from './plan.js';
export const DECK = 3.2, CAR = 0.3;
export default function funfair({ r }) {
  const P = new Plan({ id: 'funfair', r }), T = 0.24;
  P.drum(0, 0, 6.4, -0.3, 0.7, { t: 'stage', n: 9 }); P.drum(0, 0, 2.2, 0.3, 1.5, { t: 'gumbase' }); P.drum(0, 0, 1.85, 1.8, 0.75, { t: 'gumball' }); P.drum(0, 0, 2.5, 2.55, 2.85, { t: 'part' }); P.drum(0, 0, 1.9, 5.4, 0.8, { t: 'part' });
  P.pair(() => {
    for (const a of [0.55, 2.1]) { const x = Math.sin(a) * 4.9, z = Math.cos(a) * 4.9; P.box(x, z, 2.7, 0.55, 0.3, 1.05, { t: 'arc', rot: a, c: a > 1 ? 1 : 0 }); }
    // the raised walk, steps at both ends, the way over to the hall
    P.box(14, 0, 2.6, 23, DECK - T, T, { t: 'deck' }); P.box(18.55, 3, 6.5, 2.4, DECK - T, T, { t: 'deck', link: true });
    P.stairs(14, 11.5 + 0.4 * 10, 2.2, [0, -1], 0, DECK, { base: -0.3, open: 0.4, run: 0.4 }); P.stairs(14, -11.5 - 0.4 * 10, 2.2, [0, 1], 0, DECK, { base: -0.3, open: 0.4, run: 0.4 });
    for (const [x, a, b] of [[12.76, -11.4, -6.4], [12.76, -2.2, 3], [12.76, 6.4, 11.4], [15.24, -11.4, -4.6], [15.24, -1.2, 1.8], [15.24, 4.2, 11.4]]) P.box(x, (a + b) / 2, 0.12, b - a, DECK, 0.95, { t: 'rail' }); for (const z of [1.86, 4.14]) P.box(18.5, z, 5.8, 0.12, DECK, 0.95, { t: 'rail' });
    for (const x of [12.9, 15.1]) for (const z of [-10.8, -4, 3, 10.8]) P.box(x, z, 0.3, 0.3, -0.3, DECK - T + 0.3, { t: 'pole' }); P.box(14, 7.4, 1.5, 1.2, DECK, 0.95, { t: 'boxes' }); P.box(13.6, -7.8, 1.2, 1.2, DECK, 0.95, { t: 'boxes' });
    // the game hall: x 21.8..32.2, z -3..9, doors west, north and south, machines inside, a terrace on top
    const W = (x, z, w, d, y0 = -0.3, y1 = DECK - T) => P.box(x, z, w, d, y0, y1 - y0, { t: 'hall' }), top = 2.45;
    W(21.95, -1.9, 0.3, 2.2); W(21.95, 1.7, 0.3, 0.4); W(21.95, 6.9, 0.3, 4.2); W(21.95, 0.35, 0.3, 2.3, top); W(21.95, 3.35, 0.3, 2.9, top); W(21.95, 0.35, 0.3, 2.3, -0.3, 1.05); W(32.05, 3, 0.3, 12);
    W(23.4, -2.85, 2.9, 0.3); W(30, -2.85, 4.1, 0.3); W(26.4, -2.85, 3.1, 0.3, top); W(24, 8.85, 4.1, 0.3); W(30.6, 8.85, 2.9, 0.3); W(27.6, 8.85, 3.1, 0.3, top);
    P.box(27, 3, 10.4, 12, DECK - T, T, { t: 'terrace' }); for (const z of [-0.2, 4.6]) P.box(26.8, z + 0.8, 4.4, 1.5, -0.1, 2.0, { t: 'machines', n: 5 }); P.box(31.3, 3.2, 1.2, 5.4, -0.1, 2.0, { t: 'machines', n: 6, wall: true }); P.box(23, 7.85, 1.5, 1.5, -0.1, 1.15, { t: 'counter' });
    for (const [x, z, w, d] of [[21.86, -0.55, 0.12, 4.7], [21.86, 6.6, 0.12, 4.8], [24.6, -2.94, 5.4, 0.12], [30.1, -2.94, 4.2, 0.12], [24.4, 8.94, 5, 0.12], [30, 8.94, 4.4, 0.12], [32.14, 5.2, 0.12, 7.6]]) P.box(x, z, w, d, DECK, 0.95, { t: 'rail' });
    P.box(27, 3, 3, 3, DECK, 1.5, { t: 'dice' }); P.box(24, 6.6, 1.3, 1.3, DECK, 0.95, { t: 'boxes' }); P.box(30.4, 6.4, 1.6, 1.1, DECK, 0.95, { t: 'boxes' }); P.box(30, -0.6, 1.2, 1.2, DECK, 0.95, { t: 'boxes' });
    P.stairs(33.4, -6.2, 2.1, [0, 1], 0, DECK, { base: -0.3, open: 0.4 }); P.box(33.3, -0.6, 2.3, 3.6, DECK - T, T, { t: 'deck', land: true }); P.box(34.39, -0.6, 0.12, 3.6, DECK, 0.95, { t: 'rail' }); P.box(33.3, 1.14, 2.3, 0.12, DECK, 0.95, { t: 'rail' }); P.box(34.3, 1.0, 0.3, 0.3, -0.3, DECK - T + 0.3, { t: 'pole' });
    // bumper cars: a floor a hand high, a low wall with ways in, a roof on posts
    P.box(0, 25, 18, 11, -0.3, 0.3 + CAR, { t: 'arena' }); const L = (x, z, w, d) => P.box(x, z, w, d, 0, 1.15, { t: 'barrier' });
    for (const s of [-1, 1]) { L(s * 5.4, 19.7, 6.8, 0.4); L(s * 8.8, 21.1, 0.4, 2.5); L(s * 8.8, 28.9, 0.4, 2.8); L(s * 7.9, 30.3, 1.9, 0.4); for (const z of [19.7, 30.3]) P.box(s * 8.75, z, 0.5, 0.5, 0, 4.7, { t: 'post' }); P.box(s * 2.0, 19.7, 0.4, 0.4, 0, 4.7, { t: 'post' }); } L(0, 30.3, 8, 0.4); P.box(0, 25, 19, 12, 4.6, 0.6, { t: 'roof' }); P.box(0, 25.2, 0.7, 0.7, CAR, 4.4, { t: 'mast' });
    [[-5.4, 22.6, 0.5], [3.6, 22.4, -0.7], [6.2, 26.6, 1.3], [-2.6, 27.4, 1.9], [-6.4, 27, -0.3], [2.6, 27.8, 0.2]].forEach(([x, z, rot], k) => { P.box(x, z, 1.35, 2.0, CAR, 0.68, { t: 'bumper', rot, k }); P.box(x - Math.sin(rot) * 0.62, z - Math.cos(rot) * 0.62, 1.1, 0.42, CAR + 0.6, 0.4, { t: 'part', rot }); });
    // the crane game: a house of glass with two sides open, soft toys to hide behind
    P.box(-23.5, 23, 8, 7, -0.3, 0.6, { t: 'cranefloor' }); for (const [a, b] of [[-3.75, -3.25], [3.75, -3.25], [-3.75, 3.25], [3.75, 3.25]]) P.box(-23.5 + a, 23 + b, 0.5, 0.5, 0.3, 5.2, { t: 'cranepost' }); P.box(-23.5, 23, 8.6, 7.6, 5.5, 1.5, { t: 'cranetop' });
    P.box(-23.5, 26.25, 7, 0.16, 0.3, 5.2, { t: 'pane' }); P.box(-27.25, 24.6, 0.16, 2.8, 0.3, 5.2, { t: 'pane' }); P.box(-19.75, 21.3, 0.16, 3, 0.3, 5.2, { t: 'pane' });
    for (const [x, z, w, d, h, k] of [[-25.1, 24.15, 1.9, 1.7, 1.7, 0], [-21.6, 24.4, 1.5, 1.5, 1.2, 1], [-24.6, 20.9, 1.6, 1.3, 1.15, 2]]) { P.box(x, z, w, d, 0.3, h, { t: 'toy', k, solid: false }); P.box(x, z, w * 0.84, d * 0.84, 0.3, h * 0.5, { t: 'part' }); P.box(x, z, w * 0.56, d * 0.56, 0.3, h * 0.96, { t: 'part' }); }
    // giant blocks one can climb by jumping, another way to look down on the yard
    const B = (x, z, h, c, n = 1) => P.box(x, z, 1.7, 1.7, -0.1 + (n > 1 ? h - 0.85 + 0.1 : 0), n > 1 ? 0.85 : h + 0.1, { t: 'block', c });
    B(22, 18.2, 0.85, 0); B(23.7, 18.2, 0.85, 0); B(23.7, 19.9, 1.7, 1); B(25.4, 19.9, 1.7, 1); B(25.4, 21.6, 2.55, 2); B(23.7, 21.6, 2.55, 2); B(22, 21.6, 1.7, 3); B(20.3, 21.6, 0.85, 3); B(27.1, 21.6, 1.7, 4); B(27.1, 23.3, 0.85, 4);
    // giant machines, booths and carts between them
    P.box(9.6, 12.6, 2.8, 2.2, -0.2, 6.2, { t: 'giant', rot: 0.5, k: 0 }); P.box(-12.2, 15.2, 2.8, 2.2, -0.2, 6.2, { t: 'giant', rot: -0.7, k: 1 }); P.box(33.2, 13.6, 2.8, 2.2, -0.2, 6.2, { t: 'giant', rot: 1.95, k: 2 });
    P.box(-5.6, 13.4, 3.2, 1.6, -0.2, 1.3, { t: 'counter2' }); P.box(2.6, 14.6, 2.2, 1.2, -0.2, 2.85, { t: 'cart', k: 0 }); P.box(-18.4, 9.2, 3.2, 2.2, -0.2, 3.1, { t: 'booth', k: 0 }); P.box(-28.4, 13.2, 2.2, 3.2, -0.2, 3.1, { t: 'booth', k: 1 }); P.box(-34.2, 13.6, 1.2, 2.2, -0.2, 2.85, { t: 'cart', k: 1 });
    P.box(14, 22, 1.2, 3, -0.2, 1.3, { t: 'planter' }); P.box(15.6, 30, 3, 1.2, -0.2, 1.3, { t: 'planter' }); P.box(-14.4, 26, 1.2, 3, -0.2, 1.3, { t: 'planter' }); P.box(-9.4, 34, 3, 1.2, -0.2, 1.3, { t: 'planter' }); P.box(5.6, 34.2, 1.5, 1.5, -0.2, 1.35, { t: 'boxes' }); P.box(19, 12.2, 1.4, 1.4, -0.2, 1.35, { t: 'boxes' }); P.box(9, 4.4, 1.4, 1.4, -0.2, 1.35, { t: 'boxes' }); P.box(9.2, -5.4, 1.2, 2.4, -0.2, 1.3, { t: 'planter' }); P.box(18.4, -4.6, 1.8, 1.3, -0.2, 2.85, { t: 'cart', k: 2 }); P.box(26.4, -8.4, 3, 1.2, -0.2, 1.3, { t: 'planter' }); P.box(31, 27.4, 0, 0, 0, 0, { t: 'none', solid: false });
    P.spawn(12, 34.4).spawn(-5.5, 36.2).spawn(31.4, 20.4).spawn(-33.6, 18.4).spawn(37, 4, 0.15).spawn(-23.6, 29.4, -1.2);
    P.crate('ammo', 29, 2.2, 0).crate('ammo', -23, 22.6, CAR).crate('health', 0, 22.6, CAR).crate('balloon', 24.6, 21.6, 2.55);
  });
  P.items = P.items.filter(b => b.t !== 'none'); P.crate('ammo', 0, 3.6, 0.4);
  const n = 40; for (let k = 0; k < n; k++) { const a = (k + 0.5) / n * Math.PI * 2; P.box(Math.sin(a) * 40.4, Math.cos(a) * 40.4, 6.7, 1.7, -0.5, 6.3, { t: 'fence', rot: a, k }); }
  return P.finish();
}
