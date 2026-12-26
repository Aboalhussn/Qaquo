// Imported first by every page: gives the places, people, weapons and teams of shared/ their English names when the page is in English.
import { rename } from './index.js';
import { PLACES, RANDOM } from '../../shared/places/index.js';
import * as WAR from '../../shared/battle/config.js';
import * as PAINT from '../../shared/paint/config.js';
import { CHESTS, SKINS, TIERS } from '../../shared/skins/index.js';
import { ITEMS } from '../../shared/bomb/config.js';
import { TOYS, MODE_NAME } from '../../shared/bomb/cast.js';
rename([...Object.values(PLACES).flat(), RANDOM], 'name', 'line');
rename([...WAR.TEAMS, ...WAR.WEAPONS, WAR.BALLOON, ...Object.values(WAR.ARENAS), ...WAR.CHARACTERS], 'name');
rename([...PAINT.TEAMS, ...PAINT.WEAPONS, PAINT.BOMB, ...Object.values(PAINT.SPECIALS), ...PAINT.PAINTERS], 'name');
rename([...SKINS, ...TIERS, ...CHESTS, ...TOYS, ...ITEMS], 'name'); rename([MODE_NAME], 'name', 'line');
