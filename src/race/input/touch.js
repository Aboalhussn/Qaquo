// On-screen buttons. Each finger is followed on its own; what it presses is worked out from where it is,
// not from the element it started on, so sliding between buttons works.
import { el, setClass } from '../ui/dom.js';
import { dirOf, getLang, onLang, t } from '../ui/i18n.js';
import { UI } from '../ui/icons.js';
import { createItemSlot } from '../ui/itemSlot.js';
import { addStyle } from '../ui/style.js';

const HOP_GRACE = 300; // ms: a thumb that jumps from gas to drift keeps the gas on

export function createTouch(root, latch) {
  addStyle();
  const wrap = el('div', 'qr', '', root), layer = el('div', 'qr-touch', '', wrap);
  const L = el('div', 'qr-zone l', '', layer), R = el('div', 'qr-zone r', '', layer);
  const btn = {
    left: el('div', 'qr-tb steer left', UI.left, L), right: el('div', 'qr-tb steer right', UI.right, L),
    gas: el('div', 'qr-tb round gas', `${UI.gas}<span></span>`, R), drift: el('div', 'qr-tb round drift', `${UI.drift}<span></span>`, R),
    brake: el('div', 'qr-tb round brake', `${UI.brake}<span></span>`, R), item: el('div', 'qr-tb round item', '', R),
  };
  const slot = createItemSlot(btn.item);
  const turn = el('div', 'qr-rotate', `${UI.phone}<b></b><span></span>`, wrap);
  layer.hidden = true;

  let shape = null, gasOff = -1e9;
  const fingers = new Map(); // pointer id -> { side, on: Set }
  const measure = () => {
    shape = {};
    for (const [c, e] of Object.entries(btn)) { // offsets ignore the pressed scale
      const z = e.offsetParent.getBoundingClientRect();
      shape[c] = { x: z.left + e.offsetLeft + e.offsetWidth / 2, y: z.top + e.offsetTop + e.offsetHeight / 2, r: e.offsetWidth / 2, h: e.offsetHeight / 2 };
    }
  };
  // Controls for a finger at x, y that already holds `was`.
  function at(side, x, y, was) {
    if (!shape) measure();
    if (side === 'l') { // two halves; a steering thumb that wanders off keeps steering
      const { left, right } = shape;
      if (!was.size && (x > right.x + right.r * 1.5 || y < right.y - right.h * 1.5)) return [];
      return [x < (left.x + right.x) / 2 ? 'left' : 'right'];
    }
    const n = c => Math.hypot(x - shape[c].x, y - shape[c].y) / shape[c].r;
    const g = n('gas'), d = n('drift');
    if (g < 1.18 && d < 1.24) return ['gas', 'drift']; // the seam: thumb lies on both
    let best = null, bn = 1.35;
    for (const c of ['gas', 'drift', 'item', 'brake']) { const v = n(c); if (v < bn) { bn = v; best = c; } }
    const gasOn = was.has('gas') || latch.is('gas') || performance.now() - gasOff < HOP_GRACE;
    if (best === 'drift' || best === 'item') return gasOn ? ['gas', best] : [best];
    if (best) return [best];
    return was.has('gas') && g < 2.4 ? ['gas'] : [];   // slipped off the edge of the gas
  }
  function apply(id, f, next) {
    const src = `t${id}`;
    for (const c of f.on) if (!next.includes(c)) { f.on.delete(c); latch.release(c, src); if (c === 'gas') gasOff = performance.now(); }
    for (const c of next) if (!f.on.has(c)) { f.on.add(c); latch.press(c, src); }
    for (const c in btn) setClass(btn[c], 'is-down', latch.is(c));
  }
  const down = e => {
    if (e.pointerType === 'mouse' && e.button) return;
    e.preventDefault();
    const zone = e.currentTarget, f = { side: zone === L ? 'l' : 'r', on: new Set() };
    if (!fingers.size) shape = null; // cheap, and always right after a rotation or resize
    if (fingers.has(e.pointerId)) apply(e.pointerId, fingers.get(e.pointerId), []);
    fingers.set(e.pointerId, f);
    try { zone.setPointerCapture(e.pointerId); } catch { /* finger already gone */ }
    apply(e.pointerId, f, at(f.side, e.clientX, e.clientY, f.on));
  };
  const move = e => { const f = fingers.get(e.pointerId); if (f) apply(e.pointerId, f, at(f.side, e.clientX, e.clientY, f.on)); };
  const up = e => { const f = fingers.get(e.pointerId); if (f) { fingers.delete(e.pointerId); apply(e.pointerId, f, []); } };
  const clear = () => { for (const [id, f] of fingers) apply(id, f, []); fingers.clear(); gasOff = -1e9; };

  for (const z of [L, R]) z.addEventListener('pointerdown', down);
  // On window, so an end is never missed even if capture failed.
  const win = [['pointermove', move], ['pointerup', up], ['pointercancel', up], ['resize', () => { shape = null; }]];
  for (const [n, f] of win) addEventListener(n, f);
  // iOS still scrolls, zooms and opens the magnifier unless the touch events themselves are stopped.
  const stop = e => { if (e.cancelable) e.preventDefault(); };
  const stopRace = e => { if (!layer.hidden && !e.target.closest?.('.qr-screen')) stop(e); };
  for (const n of ['touchstart', 'touchmove', 'touchend']) for (const z of [L, R, turn]) z.addEventListener(n, stop, { passive: false });
  const doc = [['touchmove', stopRace], ['gesturestart', stop], ['contextmenu', stopRace], ['selectstart', stopRace], ['dblclick', stopRace]];
  for (const [n, f] of doc) document.addEventListener(n, f, { passive: false });

  const words = () => {
    wrap.dir = dirOf(); wrap.lang = getLang();
    for (const c of ['gas', 'brake', 'drift']) btn[c].lastChild.textContent = t(c);
    turn.children[1].textContent = t('turn'); turn.children[2].textContent = t('turnSub');
  };
  words();
  const off = onLang(words);
  return {
    clear,
    setVisible(v) { if (!v) clear(); layer.hidden = !v; shape = null; },
    dispose() { clear(); off(); slot.dispose(); wrap.remove(); for (const [n, f] of win) removeEventListener(n, f); for (const [n, f] of doc) document.removeEventListener(n, f); },
  };
}
