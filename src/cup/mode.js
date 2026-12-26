// What the cup's pages show of a mode: modeLook('war') -> { name, rule, pic, color }. Asked for anew each time, the language may have changed.
// A mode that joins later: name and picture come from WAYS in src/app/modes.js (or src/app/pic-<id>.webp); without a picture the bomb below stands in.
import { T } from '../lang/index.js';
import { CUP } from '../../shared/cup.js';
import { WAYS } from '../app/modes.js';
const PICS = import.meta.glob('../app/pic-*.webp', { eager: true, query: '?url', import: 'default' }), COLOR = { race: '#0a8a7a', war: '#d63a26', paint: '#5b36ff', bomb: '#b51a72' }, OTHER = '#1c69c9';
const NAME = { race: () => T('سباق'), war: () => T('حرب'), paint: () => T('صبغ'), bomb: () => T('الفتيلة') };
const RULE = { race: () => T`الأول ياخذ ${CUP.points[0]} نقاط`, war: () => T('كل واحد وحده ضد الكل'), paint: () => T`الفريق الفايز ${CUP.teamBonus} زيادة لكل واحد`, bomb: () => T`الي تنفجر بيده ينقص ${CUP.bomb}` };
// Our own bomb, for the loss on the points page too
export const BOMB = '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M39 19q4-10 13-8" fill="none" stroke="#c98a4b" stroke-width="4.500" stroke-linecap="round"/><path d="m54 1 2.200 5 5.300-1.500-2 5.100 4.500 3-5 2.100.7 5.400-4.700-2.800-4.200 3.500-.6-5.400-5.200-1.500 4.500-3.100-1.400-5.200 5.100 1.800z" fill="#ffc531" stroke="#ff7a3c" stroke-width="1.500" stroke-linejoin="round"/><circle cx="28" cy="39" r="22" fill="#232a5e"/><path d="M47.500 29a22 22 0 1 1-37 23c14 8 36 0 37-23" fill="#161b45"/><path d="m32 14 10 5.500-3.500 7-11-6z" fill="#4a5296"/><path d="M14 38q1-10 10-13" fill="none" stroke="#8f9ae0" stroke-width="4.500" stroke-linecap="round"/></svg>';
const BOMB_PIC = `data:image/svg+xml,${encodeURIComponent(BOMB.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" '))}`;
export function modeLook(k) { const w = WAYS.find(m => m.id === k); return { name: w && !NAME[k] ? w.name : NAME[k]?.() ?? k, rule: RULE[k]?.() ?? '', pic: PICS[`../app/pic-${k}.webp`] || w?.pic || BOMB_PIC, color: COLOR[k] || OTHER }; }
