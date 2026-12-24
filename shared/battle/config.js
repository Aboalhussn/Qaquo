// قاقو war mode ("حرب"): people on foot with cartoon launchers. Rules and numbers only; server, bots and browser all read this.
export const RULES = {
  modes: ['ffa', 'teams'],            // everyone alone | two teams
  minutes: [3, 5, 8], defaultMinutes: 5, hp: 100, respawnMs: 3000, safeMs: 1500, // safe = no damage just after coming back
  countdownMs: 5000, resultsDelayMs: 2500,
  regenAfterMs: 6000, regenPerSec: 8, // slow recovery when left alone
};
export const TEAMS = [{ id: 0, name: 'المرجاني', color: 0xff6b57 }, { id: 1, name: 'الفيروزي', color: 0x18b7a6 }];
export const BODY = { radius: 0.42, height: 1.75, eye: 1.55, step: 0.45, speed: 6.4, sprint: 8.6, aimSpeed: 3.6, accel: 48, airAccel: 14, gravity: 22, jump: 7.6, maxSlope: 1.15 };
// speed m/s, drop = share of gravity, spread in radians, dmg per hit, splash radius in metres, push m/s, rate shots per second, clip shots, reload ms.
export const WEAPONS = [
  { id: 0, key: 'pistol', name: 'برق', auto: true, rate: 4.5, clip: 14, reload: 1200, speed: 95, drop: 0, spread: 0.01, pellets: 1, dmg: 18, head: 1.6, splash: 0, push: 0.6, life: 0.7, start: true },
  { id: 1, key: 'sniper', name: 'صقر', auto: false, rate: 0.9, clip: 5, reload: 2300, speed: 150, drop: 0, spread: 0.0015, pellets: 1, dmg: 72, head: 1.7, splash: 0, push: 3, life: 0.8, zoom: 22 },
  { id: 2, key: 'tomato', name: 'مدفع الطماطة', auto: false, rate: 1.5, clip: 4, reload: 2100, speed: 27, drop: 0.8, spread: 0.008, pellets: 1, dmg: 48, head: 1, splash: 3.2, push: 6, life: 3 },
  { id: 3, key: 'confetti', name: 'نفّاخة الكاغد', auto: false, rate: 1.4, clip: 6, reload: 1700, speed: 38, drop: 0.15, spread: 0.075, pellets: 7, dmg: 11, head: 1.2, splash: 0, push: 1.6, life: 0.55 },
  { id: 4, key: 'pillow', name: 'قاذفة المخاد', auto: false, rate: 1.7, clip: 5, reload: 1800, speed: 24, drop: 0.45, spread: 0.01, pellets: 1, dmg: 26, head: 1, splash: 1.6, push: 13, life: 2.4 },
  // slow = ms a hit slows somebody down · bounce = how often a shot jumps off solids, keep = the speed it keeps each time
  // turn = m/s2 pulling a shot back the way it came, so it flies out and returns · lift = upward speed a hit gives · fat = extra reach of a hit in metres
  { id: 5, key: 'rifle', name: 'ذيب', auto: true, rate: 8.5, clip: 26, reload: 2000, speed: 110, drop: 0, spread: 0.016, pellets: 1, dmg: 13, head: 1.5, splash: 0, push: 0.8, life: 0.7 },
  { id: 6, key: 'syrup', name: 'قاذفة الدبس', auto: false, rate: 1.6, clip: 6, reload: 1900, speed: 26, drop: 0.6, spread: 0.01, pellets: 1, dmg: 28, head: 1, splash: 2, push: 1.5, life: 2.6, slow: 2600 },
  { id: 7, key: 'ball', name: 'مدفع الطوبة', auto: false, rate: 1.4, clip: 5, reload: 1900, speed: 30, drop: 0.6, spread: 0.006, pellets: 1, dmg: 45, head: 1.3, splash: 0, push: 9, life: 3.2, bounce: 4, keep: 0.8, fat: 0.1 },
  { id: 8, key: 'slipper', name: 'النعال الطيّار', auto: false, rate: 1, clip: 4, reload: 1800, speed: 34, drop: 0, spread: 0.003, pellets: 1, dmg: 52, head: 1.4, splash: 0, push: 5, life: 2.5, turn: 27, fat: 0.12 },
  { id: 9, key: 'bubble', name: 'نفّاخة الفقاعات', auto: true, rate: 6, clip: 22, reload: 1700, speed: 16, drop: -0.05, spread: 0.06, pellets: 1, dmg: 16, head: 1, splash: 0, push: 0.8, life: 1.7, lift: 5, fat: 0.25 },
];
export const SLOWED = 0.5; // share of the normal walking speed while slowed down
export const BALLOON = { id: 15, key: 'balloon', name: 'بالونة ماي', speed: 16, drop: 1, dmg: 42, head: 1, splash: 3.8, push: 5, life: 3, carry: 2, cooldownMs: 900 };
export const shotSpec = w => (w === BALLOON.id ? BALLOON : WEAPONS[w]);
// Things to pick up in an arena. A weapon crate gives that weapon with extraClips spare clips; the water sprayer never runs out.
export const CRATES = { weapon: { everyMs: 14000, extraClips: 3 }, health: { everyMs: 18000, hp: 50 }, balloon: { everyMs: 16000, n: 2 } };
// One place of the world per match. Everyone stays inside the circle.
export const ARENAS = {
  city: { name: 'ساحة الاستكان', x: -175, z: 130, r: 50 },
  oldtown: { name: 'السوق القديم', x: 55, z: 125, r: 50 },
  meadow: { name: 'مزرعة المروج', x: 275, z: 165, r: 52 },
  forest: { name: 'مخيم الغابة', x: -185, z: -115, r: 50 },
  mountain: { name: 'مرج الجبل', x: 170, z: -40, r: 48 },
};
export const CHARACTERS = [
  { id: 0, key: 'chaichi', name: 'أبو الچاي' }, { id: 1, key: 'goalie', name: 'الگولچي' }, { id: 2, key: 'bibi', name: 'بيبي' },
  { id: 3, key: 'baker', name: 'الخبّاز' }, { id: 4, key: 'mechanic', name: 'الفيترچي' }, { id: 5, key: 'gamer', name: 'الگيمر' },
];
// Bits in a walker's flags (0-255), sent in the normal car packet.
export const WF = { AIR: 1, SPRINT: 2, AIM: 4, FIRE: 8, RELOAD: 16, OUT: 32, SAFE: 64 };
