// قاقو war mode ("حرب"): people on foot with sleek stylised guns. Rules and numbers only; server, bots and browser all read this.
export const RULES = {
  modes: ['ffa', 'teams'],            // everyone alone | two teams
  minutes: [3, 5, 8], defaultMinutes: 5, hp: 100, respawnMs: 3000, safeMs: 1500, // safe = no damage just after coming back
  countdownMs: 5000, resultsDelayMs: 2500,
  buyMs: 20000, readyMs: 4000,        // a room has this long to shop before the match; once everybody is ready it starts after readyMs
  regenAfterMs: 6000, regenPerSec: 8, // slow recovery when left alone
};
export const TEAMS = [{ id: 0, name: 'المرجاني', color: 0xff6b57 }, { id: 1, name: 'الفيروزي', color: 0x18b7a6 }];
export const BODY = { radius: 0.42, height: 1.75, eye: 1.55, step: 0.45, speed: 6.4, sprint: 8.6, aimSpeed: 3.6, accel: 48, airAccel: 14, gravity: 22, jump: 7.6, maxSlope: 1.15 };
// speed m/s, drop = share of gravity, spread in radians, dmg per hit, splash radius in metres, push m/s, rate shots per second, clip shots, reload ms.
export const WEAPONS = [
  { id: 0, key: 'pistol', name: 'برق', auto: true, rate: 4.5, clip: 14, reload: 1200, speed: 95, drop: 0, spread: 0.01, pellets: 1, dmg: 18, head: 1.6, splash: 0, push: 0.6, life: 0.7, start: true },
  { id: 1, key: 'sniper', name: 'صقر', auto: false, rate: 0.9, clip: 5, reload: 2300, speed: 150, drop: 0, spread: 0.0015, pellets: 1, dmg: 72, head: 1.7, splash: 0, push: 3, life: 0.8, zoom: 22 },
  { id: 2, key: 'launcher', name: 'بركان', auto: false, rate: 1.2, clip: 4, reload: 2200, speed: 42, drop: 0.6, spread: 0.006, pellets: 1, dmg: 60, head: 1, splash: 3.8, push: 7, life: 3 },
  { id: 3, key: 'shotgun', name: 'سبع', auto: false, rate: 1.2, clip: 6, reload: 1900, speed: 80, drop: 0, spread: 0.07, pellets: 8, dmg: 10, head: 1.3, splash: 0, push: 1.6, life: 0.3 },
  { id: 4, key: 'shock', name: 'عاصفة', auto: false, rate: 1.7, clip: 5, reload: 1900, speed: 46, drop: 0.1, spread: 0.008, pellets: 1, dmg: 40, head: 1, splash: 2.7, push: 14, life: 1.6 },
  // slow = ms a hit slows somebody down · bounce = how often a shot jumps off solids, keep = the speed it keeps each time
  // turn = m/s2 pulling a shot back the way it came, so it flies out and returns · fat = extra reach of a hit in metres
  { id: 5, key: 'rifle', name: 'ذيب', auto: true, rate: 8.5, clip: 26, reload: 2000, speed: 110, drop: 0, spread: 0.016, pellets: 1, dmg: 13, head: 1.5, splash: 0, push: 0.8, life: 0.7 },
  { id: 6, key: 'frost', name: 'صقيع', auto: false, rate: 2.5, clip: 8, reload: 1900, speed: 62, drop: 0.1, spread: 0.01, pellets: 1, dmg: 30, head: 1.2, splash: 1.8, push: 1, life: 1.6, slow: 2400 },
  { id: 7, key: 'ricochet', name: 'صدى', auto: false, rate: 2.4, clip: 8, reload: 1900, speed: 58, drop: 0, spread: 0.005, pellets: 1, dmg: 34, head: 1.4, splash: 0, push: 2, life: 2.2, bounce: 4, keep: 0.92, fat: 0.08 },
  { id: 8, key: 'blade', name: 'هلال', auto: false, rate: 1, clip: 4, reload: 1800, speed: 48, drop: 0, spread: 0.003, pellets: 1, dmg: 52, head: 1.4, splash: 0, push: 4, life: 1.95, turn: 50, fat: 0.2 },
  { id: 9, key: 'smg', name: 'زنبور', auto: true, rate: 12, clip: 32, reload: 1600, speed: 95, drop: 0, spread: 0.034, pellets: 1, dmg: 9, head: 1.4, splash: 0, push: 0.5, life: 0.45 },
];
export const SLOWED = 0.5; // share of the normal walking speed while slowed down
export const BALLOON = { id: 15, key: 'balloon', name: 'رمانة', speed: 17, drop: 1, dmg: 42, head: 1, splash: 3.8, push: 5, life: 3, carry: 2, cooldownMs: 900 };
export const shotSpec = w => (w === BALLOON.id ? BALLOON : WEAPONS[w]);
// The weapon shop. Everybody starts with the pistol and some money, putting somebody out earns more, and what is bought stays for the
// whole match: it comes back full after every return. price by weapon id; a bought grenade is used up.
export const SHOP = { start: 800, kill: 300, max: 9000, extraClips: 3, price: { 9: 600, 3: 800, 6: 1000, 7: 1100, 4: 1300, 8: 1400, 5: 1600, 2: 1900, 1: 2200, 15: 200 } };
export const priceOf = w => (Object.hasOwn(SHOP.price, w) ? SHOP.price[w] : null);
// Things to pick up in an arena. An ammo crate fills up every weapon one has bought; the pistol never runs out.
export const CRATES = { ammo: { everyMs: 14000 }, health: { everyMs: 18000, hp: 50 }, balloon: { everyMs: 16000, n: 2 } };
// One place of the world per match. Everyone stays inside the circle.
export const ARENAS = {
  city: { name: 'ساحة الاستكان', x: -175, z: 130, r: 50 },
  oldtown: { name: 'السوق القديم', x: 55, z: 125, r: 50 },
  meadow: { name: 'مزرعة المروج', x: 275, z: 165, r: 52 },
  forest: { name: 'مخيم الغابة', x: -185, z: -115, r: 50 },
  mountain: { name: 'مرج الجبل', x: 170, z: -40, r: 48 },
  // own: a place of its own beside the island, from its plan in shared/battle/maps/ (see README.md there)
  ziggurat: { name: 'زقورة الغروب', x: 0, z: 0, r: 41, own: true },
  marsh: { name: 'قرية الهور', x: 0, z: 0, r: 41, own: true },
  station: { name: 'محطة الثلج', x: 0, z: 0, r: 41, own: true },
  funfair: { name: 'مدينة الألعاب', x: 0, z: 0, r: 41, own: true },
};
export const CHARACTERS = [
  { id: 0, key: 'chaichi', name: 'أبو الچاي' }, { id: 1, key: 'goalie', name: 'الگولچي' }, { id: 2, key: 'bibi', name: 'بيبي' },
  { id: 3, key: 'baker', name: 'الخبّاز' }, { id: 4, key: 'mechanic', name: 'الفيترچي' }, { id: 5, key: 'gamer', name: 'الگيمر' },
];
// Bits in a walker's flags (0-255), sent in the normal car packet.
export const WF = { AIR: 1, SPRINT: 2, AIM: 4, FIRE: 8, RELOAD: 16, OUT: 32, SAFE: 64 };
