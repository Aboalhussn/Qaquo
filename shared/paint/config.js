// قاقو paint mode ("حرب الصبغ"): two teams paint the ground, the one with more floor at the end wins. Numbers only; server, bots and browser all read this.
export const RULES = {
  minutes: [2, 3, 5], defaultMinutes: 3, sizes: [1, 2, 3], defaultSize: 3, // size: each team is filled up to this many with computer players
  countdownMs: 5000, endShowMs: 7500,        // endShow: whistle, the map from above, the two shares
  hp: 100, regenAfterMs: 1000, regenStand: 12.5, regenDive: 100, foePaintDps: 18, foePaintFloor: 60, // life comes back slowly on foot and in a second while hidden in the own paint; // standing in the other colour hurts slowly, never below foePaintFloor
  respawnMs: 5000, safeMs: 2200,
  tank: 100, refillStand: 10, refillDive: 34,  // percent of the tank per second: about ten seconds on foot, three in the paint
  special: { need: 220, loseOnOut: 0.5, lastMinute: 1.4 }, // need: square metres painted; in the last minute the bar fills faster
  leap: { readyMs: 1300, flyMs: 2200, height: 16 }, // jump to a team mate from the map
};
export const TEAMS = [{ id: 0, name: 'العنبري', color: 0xffa114, dark: 0xc56a00 }, { id: 1, name: 'النيلي', color: 0x5b36ff, dark: 0x3517c0 }];
// speeds in m/s. dive = hidden in the own colour; crawl = the dive shape on bare ground
export const BODY = { radius: 0.42, height: 1.75, eye: 1.5, step: 0.45, run: 6.2, foePaint: 1.7, foeJump: 0.8, dive: 11.6, climb: 7.5, crawl: 2.6, diveHeight: 0.45, accel: 46, airAccel: 18, gravity: 24, jump: 8.2,
  cut: 2.5, float: 0.62, fall: 1.12, coyote: 0.11, buffer: 0.14, wallSlide: 3.4, spin: 10.8, spinJump: 0.84, spinMs: 220, spinSafeMs: 450, spinArmour: 30 } /* foeJump: how much of a jump is left in the other colour; cut: gravity while rising after the key is let go; float: around the top while it is held; fall: on the way down; spin: a jump out of a fast swim straight into another direction keeps its speed; spinMs after the turn it still works, and for spinSafeMs it takes spinArmour off one hit */;
