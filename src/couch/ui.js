// What the computer shows when phones are the joysticks: the lobby with the QR, pause, results and small toasts.
// createCouchUi({ session, link, qrSvg, lan, onOpen, onClose, parent }) -> { root, front(on), show(on), setLan(lan) }
// It only calls onOpen / onClose; whoever made it opens and closes the session and calls show() and front(). Contract: README.md.
import { RTL, T, onLang } from '../lang/index.js';
import '../net/lobby.css'; // the font
import './ui.css';
import { PADS } from '../../shared/pads.js';
import { COLORS } from '../../shared/config.js';
import { CARS } from '../net/cars.js';
import { choiceOf } from '../../shared/places/index.js';
import { placePic } from '../app/places.js';
import { createPages, placePicker, radios, row } from '../app/pages.js';
import { LAP_CHOICES } from '../race/sim/config.js';
import { time } from '../race/ui/i18n.js';
const PICS = import.meta.glob('../race/karts/pics/*.webp', { eager: true, query: '?url', import: 'default' });
const el = (tag, o = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(o)) k in e ? (e[k] = v) : e.setAttribute(k, v); e.append(...kids.filter(Boolean)); return e; };
const btn = (className, textContent, onclick, o) => el('button', { type: 'button', className, textContent, onclick, ...o });
const carOf = id => CARS.find(c => c.id === id), hue = id => '#' + (COLORS[CARS.findIndex(c => c.id === id)] ?? 0xa7a9bd).toString(16).padStart(6, '0');
const pic = id => PICS[`../race/karts/pics/${id}.webp`] || '', set = (e, k, v) => { if (e[k] !== v) e[k] = v; }; // untouched when nothing changed

