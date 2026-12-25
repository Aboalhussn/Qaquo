// What the player reads during a war match. Plain page elements over the canvas, touched only when a value changes.
import { VIEW_ICON, VIEW_LABEL } from '../app/view.js';
import '../net/lobby.css';
import './hud.css';
import { ICONS, settings, saveSettings } from './input.js';
import { COIN, money } from './shop.js';
const hex = n => '#' + (n ?? 0xa7a9bd).toString(16).padStart(6, '0');
const el = (tag, o = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(o)) k in e ? (e[k] = v) : e.setAttribute(k, v); e.append(...kids.filter(k => k !== null && k !== undefined)); return e; };
const text = (e, v) => { v = String(v); if (e._t !== v) { e._t = v; e.textContent = v; } }, html = (e, v) => { if (e._t !== v) { e._t = v; e.innerHTML = v; } }, css = (e, k, v) => { const p = '_' + k; if (e[p] !== v) { e[p] = v; e.style.setProperty(k, v); } }, cls = (e, k, v) => { v = !!v; const p = '.' + k; if (e[p] !== v) { e[p] = v; e.classList.toggle(k, v); } }, hide = (e, v) => { v = !!v; if (e.hidden !== v) e.hidden = v; };
const replay = (e, k) => { e.classList.remove(k); void e.offsetWidth; e.classList.add(k); };
const RING = 2 * Math.PI * 27, nth = ['', 'الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس', 'السادس'];
const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 21S3 15 3 8.800A4.800 4.800 0 0 1 12 6.500 4.800 4.800 0 0 1 21 8.800C21 15 12 21 12 21z"/></svg>';
const ICE = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v20M3.300 7l17.400 10M20.700 7L3.300 17M9.500 3.800L12 6.300l2.500-2.500M9.500 20.200l2.500-2.500 2.500 2.500M3.200 10.600l3.400-.9-.9-3.400M20.800 13.400l-3.400.9.9 3.400M20.800 10.600l-3.400-.9.9-3.400M3.200 13.400l3.400.9-.9 3.400"/></svg>';

