// The choices before a match, one page after the other: first the rules (with the place), then the person or the car. Used alone (solo.js) and in rooms (net/lobby.js).
import { T, again, onLang } from '../lang/index.js';
import './pages.css';
import { PLACES, RANDOM } from '../../shared/places/index.js';
import { placePic } from './places.js';
import { STAR } from './modes.js';
import { bagIcon } from '../skins/icons.js';

export const el = (tag, o = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(o)) k in e ? (e[k] = v) : e.setAttribute(k, v); e.append(...kids.filter(Boolean)); return e; };
const ARROW = '<svg class="arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4 7 12l8 8" fill="none" stroke="currentColor" stroke-width="4.500" stroke-linecap="round" stroke-linejoin="round"/></svg>';

export const DIE = '<svg class="die" viewBox="-116 -120 232 240" aria-hidden="true"><g transform="rotate(-9)"><path d="M0-104 92-51V53L0 106-92 53V-51Z" fill="#1c2352" stroke="#1c2352" stroke-width="18" stroke-linejoin="round"/><rect width="100" height="100" rx="17" transform="matrix(.866 .5 -.866 .5 0 -100)" fill="#fffdf6"/><rect width="100" height="100" rx="17" transform="matrix(.866 .5 0 1 -86.6 -50)" fill="#ffc531"/><rect width="100" height="100" rx="17" transform="matrix(.866 -.5 0 1 0 0)" fill="#f08a1d"/><g fill="#2a3160"><circle cx="50" cy="50" r="12" transform="matrix(.866 .5 -.866 .5 0 -100)"/><circle cx="24" cy="24" r="12" transform="matrix(.866 .5 0 1 -86.6 -50)"/><circle cx="76" cy="76" r="12" transform="matrix(.866 .5 0 1 -86.6 -50)"/><circle cx="24" cy="76" r="12" transform="matrix(.866 .5 0 1 -86.6 -50)"/><circle cx="76" cy="24" r="12" transform="matrix(.866 .5 0 1 -86.6 -50)"/><circle cx="50" cy="50" r="12" transform="matrix(.866 .5 0 1 -86.6 -50)"/><circle cx="24" cy="24" r="12" transform="matrix(.866 -.5 0 1 0 0)"/><circle cx="50" cy="50" r="12" transform="matrix(.866 -.5 0 1 0 0)"/><circle cx="76" cy="76" r="12" transform="matrix(.866 -.5 0 1 0 0)"/></g></g></svg>';

// One choice out of several. items: the values; fill(button, value) puts the content in. get() is read at every draw, set(v) is told about a press.
// dress(button, value) runs at every draw, for what changes while the button stays: the skin on a picture.
// Arrow keys go to the neighbour one sees in that direction, and choose it; past the edge on the side of the inventory's button they go to that.
export function radios({ label, className = 'pick', items, fill, dress, get, set, blocked = () => false }) {
  const all = items.map(v => { const b = el('button', { type: 'button', role: 'radio', onclick: () => set(v) }); fill(b, v); return b; });
  const box = el('div', { className, role: 'radiogroup', 'aria-label': label }, ...all);
  const move = (dx, dy) => {
    const i = Math.max(0, all.indexOf(document.activeElement) >= 0 ? all.indexOf(document.activeElement) : items.indexOf(get())), a = all[i].getBoundingClientRect(), mid = r => [(r.left + r.right) / 2, (r.top + r.bottom) / 2], [ax, ay] = mid(a);
    let best = null, far = Infinity; for (const [k, b] of all.entries()) { if (k === i || b.disabled || b.hidden) continue; const [x, y] = mid(b.getBoundingClientRect()), along = (x - ax) * dx + (y - ay) * dy, off = Math.abs((x - ax) * dy) + Math.abs((y - ay) * dx), d = along + off * 2.5; if (along > 4 && off <= along * 2.2 && d < far) { far = d; best = k; } }
    if (best === null) { const g = dx && box.closest('.page')?.querySelector('.bag:not([hidden])'), r = g && g.getBoundingClientRect(); if (r?.width && (mid(r)[0] - ax) * dx > 0) { g.focus(); return true; } return false; } all[best].focus(); set(items[best]); return true;
  };
  box.addEventListener('keydown', e => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (d && !e.ctrlKey && !e.altKey && !e.metaKey && (move(...d) || d[0])) { e.preventDefault(); e.stopPropagation(); } });
  const draw = (off = false) => { const now = items.indexOf(get()); all.forEach((b, i) => { b.setAttribute('aria-checked', String(i === now)); b.tabIndex = i === Math.max(0, now) ? 0 : -1; b.disabled = off || blocked(items[i]); dress?.(b, items[i]); }); };
  return { box, draw, all, focus: () => (all.find(b => b.tabIndex === 0) || all[0]).focus() };
}