export function createCouchUi({ session, link, qrSvg, lan = null, onOpen = () => {}, onClose = () => {}, parent = document.body }) {
  let key = link.key || null, state = link.status || 'connecting', shown = false, at = 0, help = false, drawn = null, lastResults = null, seen = new Map(session.players.map(p => [p.seat, p]));
  const spots = () => [...new Set([lan?.url, ...(lan?.others || [])].filter(Boolean))], base = () => (help || lan?.url ? spots()[at % (spots().length || 1)] : null) || null;

  // Every QR on the page shows the same link, or says why there is none.
  const codes = [], qr = cls => { const pict = el('div', { className: 'cc-pict', role: 'img', 'aria-label': T('كود QR') }), say = el('p', { className: 'cc-none' }), box = el('div', { className: 'cc-qr ' + cls }, pict, say); codes.push({ pict, say, box, text: null }); return box; };
  function drawCodes() {
    const url = base(), text = url && key && state === 'on' ? `${url}/j?k=${key}${RTL ? '' : '&l=en'}` : null, why = !url ? T('ماكو واي فاي') : state === 'elsewhere' ? T('اللعبة انفتحت بصفحة ثانية') : state === 'reconnecting' || state === 'off' ? T('انقطع الاتصال، دا نرجعه...') : T('لحظة...');
    for (const c of codes) { c.pict.hidden = !text; c.say.hidden = !!text; set(c.say, 'textContent', why); c.box.classList.toggle('cc-wait', !text); if (text !== c.text) { c.text = text; c.pict.innerHTML = text ? qrSvg(text) : ''; } }
    for (const e of keys) set(e, 'textContent', key || '----'); set(address, 'textContent', url ? url.replace(/^http:\/\//, '') + '/j' : '');
    const many = spots().length > 1, none = !url; byHand.hidden = none; noWifi.hidden = !none; tips.hidden = !help || none; root.classList.toggle('cc-help', help && !none);
    set(tipBtn, 'textContent', none ? T('جرّب عنوان ثاني') : !help ? T('ما يفتح؟') : many ? T`عنوان ثاني (${at % spots().length + 1} من ${spots().length})` : T('تمام')); tipBtn.hidden = none && !spots().length; tipBtn.setAttribute('aria-expanded', String(help && !none));
  }
  const keys = [], keyB = () => { const b = el('b', { className: 'cc-key', dir: 'ltr' }); keys.push(b); return b; };

  let atFront = false; // a phone that joins while the start menu shows opens the game for the phones

  // lobby
  const address = el('bdi', { className: 'cc-url', dir: 'ltr' }), byHand = el('div', { className: 'cc-hand' }, el('span', { textContent: T('لو اكتب بالمتصفح') }), address, el('div', { className: 'cc-line' }, T('الرمز'), keyB()));
  const noWifi = el('p', { className: 'cc-nowifi', textContent: T('اربط الحاسبة بالواي فاي، وراها يطلع الكود هنا.') });
  const tips = el('ul', { className: 'cc-tips' }, el('li', { textContent: T('التلفون والحاسبة لازم على نفس الواي فاي.') }), el('li', {}, T('إذا ويندوز سألك عن الشبكة، اضغط '), el('bdi', { textContent: 'Allow' }), '.'));
  const tipBtn = btn('cc-small', '', () => { const none = !base(), many = spots().length > 1; if (help && !none && !many) help = false; else { if (!none && many) at++; help = true; } drawCodes(); });
  const seats = Array.from({ length: PADS.max }, (_, i) => {
    const img = el('img', { alt: '', draggable: false }), name = el('b', { dir: 'auto' }), sub = el('small'), out = btn('cc-x', '×', () => session.kick(i)), li = el('li', {}, el('i', {}, img, el('em', { textContent: '+' })), el('div', {}, name, sub), out);
    return { draw(p) {
      li.className = !p ? 'cc-empty' : p.on ? '' : 'cc-off'; img.hidden = out.hidden = !p; set(name, 'textContent', p ? p.name : T('مكانك هنا')); set(sub, 'textContent', !p ? T('صوّر الكود') : p.on ? carOf(p.kart)?.name || '' : T('انقطع'));
      if (p) { const src = pic(p.kart); if (img.getAttribute('src') !== src) img.src = src; li.style.setProperty('--p', hue(p.kart)); out.setAttribute('aria-label', T`طلّع ${p.name}`); out.title = T('طلّعه'); }
    }, li };
  });
  // The rules come first, on a page like everywhere else (src/app/pages.js); a phone that joins from the front page skips it.
  const lapText = n => (n === 2 ? T('لفتين') : T`${n} لفات`), placeR = placePicker('race', { get: () => session.track, set: id => session.setTrack(id) }), lapR = radios({ label: T('كم لفة'), items: LAP_CHOICES, get: () => session.laps, set: n => session.setLaps(n), fill(b, n) { b.textContent = n; b.setAttribute('aria-label', lapText(n)); } }), cpuR = radios({ label: T('سيارات الكمبيوتر'), items: [true, false], get: () => session.cpu, set: on => session.setCpu(on), fill(b, on) { b.textContent = on ? T('اي') : T('لا'); } });
  const rules = createPages({ label: T('قواعد السباق'), title: T('سباق'), goText: T('التالي'), onExit: () => onClose(), onGo: () => {}, onStep: i => { if (i) openRules(false); }, pages: [{ name: T('القواعد'), focus: placeR.focus, body: el('div', { className: 'p-rules' }, placeR.box, el('div', { className: 'card rules' }, row(T('اللفات'), lapR.box), row(T('سيارات الكمبيوتر تكمّل الأماكن الفارغة'), cpuR.box))) }, { name: T('اللاعبين'), body: el('div') }] });
  const rulesPage = el('div', { className: 'qq cc-rules', hidden: true }, rules.root); rulesPage.dataset.wash = 'race'; let ruling = false;
  function openRules(on) { if (ruling === on) return; ruling = on; if (on) rules.show(0); draw(); if (!on) root.focus({ preventScroll: true }); }
  const briefPic = el('img', { alt: '', draggable: false }), briefT = el('b'), briefS = el('small'), briefB = el('button', { type: 'button', className: 'cc-card cc-brief', onclick: () => openRules(true) }, briefPic, el('span', {}, briefT, briefS), el('em', { textContent: T('غيّر القواعد') }));
  const startB = btn('cc-big cc-go', '', () => session.start()), startT = el('span', { textContent: T('ابدي السباق') }), startWhy = el('small'); startB.append(startT, startWhy);
  const lobby = el('section', { className: 'cc-lobby', 'aria-label': T('التلفونات جوستك') },
    el('div', { className: 'cc-card cc-scan' }, el('h2', { textContent: T('صوّروا الكود بالتلفون') }), qr('cc-large'), noWifi, byHand, tips, tipBtn),
    el('div', { className: 'cc-side' }, el('header', {}, el('h2', { textContent: T('كل تلفون جوستك') }), btn('cc-small cc-back', T('رجوع'), () => onClose())), el('ul', { className: 'cc-seats' }, ...seats.map(s => s.li)),
      briefB, startB));

  // pause
  const onB = btn('cc-big cc-go', T('كمّل'), () => session.resume()), alone = el('p', { role: 'status' }), pausedQr = el('div', { className: 'cc-card cc-again' }, qr('cc-small-qr'), el('div', {}, alone, el('span', { className: 'cc-line' }, T('الرمز'), keyB())));
  const paused = el('section', { className: 'cc-paused', 'aria-label': T('وقفة') }, el('div', { className: 'cc-card cc-stop' }, el('h2', { textContent: T('وقفة') }), onB, btn('cc-big', T('غيّروا السيارات'), () => session.lobby()), btn('cc-big cc-quiet', T('اطلع'), () => onClose())), pausedQr);

  // results
  const winPic = el('img', { alt: '', draggable: false }), winName = el('b', { dir: 'auto' }), winTime = el('bdi', { dir: 'ltr' }), win = el('div', { className: 'cc-card cc-win' }, el('span', { textContent: T('المركز الأول') }), winPic, winName, winTime), table = el('ol');
  const bits = el('div', { className: 'cc-bits', 'aria-hidden': 'true' }, ...Array.from({ length: 36 }, (_, i) => { const e = el('i'); e.style.cssText = `left:${(i * 37) % 100}%;--d:${((i * 53) % 90) / 30}s;--t:${3.4 + ((i * 29) % 20) / 10}s;--r:${(i * 97) % 360}deg;background:#${COLORS[i % 6].toString(16).padStart(6, '0')}`; return e; }));
  const againB = btn('cc-big cc-go', T('مرة ثانية'), () => session.again()), results = el('section', { className: 'cc-results', 'aria-label': T('النتائج') }, bits,
    el('div', { className: 'cc-card cc-table' }, el('h2', { textContent: T('النتائج') }), table), el('div', { className: 'cc-winside' }, win, el('div', { className: 'cc-card cc-more' }, qr('cc-small-qr'), el('div', {}, el('p', { textContent: T('صديق ثاني؟ يصوّر الكود ويدخل') }), el('span', { className: 'cc-line' }, T('الرمز'), keyB())))),
    el('div', { className: 'cc-acts' }, againB, btn('cc-big', T('غيّروا السيارات'), () => session.lobby()), btn('cc-big cc-quiet', T('اطلع'), () => onClose())));
  function drawResults() {
    againB.disabled = !session.canStart; if (session.results === lastResults) return; lastResults = session.results; const rows = [...(lastResults || [])].sort((a, b) => a.place - b.place), first = rows[0]; if (!first) return table.replaceChildren();
    const nameOf = r => r.name || carOf(r.kart)?.name || '', clock = r => (r.time == null ? T('ما كمّل') : time(r.time)); winPic.src = pic(first.kart); winName.textContent = nameOf(first); winTime.textContent = first.time == null ? '' : clock(first); win.style.setProperty('--p', hue(first.kart));
    table.replaceChildren(...rows.map((r, i) => { const li = el('li', { className: r.seat == null ? 'cc-cpu' : '' }, el('b', { textContent: r.place }), el('i', {}, el('img', { src: pic(r.kart), alt: '', draggable: false })), el('span', { className: 'cc-name' }, el('bdi', { textContent: nameOf(r) }), r.seat == null && el('small', { textContent: T('كمبيوتر') })), el('bdi', { className: r.time == null ? 'cc-dnf' : 'cc-time', dir: r.time == null ? 'rtl' : 'ltr', textContent: clock(r) })); li.style.setProperty('--p', hue(r.kart)); li.style.setProperty('--i', i); return li; }));
  }

  const toasts = el('div', { className: 'cc cc-toasts', role: 'status' }), toast = (text, bad) => { const e = el('p', { className: bad ? 'cc-bad' : '', textContent: text }); toasts.append(e); while (toasts.children.length > 3) toasts.firstChild.remove(); setTimeout(() => e.remove(), 3500); };
  const root = el('div', { className: 'cc cc-page', hidden: true, tabIndex: -1 }, lobby, paused, results), pages = { lobby, paused, results }; parent.append(root, rulesPage, toasts);
  // A mouse press must not leave its button holding the Enter key: Enter means start.
  root.addEventListener('click', e => { if (e.detail && e.target.closest('button')) root.focus({ preventScroll: true }); });

  function draw() {
    const { phase, players, laps, cpu, canStart } = session; if (phase !== 'race') toasts.replaceChildren(); drawCodes(); root.hidden = !shown || phase === 'race'; if (ruling && (!shown || phase !== 'lobby')) ruling = false; rulesPage.hidden = !ruling;
    for (const [k, e] of Object.entries(pages)) e.hidden = k !== phase; root.classList.toggle('cc-dim', phase === 'paused');
    if (phase === 'lobby') {
      seats.forEach((s, i) => s.draw(players.find(p => p.seat === i))); for (const r of [placeR, lapR, cpuR]) r.draw();
      const p = choiceOf('race', session.track), src = placePic('race', p.id); if (briefPic.getAttribute('src') !== src) briefPic.src = src; set(briefT, 'textContent', p.name); set(briefS, 'textContent', T`${lapText(laps)}، ${cpu ? T('ويه') : T('بدون')} سيارات كمبيوتر`);
      startB.disabled = !canStart; startWhy.hidden = canStart; set(startWhy, 'textContent', players.length ? T('كل التلفونات منقطعة') : T('ننتظر أول تلفون'));
    } else if (phase === 'paused') {
      const off = players.filter(p => !p.on); onB.disabled = !canStart; pausedQr.hidden = canStart && !off.length; set(alone, 'textContent', !canStart ? T('ماكو ولا تلفون مربوط. صوّروا الكود وارجعوا.') : off.length === 1 ? T`انقطع تلفون ${off[0].name}. يصوّر الكود ويرجع.` : T('اكو تلفونات انقطعت. يصوّرون الكود ويرجعون.'));
    } else if (phase === 'results') drawResults();
    const now = root.hidden ? null : phase; if (now !== drawn) { drawn = now; if (now && !ruling) { root.scrollTop = 0; root.focus({ preventScroll: true }); } } // only a new screen takes the focus
  }
  function changed() {
    const { players, phase } = session, fresh = players.some(p => p.on && !seen.get(p.seat)?.on);
    if (shown && phase === 'race') { for (const p of players) { const was = seen.get(p.seat); if (!was) toast(T`دخل ${p.name}، يلعب بالسباق الجاي`); else if (was.on !== p.on) toast(p.on ? T`رجع ${p.name}` : T`انقطع تلفون ${p.name}`, !p.on); } for (const [seat, p] of seen) if (!players.some(q => q.seat === seat)) toast(T`طلع ${p.name}`, true); }
    seen = new Map(players.map(p => [p.seat, { name: p.name, on: p.on }])); draw(); if (fresh && !shown && atFront) onOpen(true);
  }
  session.on('change', changed); link.on('party', p => { key = p?.key ?? link.key ?? key; state = 'on'; drawCodes(); }); link.on('status', s => { state = s; key = link.key ?? key; drawCodes(); });
  addEventListener('keydown', e => { // before the other screens' own Escape
    if (!shown || e.repeat || e.isComposing || !['Escape', 'Enter', 'NumpadEnter'].includes(e.code)) return; const { phase } = session;
    if (ruling) { if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); onClose(); } return; } // Enter belongs to the page
    if (e.code === 'Escape') { if (phase === 'lobby') onClose(); else if (phase === 'race') session.pause(); else if (phase === 'paused') session.resume(); else session.lobby(); }
    else { if (phase === 'race' || e.target.closest?.('button')) return; if (phase === 'lobby') session.start(); else if (phase === 'paused') session.resume(); else session.again(); }
    e.preventDefault(); e.stopImmediatePropagation();
  }, true);
  draw(); onLang(() => { lastResults = null; draw(); });
  return { root, front(on) { atFront = !!on; drawCodes(); }, show(on, joined = false) { shown = !!on; if (on && session.phase === 'lobby' && !joined && !session.players.some(p => p.on)) { ruling = true; rules.show(0); } if (!on) { ruling = false; help = false; toasts.replaceChildren(); } draw(); }, setLan(v) { lan = v; at = 0; help = false; drawCodes(); } };
}
