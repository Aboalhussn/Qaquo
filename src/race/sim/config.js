// Every number that changes how the game feels. No three.js, no DOM.
export const STEP = 1 / 60;            // fixed physics step, seconds
export const MAX_KARTS = 6;
export const LAP_CHOICES = [2, 3, 5];
export const DEFAULT_LAPS = 3;

export const KART = {
  radius: 0.95,                        // collision circle, metres
  topSpeed: 31, reverseSpeed: 9,       // m/s
  accel: 17, brake: 34, coast: 7,      // m/s^2
  turn: 1.9,                           // rad/s at middle speeds
  gravity: 30, hop: 4.6,               // m/s^2, m/s
};

// surface: top speed multiplier, grip 0..1
export const SURFACE = {
  road: { speed: 1, grip: 1 }, shoulder: { speed: 0.82, grip: 0.9 }, path: { speed: 0.8, grip: 0.9 }, dirt: { speed: 0.72, grip: 0.8 },
  sand: { speed: 0.62, grip: 0.75 }, grass: { speed: 0.6, grip: 0.75 }, rock: { speed: 0.6, grip: 0.85 },
  ice: { speed: 1.03, grip: 0.3 },     // frozen lakes: fast, but the kart follows the nose late
  water: { speed: 0.3, grip: 0.4, respawn: true },
};

// Hold drift through a corner to charge. Release for the boost of the level reached.
export const DRIFT = {
  minSpeed: 12,
  levels: [                            // charge needed (seconds of good drifting), boost given
    { at: 0.9, boost: 0.7, mult: 1.18, color: 0x19e3c2 },   // 1 teal
    { at: 2.0, boost: 1.2, mult: 1.26, color: 0xffc21a },   // 2 gold
    { at: 3.4, boost: 2.0, mult: 1.34, color: 0xff3d9a },   // 3 pink
  ],
};

export const BOOST = {
  item: { time: 2.5, mult: 1.4 }, strip: { time: 1.1, mult: 1.35 }, trick: { time: 0.8, mult: 1.25 },
  rocket: { time: 1.6, mult: 1.35 },
};

export const COUNTDOWN = {
  length: 3,                           // 3, 2, 1, go
  // Gas first pressed (and kept) this many seconds before "go" gives the rocket start.
  rocketFrom: 1.15, rocketTo: 0.45,
  stallFrom: 2.2,                      // pressed earlier than this: engine stalls for stallTime
  stallTime: 0.9,
};

export const ITEMS = {
  boxRadius: 1.35, boxRespawn: 4, roulette: 1.6,
  slow: { time: 3, mult: 0.6 },
  shield: { time: 8 },
  bomb: { ahead: 25, flight: 0.85, radius: 6 },
};
export const SPIN_TIME = 1.25, SPIN_SAFE = 1.4;   // spin-out, then short protection from another one
export const RESPAWN = { stuck: 2.5, time: 1.1, safe: 1.5 };
export const FINISH_WAIT = 25;         // seconds the rest have after the first finisher
export const FINISH_WAIT_ALONE = 60;   // the same for one player against the computer: a beginner may finish too
