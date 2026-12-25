// The three ways to play: the big picture tiles of the first screen use it, and the room's switch.
import race from './pic-race.webp';
import war from './pic-war.webp';
import paint from './pic-paint.webp';
export const MODES = [
  { id: 'race', name: 'سباق', line: 'ست سيارات بالجزيرة', pic: race },
  { id: 'war', name: 'حرب', line: 'عشر أسلحة وساحات', pic: war },
  { id: 'paint', name: 'صبغ', line: 'فريقين، منو يصبغ أكثر؟', pic: paint },
];
// Eight-pointed star, the same mark as in the race's menus
export const STAR = '<svg class="star" viewBox="0 0 100 100" aria-hidden="true"><path d="M50 4 63.500 17.500H82.500V36.500L96 50 82.500 63.500V82.500H63.500L50 96 36.500 82.500H17.500V63.500L4 50 17.500 36.500V17.500H36.500z" fill="currentColor" stroke="currentColor" stroke-width="7" stroke-linejoin="round"/></svg>';
export function tile(m, go) {
  const b = document.createElement('button'); b.type = 'button'; b.className = `tile t-${m.id}`; b.setAttribute('role', 'radio'); b.setAttribute('aria-label', `${m.name}: ${m.line}`); b.onclick = go;
  b.innerHTML = `<span class="bg">${STAR}</span><span class="art"><img src="${m.pic}" alt="" draggable="false"></span><span class="say"><b>${m.name}</b><small>${m.line}</small></span>`; return b;
}
