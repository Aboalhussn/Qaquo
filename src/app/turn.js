// On a phone the game is always played sideways. The app holds the screen itself (android/, landscape). A phone's browser: Android's
// turns with the whole screen at the first press; one that can't (iPhone) gets a short "turn your phone" page as long as it is upright.
// Computers and tablets stay as they are. createTurn({ app, onChange(on) }) -> { on }; on: the page is up, nothing below can be seen or pressed
import './turn.css';
export const isPhone = () => matchMedia('(pointer:coarse)').matches && Math.min(screen.width, screen.height) < 600;
// Not from the page's size alone: an open keyboard makes an upright page look wide.
export const upright = () => screen.orientation?.type?.startsWith('portrait') ?? innerHeight > innerWidth;
const canLock = () => !!(document.documentElement.requestFullscreen && screen.orientation?.lock);
export async function goWide() { // needs a press; true when the browser holds the screen sideways now
  try { if (!document.fullscreenElement) await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); await screen.orientation.lock('landscape'); return true; } catch { return false; }
}
const PIC = '<svg viewBox="0 0 160 120" aria-hidden="true"><path d="M26 74a56 56 0 0 1 34-52" fill="none" stroke="#ffc531" stroke-width="8" stroke-linecap="round"/><path d="m45 13 20 7-11 18" fill="none" stroke="#ffc531" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><g class="ph"><rect x="62" y="22" width="48" height="86" rx="11" fill="#fffdf6"/><rect x="68" y="32" width="36" height="66" rx="5" fill="#7a5cff"/><path d="M80 76V54h15l-4 6 4 6H84" fill="#ffc531"/></g></svg>';

export function createTurn({ app = false, onChange = () => {} } = {}) {
  let on = false; if (app || !isPhone()) return { get on() { return false; } };
  const box = document.createElement('div'), t = document.createElement('b'), p = document.createElement('p'), b = document.createElement('button'), pic = document.createElement('div'); box.className = 'turn'; box.dir = 'rtl'; box.hidden = true; box.setAttribute('role', 'alertdialog'); box.setAttribute('aria-label', 'دوّر تلفونك');
  pic.innerHTML = PIC; t.textContent = 'دوّر تلفونك بالعرض'; b.type = 'button'; b.textContent = 'شغّلها بالعرض'; box.append(pic, t, p, b); document.body.append(box);
  const say = locked => { b.hidden = !locked; p.textContent = locked ? 'قاقو تنلعب بالعرض دائماً.' : 'إذا ما اندارت، افتح قفل التدوير من إعدادات التلفون.'; }; say(canLock());
  b.onclick = async () => { if (!await goWide()) say(false); };
  function look() { const now = upright(); if (now === on) return; on = now; box.hidden = !on; if (on) document.activeElement?.blur?.(); onChange(on); }
  // Held sideways already: the first press takes the whole screen, and turning the phone later changes nothing. Once only: who leaves it wants out.
  if (canLock()) { const first = e => { if (on || e.target.closest?.('input,.turn')) return; removeEventListener('click', first, true); goWide(); }; addEventListener('click', first, true); }
  screen.orientation?.addEventListener?.('change', look); addEventListener('resize', look); look();
  return { get on() { return on; } };
}
