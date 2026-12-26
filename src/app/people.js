// Pictures of the people and the cars for the choosing pages (personPic('bomb-face', key): only the head, small, for lists; 'bomb-out': black from the smoke, for the results), made from the game's own models (scripts/people/portraits.mjs).
const files = import.meta.glob(['./people/*/*.webp', '../race/karts/pics/*.webp'], { eager: true, query: '?url', import: 'default' });
export const personPic = (kind, key) => files[kind === 'race' ? `../race/karts/pics/${key}.webp` : `./people/${kind}/${key}.webp`] || '';
// The same picture with the skin that is worn: dressedPic(wallet.look, 'race' | 'war' | 'paint', index in CARS / CHARACTERS / PAINTERS). Without a skin the ordinary one.
// The dressed ones (people/worn/<id>.webp) stand, look and shine like the ordinary ones, so both fit in one grid; made by scripts/people/worn.mjs. dressedArm(look, w): a weapon of the paint mode.
import { skinId, worn } from '../../shared/skins/index.js';
import { CHARACTERS } from '../../shared/battle/config.js';
import { PAINTERS } from '../../shared/paint/config.js';
import { CARS } from '../net/cars.js';
import { skinPic } from '../skins/pics.js';
const dressed = import.meta.glob('./people/worn/*.webp', { eager: true, query: '?url', import: 'default' }), KIND = { race: ['racer', CARS, 'id'], war: ['hero', CHARACTERS, 'key'], paint: ['painter', PAINTERS, 'key'] };
export function dressedPic(look, mode, i) { const k = KIND[mode]; if (!k) return personPic(mode, ''); const n = worn(look, k[0], i), id = skinId(k[0], i, n); return n ? dressed[`./people/worn/${id}.webp`] || skinPic(k[0], i, n) : personPic(mode, k[1][i]?.[k[2]]); }
export const dressedArm = (look, w) => skinPic('arm', w, worn(look, 'arm', w));
