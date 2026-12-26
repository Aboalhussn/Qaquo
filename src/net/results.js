// The Arabic screen after an online race or war: a podium, everyone's times or points, and what to do next. It opens and hides by itself.
import { T } from '../lang/index.js';
import './lobby.css';
import './results.css';
import { COLORS } from '../../shared/config.js';
import { TEAMS, CHARACTERS } from '../../shared/battle/config.js';
import { TEAMS as SIDES } from '../../shared/paint/config.js';
import { face } from './faces.js';
import { painterFace } from '../paint/people/faces.js';
const hex = n => '#' + (n ?? 0xa7a9bd).toString(16).padStart(6, '0');
const el = (tag, o = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(o)) k in e ? (e[k] = v) : e.setAttribute(k, v); e.append(...kids); return e; };
const time = ms => { const c = Math.floor(ms / 10), two = n => String(n).padStart(2, '0'); return `${Math.floor(c / 6000)}:${two(Math.floor(c / 100) % 60)}.${two(c % 100)}`; };

export function createResults(net, { parent = document.body } = {}) {
  const podium = el('ol', { className: 'fin-podium' }), list = el('ol', { className: 'fin-list' });
  const again = el('button', { className: 'big go', textContent: T('سباق ثاني'), onclick: () => net.start() }), back = el('button', { className: 'big', textContent: net.solo ? T('غيّر الإعدادات') : T('رجوع للغرفة'), onclick: () => net.backToLobby() });
  const host = el('div', { className: 'fin-host' }, again, back), wait = el('p', { className: 'wait card', role: 'status', textContent: T('ننتظر المضيف') });
  const title = el('h2'), headA = el('span'), headB = el('span');
  const root = el('section', { className: 'qq fin', hidden: true, 'aria-label': T('نتائج السباق') }, el('div', { className: 'fin-in' },
    el('div', { className: 'card fin-top' }, title, podium),
    el('div', { className: 'card fin-table' }, el('div', { className: 'fin-head', 'aria-hidden': 'true' }, headA, headB), list),
    el('div', { className: 'fin-acts' }, host, wait, ...(net.solo ? [] : [el('button', { className: 'link', textContent: T('اطلع من الغرفة'), onclick: () => net.leave() })]))));
  parent.append(root);
  const visible = v => { if (v !== undefined) root.hidden = !v; return !root.hidden; }; // visible(true / false) like the lobby; visible() tells
  const paint = (e, p, i) => { e.style.setProperty('--p', hex(COLORS[p.color])); e.style.setProperty('--i', i); return e; };
  const stamp = (ms, label, cls) => el('span', { className: cls }, ...(ms ? [el('bdi', { dir: 'ltr', textContent: time(ms), title: label })] : ['-']));
  function fill(rows) {
    if (net.lastKind === 'paint') return fillPaint(rows); const war = net.lastKind === 'war'; root.classList.toggle('fin-war', war); root.setAttribute('aria-label', war ? T('نتائج الحرب') : T('نتائج السباق')); again.textContent = war ? T('حرب ثانية') : T('سباق ثاني'); headA.textContent = war ? T('نقاط') : T('الوقت'); headB.textContent = war ? T('طلع') : T('أسرع لفة');
    if (war) return fillWar(rows); title.textContent = T('نتائج السباق');
    rows = [...rows].sort((a, b) => a.pos - b.pos);
    podium.replaceChildren(...rows.filter(p => p.ms).slice(0, 3).map((p, i) => paint(el('li', { className: `fin-p${i + 1}` }, el('span', { textContent: p.name }), el('b', { textContent: i + 1 })), p, i)));
    podium.hidden = !podium.children.length;
    list.replaceChildren(...rows.map((p, i) => paint(el('li', { className: p.id === net.me ? 'fin-me' : '' }, el('b', { textContent: p.pos }), el('i'), el('span', { className: 'fin-name', textContent: p.name }), ...(p.id === net.me ? [el('small', { textContent: T('إنت') })] : []),
      p.ms ? stamp(p.ms, T('الوقت'), 'fin-time') : el('span', { className: 'fin-time fin-out', textContent: T('ما كمّل') }), stamp(p.best, T('أسرع لفة'), 'fin-best')), p, i)));
  }
  function fillWar(rows) { // the server sorted them; the same score shares a place
    const teams = net.lastWar?.teams, best = rows.filter(p => p.win), team = teams && best.length && !best.some(p => p.team !== best[0].team) ? best[0].team : -1;
    title.textContent = teams ? (team >= 0 ? T`فاز ${TEAMS[team].name}` : T('تعادل')) : best.length === 1 ? T`فاز ${best[0].name}` : T('تعادل');
    const block = (cls, name, big, color, i) => { const e = paint(el('li', { className: cls }, el('span', { textContent: name }), el('b', { textContent: big })), {}, i); e.style.setProperty('--p', hex(color)); return e; };
    podium.replaceChildren(...(teams ? TEAMS.map(t => block('fin-team' + (team === t.id ? ' fin-win' : ''), t.name, teams[t.id], t.color, t.id)) : rows.filter(p => p.score > 0).slice(0, 3).map((p, i) => block(`fin-p${i + 1} fin-h${p.pos}`, p.name, p.pos, COLORS[p.color], i)))); podium.hidden = !podium.children.length;
    list.replaceChildren(...rows.map((p, i) => { const icon = el('i'), e = paint(el('li', { className: p.id === net.me ? 'fin-me' : '' }, el('b', { textContent: p.pos }), icon, el('span', { className: 'fin-name', textContent: p.name }), ...(p.id === net.me ? [el('small', { textContent: T('إنت') })] : []), el('span', { className: 'fin-time', textContent: p.score }), el('span', { className: 'fin-best', textContent: p.outs })), p, i); icon.innerHTML = face(CHARACTERS[p.char]?.key); if (teams) e.style.setProperty('--p', hex(TEAMS[p.team]?.color)); return e; }));
  }
  function fillPaint(rows) { // both shares, then what everybody painted; the server sorted them, the winners first
    const { share = [0, 0], win = -1 } = net.lastWar || {}, mine = rows.find(p => p.id === net.me)?.team, sides = mine === 1 ? [SIDES[1], SIDES[0]] : SIDES; root.classList.add('fin-war'); root.setAttribute('aria-label', T('نتائج الصبغ')); again.textContent = T('جولة ثانية'); headA.textContent = T('متر صبغ'); headB.textContent = T('طشّ');
    title.textContent = win < 0 ? T('تعادل') : mine === undefined ? T`فاز ${SIDES[win].name}` : win === mine ? T`فزتوا! ${SIDES[win].name} صبغ أكثر` : T`خسرتوا، فاز ${SIDES[win].name}`;
    podium.replaceChildren(...sides.map((t, i) => { const b = el('b', { dir: 'ltr', textContent: `${(share[t.id] * 100).toFixed(1)}%` }), e = el('li', { className: 'fin-team fin-share' + (win === t.id ? ' fin-win' : '') }, el('span', { textContent: t.name }), b); e.style.setProperty('--p', hex(t.color)); e.style.setProperty('--i', i); return e; })); podium.hidden = false;
    list.replaceChildren(...rows.map((p, i) => { const icon = el('i'), e = el('li', { className: p.id === net.me ? 'fin-me' : '' }, el('b', { textContent: p.pos }), icon, el('span', { className: 'fin-name', textContent: p.bot ? T(p.name) : p.name }), ...(p.id === net.me ? [el('small', { textContent: T('إنت') })] : []), el('span', { className: 'fin-time', textContent: p.points }), el('span', { className: 'fin-best', textContent: p.splats })); icon.innerHTML = painterFace(p.char, hex(SIDES[p.team]?.color)); e.style.setProperty('--p', hex(SIDES[p.team]?.color)); e.style.setProperty('--i', i); return e; }));
  }
  function sync() { // the host may change, the connection may drop, or the room may move on
    if (!net.room || net.room.state !== 'results') return visible(false);
    host.hidden = !net.isHost; wait.hidden = net.isHost; back.disabled = net.status !== 'on'; again.disabled = back.disabled || net.canStart === false;
  }
  net.on('results', rows => { if (net.room.cup?.on) return; /* it has its own screens */ fill(rows); visible(true); sync(); root.scrollTop = 0; });
  net.on('room', sync); net.on('status', sync); net.on('start', () => visible(false)); net.on('left', () => visible(false));
  return { root, visible };
}
