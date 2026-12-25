// First person in the war mode: the arms of the own character and the ten weapons, put into the rig of src/battle/fp/.
// createFirstPerson(parent, { calm }) -> { gun, show(character, team colour, weapon id), fire(), reload(ms, done), toss(), hit(), hide(), update(dt, camera, s), tip(out, camera), dispose() }
import { WEAPONS } from '../../shared/battle/config.js';
import { createWeapon, createGrenade } from './weapons.js';
import { closeModel } from './arms/models.js';
import { createRig } from './fp/rig.js';
import { holdsOf } from './fp/holds.js';
import { GUNS } from './fp/guns.js';
import { DETAILS, gauge } from './fp/details.js';
export { LET } from './fp/rig.js';
export function createFirstPerson(parent, { calm = false } = {}) {
  let rig = null, look = 0, id = -1, thing = null; const items = {}, make = () => (rig ||= createRig(parent, { calm }));
  function item(w) { const key = WEAPONS[w].key, kind = look === 1 ? 'glove' : 'hand', k = key + kind; if (items[k]) return items[k]; const D = DETAILS[key], o = createWeapon(w, closeModel(w, D?.solid?.(), D?.tune)), G = GUNS[key]; if (D?.gauge) gauge(o, D.gauge); return (items[k] = Object.assign(o, { holds: holdsOf(key, kind, o), view: G.view, reload: G.reload, bolt: G.bolt, trigger: G.trigger, load: o.reload })); }
  return {
    get root() { return rig?.root; }, get rig() { return rig; }, get gun() { return rig?.item; }, get seen() { return !!rig?.root.visible; },
    // true = new in the hands: tell the weapon how full it is
    show(char, team, w) { make(); const l = char % 6; if (l !== look || this.team !== team) { if ((l === 1) !== (look === 1)) id = -1; look = l; this.team = team; rig.dress(l, team); } if (id === w && rig.root.visible) return false; id = w; rig.show(item(w)); return true; },
    fire() { rig?.item?.kick(); rig?.fire(); }, reload(ms, done = 0) { rig?.item?.load(ms, done); }, hit(k, side) { rig?.hit(k, side); }, toss() { rig?.toss(thing ||= createGrenade()); },
    hide() { rig?.hide(); }, update(dt, camera, s) { rig.update(dt, camera, s); }, tip(out, camera) { return rig.tip(out, camera); }, palm(out, camera) { return rig.palm(out, camera); },
    dispose() { rig?.dispose(); rig = null; },
  };
}
