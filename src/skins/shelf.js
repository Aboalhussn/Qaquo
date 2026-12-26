// The one table of what the skin shop sells: a line for each kind of shared/skins KINDS. A new kind (say the people of a coming mode) needs its line here, its model in model.js and its pictures; the tabs, the page of all skins, the headings and the stand follow by themselves.
// tab: the section it belongs to · view: how it stands (pose.js) · of(i): the weapon, person or kart itself, with its Arabic name · mode, title: the heading in its section and on the page of all skins
import { T } from '../lang/index.js';
import { KINDS } from '../../shared/skins/index.js';
import { CHARACTERS, WEAPONS as GUNS } from '../../shared/battle/config.js';
import { PAINTERS, WEAPONS as ARMS } from '../../shared/paint/config.js';
import { CARS } from '../net/cars.js';
export const SHELF = {
  hero: { tab: 'who', view: 'person', of: i => CHARACTERS[i], mode: () => T('للحرب'), title: () => T('شخصيات الحرب') },
  painter: { tab: 'who', view: 'person', of: i => PAINTERS[i], mode: () => T('للصبغ'), title: () => T('شخصيات الصبغ') },
  gun: { tab: 'arms', view: 'gun', of: i => GUNS[i], mode: () => T('للحرب'), title: () => T('أسلحة الحرب') },
  arm: { tab: 'arms', view: 'gun', of: i => ARMS[i], mode: () => T('للصبغ'), title: () => T('أسلحة الصبغ') },
  racer: { tab: 'cars', view: 'kart', of: i => CARS[i], mode: () => T('للسباق'), title: () => T('السيارات وسواقهن') },
};
// Sections in the order of their buttons, each with its kinds; all: every kind, chests: none
const kinds = Object.keys(SHELF).filter(k => KINDS[k]), of = tab => kinds.filter(k => SHELF[k].tab === tab);
export const TABS = { all: kinds, who: of('who'), arms: of('arms'), cars: of('cars'), chests: [] };
export const viewKind = kind => SHELF[kind]?.view || 'person', nameOf = (kind, i) => T(SHELF[kind].of(i)?.name ?? '');
