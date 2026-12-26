// The skins of the six people. SKINS[id][n - 1] = [dress, art]: dress(Clay) lays the person in other clothes, art are the drawings of that cloth (see cloth.js).
// The head and the props come from people.js, so everybody keeps their face. 'T' stays where it was, and where a coat hides it, it comes back on top: a team must be seen from every side.
import tea from './skins/tea.js';
import goalie from './skins/goalie.js';
import bibi from './skins/bibi.js';
import baker from './skins/baker.js';
import mechanic from './skins/mechanic.js';
import gamer from './skins/gamer.js';
export const SKINS = [tea, goalie, bibi, baker, mechanic, gamer];
