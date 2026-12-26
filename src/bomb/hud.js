// What the player reads during a bomb round. Plain page elements over the canvas, touched only when a value changes. Shared shapes (clock, feed, stick, menu) come from the war's hud.css.
import { DIR, T } from '../lang/index.js';
import '../net/lobby.css';
import '../battle/hud.css';
import './hud.css';
import { ITEMS } from '../../shared/bomb/config.js';
import { ICONS, settings, saveSettings } from './input.js';
const el = (tag, o = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(o)) k in e ? (e[k] = v) : e.setAttribute(k, v); e.append(...kids.filter(k => k !== null && k !== undefined)); return e; };
const text = (e, v) => { v = String(v); if (e._t !== v) { e._t = v; e.textContent = v; } }, html = (e, v) => { if (e._t !== v) { e._t = v; e.innerHTML = v; } }, css = (e, k, v) => { const p = '_' + k; if (e[p] !== v) { e[p] = v; e.style.setProperty(k, v); } }, cls = (e, k, v) => { v = !!v; const p = '.' + k; if (e[p] !== v) { e[p] = v; e.classList.toggle(k, v); } }, hide = (e, v) => { v = !!v; if (e.hidden !== v) e.hidden = v; };
const replay = (e, k) => { e.classList.remove(k); void e.offsetWidth; e.classList.add(k); };
export const BOMB = n => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.500 7.500l2-2.300c1.200-1.300 2.800-.9 3.700.3" fill="none" stroke="#c9905a" stroke-width="1.900" stroke-linecap="round"/><path d="M20.800 2.200l.5 1.900 1.900.5-1.900.6-.5 1.900-.6-1.900-1.900-.6 1.900-.5z" fill="#ffc531"/><rect x="11.800" y="5.700" width="4.600" height="3.200" rx="1" transform="rotate(38 14 7.300)" fill="${n ? '#5b2aa0' : '#3a4373'}"/><circle cx="10" cy="14.500" r="7.700" fill="${n ? '#8b4be0' : '#262e58'}"/><path d="M5.300 12.800a5 5 0 0 1 2.900-3.200" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="1.700" stroke-linecap="round"/></svg>`;
const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.300l2.900 6.200 6.800.8-5 4.700 1.300 6.700-6-3.300-6 3.300 1.300-6.700-5-4.700 6.800-.8z" fill="#ffc531" stroke="#c77f0a" stroke-width="1.300" stroke-linejoin="round"/></svg>';
const HAND = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 11V4.600a1.700 1.700 0 0 1 3.400 0V10l5 1.100c1.500.3 2.300 1.400 2.100 2.900l-.7 4.200c-.3 1.900-1.500 3-3.400 3h-3.600c-1.300 0-2.200-.5-3-1.500l-4-5.200c-1.100-1.500.6-3.100 2-2.100z" fill="#fffdf6" stroke="#2a3160" stroke-width="1.700" stroke-linejoin="round"/></svg>';
const arcs = '<svg viewBox="0 0 100 100" aria-hidden="true"><g fill="none" stroke-linecap="round" stroke-dasharray="42 30.260"><circle cx="50" cy="50" r="46" stroke="#2a3160" stroke-opacity=".7" stroke-width="7"/><circle cx="50" cy="50" r="46" stroke="currentColor" stroke-width="4"/></g></svg>';
export const itemOf = id => ITEMS.find(i => i.id === id) || null;

