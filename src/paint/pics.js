import { T, words } from '../lang/index.js';
// Weapon pictures for the front screens. The weapons load on their own, so the first screen does not wait for them.
const files = import.meta.glob('./arms.js'); let got = null;
export const pics = () => (got ||= (files['./arms.js']?.() ?? Promise.reject(new Error('no weapons'))).catch(() => { got = null; return null; }));
export const armPic = (box, id) => pics().then(m => { const s = m?.armIcon?.(id); if (s) box.innerHTML = s; });
// One short line about each weapon, in the order of WEAPONS
export const LINES = words(() => [T('رشّه سريعة ومريحة، تصبغ وأنت تمشي'), T('ابقى دايس وامشي، تصبغ الكاع كلها'), T('ابقى دايس حتى يعبّي، ويوصل بعيد'), T('كراته تنفجر بالهوا وتكسر اللي ورا الساتر'), T('ضربات سريعة، وابقى دايس حتى تركض وترسم خط'), T('موجة صبغ وحدة بكل دوسة، تعبر من فوك الساتر')]);
