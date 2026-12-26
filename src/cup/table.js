// The cup's page between the rounds: everybody's points round by round, how the order changed, and what comes next.
// createCupTable({ parent, on: { next, leave, back } }) -> { root, show(view), hide(), draw(), shown }; `view` as in src/cup/index.js.
// The new points arrive only the first time a round is shown. Every later show(view) and draw() just put the texts right.
import { T } from '../lang/index.js';
import '../net/lobby.css';
import './table.css';
import { COLORS } from '../../shared/config.js';
import { CUP } from '../../shared/cup.js';
import { placeOf } from '../../shared/places/index.js';
import { CARS } from '../net/cars.js';
import { personPic } from '../app/people.js';
import { placePic } from '../app/places.js';
import race from '../app/pic-race.webp';
import war from '../app/pic-war.webp';
import paint from '../app/pic-paint.webp';

const PIC = { race, war, paint }, N = CUP.rounds.length, RING = 2 * Math.PI * 18;
const el = (tag, o = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(o)) k in e ? (e[k] = v) : e.setAttribute(k, v); e.append(...kids.filter(Boolean)); return e; };
const put = (e, s) => { s = String(s); if (e.textContent !== s) e.textContent = s; };
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
const sum = l => l.reduce((n, r) => n + (r ? r.pts + r.bonus : 0), 0), won = l => l.filter(r => r?.place === 1).length;
const GOLD = '<svg class="ct-gold" viewBox="0 0 64 64" aria-hidden="true"><path d="M17 13H7q-1 18 14 21M47 13h10q1 18-14 21" fill="none" stroke="#d98a12" stroke-width="5.500" stroke-linecap="round" stroke-linejoin="round"/><path d="M15 6h34q1 34-17 34T15 6" fill="#ffc531"/><path d="M15 6h9q-1 24 8 34-18 0-17-34" fill="#ffe08a"/><path d="M13 5h38v6H13z" fill="#fff0b8"/><path d="M28 39h8v9h-8z" fill="#d98a12"/><path d="M20 47h24l3 7H17z" fill="#ffc531"/><path d="M15 53h34v7H15z" fill="#8a3b12"/><path d="M32 13l2.700 2.700h3.800v3.800l2.700 2.700-2.700 2.700v3.800h-3.800L32 31.400l-2.700-2.700h-3.800v-3.800l-2.700-2.700 2.700-2.700v-3.800h3.800z" fill="#c2410c"/></svg>';
const MOVE = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M6 1.500 11 9.500H1z" fill="currentColor" stroke="currentColor" stroke-width="1.500" stroke-linejoin="round"/></svg>';

// The order before the last round, by the rules of Cup.table()
function before(rows) {
  const old = rows.map(r => { const l = r.rounds.slice(0, -1); return { id: r.id, total: sum(l), wins: won(l), last: sum(l.slice(-1)) }; }), cmp = (a, b) => b.total - a.total || b.wins - a.wins || b.last - a.last;
  old.sort((a, b) => cmp(a, b) || a.id - b.id); return new Map(old.map((r, i) => [r.id, { at: i, total: r.total, place: 1 + old.filter(q => cmp(q, r) < 0).length }]));
}