// Looking through the falcon rifle: our own mark. A gold beak points at the middle, two wings carry it, short steps below for the distance.
const tick = (x, y, l, up) => (up ? `M${x} ${y - l / 2}v${l}` : `M${x - l / 2} ${y}h${l}`), both = d => `<path d="${d}"/><path d="${d}" transform="scale(-1 1)"/>`;
const SCOPE = `<i></i><svg viewBox="-100 -100 200 200" fill="none" stroke-linecap="butt"><circle r="96" stroke="#05070d" stroke-width="3"/><circle r="93.600" stroke="#ffc531" stroke-width=".55" opacity=".75"/><g stroke="#ffc531" stroke-width="1.600">${both('M91 0H86M64.700 64.700l-3.500-3.500M64.700-64.700l-3.500 3.500')}</g>
<g stroke="#fff" stroke-opacity=".5" stroke-width="1.500">${both('M84 0H46M44 0L34 3.500H17')}<path d="M0 84V48M0-84V-48"/></g><g stroke="#0d1120" stroke-width=".8">${both('M84 0H46M44 0L34 3.500H17')}<path d="M0 84V48M0-84V-48"/></g>
<g stroke="#0d1120" stroke-width="3">${both('M84 0H60')}<path d="M0 84V60"/></g><path stroke="#0d1120" stroke-width=".7" d="${[24, 30].map(x => tick(x, 3.5, 4, 1) + tick(-x, 3.5, 4, 1)).join('')}${[[14, 9], [22, 7], [30, 5], [38, 3.500]].map(([y, l]) => tick(0, y, l)).join('')}"/>
<path d="M-7 8.500L0 .8 7 8.500 4.800 9.600 0 4.600-4.800 9.600z" fill="#ffc531" stroke="#0d1120" stroke-width=".5" stroke-linejoin="round"/><circle r=".75" fill="#ff4a36"/></svg>`;
export function createHud({ parent = document.body, onLeave, onPlay, onMenu, onMute, onMusic, onView, onShop }) {
  const root = el('div', { className: 'wb', hidden: true, dir: 'rtl' }), touch = el('div', { className: 'wb-touch' });
  // top
  const time = el('b', { className: 'wb-time', dir: 'ltr' }), left = el('span', { className: 'wb-side' }), right = el('span', { className: 'wb-side' }), top = el('div', { className: 'wb-top' }, right, time, left);
  const menuB = el('button', { className: 'wb-tap', type: 'button', 'aria-label': 'القائمة', innerHTML: ICONS.menu }), listB = el('button', { className: 'wb-tap wb-listb', type: 'button', 'aria-label': 'النتائج', innerHTML: ICONS.list }), feed = el('ol', { className: 'wb-feed', 'aria-live': 'off' });
  const viewB = el('button', { type: 'button', className: 'wb-tap wb-view', innerHTML: VIEW_ICON }), scope = el('div', { className: 'wb-scope', hidden: true, 'aria-hidden': 'true', innerHTML: SCOPE });
  const corner = el('div', { className: 'wb-corner' }, menuB, listB, viewB); viewB.addEventListener('click', () => onView?.()); let pinned = false; menuB.addEventListener('click', () => onMenu()); listB.addEventListener('click', () => { pinned = !pinned; });
  const cashN = el('b', { dir: 'ltr' }), plus = el('span', { className: 'wb-plus', dir: 'ltr' }), cash = el('button', { type: 'button', className: 'wb-cash', 'aria-label': 'متجر الأسلحة' }, el('i', { innerHTML: COIN }), cashN, el('kbd', { textContent: 'B' }), plus); cash.addEventListener('click', () => onShop?.());
  // health and weapon
  const hpFill = el('i'), hpLate = el('u'), hpNum = el('b', { dir: 'ltr' }), hp = el('div', { className: 'wb-hp', role: 'img' }, el('span', { innerHTML: HEART }), el('div', {}, hpLate, hpFill), hpNum);
  const gunIcon = el('span', { className: 'wb-gi' }), gunName = el('small'), clip = el('b'), spare = el('em'), other = el('span', { className: 'wb-other' }), ball = el('span', { className: 'wb-ball', innerHTML: ICONS.balloon + '<b></b>' }), ballN = ball.lastChild;
  const gun = el('div', { className: 'wb-gun' }, gunIcon, el('div', {}, gunName, el('span', { dir: 'ltr', className: 'wb-ammo' }, clip, spare)), el('div', { className: 'wb-extra' }, ball, other));
  const frozen = el('div', { className: 'wb-frozen', role: 'status', hidden: true }, el('i', { innerHTML: ICE }), 'تجمّدت');
  // middle
  const ring = el('span', { className: 'wb-ring', hidden: true, innerHTML: `<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="27"/><circle class="f" cx="32" cy="32" r="27" stroke-dasharray="${RING}"/></svg>` }), ringF = ring.querySelector('.f');
  const hit = el('span', { className: 'wb-hit', innerHTML: '<i></i><i></i><i></i><i></i>' }), cross = el('div', { className: 'wb-cross' }, el('i'), el('i'), el('i'), el('i'), el('u'), ring, hit), block = el('div', { className: 'wb-block', hidden: true });
  const arcs = Array.from({ length: 4 }, () => ({ e: el('i', { className: 'wb-arc' }), t: 0, a: 0 })), hurt = el('div', { className: 'wb-hurt' }), low = el('div', { className: 'wb-low' }), edge = el('div', { className: 'wb-edge', hidden: true }, el('p', { textContent: 'هاي حدود الساحة، ارجع' }));
  const count = el('div', { className: 'wb-count', role: 'status', hidden: true }), pop = el('div', { className: 'wb-pop', role: 'status' }), tags = el('div', { className: 'wb-tags' });
  const outBy = el('p'), outN = el('b'), out = el('div', { className: 'wb-out', role: 'status', hidden: true }, outBy, el('div', {}, 'ترجع بعد ', outN)), endH = el('h2'), endP = el('p'), end = el('div', { className: 'wb-end', role: 'status', hidden: true }, endH, endP);
  // press to play, menu, scores
  const playL = el('div', { className: 'wb-play', hidden: true }, el('button', { type: 'button', className: 'wb-bigb' }, 'اضغط حتى تلعب'), el('p', { textContent: 'الماوس يصير للتصويب، و Esc يفتح القائمة' }));
  const sens = el('input', { type: 'range', min: '0.2', max: '3', step: '0.05', value: settings.sens }), sensV = el('output', { textContent: settings.sens.toFixed(2), dir: 'ltr' }), inv = el('input', { type: 'checkbox', checked: settings.invert }), mute = el('input', { type: 'checkbox', checked: settings.mute }), quiet = el('input', { type: 'checkbox', checked: !settings.music });
  sens.addEventListener('input', () => { settings.sens = Number(sens.value); sensV.textContent = settings.sens.toFixed(2); saveSettings(); }); inv.addEventListener('change', () => { settings.invert = inv.checked; saveSettings(); }); mute.addEventListener('change', () => { settings.mute = mute.checked; saveSettings(); onMute?.(mute.checked); }); quiet.addEventListener('change', () => { settings.music = !quiet.checked; saveSettings(); onMusic?.(settings.music); });
  const cont = el('button', { type: 'button', className: 'big', textContent: 'كمّل اللعب' }), leave = el('button', { type: 'button', className: 'small', textContent: 'اطلع من الجولة' });
  const help = el('dl', { className: 'wb-help' }, ...[['W A S D', 'حركة'], ['Shift', 'ركض'], ['Space', 'قفز'], ['يسار الماوس', 'رمي'], ['يمين الماوس', 'تصويب'], ['R', 'تعبئة'], ['1  2', 'تبديل السلاح'], ['Q', 'رمانة'], ['B', 'المتجر'], ['V', 'المنظور'], ['Tab', 'النتائج']].map(([k, v]) => el('div', {}, el('dt', { textContent: k }), el('dd', { textContent: v }))));
  const menu = el('div', { className: 'qq wb-menu', hidden: true, role: 'dialog', 'aria-label': 'القائمة' }, el('div', { className: 'card' }, cont, el('label', {}, el('span', { className: 'row' }, 'سرعة النظر', sensV), sens), el('div', { className: 'wb-boxes' }, el('label', { className: 'wb-sw' }, inv, 'اعكس فوق وجوّه'), el('label', { className: 'wb-sw' }, mute, 'سكّت الصوت'), el('label', { className: 'wb-sw' }, quiet, 'سكّت الموسيقى')), help, leave));
  cont.addEventListener('click', () => onPlay()); playL.addEventListener('click', () => onPlay()); leave.addEventListener('click', () => onLeave());
  const rows = el('div', { className: 'wb-rows' }), table = el('div', { className: 'wb-table', hidden: true }, rows); table.addEventListener('click', () => { pinned = false; });
  root.append(scope, hurt, low, edge, tags, touch, cross, block, ...arcs.map(a => a.e), top, corner, feed, hp, frozen, gun, cash, pop, count, out, end, table, playL); parent.append(root, menu);

  let hitT = 0, popT = 0, hpWas = 100, lateT = 0; const tagEls = new Map(), feedT = [];
  const nameOf = (p, c = '') => { const s = el('span', { className: c, dir: 'auto', textContent: p?.name || 'لاعب' }); s.style.setProperty('--p', p?.css || '#a7a9bd'); return s; };
  const ui = {
    root, touch, menu,
    show(v) { hide(root, !v); if (!v) { hide(menu, true); hide(table, true); pinned = false; } }, get pinned() { return pinned; },
    reset() { for (const e of [out, end, count, edge, ring, block, frozen]) hide(e, true); feed.replaceChildren(); feedT.length = 0; tagEls.forEach(t => t.e.remove()); tagEls.clear(); pop.className = 'wb-pop'; hpWas = 100; css(hurt, 'opacity', '0'); pinned = false; },
    state(s, isTouch) { hide(playL, s !== 'play'); if (menu.hidden !== (s !== 'menu')) { menu.hidden = s !== 'menu'; if (s === 'menu') { mute.checked = settings.mute; quiet.checked = !settings.music; cont.focus({ preventScroll: true }); } } cls(root, 'touch', isTouch); },
    time(ms) { const s = Math.max(0, Math.ceil(ms / 1000)); text(time, `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`); cls(time, 'last', s <= 20); },
    place(pos, n, score) { text(right, `${nth[pos] || pos} من ${n}`); text(left, `النقاط ${score}`); cls(top, 'teams', false); },
    teams(a, b, mine, A, B) { cls(top, 'teams', true); text(right, a); text(left, b); css(right, '--p', hex(A.color)); css(left, '--p', hex(B.color)); cls(right, 'mine', mine === 0); cls(left, 'mine', mine === 1); right.title = A.name; left.title = B.name; },
    health(v, safe) { v = Math.max(0, Math.round(v)); if (hp._v !== v) { hp._v = v; hp.setAttribute('aria-label', `الصحة ${v}`); text(hpNum, v); css(hpFill, 'scale', `${v / 100} 1`); if (v >= hpWas) css(hpLate, 'scale', `${v / 100} 1`); else lateT = 0.35; hpWas = v; } cls(hp, 'low', v <= 30); cls(low, 'on', v <= 30 && v > 0); cls(hp, 'safe', safe); },
    weapon({ icon, name, clip: c, spare: s, otherIcon, balloons, btn }) { html(gunIcon, icon); text(gunName, name); text(clip, c); text(spare, s === Infinity ? ' / ∞' : ` / ${s}`); cls(clip, 'no', c === 0); html(other, otherIcon || ''); hide(other, !otherIcon); text(ballN, balloons); cls(ball, 'no', !balloons);
      if (btn) { text(btn.reload.lastChild, c); html(btn.swap.firstChild.nodeType === 1 && btn.swap.firstChild.tagName !== 'B' ? btn.swap.firstChild : btn.swap.insertBefore(el('span'), btn.swap.firstChild), otherIcon || ''); cls(btn.swap, 'no', !otherIcon); text(btn.balloon.lastChild, balloons); cls(btn.balloon, 'no', !balloons); cls(btn.reload, 'want', c === 0); } },
    cash(v, can, add) { text(cashN, money(v)); cls(cash, 'can', can); if (add) { text(plus, `+${add}`); replay(cash, 'up'); } },
    scope(v) { if (scope._v === v) return; scope._v = v; hide(scope, !v); css(scope, 'opacity', v.toFixed(2)); cls(root, 'scoped', v > 0.5); }, // 0..1: it comes up as the eye reaches the glass
    view(v) { if (viewB.dataset.v !== v) { viewB.dataset.v = v; viewB.setAttribute('aria-label', VIEW_LABEL[v]); cls(viewB, 'on', v === 'first'); } },
    cross(gap, onEnemy, aim, shown, far, sights) { cls(cross, 'iron', sights && aim); /* the weapon's own sights do the work */ cls(cross, 'far', far); css(cross, '--g', `${gap.toFixed(1)}px`); cls(cross, 'enemy', onEnemy); cls(cross, 'ads', aim); hide(cross, !shown); },
    blocked(x, y) { hide(block, x === null); if (x !== null) block.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`; },
    reload(p) { hide(ring, p === null); if (p !== null) ringF.style.strokeDashoffset = RING * (1 - p); },
    hit(kind) { hit.className = 'wb-hit ' + kind; replay(hit, 'go'); hitT = 0.4; },
    damage(angle, amount) { let a = arcs[0]; for (const b of arcs) if (b.t < a.t) a = b; a.t = 1.1; a.a = angle; css(hurt, 'opacity', String(Math.min(0.9, 0.35 + amount / 70))); },
    arcAngles(f) { for (const a of arcs) if (a.t > 0) css(a.e, 'rotate', `${f(a.a).toFixed(3)}rad`); },
    feed(a, b, icon, mine) { const li = el('li', { className: mine ? 'mine' : '' }); if (a) li.append(nameOf(a)); li.append(el('i', { innerHTML: icon || '' }), nameOf(b)); feed.append(li); feedT.push([li, 5]); while (feed.children.length > 4) { feedT.shift(); feed.firstChild.remove(); } },
    pop(t, kind = '') { pop.textContent = t; pop.className = 'wb-pop ' + kind; replay(pop, 'go'); popT = 1.8; },
    count(n) { hide(count, n === null); if (n !== null && count._t !== String(n)) { text(count, n); replay(count, 'go'); } },
    out(by, icon, s) { hide(out, s === null); if (s !== null) { if (out._by !== by || outBy._i !== icon) { out._by = by; outBy._i = icon; outBy.replaceChildren(by ? 'طلّعك ' : 'طلعت من الجولة', ...(by ? [nameOf(by), el('i', { innerHTML: icon || '' })] : [])); } text(outN, s); } },
    edge(v) { hide(edge, !v); },
    slowed(v) { hide(frozen, !v); },
    end(o) { hide(end, !o); if (o) { text(endH, o.title); text(endP, o.text); cls(end, 'win', o.win); } },
    // list: { id, name, css, x, y, hp, team } with screen pixels; names not in the list go away
    tags(list, n) { for (const t of tagEls.values()) t.on = false; for (let i = 0; i < n; i++) { const p = list[i]; let t = tagEls.get(p.id); if (!t) { const bar = el('i'), e = nameOf(p, 'wb-tag'); e.append(bar); tags.append(e); tagEls.set(p.id, t = { e, bar }); } t.on = true; hide(t.e, false); t.e.style.translate = `${p.x.toFixed(1)}px ${p.y.toFixed(1)}px`; css(t.bar, 'scale', `${Math.max(0, p.hp) / 100} 1`); cls(t.e, 'foe', p.foe); } for (const t of tagEls.values()) if (!t.on) hide(t.e, true); },
    scores(v, list, teams, me) { v = v || pinned; hide(table, !v); if (!v) return; const key = JSON.stringify([list, teams]); if (table._k === key) return; table._k = key;
      const row = p => { const e = el('li', { className: `${p.id === me ? 'me' : ''} ${p.off ? 'off' : ''}` }, el('b', { textContent: p.pos }), nameOf(p), el('em', { textContent: p.score }), el('em', { textContent: p.outs })); return e; }, head = (t, c) => { const h = el('header', {}, el('span', { textContent: t }), el('em', { textContent: 'النقاط' }), el('em', { textContent: 'طلع' })); if (c) h.style.setProperty('--p', c); return h; };
      rows.replaceChildren(...(teams ? teams.map(t => el('section', {}, head(`${t.name}  ${t.score}`, hex(t.color)), el('ol', {}, ...list.filter(p => p.team === t.id).map(row)))) : [el('section', {}, head('اللاعبين'), el('ol', {}, ...list.map(row)))])); },
    update(dt) { if (hitT > 0 && (hitT -= dt) <= 0) hit.className = 'wb-hit'; if (popT > 0 && (popT -= dt) <= 0) pop.className = 'wb-pop'; if (lateT > 0 && (lateT -= dt) <= 0) css(hpLate, 'scale', `${hpWas / 100} 1`); for (const a of arcs) { if (a.t > 0) a.t -= dt; css(a.e, 'opacity', a.t > 0 ? Math.min(1, a.t * 2).toFixed(2) : '0'); } const h = Number(hurt._opacity || 0); if (h > 0) css(hurt, 'opacity', Math.max(0, h - dt * 1.4).toFixed(2)); while (feedT.length && (feedT[0][1] -= 0) <= 0) feedT.shift()[0].remove(); for (const f of feedT) f[1] -= dt; },
    dispose() { root.remove(); menu.remove(); },
  };
  return ui;
}
