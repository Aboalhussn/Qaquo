// What the player reads during a paint match. Plain page elements over the canvas, touched only when a value changes. Shared shapes (cross, feed, stick, menu) come from the war's hud.css.
import { DIR, T } from '../lang/index.js';
import '../net/lobby.css';
import '../battle/hud.css';
import './hud.css';
import { TEAMS, WEAPONS, BOMB, SPECIALS } from '../../shared/paint/config.js';
import { painterFace as face } from './people/faces.js';
import { ICONS, settings, saveSettings } from './input.js';
import { LINES } from './pics.js';
const hex = n => '#' + (n ?? 0xa7a9bd).toString(16).padStart(6, '0');
const el = (tag, o = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(o)) k in e ? (e[k] = v) : e.setAttribute(k, v); e.append(...kids.filter(k => k !== null && k !== undefined)); return e; };
const text = (e, v) => { v = String(v); if (e._t !== v) { e._t = v; e.textContent = v; } }, html = (e, v) => { if (e._t !== v) { e._t = v; e.innerHTML = v; } }, css = (e, k, v) => { const p = '_' + k; if (e[p] !== v) { e[p] = v; e.style.setProperty(k, v); } }, cls = (e, k, v) => { v = !!v; const p = '.' + k; if (e[p] !== v) { e[p] = v; e.classList.toggle(k, v); } }, hide = (e, v) => { v = !!v; if (e.hidden !== v) e.hidden = v; };
const replay = (e, k) => { e.classList.remove(k); void e.offsetWidth; e.classList.add(k); };
const RING = 2 * Math.PI * 27, ringSvg = c => `<svg viewBox="0 0 64 64" class="${c}"><circle cx="32" cy="32" r="27"/><circle class="f" cx="32" cy="32" r="27" stroke-dasharray="${RING}"/></svg>`;
export const percent = v => (v * 100).toFixed(1) + '%';

