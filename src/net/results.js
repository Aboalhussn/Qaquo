// The Arabic screen after an online race: a podium, everyone's times, and what to do next. It opens and hides by itself.
import './lobby.css';
import './results.css';
import { COLORS } from '../../shared/config.js';
const hex = n => '#' + (n ?? 0xa7a9bd).toString(16).padStart(6, '0');
const el = (tag, o = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(o)) k in e ? (e[k] = v) : e.setAttribute(k, v); e.append(...kids); return e; };
const time = ms => { const c = Math.floor(ms / 10), two = n => String(n).padStart(2, '0'); return `${Math.floor(c / 6000)}:${two(Math.floor(c / 100) % 60)}.${two(c % 100)}`; };

export function createResults(net, { parent = document.body } = {}) {
  const podium = el('ol', { className: 'qr-podium' }), list = el('ol', { className: 'qr-list' });
  const again = el('button', { className: 'big go', textContent: 'سباق ثاني', onclick: () => net.start() }), back = el('button', { className: 'big', textContent: 'رجوع للغرفة', onclick: () => net.backToLobby() });
  const host = el('div', { className: 'qr-host' }, again, back), wait = el('p', { className: 'wait card', role: 'status', textContent: 'ننتظر المضيف' });
  const root = el('section', { className: 'qq qr', hidden: true, 'aria-label': 'نتائج السباق' }, el('div', { className: 'qr-in' },
    el('div', { className: 'card qr-top' }, el('h2', { textContent: 'نتائج السباق' }), podium),
    el('div', { className: 'card qr-table' }, el('div', { className: 'qr-head', 'aria-hidden': 'true' }, el('span', { textContent: 'الوقت' }), el('span', { textContent: 'أسرع لفة' })), list),
    el('div', { className: 'qr-acts' }, host, wait, el('button', { className: 'link', textContent: 'اطلع من الغرفة', onclick: () => net.leave() }))));
  parent.append(root);
  const visible = v => { if (v !== undefined) root.hidden = !v; return !root.hidden; }; // visible(true / false) like the lobby; visible() tells
  const paint = (e, p, i) => { e.style.setProperty('--p', hex(COLORS[p.color])); e.style.setProperty('--i', i); return e; };
  const stamp = (ms, label, cls) => el('span', { className: cls }, ...(ms ? [el('bdi', { dir: 'ltr', textContent: time(ms), title: label })] : ['-']));
  function fill(rows) {
    rows = [...rows].sort((a, b) => a.pos - b.pos);
    podium.replaceChildren(...rows.filter(p => p.ms).slice(0, 3).map((p, i) => paint(el('li', { className: `qr-p${i + 1}` }, el('span', { textContent: p.name }), el('b', { textContent: i + 1 })), p, i)));
    podium.hidden = !podium.children.length;
    list.replaceChildren(...rows.map((p, i) => paint(el('li', { className: p.id === net.me ? 'qr-me' : '' }, el('b', { textContent: p.pos }), el('i'), el('span', { className: 'qr-name', textContent: p.name }), ...(p.id === net.me ? [el('small', { textContent: 'إنت' })] : []),
      p.ms ? stamp(p.ms, 'الوقت', 'qr-time') : el('span', { className: 'qr-time qr-out', textContent: 'ما كمّل' }), stamp(p.best, 'أسرع لفة', 'qr-best')), p, i)));
  }
  function sync() { // the host may change, the connection may drop, or the room may move on
    if (!net.room || net.room.state !== 'results') return visible(false);
    host.hidden = !net.isHost; wait.hidden = net.isHost; again.disabled = back.disabled = net.status !== 'on';
  }
  net.on('results', rows => { fill(rows); visible(true); sync(); root.scrollTop = 0; });
  net.on('room', sync); net.on('status', sync); net.on('start', () => visible(false)); net.on('left', () => visible(false));
  return { root, visible };
}
