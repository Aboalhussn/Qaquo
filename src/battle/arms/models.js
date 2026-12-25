// The ten weapons and the grenade, built once and shared by everybody who holds one. One file each in guns/, contract in guns/README.md.
import { merge } from './parts.js';
import pistol from './guns/pistol.js';
import sniper from './guns/sniper.js';
import launcher from './guns/launcher.js';
import shotgun from './guns/shotgun.js';
import shock from './guns/shock.js';
import rifle from './guns/rifle.js';
import frost from './guns/frost.js';
import ricochet from './guns/ricochet.js';
import blade from './guns/blade.js';
import smg from './guns/smg.js';
import grenade from './guns/grenade.js';
// The accent light of every weapon: its glow, its shots, its marks in the interface.
export const TINT = { pistol: 0x2fd6ff, sniper: 0xffc531, launcher: 0xff8a1f, shotgun: 0x9be33c, shock: 0x9a6bff, rifle: 0xff5a4f, frost: 0xa9e4ff, ricochet: 0xff4fc8, blade: 0x2ff0b0, smg: 0xf4ec3a, balloon: 0xff7a2a, health: 0x39c06b, ammo: 0xffc531 };
const make = [pistol, sniper, launcher, shotgun, shock, rifle, frost, ricochet, blade, smg], cache = [];
export const model = i => (cache[i] ||= make[i]());
// The same weapon for its owner's eyes: finer parts where the others never look (fp/details.js), built only when somebody plays in first person.
const near = []; export const closeModel = (i, extra, tune) => { if (near[i]) return near[i]; const m = make[i](true); tune?.(m); if (extra) m.body = merge([m.body, extra]); return (near[i] = m); };
let nade; export const grenadeModel = () => (nade ||= grenade()); // in the hand, in the air and in the crate