// kind: auto = held fire; roll = held fire paints under the drum while walking, a press throws a fan; charge = hold and let go; burst = pops in the air.
// once: a throw hurts each person only once, however many of its drops meet them. tail: the shot smears backwards along its way, so a row of shots makes one stroke.
// far: [from, to, damage]: metres from the shot at which its damage starts to sink, and where it reaches the last number.
// range is where a level shot starts to fall; r = radius of the paint where it lands; drip = radius of the drops under its way, every dripGap metres.
export const WEAPONS = [
  { id: 0, key: 'sprayer', name: 'رشاش الصبغ', kind: 'auto', rate: 10, ink: 1, speed: 34, range: 11, drop: 26, spread: 0.075, airSpread: 0.19, dmg: 36, far: [9, 14, 18], r: 0.6, drip: 0.44, dripGap: 10, tail: [[0.6, 0.8], [1.05, 0.5]], walk: 4.6, life: 1.6, special: 'storm' },
  { id: 1, key: 'roller', name: 'الرولة', kind: 'roll', rate: 1.6, ink: 8.5, rollInk: 1.6, rollWidth: 2.1, rollSpeed: 6.5, rollFast: 7.9, rollFastMs: 1500, rollDmg: 125, pellets: 9, speed: 17, range: 3.4, drop: 26, spread: 0.42, airSpread: 0.07, airReach: 1.4, dmg: 150, once: true, far: [3.2, 6.2, 35], r: 0.85, drip: 0, dripGap: 0, walk: 5, life: 1.4, windupMs: 330, airWindupMs: 430, special: 'slam' },
  { id: 2, key: 'charger', name: 'قنّاص الصبغ', kind: 'charge', rate: 2, ink: 18, inkMin: 2.5, chargeMs: 1000, airCharge: 0.34, keepMs: 1250, speed: 110, range: 27, rangeMin: 10, drop: 40, spread: 0, airSpread: 0, dmg: 160, dmgMin: 40, dmgPart: 80, r: 1.15, drip: 0.43, dripGap: 0.66, walk: 1.8, life: 0.7, zoom: 46, special: 'rush' },
  { id: 3, key: 'blaster', name: 'القاذف', kind: 'burst', rate: 1.2, ink: 9.5, speed: 26, range: 9.5, drop: 6, spread: 0.01, airSpread: 0.09, dmg: 125, splash: 2.6, splashDmg: 70, splashEdge: 50, r: 1.32, drip: 0.46, dripGap: 1.05, tail: [[1.0, 0.7]], walk: 3.1, life: 0.42, special: 'shield' },
  // The brush is a narrow, fast drum with quick throws; the bucket throws one heavy wave in an arc, also over cover.
  { id: 4, key: 'brush', name: 'الفرشة', kind: 'roll', rate: 5.8, ink: 2.8, rollInk: 0.75, rollWidth: 1.3, rollSpeed: 8.8, rollDmg: 28, pellets: 5, speed: 15, range: 2.6, drop: 26, spread: 0.3, airSpread: 0.3, dmg: 34, once: true, r: 0.68, drip: 0, dripGap: 0, walk: 5.6, life: 1.2, windupMs: 0, special: 'slam' },
  { id: 5, key: 'bucket', name: 'السطل', kind: 'slosh', rate: 1.65, ink: 8.5, pellets: 4, lift: 0.3, speed: 14, range: 2, drop: 21, spread: 0.04, airSpread: 0.09, dmg: 70, once: true, r: 0.92, drip: 0.5, dripGap: 1.1, walk: 4.6, life: 1.8, special: 'storm' },
];
export const BOMB = { id: 8, key: 'bomb', name: 'قنبلة صبغ', ink: 70, speed: 13.5, drop: 22, fuseMs: 1000, kill: 3, splash: 5.2, dmg: 180, splashDmg: 30, r: 3.1, restMs: 1000, cooldownMs: 500, life: 4 }; // inside kill: out; from there to splash: splashDmg. restMs: the tank does not fill this long after a throw
export const SPECIALS = {
  storm: { key: 'storm', name: 'غيمة الصبغ', throwSpeed: 15, ms: 7000, radius: 4.6, drift: 1.5, dropEveryMs: 140, dropR: 1.2, dps: 36, height: 9 }, // a cloud that slides forward and rains
  slam: { key: 'slam', name: 'ضربة النازل', riseMs: 520, hangMs: 330, fallMs: 230, height: 5.5, radius: 6.4, dmg: 200, edgeDmg: 60 }, // up, a short stop, down; nobody can hurt you on the way
  rush: { key: 'rush', name: 'زخّة قنابل', ms: 6000, gapMs: 420 }, // bombs without a tank
  shield: { key: 'shield', name: 'درع الصبغ', ms: 5500, dropEveryMs: 160, dropR: 1.7 }, // nothing gets through, and the ground around takes the colour
};
// Bits in a player's flags (0-255), sent in the normal packet. steer carries the charge of the charger, 0..1.
export const PF = { AIR: 1, DIVE: 2, FIRE: 4, ROLL: 8, CLIMB: 16, OUT: 32, SAFE: 64, BUSY: 128 }; // BUSY: in a special or a leap
export const BOT_ID = 10; // computer players in a room have ids from here
// The people of this mode (src/paint/people.js), not those of the war mode.
export const PAINTERS = [{ id: 0, key: 'zain', name: 'زين' }, { id: 1, key: 'sama', name: 'سما' }, { id: 2, key: 'jad', name: 'جاد' }, { id: 3, key: 'dima', name: 'ديما' }];
export { CHARACTERS } from '../battle/config.js';