export function createCupTable({ parent = document.body, on = {} } = {}) {
  const title = el('h2'), told = el('p', { role: 'status' }), sumT = el('span', { className: 'ct-sum' }), gold = el('i'); gold.innerHTML = GOLD;
  const cols = CUP.rounds.map(k => { const b = el('b'); return { k, b, box: el('span', { className: 'ct-col' }, el('img', { src: PIC[k], alt: '', draggable: false }), b) }; });
  const list = el('ol', { className: 'ct-list' }), main = el('div', { className: 'ct-main' }, el('header', { className: 'ct-row ct-head' }, el('div', { className: 'ct-title' }, gold, el('div', {}, title, told)), ...cols.map(c => c.box), sumT), list);
  const pic = el('img', { alt: '', draggable: false }), small = el('small'), what = el('b'), rule = el('p', { className: 'ct-rule' }), sec = el('b'), ring = el('i', { className: 'ct-ring', 'aria-hidden': 'true' });
  ring.innerHTML = '<svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="18"/><circle cx="22" cy="22" r="18"/></svg>'; ring.append(sec); const arc = ring.querySelectorAll('circle')[1]; arc.style.strokeDasharray = RING;
  const next = el('div', { className: 'card ct-next' }, el('div', { className: 'ct-pic' }, pic, el('span', {}, small, what), ring), rule);
  const champ = el('bdi'), champT = el('small'), end = el('div', { className: 'card ct-end' }); end.innerHTML = GOLD; end.append(champT, champ);
  const go = el('button', { type: 'button', className: 'big go', onclick: () => { if (hold) return; stop(700); on.next?.(); } }), wait = el('p', { className: 'ct-wait' }), waitT = el('b'), waitS = el('small'); wait.append(waitT, waitS);
  const back = el('button', { type: 'button', className: 'big', onclick: () => on.back?.() }), leave = el('button', { type: 'button', className: 'link ct-leave', onclick: () => out() });
  const root = el('section', { className: 'qq cup-t', hidden: true, tabIndex: -1 }, el('div', { className: 'ct-in' }, main, el('div', { className: 'ct-side' }, next, end, go, wait, back, leave))); parent.append(root);

  let v = null, seen = '', phase = 'done', old = null, timers = [], clock = 0, hold = 0, sure = 0, left = -1; const items = new Map(); // id -> the row on the page
  const later = (f, ms) => timers.push(setTimeout(f, ms));
  const stop = ms => { clearTimeout(hold); go.disabled = true; hold = setTimeout(() => { hold = 0; go.disabled = false; }, ms); }; // no double presses, and none from a thumb that was still steering
  function out() { // leaving ends the cup for this player, so it takes two presses
    if (sure) { calmDown(); return on.leave?.(); } sure = setTimeout(() => calmDown(), 3000); leave.classList.add('ct-sure'); put(leave, T('متأكد؟ اطلع'));
  }
  function calmDown() { clearTimeout(sure); sure = 0; leave.classList.remove('ct-sure'); put(leave, T('اطلع')); }

  function item(id) {
    let q = items.get(id); if (q) return q; const cell = () => { const b = el('b'), s = el('small'); return { b, s, box: el('span', { className: 'ct-cell' }, b, s) }; };
    q = { place: el('b', { className: 'ct-place' }), pic: el('img', { alt: '', draggable: false }), name: el('span', { className: 'ct-name', dir: 'auto' }), you: el('small', { className: 'ct-you' }), move: el('i', { className: 'ct-move' }), n: el('b'), cells: CUP.rounds.map(cell), total: el('b', { className: 'ct-n' }), gain: el('small', { className: 'ct-gain' }) }; q.move.innerHTML = MOVE; q.move.append(q.n);
    q.li = el('li', { className: 'ct-row' }, q.place, el('i', { className: 'ct-car' }, q.pic), el('span', { className: 'ct-who' }, q.name, q.you, q.move), ...q.cells.map(c => c.box), el('span', { className: 'ct-total' }, q.total, q.gain)); items.set(id, q); return q;
  }
  function rows() {
    const l = v.rows, r = v.round - 1, was = phase === 'old' || phase === 'gain'; root.dataset.phase = phase; list.style.setProperty('--n', Math.max(l.length, 1)); root.classList.toggle('ct-few', l.length < 4);
    for (const [id, q] of items) if (!l.some(p => p.id === id)) { q.li.remove(); items.delete(id); }
    l.forEach((p, i) => {
      const q = item(p.id), o = old?.get(p.id), start = v.round === 0, place = was ? o.place : p.place, blank = start || (was && v.round === 1), got = p.rounds[r], gain = got ? got.pts + got.bonus : 0;
      if (list.children[i] !== q.li) list.insertBefore(q.li, list.children[i] || null);
      q.li.style.setProperty('--p', '#' + (COLORS[p.color] ?? 0xa7a9bd).toString(16).padStart(6, '0')); q.li.style.setProperty('--i', i); q.li.classList.toggle('ct-me', p.id === v.me);
      q.li.setAttribute('aria-label', T`${p.place}. ${p.name}، النقاط ${p.total}`);
      put(q.place, blank ? '' : place); q.place.dataset.p = blank ? 0 : place;
      const src = personPic('race', CARS[p.color]?.id); if (q.pic.getAttribute('src') !== src) q.pic.setAttribute('src', src);
      put(q.name, p.name); q.you.hidden = p.id !== v.me; put(q.you, T('إنت'));
      const up = o && v.round > 1 && !was ? o.place - p.place : 0; q.move.hidden = !up; q.move.classList.toggle('ct-down', up < 0); put(q.n, Math.abs(up));
      q.cells.forEach((c, k) => { const g = p.rounds[k], over = k < v.round; put(c.b, over ? (g ? g.pts : '-') : ''); put(c.s, g?.bonus ? `+${g.bonus}` : ''); c.s.hidden = !g?.bonus; c.box.className = `ct-cell${!over ? ' ct-to' : g ? '' : ' ct-none'}${g?.place === 1 ? ' ct-won' : ''}${k === r ? ' ct-new' : ''}`; });
      put(q.total, was ? o.total : p.total); put(q.gain, `+${gain}`); q.gain.hidden = phase !== 'gain' || !gain;
    });
  }
  // The rows already stand in the new order; they are pushed back to where they were and let go.
  function glide(from) {
    const pitch = list.children[1] ? list.children[1].offsetTop - list.children[0].offsetTop : 0;
    v.rows.forEach((p, i) => { const li = items.get(p.id).li, d = (old.get(p.id).at - i) * pitch; li.style.transition = 'none'; li.style.transform = d ? `translateY(${d}px)` : ''; li.style.zIndex = d > 0 ? 2 : d < 0 ? 0 : 1; });
    if (!from) return; void list.offsetTop; for (const p of v.rows) { const li = items.get(p.id).li; li.style.transition = ''; li.style.transform = ''; }
  }
  function settle() { for (const t of timers) clearTimeout(t); timers = []; phase = 'done'; for (const q of items.values()) q.li.style.transition = q.li.style.transform = q.li.style.zIndex = ''; }
  function play() {
    settle(); phase = 'old'; rows(); glide(false); const wait = v.rows.length * 70;
    later(() => { phase = 'gain'; rows(); }, 450);
    later(() => { phase = 'add'; rows(); glide(false); }, 1150 + wait);
    later(() => { if (v.rows.some((p, i) => old.get(p.id).at !== i)) glide(true); }, 1500 + wait);
    later(() => { settle(); rows(); }, 2350 + wait);
  }

  function texts() {
    const { round, over, quit, host, places } = v, k = CUP.rounds[Math.min(round, N - 1)];
    root.setAttribute('aria-label', T('نقاط الكأس')); put(title, T('كأس قاقو')); put(sumT, T('المجموع'));
    const names = { race: T('سباق'), war: T('حرب'), paint: T('صبغ') };
    put(told, over ? T('النتيجة النهائية') : quit ? T('طلعت من الجولة، نعيدها') : round === 0 ? T('ثلاث جولات، والبطل ياخذ الكأس') : round === 1 ? T('خلص السباق، باقي جولتين') : T('خلصت الحرب، باقي جولة وحدة'));
    cols.forEach((c, i) => { put(c.b, names[c.k]); c.box.dataset.s = i < round ? 'done' : i === round ? 'next' : 'later'; });
    next.hidden = go.hidden = wait.hidden = over; end.hidden = back.hidden = !over; leave.hidden = over; if (!sure) put(leave, T('اطلع')); put(back, T('رجوع')); put(go, T('يلا'));
    if (over) { const best = v.rows.filter(p => p.place === 1); put(champT, T('بطل الكأس')); put(champ, best.map(p => p.name).join(' + ')); return; }
    next.dataset.kind = k; const place = placeOf(k, places[k]), src = placePic(k, place.id); if (pic.getAttribute('src') !== src) pic.setAttribute('src', src);
    put(small, quit ? T`نعيد الجولة: ${names[k]}` : T`الجولة الجاية: ${names[k]}`); put(what, place.name);
    put(rule, k === 'race' ? T('الأول ياخذ 10 نقاط') : k === 'war' ? T('كل واحد وحده ضد الكل') : T('الفريق الفايز 3 زيادة لكل واحد'));
    go.hidden = !(host || v.solo); wait.hidden = !go.hidden; put(waitS, v.hostName ? T`لو يبديها \u2068${v.hostName}\u2069` : ''); waitS.hidden = !v.hostName;
  }
  function tick() {
    if (!v || v.over) return; const on = v.nextAt > 0, ms = on ? Math.max(0, v.nextAt - v.now()) : 0, s = Math.ceil(ms / 1000), key = on ? s : -2; if (key === left) return; left = key; ring.hidden = !on;
    put(sec, s); ring.classList.toggle('ct-soon', on && s <= 5); arc.style.strokeDashoffset = RING * (1 - Math.min(1, s * 1000 / CUP.nextMs)); put(waitT, !on ? T('ننتظر المضيف') : s ? T`تبدي وحدها بعد ${s}` : T('هسه تبدي'));
  }
  function draw() { if (!v) return; texts(); rows(); left = -1; tick(); }
  // Escape and the back key: the same as the way out that is on the page
  addEventListener('keydown', e => {
    if (root.hidden || !v || e.repeat || e.defaultPrevented || document.querySelector('.qq.ask:not([hidden])')) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); v.over ? on.back?.() : out(); } else if (e.key === 'Enter' && !e.target.closest?.('button')) { e.preventDefault(); if (v.over) on.back?.(); else if (!go.hidden && !go.disabled) go.click(); }
  });
  return {
    root, draw, get shown() { return !root.hidden; },
    show(view) {
      const fresh = root.hidden, ids = view.rows.map(p => p.id).join(), was = v && v.rows.map(p => p.id).join(), key = `${view.round}:${view.quit ? 1 : 0}:${view.rows.map(p => `${p.id}=${p.total}`)}`; v = view;
      old = view.round > 0 ? before(view.rows) : null; const news = fresh && view.round > 0 && !view.over && !view.quit && seen !== key; // over: the podium has told it already
      if (fresh) { root.hidden = false; main.scrollTop = 0; calmDown(); stop(500); clock = setInterval(tick, 200); root.focus({ preventScroll: true }); } else if (phase !== 'done' && (ids !== was || seen !== key)) settle(); // somebody left while the rows were moving
      seen = key; if (news && !calm()) { texts(); play(); left = -1; tick(); } else draw();
    },
    hide() { if (root.hidden) return; root.hidden = true; settle(); clearInterval(clock); calmDown(); v = null; },
  };
}
