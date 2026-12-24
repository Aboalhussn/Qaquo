// What the computer shows when phones are the joysticks: the QR card beside the front page, the lobby, pause, results and small toasts.
// createCouchUi({ session, link, qrSvg, lan, onOpen, onClose, parent }) -> { root, front(on), show(on), setLan(lan) }
// It only calls onOpen / onClose; whoever made it opens and closes the session and calls show() and front(). Contract: README.md.
import '../net/lobby.css'; // the font
import './ui.css';
import { PADS } from '../../shared/pads.js';
import { COLORS } from '../../shared/config.js';
import { CARS } from '../net/cars.js';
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
  const codes = [], qr = cls => { const pict = el('div', { className: 'cc-pict', role: 'img', 'aria-label': 'كود QR' }), say = el('p', { className: 'cc-none' }), box = el('div', { className: 'cc-qr ' + cls }, pict, say); codes.push({ pict, say, box, text: null }); return box; };
  function drawCodes() {
    const url = base(), text = url && key && state === 'on' ? `${url}/j?k=${key}` : null, why = !url ? 'ماكو واي فاي' : state === 'elsewhere' ? 'اللعبة انفتحت بصفحة ثانية' : state === 'reconnecting' || state === 'off' ? 'انقطع الاتصال، دا نرجعه...' : 'لحظة...';
    for (const c of codes) { c.pict.hidden = !text; c.say.hidden = !!text; set(c.say, 'textContent', why); c.box.classList.toggle('cc-wait', !text); if (text !== c.text) { c.text = text; c.pict.innerHTML = text ? qrSvg(text) : ''; } }
    for (const e of keys) set(e, 'textContent', key || '----'); set(address, 'textContent', url ? url.replace(/^http:\/\//, '') + '/j' : '');
    const many = spots().length > 1, none = !url; byHand.hidden = none; noWifi.hidden = !none; tips.hidden = !help || none; root.classList.toggle('cc-help', help && !none);
    set(tipBtn, 'textContent', none ? 'جرّب عنوان ثاني' : !help ? 'ما يفتح؟' : many ? `عنوان ثاني (${at % spots().length + 1} من ${spots().length})` : 'تمام'); tipBtn.hidden = none && !spots().length; tipBtn.setAttribute('aria-expanded', String(help && !none));
  }
  const keys = [], keyB = () => { const b = el('b', { className: 'cc-key', dir: 'ltr' }); keys.push(b); return b; };

  // beside the front page
  const frontCard = el('button', { type: 'button', className: 'cc cc-front', hidden: true, onclick: () => onOpen() }, el('strong', { textContent: 'صوّر الكود بالتلفون ويصير جوستك' }), qr(''), el('span', { className: 'cc-line' }, 'الرمز', keyB()));

  // lobby
  const address = el('bdi', { className: 'cc-url', dir: 'ltr' }), byHand = el('div', { className: 'cc-hand' }, el('span', { textContent: 'لو اكتب بالمتصفح' }), address, el('div', { className: 'cc-line' }, 'الرمز', keyB()));
  const noWifi = el('p', { className: 'cc-nowifi', textContent: 'اربط الحاسبة بالواي فاي، وراها يطلع الكود هنا.' });
  const tips = el('ul', { className: 'cc-tips' }, el('li', { textContent: 'التلفون والحاسبة لازم على نفس الواي فاي.' }), el('li', {}, 'إذا ويندوز سألك عن الشبكة، اضغط ', el('bdi', { textContent: 'Allow' }), '.'));
  const tipBtn = btn('cc-small', '', () => { const none = !base(), many = spots().length > 1; if (help && !none && !many) help = false; else { if (!none && many) at++; help = true; } drawCodes(); });
  const seats = Array.from({ length: PADS.max }, (_, i) => {
    const img = el('img', { alt: '', draggable: false }), name = el('b', { dir: 'auto' }), sub = el('small'), out = btn('cc-x', '×', () => session.kick(i)), li = el('li', {}, el('i', {}, img, el('em', { textContent: '+' })), el('div', {}, name, sub), out);
    return { draw(p) {
      li.className = !p ? 'cc-empty' : p.on ? '' : 'cc-off'; img.hidden = out.hidden = !p; set(name, 'textContent', p ? p.name : 'مكانك هنا'); set(sub, 'textContent', !p ? 'صوّر الكود' : p.on ? carOf(p.kart)?.name || '' : 'انقطع');
      if (p) { const src = pic(p.kart); if (img.getAttribute('src') !== src) img.src = src; li.style.setProperty('--p', hue(p.kart)); out.setAttribute('aria-label', `طلّع ${p.name}`); out.title = 'طلّعه'; }
    }, li };
  });
  const lapB = LAP_CHOICES.map(n => btn('', n, () => session.setLaps(n), { 'aria-label': `${n} لفات` })), cpuB = btn('cc-switch', '', () => session.setCpu(!session.cpu), { role: 'switch', 'aria-label': 'سيارات الكمبيوتر' }), startB = btn('cc-big cc-go', '', () => session.start()), startT = el('span', { textContent: 'ابدي السباق' }), startWhy = el('small'); startB.append(startT, startWhy);
  const lobby = el('section', { className: 'cc-lobby', 'aria-label': 'التلفونات جوستك' },
    el('div', { className: 'cc-card cc-scan' }, el('h2', { textContent: 'صوّروا الكود بالتلفون' }), qr('cc-large'), noWifi, byHand, tips, tipBtn),
    el('div', { className: 'cc-side' }, el('header', {}, el('h2', { textContent: 'كل تلفون جوستك' }), btn('cc-small cc-back', 'رجوع', () => onClose())), el('ul', { className: 'cc-seats' }, ...seats.map(s => s.li)),
      el('div', { className: 'cc-card cc-set' }, el('div', { className: 'cc-row' }, 'اللفات', el('div', { className: 'cc-pick', role: 'group', 'aria-label': 'اللفات' }, ...lapB)), el('div', { className: 'cc-row' }, 'سيارات الكمبيوتر', cpuB)), startB));

  // pause
  const onB = btn('cc-big cc-go', 'كمّل', () => session.resume()), alone = el('p', { role: 'status' }), pausedQr = el('div', { className: 'cc-card cc-again' }, qr('cc-small-qr'), el('div', {}, alone, el('span', { className: 'cc-line' }, 'الرمز', keyB())));
  const paused = el('section', { className: 'cc-paused', 'aria-label': 'وقفة' }, el('div', { className: 'cc-card cc-stop' }, el('h2', { textContent: 'وقفة' }), onB, btn('cc-big', 'غيّروا السيارات', () => session.lobby()), btn('cc-big cc-quiet', 'اطلع', () => onClose())), pausedQr);

  // results
  const winPic = el('img', { alt: '', draggable: false }), winName = el('b', { dir: 'auto' }), winTime = el('bdi', { dir: 'ltr' }), win = el('div', { className: 'cc-card cc-win' }, el('span', { textContent: 'المركز الأول' }), winPic, winName, winTime), table = el('ol');
  const bits = el('div', { className: 'cc-bits', 'aria-hidden': 'true' }, ...Array.from({ length: 36 }, (_, i) => { const e = el('i'); e.style.cssText = `left:${(i * 37) % 100}%;--d:${((i * 53) % 90) / 30}s;--t:${3.4 + ((i * 29) % 20) / 10}s;--r:${(i * 97) % 360}deg;background:#${COLORS[i % 6].toString(16).padStart(6, '0')}`; return e; }));
  const againB = btn('cc-big cc-go', 'مرة ثانية', () => session.again()), results = el('section', { className: 'cc-results', 'aria-label': 'النتائج' }, bits,
    el('div', { className: 'cc-card cc-table' }, el('h2', { textContent: 'النتائج' }), table), el('div', { className: 'cc-winside' }, win, el('div', { className: 'cc-card cc-more' }, qr('cc-small-qr'), el('div', {}, el('p', { textContent: 'صديق ثاني؟ يصوّر الكود ويدخل' }), el('span', { className: 'cc-line' }, 'الرمز', keyB())))),
    el('div', { className: 'cc-acts' }, againB, btn('cc-big', 'غيّروا السيارات', () => session.lobby()), btn('cc-big cc-quiet', 'اطلع', () => onClose())));
  function drawResults() {
    againB.disabled = !session.canStart; if (session.results === lastResults) return; lastResults = session.results; const rows = [...(lastResults || [])].sort((a, b) => a.place - b.place), first = rows[0]; if (!first) return table.replaceChildren();
    const nameOf = r => r.name || carOf(r.kart)?.name || '', clock = r => (r.time == null ? 'ما كمّل' : time(r.time)); winPic.src = pic(first.kart); winName.textContent = nameOf(first); winTime.textContent = first.time == null ? '' : clock(first); win.style.setProperty('--p', hue(first.kart));
    table.replaceChildren(...rows.map((r, i) => { const li = el('li', { className: r.seat == null ? 'cc-cpu' : '' }, el('b', { textContent: r.place }), el('i', {}, el('img', { src: pic(r.kart), alt: '', draggable: false })), el('span', { className: 'cc-name' }, el('bdi', { textContent: nameOf(r) }), r.seat == null && el('small', { textContent: 'كمبيوتر' })), el('bdi', { className: r.time == null ? 'cc-dnf' : 'cc-time', dir: r.time == null ? 'rtl' : 'ltr', textContent: clock(r) })); li.style.setProperty('--p', hue(r.kart)); li.style.setProperty('--i', i); return li; }));
  }

  const toasts = el('div', { className: 'cc cc-toasts', role: 'status' }), toast = (text, bad) => { const e = el('p', { className: bad ? 'cc-bad' : '', textContent: text }); toasts.append(e); while (toasts.children.length > 3) toasts.firstChild.remove(); setTimeout(() => e.remove(), 3500); };
  const root = el('div', { className: 'cc cc-page', hidden: true, tabIndex: -1 }, lobby, paused, results), pages = { lobby, paused, results }; parent.append(frontCard, root, toasts);
  // A mouse press must not leave its button holding the Enter key: Enter means start.
  root.addEventListener('click', e => { if (e.detail && e.target.closest('button')) root.focus({ preventScroll: true }); });

  function draw() {
    const { phase, players, laps, cpu, canStart } = session; if (phase !== 'race') toasts.replaceChildren(); drawCodes(); root.hidden = !shown || phase === 'race';
    for (const [k, e] of Object.entries(pages)) e.hidden = k !== phase; root.classList.toggle('cc-dim', phase === 'paused');
    if (phase === 'lobby') {
      seats.forEach((s, i) => s.draw(players.find(p => p.seat === i))); lapB.forEach((b, i) => b.setAttribute('aria-pressed', String(LAP_CHOICES[i] === laps))); cpuB.setAttribute('aria-checked', String(cpu));
      startB.disabled = !canStart; startWhy.hidden = canStart; set(startWhy, 'textContent', players.length ? 'كل التلفونات منقطعة' : 'ننتظر أول تلفون');
    } else if (phase === 'paused') {
      const off = players.filter(p => !p.on); onB.disabled = !canStart; pausedQr.hidden = canStart && !off.length; set(alone, 'textContent', !canStart ? 'ماكو ولا تلفون مربوط. صوّروا الكود وارجعوا.' : off.length === 1 ? `انقطع تلفون ${off[0].name}. يصوّر الكود ويرجع.` : 'اكو تلفونات انقطعت. يصوّرون الكود ويرجعون.');
    } else if (phase === 'results') drawResults();
    const now = root.hidden ? null : phase; if (now !== drawn) { drawn = now; if (now) { root.scrollTop = 0; root.focus({ preventScroll: true }); } } // only a new screen takes the focus
  }
  function changed() {
    const { players, phase } = session, fresh = players.some(p => p.on && !seen.get(p.seat)?.on);
    if (shown && phase === 'race') { for (const p of players) { const was = seen.get(p.seat); if (!was) toast(`دخل ${p.name}، يلعب بالسباق الجاي`); else if (was.on !== p.on) toast(p.on ? `رجع ${p.name}` : `انقطع تلفون ${p.name}`, !p.on); } for (const [seat, p] of seen) if (!players.some(q => q.seat === seat)) toast(`طلع ${p.name}`, true); }
    seen = new Map(players.map(p => [p.seat, { name: p.name, on: p.on }])); draw(); if (fresh && !shown && frontCard.getClientRects().length) onOpen();
  }
  session.on('change', changed); link.on('party', p => { key = p?.key ?? link.key ?? key; state = 'on'; drawCodes(); }); link.on('status', s => { state = s; key = link.key ?? key; drawCodes(); });
  addEventListener('keydown', e => { // before the other screens' own Escape
    if (!shown || e.repeat || e.isComposing || !['Escape', 'Enter', 'NumpadEnter'].includes(e.code)) return; const { phase } = session;
    if (e.code === 'Escape') { if (phase === 'lobby') onClose(); else if (phase === 'race') session.pause(); else if (phase === 'paused') session.resume(); else session.lobby(); }
    else { if (phase === 'race' || e.target.closest?.('button')) return; if (phase === 'lobby') session.start(); else if (phase === 'paused') session.resume(); else session.again(); }
    e.preventDefault(); e.stopImmediatePropagation();
  }, true);
  draw();
  return { root, front(on) { frontCard.hidden = !on; drawCodes(); }, show(on) { shown = !!on; if (!on) { help = false; toasts.replaceChildren(); } draw(); }, setLan(v) { lan = v; at = 0; help = false; drawCodes(); } };
}