export function createHud({ parent = document.body, onLeave, onPlay, onMenu, onMute, onMap, onLeap, onWeapon }) {
  const root = el('div', { className: 'wb pw', hidden: true, dir: DIR }), touch = el('div', { className: 'wb-touch' }); let icons = { arm: () => '', bomb: () => ICONS.bomb, special: () => ICONS.special };
  // top: faces, clock, faces; own team first
  const time = el('b', { className: 'wb-time', dir: 'ltr' }), sideA = el('span', { className: 'pw-side' }), sideB = el('span', { className: 'pw-side' }), top = el('div', { className: 'wb-top pw-top' }, sideA, time, sideB);
  const menuB = el('button', { className: 'wb-tap', type: 'button', 'aria-label': T('القائمة'), innerHTML: ICONS.menu, onclick: () => onMenu() }), corner = el('div', { className: 'wb-corner' }, menuB), feed = el('ol', { className: 'wb-feed', 'aria-live': 'off' });
  // small map, opens the large one
  const mini = el('canvas', { width: 156, height: 282 }), miniB = el('button', { className: 'pw-mini', type: 'button', 'aria-label': T('الخريطة'), onclick: () => onMap() }, mini, el('kbd', { textContent: 'M' }));
  const big = el('canvas'), marks = el('div', { className: 'pw-marks' }), arrow = el('i', { className: 'pw-me', innerHTML: '<svg viewBox="0 0 24 24"><path d="M12 2 20 21l-8-4.500L4 21z"/></svg>' }), cursor = el('i', { className: 'pw-cur', innerHTML: '<svg viewBox="0 0 24 24"><path d="M4 2v17l4.500-4 3 7 3-1.300-3-6.700H18z"/></svg>' }); marks.append(arrow);
  const mapBar = el('div', { className: 'pw-bar' }), barA = el('i'), barB = el('i'), numA = el('b', { dir: 'ltr' }), numB = el('b', { dir: 'ltr' }); mapBar.append(numA, el('div', {}, barA, barB), numB);
  const mateL = el('div', { className: 'pw-mates' }), mapTip = el('p'), map = el('div', { className: 'pw-map', hidden: true, role: 'dialog', 'aria-label': T('الخريطة') }, el('div', { className: 'pw-sheet' }, big, marks), el('div', { className: 'pw-info' }, el('h2', { textContent: T('الخريطة') }), mapBar, mapTip, mateL, el('button', { type: 'button', className: 'pw-close', textContent: T('سد الخريطة'), onclick: () => onMap() })), cursor);
  // the tank beside the player, weapon, special
  const fill = el('i'), low = el('span', { className: 'pw-dry', textContent: T('خلص الصبغ') }), tank = el('div', { className: 'pw-tank', role: 'img' }, el('div', { className: 'pw-glass' }, fill, el('u', { title: T('قنبلة') })), low); css(tank, '--bomb', `${BOMB.ink}%`);
  const gunI = el('span', { className: 'pw-gi' }), gunN = el('b'), bombI = el('span', { className: 'pw-bomb' }), spI = el('span', { className: 'pw-si' }), spRing = el('div', { className: 'pw-sp', innerHTML: ringSvg('') }, spI, el('kbd', { textContent: 'E' })), gun = el('div', { className: 'pw-gun' }, spRing, el('div', { className: 'pw-card' }, gunI, gunN, bombI)); bombI.innerHTML = ICONS.bomb;
  const spF = spRing.querySelector('.f');
  // middle
  const chg = el('span', { className: 'wb-ring', hidden: true, innerHTML: ringSvg('') }), chgF = chg.querySelector('.f'), hit = el('span', { className: 'wb-hit', innerHTML: '<i></i><i></i><i></i><i></i>' }), cross = el('div', { className: 'wb-cross' }, el('i'), el('i'), el('i'), el('i'), el('u'), chg, hit), block = el('div', { className: 'wb-block', hidden: true });
  const arcs = Array.from({ length: 4 }, () => ({ e: el('i', { className: 'wb-arc' }), t: 0, a: 0 })), hurt = el('div', { className: 'pw-hurt' }), count = el('div', { className: 'wb-count', role: 'status', hidden: true }), pop = el('div', { className: 'wb-pop', role: 'status' }), tags = el('div', { className: 'wb-tags' }), news = el('div', { className: 'pw-news', role: 'status' });
  // out
  const outBy = el('p'), outN = el('b'), arms = WEAPONS.map(w => { const b = el('button', { type: 'button', onclick: () => onWeapon(w.id) }, el('span'), el('b', { textContent: w.name }), el('kbd', { textContent: w.id + 1 })); b.title = LINES[w.id]; return b; }), out = el('div', { className: 'wb-out pw-out', role: 'status', hidden: true }, outBy, el('div', {}, T('ترجع بعد '), outN), el('div', { className: 'pw-pick', role: 'group', 'aria-label': T('بدّل سلاحك') }, ...arms));
  // the end: whistle, the two shares, the winner
  const tA = el('i'), tB = el('i'), pA = el('b', { dir: 'ltr' }), pB = el('b', { dir: 'ltr' }), won = el('h2'), tally = el('div', { className: 'pw-tally', hidden: true }, won, el('div', { className: 'pw-fill' }, tA, tB, pA, pB)), whistle = el('div', { className: 'pw-whistle', hidden: true, textContent: T('خلص الوقت') });
  const playL = el('div', { className: 'wb-play', hidden: true }, el('button', { type: 'button', className: 'wb-bigb' }, T('اضغط حتى تلعب')), el('p', { textContent: T('الماوس يصير للتصويب، و Esc يفتح القائمة') }));
  const sens = el('input', { type: 'range', min: '0.2', max: '3', step: '0.05', value: settings.sens }), sensV = el('output', { textContent: settings.sens.toFixed(2), dir: 'ltr' }), inv = el('input', { type: 'checkbox', checked: settings.invert }), mute = el('input', { type: 'checkbox', checked: settings.mute });
  sens.addEventListener('input', () => { settings.sens = Number(sens.value); sensV.textContent = settings.sens.toFixed(2); saveSettings(); }); inv.addEventListener('change', () => { settings.invert = inv.checked; saveSettings(); }); mute.addEventListener('change', () => { settings.mute = mute.checked; saveSettings(); onMute?.(mute.checked); });
  const cont = el('button', { type: 'button', className: 'big', textContent: T('كمّل اللعب'), onclick: () => onPlay() }), leave = el('button', { type: 'button', className: 'small', textContent: T('اطلع من الجولة'), onclick: () => onLeave() }); playL.addEventListener('click', () => onPlay());
  const help = el('dl', { className: 'wb-help' }, ...[['W A S D', T('حركة')], ['Shift', T('انزل بالصبغ')], ['Space', T('قفز')], [T('يسار الماوس'), T('اصبغ')], [T('يمين الماوس'), T('قنبلة، ابقى دايس حتى تصوّب')], ['E', T('الضربة الخاصة')], ['M', T('الخريطة')], [T('1 إلى 6'), T('السلاح لمن تطلع')]].map(([k, v]) => el('div', {}, el('dt', { textContent: k }), el('dd', { textContent: v }))));
  const menu = el('div', { className: 'qq wb-menu', hidden: true, role: 'dialog', 'aria-label': T('القائمة') }, el('div', { className: 'card' }, cont, el('label', {}, el('span', { className: 'row' }, T('سرعة النظر'), sensV), sens), el('label', { className: 'wb-sw' }, inv, T('اعكس فوق وجوّه')), el('label', { className: 'wb-sw' }, mute, T('سكّت الصوت')), help, leave));
  root.append(hurt, tags, touch, cross, block, ...arcs.map(a => a.e), tank, top, corner, feed, miniB, gun, pop, news, count, out, map, whistle, tally, playL); parent.append(root, menu);

  let hitT = 0, popT = 0, newsT = 0, mine = 0, btn = null, spKey = ''; const tagEls = new Map(), feedT = [], faces = new Map(), mk = new Map(), o = { u: 0, v: 0 };
  const nameOf = (p, c = '') => { const s = el('span', { className: c, dir: 'auto', textContent: p?.name || T('لاعب') }); s.style.setProperty('--p', p?.css || '#a7a9bd'); return s; };
  const ui = {
    root, touch, menu,
    icons(v) { icons = { ...icons, ...v }; html(bombI, icons.bomb()); arms.forEach((b, i) => html(b.firstChild, icons.arm(i))); if (btn) html(btn.bomb, icons.bomb()); },
    buttons(b) { btn = b; if (!btn.special.querySelector('svg.ring')) { btn.special.innerHTML = `<span>${ICONS.special}</span>` + ringSvg('ring'); btn.ring = btn.special.querySelector('.f'); } },
    show(v) { hide(root, !v); if (!v) hide(menu, true); },
    reset(team = 0) { mine = team; for (const e of [out, count, block, chg, map, tally, whistle]) hide(e, true); feed.replaceChildren(); feedT.length = 0; for (const m of [tagEls, mk]) { m.forEach(t => t.e.remove()); m.clear(); } faces.clear(); sideA.replaceChildren(); sideB.replaceChildren(); mateL.replaceChildren(); pop.className = 'wb-pop'; news.className = 'pw-news'; css(hurt, 'opacity', '0'); hide(cross, false);
      const A = TEAMS[mine], B = TEAMS[1 - mine]; for (const [k, t] of [['--own', A], ['--foe', B]]) { css(root, k, hex(t.color)); css(root, k + 'd', hex(t.dark)); } sideA.title = A.name; sideB.title = B.name; cls(sideA, 'ahead', false); cls(sideB, 'ahead', false); cls(root, 'ending', false); },
    state(s, isTouch) { hide(playL, s !== 'play'); if (menu.hidden !== (s !== 'menu')) { menu.hidden = s !== 'menu'; if (s === 'menu') cont.focus({ preventScroll: true }); } cls(root, 'touch', isTouch); mapTip.textContent = isTouch ? T('دوس على صاحبك حتى تطير يمّه') : T('اختار صاحبك بالماوس، أو دوس رقمه'); },
    time(ms) { const s = Math.max(0, Math.ceil(ms / 1000)); text(time, `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`); cls(time, 'last', s <= 10); cls(time, 'late', s <= 60); },
    // list: { id, team, char, out, special, off, bot }
    team(list) { for (const p of list) { let f = faces.get(p.id); if (!f) { f = el('i', { innerHTML: face(p.key, p.css) }); faces.set(p.id, f); (p.team === mine ? sideA : sideB).append(f); } cls(f, 'out', p.out); cls(f, 'off', p.off); cls(f, 'full', p.special >= 1); f.title = p.name; } for (const [id, f] of faces) if (!list.some(p => p.id === id)) { f.remove(); faces.delete(id); } },
    lead(d) { cls(sideA, 'ahead', d > 0.025); cls(sideB, 'ahead', d < -0.025); }, // d = own share minus the other's
    tank(v, { warn, dive, show }) { v = Math.max(0, Math.min(100, v)); const r = Math.round(v); if (tank._v !== r) { tank._v = r; tank.setAttribute('aria-label', T`الصبغ ${r}`); css(fill, 'scale', `1 ${v / 100}`); } cls(tank, 'low', v < 22); cls(tank, 'warn', warn); cls(tank, 'dive', dive); cls(tank, 'bombok', v >= BOMB.ink); if (btn) cls(btn.bomb, 'no', v < BOMB.ink); cls(bombI, 'no', v < BOMB.ink); hide(tank, !show); },
    dry(s) { text(low, s); replay(low, 'go'); },
    weapon(id) { const w = WEAPONS[id]; html(gunI, icons.arm(id)); text(gunN, w.name); if (spKey !== w.special) { spKey = w.special; html(spI, icons.special(spKey)); if (btn) html(btn.special.firstChild, icons.special(spKey)); spRing.title = SPECIALS[spKey].name; } },
    special(v) { const d = (RING * (1 - Math.min(1, v))).toFixed(1); if (spF._d !== d) { spF._d = d; spF.style.strokeDashoffset = d; if (btn?.ring) btn.ring.style.strokeDashoffset = d; } cls(spRing, 'full', v >= 1); if (btn) { cls(btn.special, 'full', v >= 1); } },
    cross(gap, onEnemy, shown, far, round) { cls(cross, 'far', far); cls(cross, 'dot', round); css(cross, '--g', `${gap.toFixed(1)}px`); cls(cross, 'enemy', onEnemy); hide(cross, !shown); },
    blocked(x, y) { hide(block, x === null); if (x !== null) block.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`; },
    charge(p) { hide(chg, p === null); if (p !== null) { chgF.style.strokeDashoffset = RING * (1 - p); cls(chg, 'full', p >= 1); } },
    hit(kind) { hit.className = 'wb-hit ' + kind; replay(hit, 'go'); hitT = 0.4; },
    damage(angle) { let a = arcs[0]; for (const b of arcs) if (b.t < a.t) a = b; a.t = 1.1; a.a = angle; }, arcAngles(f) { for (const a of arcs) if (a.t > 0) css(a.e, 'rotate', `${f(a.a).toFixed(3)}rad`); },
    health(v) { css(hurt, 'opacity', v >= 100 ? '0' : Math.min(1, (100 - v) / 78).toFixed(2)); }, // the other colour closes in from the edges
    feed(a, b, icon, me) { const li = el('li', { className: me ? 'mine' : '' }); if (a) li.append(nameOf(a)); li.append(el('i', { innerHTML: icon || '' }), nameOf(b)); feed.append(li); feedT.push([li, 5]); while (feed.children.length > 3) { feedT.shift(); feed.firstChild.remove(); } },
    pop(t, kind = '') { pop.textContent = t; pop.className = 'wb-pop ' + kind; replay(pop, 'go'); popT = 1.8; },
    news(t) { news.textContent = t; replay(news, 'go'); newsT = 2.6; },
    count(n, last) { hide(count, n === null); cls(count, 'last', last); if (n !== null && count._t !== String(n)) { text(count, n); replay(count, 'go'); } },
    out(by, icon, s, weapon) { hide(out, s === null); cls(root, 'isout', s !== null); if (s !== null) { if (out._by !== by || outBy._i !== icon) { out._by = by; outBy._i = icon; outBy.replaceChildren(by ? T('صبغك ') : typeof icon === 'string' && icon.startsWith('<') ? T('طلعت من الجولة') : icon || T('طلعت من الجولة'), ...(by ? [nameOf(by), el('i', { innerHTML: icon || '' })] : [])); } text(outN, s); arms.forEach((b, i) => { const on = String(i === weapon); if (b._on !== on) { b._on = on; b.setAttribute('aria-pressed', on); } }); } },
    // names over people, like the war's
    tags(list, n) { for (const t of tagEls.values()) t.on = false; for (let i = 0; i < n; i++) { const p = list[i]; let t = tagEls.get(p.id); if (!t) { const bar = el('i'), e = nameOf(p, 'wb-tag'); e.append(bar); tags.append(e); tagEls.set(p.id, t = { e, bar }); } t.on = true; hide(t.e, false); t.e.style.translate = `${p.x.toFixed(1)}px ${p.y.toFixed(1)}px`; css(t.bar, 'scale', `${Math.max(0, p.hp) / 100} 1`); cls(t.e, 'foe', p.foe); } for (const t of tagEls.values()) if (!t.on) hide(t.e, true); },
    // mates: { id, name, x, z, out }; me: { x, z, yaw }
    mini(m, me, mates, foes = []) { // foes: those of the others who carry our paint
      if (mini._at !== m.w * 1000 + m.h) { mini._at = m.w * 1000 + m.h; mini.height = Math.round(mini.width * m.h / m.w); miniB.style.height = 'auto'; miniB.style.aspectRatio = `${m.w}/${m.h}`; } const g = mini.getContext('2d'), W = mini.width, H = mini.height, k = m.k * W / m.w; g.clearRect(0, 0, W, H); g.drawImage(m.base, 0, 0, W, H); for (const p of foes) { m.at(p.x, p.z, o); g.beginPath(); g.arc(o.u * W, o.v * H, k * 1.7, 0, 7); g.fillStyle = hex(TEAMS[1 - mine].color); g.fill(); g.lineWidth = k * 0.8; g.strokeStyle = '#fffdf6'; g.stroke(); }
      for (const p of mates) if (!p.out) { m.at(p.x, p.z, o); g.beginPath(); g.arc(o.u * W, o.v * H, k * 2.1, 0, 7); g.fillStyle = '#fffdf6'; g.fill(); g.lineWidth = k * 0.9; g.strokeStyle = '#2a3160'; g.stroke(); }
      if (me) { m.at(me.x, me.z, o); g.save(); g.translate(o.u * W, o.v * H); g.rotate(m.turn(me.yaw)); g.scale(k, k); g.beginPath(); g.moveTo(0, -4); g.lineTo(2.9, 3); g.lineTo(0, 1.6); g.lineTo(-2.9, 3); g.closePath(); g.fillStyle = '#fff'; g.strokeStyle = '#2a3160'; g.lineWidth = 1.5; g.lineJoin = 'round'; g.stroke(); g.fill(); g.restore(); } },
    ground(c) { root.style.setProperty('--map', c || ''); }, // what lies around the map, on the small and the large picture
    map(open) { hide(map, !open); cls(root, 'mapped', open); }, get mapOpen() { return !map.hidden; },
    bigMap(m, me, mates, share, foes = []) {
      if (big.width !== m.w || big.height !== m.h) { big.width = m.w; big.height = m.h; css(big.parentElement, 'aspectRatio', `${m.w}/${m.h}`); } const g = big.getContext('2d'); g.clearRect(0, 0, m.w, m.h); g.drawImage(m.base, 0, 0); for (const p of foes) { m.at(p.x, p.z, o); g.beginPath(); g.arc(o.u * m.w, o.v * m.h, 5, 0, 7); g.fillStyle = hex(TEAMS[1 - mine].color); g.fill(); g.lineWidth = 2.5; g.strokeStyle = '#fffdf6'; g.stroke(); } const put = (e, x, z) => { m.at(x, z, o); css(e, 'left', `${(o.u * 100).toFixed(1)}%`); css(e, 'top', `${(o.v * 100).toFixed(1)}%`); };
      hide(arrow, !me); if (me) { put(arrow, me.x, me.z); css(arrow, 'rotate', `${m.turn(me.yaw).toFixed(2)}rad`); }
      const a = Math.round(share[mine] * 100), b = Math.round(share[1 - mine] * 100); text(numA, a + '%'); text(numB, b + '%'); css(barA, 'width', a + '%'); css(barB, 'width', b + '%');
      for (const t of mk.values()) t.on = false; let n = 0;
      for (const p of mates) { let t = mk.get(p.id); n++; if (!t) { const go = () => onLeap(p.id), e = el('button', { type: 'button', className: 'pw-mk', 'aria-label': p.name, onclick: go }), li = el('button', { type: 'button', onclick: go }, el('i', { innerHTML: p.key ? face(p.key, p.css) : ICONS.home }), el('span', { textContent: p.name, dir: 'auto' }), el('kbd')); e.innerHTML = p.key ? face(p.key, p.css) : ICONS.home; marks.append(e); mateL.append(li); mk.set(p.id, t = { e, li }); } t.on = true; put(t.e, p.x, p.z); text(t.li.lastChild, n); cls(t.e, 'out', p.out); cls(t.li, 'out', p.out); t.e.disabled = t.li.disabled = !!p.out; }
      for (const [id, t] of mk) if (!t.on) { t.e.remove(); t.li.remove(); mk.delete(id); } },
    // the pointer that moves over the map while the mouse is locked; returns the button under it
    cursor(x, y, shown) { hide(cursor, !shown); if (!shown) return null; css(cursor, 'translate', `${x.toFixed(0)}px ${y.toFixed(0)}px`); let best = null, d = 46; for (const b of map.querySelectorAll('button:not(:disabled)')) { const r = b.getBoundingClientRect(), dx = Math.max(r.left - x, 0, x - r.right), dy = Math.max(r.top - y, 0, y - r.bottom), q = Math.hypot(dx, dy); if (q < d) { d = q; best = b; } } if (map._at !== best) { map._at?.classList.remove('hover'); best?.classList.add('hover'); map._at = best; } return best; },
    whistle(v) { hide(whistle, !v); cls(root, 'ending', true); if (v) replay(whistle, 'go'); },
    // k 0..1: both sides run to their share; done: the winner
    tally(share, k, done) { hide(tally, false); const a = share[mine], b = share[1 - mine]; css(tA, 'width', (a * k * 100).toFixed(2) + '%'); css(tB, 'width', (b * k * 100).toFixed(2) + '%'); text(pA, percent(a * k)); text(pB, percent(b * k)); cls(tally, 'done', !!done); if (done) { text(won, done.title); cls(tally, 'win', done.win > 0); cls(tally, 'lose', done.win < 0); } },
    update(dt) { if (hitT > 0 && (hitT -= dt) <= 0) hit.className = 'wb-hit'; if (popT > 0 && (popT -= dt) <= 0) pop.className = 'wb-pop'; if (newsT > 0 && (newsT -= dt) <= 0) news.className = 'pw-news'; for (const a of arcs) { if (a.t > 0) a.t -= dt; css(a.e, 'opacity', a.t > 0 ? Math.min(1, a.t * 2).toFixed(2) : '0'); } for (const f of feedT) f[1] -= dt; while (feedT.length && feedT[0][1] <= 0) feedT.shift()[0].remove(); },
    dispose() { root.remove(); menu.remove(); },
  };
  return ui;
}
