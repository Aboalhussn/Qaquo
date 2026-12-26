// Every place one can pick, per mode: id (never changed later, phones remember it), name (at most 16 letters), line (at most 28).
// Data only, the rooms server reads it too. The picture is src/app/places/<kind>/<id>.webp, 640 x 360; test/places.test.mjs checks all of it.
import race from './race.js';
import war from './war.js';
import paint from './paint.js';
import bomb from './bomb.js';
export const PLACES = { race, war, paint, bomb };
export const PLACE_KEY = { race: 'track', war: 'arena', paint: 'map', bomb: 'yard' }; // the word that carries the choice, alone and in rooms
export const isPlace = (kind, id) => PLACES[kind].some(p => p.id === id);
export const placeOf = (kind, id) => PLACES[kind].find(p => p.id === id) || PLACES[kind][0]; // always a real one

// The choice that is no place: another one is drawn at every start. Lists, rooms and phones carry its id like any other choice;
// whoever starts the match turns it into a real place with drawPlace().
export const RANDOM = { id: 'random', name: 'اختيار عشوائي', line: 'كل مرة مكان يختلف' };
export const isChoice = (kind, id) => id === RANDOM.id || isPlace(kind, id);
export const choiceOf = (kind, id) => (id === RANDOM.id ? RANDOM : placeOf(kind, id)); // what to show for it
export const drawPlace = (kind, id, last = null, random = Math.random) => { if (id !== RANDOM.id) return placeOf(kind, id).id; const l = PLACES[kind].filter((p, i, all) => p.id !== last || all.length < 2); return l[Math.floor(random() * l.length)].id; }; // never the one just played, unless it is the only one
