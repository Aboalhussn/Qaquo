// The ways to play: the picture tiles of the start menu, and the room's switch. MODES: the kinds of match; WAYS: with the cup, which plays all of them.
import { T, words } from '../lang/index.js';
import race from './pic-race.webp';
import war from './pic-war.webp';
import paint from './pic-paint.webp';
import bomb from './pic-bomb.webp';
import { MODE_NAME } from '../../shared/bomb/cast.js';
import cup from './pic-cup.webp';
export const MODES = words(() => [
  { id: 'race', name: T('سباق'), line: T('خمس حلبات مختلفة'), pic: race },
  { id: 'war', name: T('حرب'), line: T('عشر أسلحة وساحات'), pic: war },
  { id: 'paint', name: T('صبغ'), line: T('فريقين، منو يصبغ أكثر؟'), pic: paint },
  { id: 'bomb', name: MODE_NAME.name, line: MODE_NAME.line, pic: bomb },
]);
export const WAYS = [...MODES, { id: 'cup', get name() { return T('كأس'); }, get line() { return T('كلهن، والقرعة تختار'); }, pic: cup }];
// Eight-pointed star, the same mark as in the race's menus
export const STAR = '<svg class="star" viewBox="0 0 100 100" aria-hidden="true"><path d="M50 4 63.500 17.500H82.500V36.500L96 50 82.500 63.500V82.500H63.500L50 96 36.500 82.500H17.500V63.500L4 50 17.500 36.500V17.500H36.500z" fill="currentColor" stroke="currentColor" stroke-width="7" stroke-linejoin="round"/></svg>';
export function tile(m, go) {
  const b = document.createElement('button'); b.type = 'button'; b.className = `tile t-${m.id}`; b.setAttribute('aria-label', T`${m.name}: ${m.line}`); b.onclick = go;
  b.innerHTML = `<span class="bg">${STAR}</span><span class="art"><img src="${m.pic}" alt="" draggable="false"></span><span class="say"><b>${m.name}</b><small>${m.line}</small></span>`; return b;
}
