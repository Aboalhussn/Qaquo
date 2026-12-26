// قاقو bomb mode ("القنبلة"): one minute, somebody holds a bomb and has to hand it to somebody else. Whoever holds it when it goes off
// loses the round, everybody else wins it. Numbers only; server, bots and browser all read this. Contract: README.md here.
export const RULES = {
  countdownMs: 3500,          // from "start" to the moment people can move (phones build the map meanwhile)
  countMs: 10000,             // everybody runs freely while it counts from ten, then the bomb is there
  fuseMs: 60000,              // one whole minute; handing it over never changes it
  endShowMs: 6500,            // the bang, the flight, the dance
  stunMs: 700,                // who just got the bomb stands still this long, so the giver gets away
  guardMs: 2400,              // and can't give it straight back for this long
  reach: 2.3, high: 1.8,      // handing over: the holder taps somebody this near (metres flat, metres of height), in sight and in front (FRONT)
  lockMs: 1000,               // in the last second the bomb sticks to the hand: nobody is blown up by something they could not see coming
  shrinkMs: 20000,            // the last 20 seconds: the outer pieces of the map fall in WAVES, a line on the ground closes in from map.r to `small`
  small: 15, wavesAt: [20000, 16500, 13000], warnMs: 2500, closeTo: 6000, // ms before the bang: each wave falls; pieces shake warnMs before; the line stands still from closeTo on
  throwMs: 10000,             // the last 10 seconds: a tap on somebody further away throws the bomb. A miss brings it back
  awayMs: 3000, leastMs: 10000, // a holder whose line is gone this long loses the bomb to somebody else, who gets at least leastMs
  fills: [0, 4, 6], defaultFill: 4, // rooms: computer players fill up to this many
  bots: [1, 2, 3, 4, 5], defaultBots: 5, // alone
};
// The more often it is played the harder it gets: alone the own rounds count, in a room the room's. layout: which pieces of the map are there.
// skill: 0..1 of the computer players; haste: how much faster a holder runs than the others.
export const LEVELS = [
  { id: 1, bombs: 1, skill: 0.2, layout: 'a', haste: 1.12 },
  { id: 2, bombs: 1, skill: 0.45, layout: 'a', haste: 1.1 },
  { id: 3, bombs: 1, skill: 0.65, layout: 'b', haste: 1.1 },
  { id: 4, bombs: 2, skill: 0.75, layout: 'b', haste: 1.1 },
  { id: 5, bombs: 2, skill: 0.95, layout: 'b', haste: 1.08 },
];
export const levelOf = n => LEVELS[Math.max(0, Math.min(LEVELS.length, Number.isInteger(n) ? n : 1) - 1)] || LEVELS[0];
export const bombsFor = (level, people) => (people < 3 ? 1 : levelOf(level).bombs); // two people always have one
export const FRONT = 1.25; // radians to each side of the look
export const THROW = { speed: 15, gravity: 11, up: 0.16, hit: 0.8, life: 1.25, backMs: 650, restMs: 900, eye: 1.35 }; // up: radians added to the aim; restMs after it is home again
// Stars lie on the high places, one point each. As many as `alive` at a time; a new one comes somewhere else after backMs. Holders can't take them.
export const STARS = { alive: 4, backMs: 2500, reach: 1.15 };
// Boxes on the ground with one thing in them; everybody carries one at most, one button uses it.
export const ITEMS = [
  { id: 1, key: 'push', name: 'دفعة', radius: 5, push: 11, lift: 4 },     // throws everybody around away
  { id: 2, key: 'spring', name: 'نطة عالية', jump: 13.6 },                 // straight up, about four metres
  { id: 3, key: 'smoke', name: 'دخان', radius: 3.6, ms: 6000 },            // a cloud to hide in: no name, no sign and no tap on who is inside
];
export const BOXES = { alive: 4, backMs: 7000, reach: 1.15 };
// How the map is `left` ms before the bang: how many waves have fallen and how far from the middle people can go. null = as built.
export function shape(left, r) {
  if (!(left < RULES.shrinkMs)) return null; let fallen = 0; for (const t of RULES.wavesAt) if (left <= t) fallen++;
  const u = Math.max(0, Math.min(1, (RULES.shrinkMs - left) / (RULES.shrinkMs - RULES.closeTo))); return { fallen, r: r + (RULES.small - r) * u };
}
// metres, seconds
export const BODY = { radius: 0.38, height: 1.75, low: 0.85, eye: 1.55, lowEye: 0.62, step: 0.42,
  run: 7.4, back: 0.8, crawl: 3, accel: 62, stop: 48, airAccel: 20, gravity: 23, fall: 1.12, cut: 1.9, jump: 8.5, coyote: 0.11, buffer: 0.15,
  slide: 10.4, slideDrag: 5.2, slideMin: 0.32, slideEnd: 4.4, slideFrom: 3.6, slideRest: 1.1, slideTurn: 2.4, slideTop: 13, // boost on the way in, speed lost per second on the flat, seconds before one can stand up, speed that ends it, speed needed, seconds between two boosts
  grab: 1.3, climb: 0.2, climbPer: 0.15 }; // grab: how far above the feet the hands catch an edge; seconds for the climb + per metre
// Bits in a runner's flags (0-255), sent in the normal car packet. The first four come from the player, the server sets the others.
export const BF = { AIR: 1, SLIDE: 2, CLIMB: 4, BOUNCE: 8, HOLD: 16, STUN: 32, OUT: 64 };
export const BOT_ID = 20;
