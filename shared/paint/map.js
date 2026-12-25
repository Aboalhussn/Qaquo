// The maps of the paint mode by id. Names and order for the menus are in shared/places/paint.js; how they look is in src/paint/places/<id>.js.
import marsa from './maps/marsa.js';
import alaab from './maps/alaab.js';
import thalj from './maps/thalj.js';
import sutooh from './maps/sutooh.js';
import ahwar from './maps/ahwar.js';
export { topAt, inside, turned } from './shape.js';
export const MAPS = [marsa, alaab, thalj, sutooh, ahwar], MAP = marsa;
export const mapOf = id => MAPS.find(m => m.id === id) || MAP;
