// Every place one can pick, per mode: id (never changed later, phones remember it), name (at most 16 letters), line (at most 28).
// Data only, the rooms server reads it too. The picture is src/app/places/<kind>/<id>.webp, 640 x 360; test/places.test.mjs checks all of it.
import race from './race.js';
import war from './war.js';
import paint from './paint.js';
export const PLACES = { race, war, paint };
export const PLACE_KEY = { race: 'track', war: 'arena', paint: 'map' }; // the word that carries the choice, alone and in rooms
export const isPlace = (kind, id) => PLACES[kind].some(p => p.id === id);
export const placeOf = (kind, id) => PLACES[kind].find(p => p.id === id) || PLACES[kind][0]; // always a real one
