// The joystick itself: left and right under one thumb, the same two buttons as in the game on the phone,
// and gas, drift, brake and the item under the other.
// Fingers are followed one by one and judged by where they are, so sliding between buttons works. All positions are in the
// stage's own axes: `at(e)` turns a touch round when the stage is drawn sideways on an upright phone.
import { T } from '../lang/index.js';
import { BTN } from '../../shared/pads.js';
import { el, setClass } from '../race/ui/dom.js';
import { ITEM, UI } from '../race/ui/icons.js';

const HOP_GRACE = 300;  // ms: a thumb that jumps from gas to drift keeps the gas on
const now = () => performance.now();

export function createControls(root, { at, size, send, tick }) {
  const layer = el('div', 'ctl', '', root);
  const L = el('div', 'ctl-l', '', layer), R = el('div', 'ctl-r', '', layer);
  const way = { left: el('div', 'way left', UI.left, L), right: el('div', 'way right', UI.right, L) };
  const btn = {
    gas: el('div', 'tb gas', T`${UI.gas}<span>بنزين</span>`, R), drift: el('div', 'tb drift', T`${UI.drift}<span>درفت</span>`, R),
    brake: el('div', 'tb brake', T`${UI.brake}<span>بريك</span>`, R), item: el('div', 'tb item', '<em></em>', R),
  };
  const face = btn.item.firstChild;

  let shape = null, gasOff = -1e9, steer = 0, bits = 0, held = 0, sentSteer = 0, sentBits = 0;
  const fingers = new Map(); // right side: pointer id -> Set of buttons
  const thumbs = new Map();  // left side: pointer id -> 'left' | 'right', the newest press last

  const changed = () => { if (steer === sentSteer && bits === sentBits) return; sentSteer = steer; sentBits = bits; send(steer, bits); }; // at once, or a quick tap could vanish
  const press = () => {
    const was = bits; bits = held; for (const s of fingers.values()) for (const c of s) bits |= BTN[c];
    for (const c in btn) setClass(btn[c], 'is-down', bits & BTN[c]);
    if (bits & ~was & (BTN.drift | BTN.item)) tick?.();
    changed();
  };

  // ---- left and right ----
  // Two halves: a thumb slides from one to the other, and one that wanders off keeps steering. With both held the newer one wins.
  const turn = (id, w) => { if (thumbs.get(id) === w) return; thumbs.delete(id); if (w) thumbs.set(id, w); const l = [...thumbs.values()], on = l[l.length - 1]; steer = on === 'left' ? -1 : on === 'right' ? 1 : 0; for (const k in way) setClass(way[k], 'is-down', l.includes(k)); changed(); };
  const side = p => { if (!shape) measure(); return p.x < shape.mid ? 'left' : 'right'; };

  // ---- buttons ----
  function measure() {
    shape = { mid: L.offsetLeft + (way.left.offsetLeft + way.left.offsetWidth + way.right.offsetLeft) / 2 }; const x = R.offsetLeft, y = R.offsetTop;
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
    if (e.pointerType === 'mouse' && e.button) return; e.preventDefault(); if (!thumbs.size && !fingers.size) shape = null; // right after a turn or resize
    const p = at(e); try { layer.setPointerCapture(e.pointerId); } catch { /* finger already gone */ }
    if (p.x < size().w / 2) turn(e.pointerId, side(p)); else { fingers.set(e.pointerId, new Set()); apply(e.pointerId, under(p, new Set())); }
  };
  const move = e => { if (thumbs.has(e.pointerId)) turn(e.pointerId, side(at(e))); else if (fingers.has(e.pointerId)) apply(e.pointerId, under(at(e), fingers.get(e.pointerId))); };
  const up = e => { if (thumbs.has(e.pointerId)) turn(e.pointerId, null); else if (fingers.has(e.pointerId)) { apply(e.pointerId, []); fingers.delete(e.pointerId); } };
  const clear = () => { fingers.clear(); held = 0; gasOff = -1e9; for (const id of [...thumbs.keys()]) turn(id, null); press(); shape = null; };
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
