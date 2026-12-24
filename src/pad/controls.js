// The joystick itself: a stick that is born under the left thumb, and the buttons under the right one.
// Fingers are followed one by one and judged by where they are, so sliding between buttons works. All positions are in the
// stage's own axes: `at(e)` turns a touch round when the stage is drawn sideways on an upright phone.
import { BTN } from '../../shared/pads.js';
import { el, setClass } from '../race/ui/dom.js';
import { ITEM, UI } from '../race/ui/icons.js';

const HOP_GRACE = 300;  // ms: a thumb that jumps from gas to drift keeps the gas on
const REACH = 50, DEAD = 4, CURVE = 1.25, SEND_GAP = 8;
const now = () => performance.now(), clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function createControls(root, { at, size, send, tick }) {
  const layer = el('div', 'ctl', '', root);
  const L = el('div', 'ctl-l', '', layer), R = el('div', 'ctl-r', '', layer);
  const stick = el('div', 'stick', `<i>${UI.left}</i><i>${UI.right}</i>`, L), knob = el('b', '', '', stick), hint = el('div', 'ctl-hint', 'خلي إبهامك هنا وحرّكه', L);
  const btn = {
    gas: el('div', 'tb gas', `${UI.gas}<span>بنزين</span>`, R), drift: el('div', 'tb drift', `${UI.drift}<span>درفت</span>`, R),
    brake: el('div', 'tb brake', `${UI.brake}<span>بريك</span>`, R), item: el('div', 'tb item', '<em></em>', R),
  };
  const face = btn.item.firstChild;

  let shape = null, gasOff = -1e9, steer = 0, bits = 0, held = 0, sentSteer = 0, sentBits = 0, sentAt = 0, timer = 0, thumb = null;
  const fingers = new Map(); // right side: pointer id -> Set of buttons

  const flush = () => { clearTimeout(timer); timer = 0; if (steer === sentSteer && bits === sentBits) return; sentSteer = steer; sentBits = bits; sentAt = now(); send(steer, bits); };
  // A press or release goes at once, or a quick tap could vanish between two sends. Steering at most every SEND_GAP.
  const changed = () => {
    if (bits !== sentBits) return flush();
    if (steer === sentSteer || timer) return;
    const wait = SEND_GAP - (now() - sentAt); if (wait <= 0) flush(); else timer = setTimeout(flush, wait);
  };
  const press = () => {
    const was = bits; bits = held; for (const s of fingers.values()) for (const c of s) bits |= BTN[c];
    for (const c in btn) setClass(btn[c], 'is-down', bits & BTN[c]);
    if (bits & ~was & (BTN.drift | BTN.item)) tick?.();
    changed();
  };

  // ---- stick ----
  const lean = v => { steer = Math.round(v * 127) / 127; changed(); };
  const place = () => { const x = thumb.x - thumb.x0; stick.style.transform = `translate(${thumb.x0}px,${thumb.y0}px)`; knob.style.transform = `translate(${clamp(x, -REACH, REACH)}px,0)`; };
  function grab(id, p) {
    const edge = parseFloat(getComputedStyle(layer).getPropertyValue('--edge')) || 0;
    // A thumb that lands near the glass edge still reaches full lock before it falls off.
    thumb = { id, x0: p.x, y0: p.y, x: p.x, left: clamp(p.x - edge - 8, 18, REACH) }; setClass(stick, 'on', true); setClass(hint, 'off', true); place(); lean(0);
  }
  function steerTo(p) {
    thumb.x = p.x; let d = p.x - thumb.x0;
    if (d > REACH) thumb.x0 = p.x - REACH; else if (d < -REACH) thumb.x0 = p.x + REACH; // the centre comes along, so turning back answers at once
    d = p.x - thumb.x0; const r = d < 0 ? thumb.left : REACH, v = clamp((Math.abs(d) - DEAD) / (r - DEAD), 0, 1);
    place(); lean(Math.sign(d) * v ** CURVE);
  }
  function letGo() { thumb = null; setClass(stick, 'on', false); stick.style.transform = knob.style.transform = ''; lean(0); }

  // ---- buttons ----
  function measure() {
    shape = {}; const x = R.offsetLeft, y = R.offsetTop;
    for (const [c, e] of Object.entries(btn)) shape[c] = { x: x + e.offsetLeft + e.offsetWidth / 2, y: y + e.offsetTop + e.offsetHeight / 2, r: e.offsetWidth / 2 };
  }
  function under(p, was) {
    if (!shape) measure();
    const n = c => Math.hypot(p.x - shape[c].x, p.y - shape[c].y) / shape[c].r, g = n('gas'), d = n('drift');
    if (g < 1.16 && d < 1.3) return ['gas', 'drift']; // the seam: the thumb lies on both
    let best = null, bn = 1.35; for (const c in btn) { const v = n(c); if (v < bn) { bn = v; best = c; } }
    if (best === 'drift' || best === 'item') return was.has('gas') || bits & BTN.gas || now() - gasOff < HOP_GRACE ? ['gas', best] : [best];
    return [best || 'gas']; // nobody looks at the phone while driving: every empty spot on this side is gas
  }
  const apply = (id, next) => { const s = fingers.get(id); if (s.has('gas') && !next.includes('gas')) gasOff = now(); if (next.length === s.size && next.every(c => s.has(c))) return; s.clear(); next.forEach(c => s.add(c)); press(); };

  const down = e => {
    if (e.pointerType === 'mouse' && e.button) return; e.preventDefault(); if (!thumb && !fingers.size) shape = null; // right after a turn or resize
    const p = at(e); try { layer.setPointerCapture(e.pointerId); } catch { /* finger already gone */ }
    if (p.x < size().w / 2) { if (!thumb) grab(e.pointerId, p); } else { fingers.set(e.pointerId, new Set()); apply(e.pointerId, under(p, new Set())); }
  };
  const move = e => { if (thumb?.id === e.pointerId) steerTo(at(e)); else if (fingers.has(e.pointerId)) apply(e.pointerId, under(at(e), fingers.get(e.pointerId))); };
  const up = e => { if (thumb?.id === e.pointerId) letGo(); else if (fingers.has(e.pointerId)) { apply(e.pointerId, []); fingers.delete(e.pointerId); } };
  const clear = () => { fingers.clear(); held = 0; gasOff = -1e9; if (thumb) letGo(); press(); flush(); shape = null; };
  layer.addEventListener('pointerdown', down);
  for (const [n, f] of [['pointermove', move], ['pointerup', up], ['pointercancel', up]]) addEventListener(n, f); // on window, so an end is never missed
  addEventListener('blur', clear); document.addEventListener('visibilitychange', () => { if (document.hidden) clear(); });

  let shown = null, wheel = 0, k = 0; const ORDER = Object.keys(ITEM);
  const show = i => { if (i !== shown) { shown = i; face.innerHTML = i ? ITEM[i] : ''; } };
  return {
    clear, layout() { shape = null; },
    hold(on) { held = on ? BTN.reset : 0; press(); },
    item(i, roll) {
      if (i && !ITEM[i]) i = null; setClass(btn.item, 'full', !!i); setClass(btn.item, 'roll', !i && roll);
      if (!i && roll) { wheel ||= setInterval(() => show(ORDER[k++ % ORDER.length]), 110); } else { clearInterval(wheel); wheel = 0; show(i || null); }
    },
  };
}