// The places of a mode as pictures, and the random choice at the end. Up to nine places are all in view, more of them scroll.
export function placePicker(kind, { get, set }) {
  const real = PLACES[kind], full = real.length > 5 && real.length % 3 === 0, list = [...real, RANDOM], n = full ? real.length : list.length, c = n < 5 ? 2 : 3, spare = (c - n % c) % c; // full: the places fill the grid, so random is a low strip under them
  const p = radios({ label: T('المكان'), className: `places${n > 9 ? ' many' : ''}${full ? ' strip' : ''}`, items: list.map(x => x.id), get, set, fill(b, id) { const x = list.find(q => q.id === id), src = placePic(kind, id); if (src) b.append(el('img', { src, alt: '', draggable: false })); b.append(el('span', {}, el('b', { textContent: x.name }), el('small', { textContent: x.line }))); if (full && x === RANDOM) b.lastChild.insertAdjacentHTML('afterbegin', DIE); b.setAttribute('aria-label', T`${x.name}، ${x.line}`); } });
  p.box.style.setProperty('--c', c); p.box.style.setProperty('--rows', Math.ceil(n / c)); if (spare) p.all[0].style.gridColumn = `span ${spare + 1}`; return p; // no hole in the grid
}
// The way into the inventory (المخزون), from a page where one picks something. line: what one finds in it, in a few words. draw(n): n skins in it were never looked at, so it gets a dot.
export function bagButton(line, onPress) {
  const icon = el('i', { 'aria-hidden': 'true' }), box = el('button', { type: 'button', className: 'bag', onclick: onPress }, icon, el('span', {}, el('b', { textContent: T('المخزون') }), line && el('small', { textContent: line }))); icon.innerHTML = bagIcon();
  return { box, draw(n = 0) { box.classList.toggle('fresh', n > 0); } };
}
export const row = (label, box) => el('div', { className: 'rule' }, el('span', { textContent: label }), box);

// pages: [{ name, body, focus() }]. onExit: back from the first page. onGo: the start button of the last page. head: something for the top beside the steps.
// -> { root, step, show(i), back(), next(), only(i | null), goB, backB }; only(i): just that page, without the steps (friends in a room).
export function createPages({ className = '', label, title = '', head = null, pages, onExit, onGo, goText, exitText = T('رجوع'), onStep = () => {} }) {
  let step = 0, just = null; const last = () => just !== null || step === pages.length - 1;
  const steps = pages.map((p, i) => el('button', { type: 'button', onclick: () => show(i) }, el('i', { textContent: i + 1 }), el('span', { textContent: p.name })));
  const backB = el('button', { type: 'button', className: 'small back', onclick: () => back() }), backT = el('span'); backB.innerHTML = ARROW; backB.append(backT);
  const goB = el('button', { type: 'button', className: 'big go', onclick: () => next() }), goT = el('span'), star = el('i'), arrow = el('i'); star.innerHTML = STAR; arrow.innerHTML = ARROW; goB.append(star, goT, arrow);
  const nav = el('nav', { className: 'steps', 'aria-label': T('الصفحات') }, ...steps), bodies = pages.map(p => { p.body.classList.add('page'); return p.body; }), mid = el('div', { className: 'mid' }, ...bodies);
  const root = el('section', { className: 'pages ' + className, tabIndex: -1, 'aria-label': label }, el('header', {}, title && el('h2', { textContent: title }), head, nav), mid, el('footer', {}, backB, goB)); let go = goText;
  function draw() {
    root.dataset.step = step; root.classList.toggle('one', just !== null); nav.hidden = just !== null; bodies.forEach((b, i) => { b.hidden = i !== step; });
    steps.forEach((b, i) => { b.setAttribute('aria-current', i === step ? 'step' : 'false'); b.classList.toggle('done', i < step); });
    goT.textContent = last() ? go : T('التالي'); star.hidden = !last(); arrow.hidden = last(); backT.textContent = step === 0 || just !== null ? exitText : pages[step - 1].name;
  }
  function show(i, focus = true) { step = just ?? Math.max(0, Math.min(pages.length - 1, i)); draw(); mid.scrollTop = 0; if (focus) root.focus({ preventScroll: true }); onStep(step); }
  const back = () => { if (just === null && step > 0) { show(step - 1); return true; } onExit(); return false; }, next = () => (last() ? onGo() : show(step + 1));
  // Enter goes on, from wherever one is; the arrows start with the page's main choice.
  root.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
    if (e.key === 'Enter' && !e.repeat && !e.target.closest('input,footer,nav,.small,.bag')) { e.preventDefault(); if (!goB.hidden && !goB.disabled) next(); }
    else if (e.key.startsWith('Arrow') && (e.target === root || e.target.closest('footer,nav,.bag'))) { e.preventDefault(); pages[step].focus?.(); }
  });
  draw(); onLang(() => { go = again(go); exitText = again(exitText); for (const p of pages) p.name = again(p.name); draw(); });
  return { root, get step() { return step; }, show, back, next, only(i) { if (i === just) return; just = i; if (i !== null) step = i; draw(); }, text(t) { if (t !== go) { go = t; draw(); } }, goB, backB, nav };
}