export function createHud({ parent = document.body, onLeave, onPlay, onMenu, onMute, onNext }) {
  const root = el('div', { className: 'wb bb', hidden: true, dir: DIR }), touch = el('div', { className: 'wb-touch' });
  // top: my stars, the clock, who has it
  const time = el('b', { className: 'wb-time', dir: 'ltr' }), starN = el('b', { dir: 'ltr' }), stars = el('span', { className: 'wb-side bb-stars' }, el('i', { innerHTML: STAR }), starN), who = el('span', { className: 'wb-side bb-who none' }), top = el('div', { className: 'wb-top bb-top' }, stars, time, who);
  const rows = [0, 1].map(n => { const name = el('span', { dir: 'auto' }), e = el('span', { className: 'bb-row', hidden: true }, el('i', { innerHTML: BOMB(n) }), name); who.append(e); return { e, name }; });
  const corner = el('div', { className: 'wb-corner' }, el('button', { className: 'wb-tap', type: 'button', 'aria-label': T('القائمة'), innerHTML: ICONS.menu, onclick: () => onMenu() })), feed = el('ol', { className: 'wb-feed bb-feed', 'aria-live': 'off' });
  // middle
  const edge = el('div', { className: 'bb-edge' }), flash = el('div', { className: 'bb-flash' }), cross = el('i', { className: 'bb-cross', hidden: true }), radar = el('div', { className: 'bb-radar', dir: 'ltr' }), tags = el('div', { className: 'wb-tags', dir: 'ltr' }), marks = el('div', { className: 'bb-marks', dir: 'ltr' }), tip = el('i', { className: 'bb-tip', hidden: true });
  const arrows = Array.from({ length: 4 }, () => { const s = el('span', { innerHTML: '<svg class="foe" viewBox="0 0 140 46" preserveAspectRatio="none"><path d="M12 40Q70 4 128 40"/><path class="c" d="M12 40Q70 4 128 40"/><path class="t" d="M56 17L70 1l14 16z"/></svg><svg class="prey" viewBox="0 0 30 24"><path class="t" d="M15 2L27 21 15 16 3 21z"/></svg>' }), e = el('i', { className: 'bb-arc', hidden: true }, s); radar.append(e); return { e, s }; });
  const rings = Array.from({ length: 5 }, () => { const e = el('i', { className: 'bb-mark', hidden: true, innerHTML: arcs + '<b>' + HAND + '</b>' }); marks.append(e); return e; }), aim = el('i', { className: 'bb-aim', hidden: true, innerHTML: '<svg viewBox="0 0 40 40" fill="none" stroke-linecap="round"><g stroke="#2a3160" stroke-opacity=".75" stroke-width="6.500"><circle cx="20" cy="20" r="12"/><path d="M20 3v8M20 29v8M3 20h8M29 20h8"/></g><g stroke="#ffc531" stroke-width="3.500"><circle cx="20" cy="20" r="12"/><path d="M20 3v8M20 29v8M3 20h8M29 20h8"/></g></svg>' }); marks.append(aim);
  const count = el('div', { className: 'bb-count', role: 'status', hidden: true, dir: 'ltr' }), line = el('div', { className: 'bb-line', role: 'status' }), pop = el('div', { className: 'bb-pop', role: 'status' }), say = el('div', { className: 'bb-say' }, count, line, pop);
  const itemI = el('i'), itemN = el('span'), item = el('div', { className: 'bb-item', hidden: true }, itemI, itemN, el('kbd', { textContent: 'E' })), watchN = el('b', { dir: 'auto' }), watch = el('div', { className: 'bb-watch', hidden: true }, el('p', { textContent: T('تلعب بالجولة الجاية') }), el('button', { type: 'button', onclick: () => onNext() }, el('i', { innerHTML: ICONS.eye }), watchN));
  const endH = el('h2'), endP = el('p'), end = el('div', { className: 'bb-end', role: 'status', hidden: true }, endH, endP);
  // press to play, menu
  const playL = el('div', { className: 'wb-play', hidden: true, onclick: () => onPlay() }, el('button', { type: 'button', className: 'wb-bigb' }, T('اضغط حتى تلعب')), el('p', { textContent: T('الماوس يصير للنظر، و Esc يفتح القائمة') }));
  const sens = el('input', { type: 'range', min: '0.2', max: '3', step: '0.05', value: settings.sens }), sensV = el('output', { textContent: settings.sens.toFixed(2), dir: 'ltr' }), inv = el('input', { type: 'checkbox', checked: settings.invert }), mute = el('input', { type: 'checkbox', checked: settings.mute }), quiet = el('input', { type: 'checkbox', checked: !settings.music });
  sens.addEventListener('input', () => { settings.sens = Number(sens.value); sensV.textContent = settings.sens.toFixed(2); saveSettings(); }); inv.addEventListener('change', () => { settings.invert = inv.checked; saveSettings(); }); mute.addEventListener('change', () => { settings.mute = mute.checked; saveSettings(); onMute?.(mute.checked); }); quiet.addEventListener('change', () => { settings.music = !quiet.checked; saveSettings(); });
  const cont = el('button', { type: 'button', className: 'big', textContent: T('كمّل اللعب'), onclick: () => onPlay() }), leave = el('button', { type: 'button', className: 'small', textContent: T('اطلع من الجولة'), onclick: () => onLeave() });
  const help = el('dl', { className: 'wb-help' }, ...[['W A S D', T('حركة')], ['Space', T('قفز وتسلق')], ['Shift / C', T('زحلقة')], [T('يسار الماوس'), T('انطي القنبلة أو ارميها')], ['E / Q', T('استعمل الي بإيدك')]].map(([k, v]) => el('div', {}, el('dt', { textContent: k }), el('dd', { textContent: v }))));
  const menu = el('div', { className: 'qq wb-menu', hidden: true, role: 'dialog', 'aria-label': T('القائمة') }, el('div', { className: 'card' }, cont, el('label', {}, el('span', { className: 'row' }, T('سرعة النظر'), sensV), sens), el('div', { className: 'wb-boxes' }, el('label', { className: 'wb-sw' }, inv, T('اعكس فوق وجوّه')), el('label', { className: 'wb-sw' }, mute, T('سكّت الصوت')), el('label', { className: 'wb-sw' }, quiet, T('سكّت الموسيقى'))), help, leave));
  root.append(edge, tags, marks, radar, touch, cross, tip, flash, say, top, corner, feed, item, watch, end, playL); parent.append(root, menu);

  let popT = 0, lineT = 0, tipT = 0, btn = null; const tagEls = new Map(), feedT = [], keep = new Set();
  const nameOf = (p, c = '') => { const s = el('span', { className: c, dir: 'auto', textContent: p?.name || T('لاعب') }); s.style.setProperty('--p', p?.css || '#a7a9bd'); return s; };
  const ui = {
    root, touch, menu,
    show(v) { hide(root, !v); if (!v) hide(menu, true); }, buttons(b) { btn = b; },
    reset() { for (const e of [end, count, item, watch, aim, cross, tip, ...rings, ...arrows.map(a => a.e), ...rows.map(r => r.e)]) hide(e, true); who['.none'] = true; who.classList.add('none'); if (btn) btn.use.hidden = true; feed.replaceChildren(); feedT.length = 0; tagEls.forEach(t => t.e.remove()); tagEls.clear(); keep.clear(); pop.className = 'bb-pop'; line.className = 'bb-line'; edge.className = 'bb-edge'; flash.className = 'bb-flash'; for (const e of [edge, time, top, root]) for (const k of Object.keys(e)) if (k[0] === '.') delete e[k]; time.className = 'wb-time'; root.classList.remove('watcher', 'dance', 'over'); popT = lineT = 0; },
    state(s, isTouch) { hide(playL, s !== 'play'); if (menu.hidden !== (s !== 'menu')) { menu.hidden = s !== 'menu'; if (s === 'menu') { mute.checked = settings.mute; quiet.checked = !settings.music; cont.focus({ preventScroll: true }); } } root.classList.toggle('touch', isTouch); },
    // left: ms to the bang; lit: the bomb is out
    time(ms, lit) { const s = Math.max(0, Math.ceil(ms / 1000)), v = lit && s <= 10 ? String(s) : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; if (time._t !== v) { text(time, v); if (lit && s <= 10) replay(time, 'beat'); } cls(time, 'last', lit && s <= 20); cls(time, 'ten', lit && s <= 10); },
    stars(n) { if (starN._t !== undefined && n > Number(starN._t)) replay(stars, 'up'); text(starN, n); },
    holder(i, p, mine) { const r = rows[i]; hide(r.e, !p); if (p) { text(r.name, mine ? T('إنت') : p.name); css(r.e, '--p', p.css); cls(r.e, 'mine', mine); } cls(who, 'none', rows.every(q => q.e.hidden)); },
    item(id, isTouch) { const I = itemOf(id), i = I ? ICONS[I.key] : ''; if (btn) { btn.use.hidden = !I; if (I && btn.use._t !== i) { btn.use._t = i; btn.use.innerHTML = i; } } hide(item, !I || isTouch); if (I) { html(itemI, i); text(itemN, T(I.name)); } }, itemNew() { if (btn) replay(btn.use, 'new'); replay(item, 'new'); },
    hold(v, hot) { cls(edge, 'on', v); cls(edge, 'hot', v && hot); }, lock(v) { cls(edge, 'lock', v); cls(root, 'locked', v); },
    flash() { replay(flash, 'go'); }, cross(v, on) { hide(cross, !v); cls(cross, 'on', on); },
    count(n, big) { hide(count, n === null); if (n !== null && count._t !== String(n)) { text(count, n); cls(count, 'big', big); replay(count, 'go'); } },
    line(t, kind = '', s = 2.4) { line.textContent = t; line.className = 'bb-line ' + kind; replay(line, 'go'); line.style.animationDuration = `${s}s`; lineT = s; },
    hush() { line.className = 'bb-line'; lineT = 0; },
    pop(t, kind = '') { pop.textContent = t; pop.className = 'bb-pop ' + kind; replay(pop, 'go'); popT = 1.7; },
    once(k, t, kind) { if (keep.has(k)) return false; keep.add(k); ui.line(t, kind, 2.8); return true; },
    press(x, y, good) { hide(tip, false); tip.style.translate = `${x}px ${y}px`; tip.className = 'bb-tip' + (good ? ' good' : ''); replay(tip, 'go'); tipT = 0.4; },
    // l: { a (radians, clockwise from up), k (0..1 how near), back, kind: 'foe' | 'prey', css } ; n of them
    radar(l, n) { for (let i = 0; i < arrows.length; i++) { const { e, s } = arrows[i], o = i < n ? l[i] : null; hide(e, !o); if (!o) continue; e.style.rotate = `${o.a.toFixed(2)}rad`; cls(e, 'prey', o.kind === 'prey'); cls(e, 'near', o.kind === 'foe' && o.k > 0.55); cls(e, 'back', o.back && o.k > 0.3); css(e, '--k', (Math.round(o.k * 12) / 12).toFixed(2)); css(e, '--p', o.css); } },
    // people one could give it to: { x, y, d } in pixels
    marks(l, n, best) { for (let i = 0; i < rings.length; i++) { const e = rings[i], o = i < n ? l[i] : null; hide(e, !o); if (!o) continue; e.style.translate = `${o.x.toFixed(1)}px ${o.y.toFixed(1)}px`; css(e, '--d', `${Math.round(o.d / 4) * 4}px`); cls(e, 'best', i === best); } },
    aim(x, y) { hide(aim, x === null); if (x !== null) aim.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`; },
    // names over heads: { id, name, css, x, y, bomb (-1 = none), faint, k }
    tags(l, n) { for (const t of tagEls.values()) t.on = false; for (let i = 0; i < n; i++) { const p = l[i]; let t = tagEls.get(p.id); if (!t) { const b = el('i'), nm = el('span', { dir: 'auto', textContent: p.name }), e = el('span', { className: 'bb-tag' }, b, nm); e.style.setProperty('--p', p.css); tags.append(e); tagEls.set(p.id, t = { e, b, nm }); } t.on = true; hide(t.e, false); t.e.style.translate = `${p.x.toFixed(1)}px ${p.y.toFixed(1)}px`; cls(t.e, 'has', p.bomb >= 0); cls(t.e, 'faint', p.faint); hide(t.nm, p.faint); if (p.bomb >= 0) html(t.b, BOMB(p.bomb)); } for (const t of tagEls.values()) if (!t.on) hide(t.e, true); },
    feed(a, b, n, how, mine) { const li = el('li', { className: mine ? 'mine' : '' }); if (a) li.append(nameOf(a)); li.append(el('i', { className: how === 'throw' ? 'fly' : '', innerHTML: BOMB(n) })); if (b) li.append(nameOf(b)); feed.append(li); feedT.push([li, 4]); while (feed.children.length > 3) { feedT.shift(); feed.firstChild.remove(); } },
    watching(p) { hide(watch, !p); cls(root, 'watcher', !!p); if (p) { text(watchN, T`تتفرج على ${p.name}`); } },
    end(o) { hide(end, !o); if (o) { text(endH, o.title); text(endP, o.text); hide(endP, !o.text); cls(end, 'win', o.win); cls(end, 'lost', o.lost); replay(end, 'go'); root.classList.add('over'); } }, dance() { root.classList.add('dance'); },
    update(dt) { if (popT > 0 && (popT -= dt) <= 0) pop.className = 'bb-pop'; if (lineT > 0 && (lineT -= dt) <= 0) line.className = 'bb-line'; if (tipT > 0 && (tipT -= dt) <= 0) hide(tip, true); for (const f of feedT) f[1] -= dt; while (feedT.length && feedT[0][1] <= 0) feedT.shift()[0].remove(); },
    dispose() { root.remove(); menu.remove(); },
  };
  return ui;
}
