// The looks of the karts and their drivers. LOOKS[kart][n], n as in shared/skins/racers.js; 0 and anything unknown = the original.
import { sagr } from './sagr.js';
import { zarafa } from './zarafa.js';
import { fil } from './fil.js';
import { tuktuk } from './tuktuk.js';
import { jamal } from './jamal.js';
import { antar } from './antar.js';
export const LOOKS = { sagr, zarafa, fil, tuktuk, jamal, antar };
export const lookOf = (id, n) => (n && LOOKS[id]?.[n]) || null;
