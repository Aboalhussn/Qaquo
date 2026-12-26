// The page a phone gets after scanning the code: name, choosing a kart, the joystick, results. The computer decides everything;
// this only asks and shows. Contract: src/couch/README.md.
import '../lang/names.js';
import { RTL, T } from '../lang/index.js';
import './pad.css';
import { isKey, PADS } from '../../shared/pads.js';
import { CFG, COLORS } from '../../shared/config.js';
import { CARS as NAMES } from '../net/cars.js';
import { PLACES, RANDOM, choiceOf } from '../../shared/places/index.js';
import { placePic } from '../app/places.js';
import { css, el, inkOn, setClass, setText } from '../race/ui/dom.js';
import { UI } from '../race/ui/icons.js';
import { createControls } from './controls.js';
import { createPadLink } from './link.js';

document.title = T('قاقو: الجوستك');
const pics = import.meta.glob('../race/karts/pics/*.webp', { eager: true, query: '?url', import: 'default' });
const CARS = NAMES.map((c, i) => ({ ...c, color: css(COLORS[i]), pic: pics[`../race/karts/pics/${c.id}.webp`] })), carOf = id => CARS.find(c => c.id === id) ?? CARS[0];
const app = window.QaquoApp, q = new URLSearchParams(location.search), LAPS = CFG.lapChoices;
const digits = s => String(s || '').replace(/[٠-٩۰-۹]/g, c => c.charCodeAt(0) & 15).replace(/\D/g, '').slice(0, 4);
const okHost = s => /^[a-z0-9]([a-z0-9.-]{0,251}[a-z0-9])?:\d{1,5}$/i.test(s || '') && +s.split(':')[1] < 65536;
const at_ = okHost(q.get('at')) ? q.get('at') : '', host = at_ || location.host;
const url = `${!at_ && location.protocol === 'https:' ? 'wss' : 'ws'}://${host}${PADS.path}`;
const store = { get name() { try { return localStorage.getItem('qaquo-name') || ''; } catch { return ''; } }, set name(v) { try { localStorage.setItem('qaquo-name', v); } catch { /* private mode */ } } };
const clean = s => s.replace(/[<>\u0000-\u001f]/g, '').trim().slice(0, 14);

const held = (() => { try { return parent !== window && !!parent.qaquoSide; } catch { return false; } })(); // in the frame of side.js
let key = digits(q.get('k')), name = clean(store.name), link = null, state = null, hud = {}, err = null, online = false, gone = false, slow = false, drove = false, editing = false;
if (!isKey(key)) key = '';

// ---- the stage: everything is drawn in it. A phone's browser lays the whole page on its side (src/app/side.js); on an upright tablet the stage does so for the race ----
const root = document.getElementById('pad'), stage = el('div', 'stage', '', root);
const box = { w: 1, h: 1, W: 1, turned: false };
function fit() {
  const W = root.clientWidth, H = root.clientHeight, turned = H > W && racing();
  box.W = W; box.turned = turned; box.w = turned ? H : W; box.h = turned ? W : H;
  stage.style.width = box.w + 'px'; stage.style.height = box.h + 'px'; stage.style.transform = turned ? `translateX(${W}px) rotate(90deg)` : '';
  stage.style.setProperty('--u', Math.max(0.66, Math.min(box.h / 360, box.w / 700, 1.45)) + 'px');
  setClass(stage, 'turned', turned); setClass(stage, 'wide', box.w > box.h); setClass(stage, 'low', box.h < 330); controls.layout();
}
const at = e => box.turned ? { x: e.clientY, y: box.W - e.clientX } : { x: e.clientX, y: e.clientY };
// On a tablet only the race and its results lie on their side
const racing = () => !err && !!state && drove && state.phase !== 'lobby';

const btn = (cls, html, parent, f) => { const b = el('button', cls, html, parent); b.addEventListener('click', f); return b; };
const up = m => link?.up(m);
const pic = c => { const i = el('i', 'pic'); i.style.setProperty('--p', c.color); const g = el('img', '', '', i); g.src = c.pic; g.alt = ''; g.draggable = false; return i; };

// ---- first page ----
const enter = el('form', 'view enter', '', stage); enter.noValidate = true;
el('h1', '', T('قاقو'), enter);
const card = el('div', 'card', '', enter), errBox = el('p', 'err', '', card); errBox.setAttribute('role', 'alert');
const nameL = el('label', '', T('<span>اسمك</span>'), card), nameIn = el('input', '', '', nameL); Object.assign(nameIn, { maxLength: 14, autocomplete: 'off', enterKeyHint: 'go', dir: 'auto' }); nameIn.placeholder = T('شنو نسميك؟');
const keyL = el('label', '', T('<span>الرقم اللي على شاشة الحاسبة</span>'), card), keyIn = el('input', 'key', '', keyL); Object.assign(keyIn, { maxLength: 4, inputMode: 'numeric', autocomplete: 'off', enterKeyHint: 'go', placeholder: '0000' });
const enterB = el('button', 'big go', T('ادخل'), card); enterB.type = 'submit';
keyIn.addEventListener('input', () => { keyIn.value = digits(keyIn.value); });
enter.addEventListener('submit', e => {
  e.preventDefault(); const n = clean(nameIn.value), needKey = !keyL.hidden, k = needKey ? digits(keyIn.value) : key;
  if (!n) { say(T('اكتب اسمك أول')); return nameIn.focus(); }
  if (!isKey(k)) { say(T('اكتب الأرقام الأربعة اللي على شاشة الحاسبة')); return keyIn.focus(); }
  store.name = name = n; key = k; document.activeElement?.blur?.(); big(); join();
});
const say = s => { errBox.textContent = s; errBox.hidden = !s; };
const ERR = { // text, button, does it need a new number
  nokey: [T('ما لكينا هذا الرقم. شوف الرقم اللي على شاشة الحاسبة واكتبه'), T('ادخل'), 1],
  over: [T('اللعبة انسدت على الحاسبة. افتحها من جديد وصوّر الرمز، أو اكتب الرقم الجديد'), T('ادخل'), 1],
  full: [T('الأماكن الستة كلها انترست. خلي واحد يطلع وجرّب مرة ثانية'), T('جرّب مرة ثانية')],
  slow: [T('انكتبت أرقام غلط هواي. انتظر دقيقة وجرّب'), T('جرّب مرة ثانية')],
  kicked: [T('طلّعوك من اللعبة. تكدر ترجع إذا يريدونك'), T('ادخل مرة ثانية')],
  moved: [T('الجوستك مفتوح بصفحة ثانية على هذا التلفون'), T('كمّل هنا')],
  bad: [T('صار خلل بالدخول. جرّب مرة ثانية'), T('جرّب مرة ثانية')],
};
function first(e) {
  const [text, label, fresh] = ERR[e] || (e ? ERR.bad : ['', T('ادخل')]);
  say(text); enterB.textContent = label; keyL.hidden = isKey(key) && !fresh; nameL.hidden = !!e && !!name; nameIn.value = name; if (fresh) keyIn.value = '';
}

// ---- choosing ----
const lobby = el('div', 'view lobby', '', stage), head = el('header', '', '', lobby);
const outB = btn('small', T('اطلع'), head, () => (page === 'car' && state?.phase === 'lobby' ? turn('rules') : leave())), title = el('b', 'title', '', head), nameB = btn('small', T('غيّر اسمك'), head, () => { editing = true; reIn.value = name; draw(); reIn.focus(); });
const late = el('p', 'late', '', lobby), grid = el('div', 'karts', '', lobby); grid.setAttribute('role', 'group'); grid.setAttribute('aria-label', T('اختار سيارتك'));
const tiles = CARS.map(c => { const b = btn('kart', '', grid, () => up({ k: 'kart', kart: c.id })); b.style.setProperty('--p', c.color); b.append(pic(c)); el('span', '', c.name, b); b.who = el('small', '', '', b); b.car = c; return b; });
const side = el('div', 'side', '', lobby), people = el('ul', 'people', '', side), brief = btn('brief', T('<img alt=""><span><b></b><small></small></span><em>غيّر</em>'), side, () => turn('rules'));
// The rules are a page before the cars. Whoever comes first starts there; the others land on the cars and may open it.
const rules = el('div', 'rules', '', lobby), places = [...PLACES.race, RANDOM], n = places.length, cols = n < 2 ? 1 : n < 5 ? 2 : 3, spare = (cols - n % cols) % cols, tracks = el('div', 'tracks', '', rules); tracks.style.setProperty('--c', cols); tracks.setAttribute('role', 'group'); tracks.setAttribute('aria-label', T('الحلبة'));
const trackB = places.map((p, i) => { const b = btn('', `<img src="${placePic('race', p.id)}" alt="" draggable="false">`, tracks, () => up({ k: 'track', track: p.id })); el('span', '', p.name, b); b.id_ = p.id; if (!i && spare) b.style.gridColumn = `span ${spare + 1}`; return b; });
const opts = el('div', 'opts', '', rules), nextB = btn('big go', T('التالي'), rules, () => turn('car')); let page = null; const turn = p => { page = p; draw(); lobby.scrollTop = 0; };
const lapBox = el('div', 'seg', '', opts); lapBox.setAttribute('role', 'group'); lapBox.setAttribute('aria-label', T('كم لفة'));
el('span', '', T('لفات'), lapBox);
const LAPT = n => (n === 2 ? T('لفتين') : T`${n} لفات`), lapB = LAPS.map(n => { const b = btn('', String(n), lapBox, () => up({ k: 'laps', laps: n })); b.setAttribute('aria-label', LAPT(n)); b.n = n; return b; });
const cpuB = btn('switch', T('<span>سواق الحاسبة</span><i></i>'), opts, () => up({ k: 'cpu', on: !state.cpu })); cpuB.setAttribute('role', 'switch');
const startB = btn('big go', T('ابدي السباق'), side, () => { big(); up({ k: 'start' }); });

// ---- driving ----
const race = el('div', 'view race', '', stage);
let buzzing = 0;
const buzz = ms => { try { navigator.vibrate?.(ms); } catch { /* not here */ } };
const controls = createControls(race, { at, size: () => box, send: (s, b) => link?.input(s, b), tick: () => { if (performance.now() > buzzing) buzz(12); } });
const top = el('div', 'top', '', race), placeE = el('div', 'place', '<b></b><small></small>', top), lapE = el('div', 'lap', T('<small>لفة</small><b></b>'), top), meE = el('div', 'me', '', top);
const resetB = el('button', 'tool reset', `${UI.uturn}<i></i>`, top), pauseB = btn('tool', UI.pause, top, () => up({ k: 'pause' }));
resetB.setAttribute('aria-label', T('رجعني للشارع، دوس مطوّل')); pauseB.setAttribute('aria-label', T('وقفة'));
const count = el('div', 'count', '', race), note = el('div', 'note', '', race);
let noteT = 0; const tell = s => { setText(note, s); setClass(note, 'on', true); clearTimeout(noteT); noteT = setTimeout(() => { setClass(note, 'on', false); drawHud(); }, 1600); };
// Back to the road only after a hold, so a stray thumb cannot do it.
let resetT = 0; const HOLD = 550, resetEnd = short => { if (!resetT) return; clearTimeout(resetT); resetT = 0; setClass(resetB, 'arm', false); if (short) tell(T('دوس مطوّل حتى ترجع للشارع')); };
resetB.addEventListener('pointerdown', e => { e.preventDefault(); resetEnd(); setClass(resetB, 'arm', true); resetT = setTimeout(() => { resetEnd(); controls.hold(true); buzz(30); setTimeout(() => controls.hold(false), 120); }, HOLD); });
for (const n of ['pointerup', 'pointercancel', 'pointerleave']) resetB.addEventListener(n, () => resetEnd(true));

// ---- results and what lies over the rest ----
const results = el('div', 'view results', '', stage), table = el('ol', '', '', results), after = el('div', 'after', '', results), mine = el('p', 'mine', '', after);
btn('big go', T('مرة ثانية'), after, () => { big(); up({ k: 'again' }); }); btn('big', T('غيروا السيارات'), after, () => up({ k: 'lobby' }));
const sheet = (cls, title_, text) => { const o = el('div', 'over ' + cls, '', stage), c = el('div', 'card', '', o); o.t = el('b', 'h', title_, c); o.p = el('p', '', text, c); o.c = c; return o; };
const paused = sheet('paused', T('وقفة'), T('السباق واكف عند الكل'));
btn('big go', T('كمّل السباق'), paused.c, () => { big(); up({ k: 'resume' }); });
{ const r = el('div', 'two', '', paused.c); btn('big', T('غيروا السيارات'), r, () => up({ k: 'lobby' })); btn('big quiet', T('اطلع'), r, () => leave()); }
const lost = sheet('lost', '', ''); el('div', 'dots', '<i></i><i></i><i></i>', lost.c);
{ const r = el('div', 'two', '', lost.c); lost.again = btn('big', T('جرّب مرة ثانية'), r, () => join()); btn('big quiet', T('اطلع'), r, () => leave()); }
const rename = sheet('rename', T('غيّر اسمك'), ''), reIn = el('input', '', '', rename.c); Object.assign(reIn, { maxLength: 14, autocomplete: 'off', enterKeyHint: 'done', dir: 'auto' }); reIn.setAttribute('aria-label', T('اسمك'));
const save = () => { const n = clean(reIn.value); if (!n) return reIn.focus(); store.name = name = n; up({ k: 'name', name: n }); editing = false; reIn.blur(); draw(); };
btn('big go', T('تمام'), rename.c, save); reIn.addEventListener('keydown', e => { if (e.key === 'Enter') save(); });

// ---- drawing ----
const pretty = s => { if (!(s >= 0) || s == null) return T('ما كمّل'); const c = Math.round(s * 100), m = Math.floor(c / 6000); return `${m}:${String(Math.floor(c / 100) % 60).padStart(2, '0')}.${String(c % 100).padStart(2, '0')}`; };
let painted = '';
function draw() {
  const s = state, seated = !err && s, view = err || !link ? 'enter' : !s ? 'none' : s.phase === 'lobby' || s.you.late ? 'lobby' : s.phase === 'results' ? 'results' : 'race';
  for (const [n, e] of Object.entries({ enter, lobby, race, results })) e.hidden = n !== view;
  if (view !== 'lobby') editing = false;
  if (seated) { const c = carOf(s.you.kart); stage.style.setProperty('--k', c.color); stage.style.setProperty('--kt', inkOn(c.color)); }
  if (view === 'lobby') drawLobby(s); if (view === 'results' && painted !== (painted = JSON.stringify([s.results, s.you.seat]))) drawResults(s); if (view === 'race') drawHud();
  const off = link && !err && (!online || gone || !s), wait = !online ? !s ? 'join' : 'off' : gone ? 'gone' : 'join';
  lost.hidden = !off; paused.hidden = !!off || view !== 'race' || s.phase !== 'paused'; rename.hidden = !editing || !!off;
  if (off) {
    const say = { join: [T('ندخل للعبة'), slow ? T('الحاسبة ما ردت. خلي التلفون على نفس الواي فاي مال الحاسبة') : T('لحظة وحدة')], off: [T('انقطع الاتصال'), slow ? T('تأكد التلفون على نفس الواي فاي. مكانك محجوز') : T('نرجع نوصلك هسه')], gone: [T('شاشة الحاسبة راحت'), T('رجّعوا صفحة اللعبة على الحاسبة وتكمل وحدها')] }[wait];
    setText(lost.t, say[0]); setText(lost.p, say[1]); lost.again.hidden = !slow || wait === 'gone';
  }
  if (view !== 'race' || off || s.phase !== 'race') controls.clear();
  fit(); awake(!!seated);
}
function drawLobby(s) {
  const running = s.phase !== 'lobby', ruling = !running && (page ||= s.players.filter(p => p.on).length > 1 ? 'car' : 'rules') === 'rules'; setClass(lobby, 'ruling', ruling); rules.hidden = !ruling; grid.hidden = side.hidden = ruling; setText(outB, running || ruling ? T('اطلع') : T('القواعد'));
  const P = choiceOf('race', s.track), [bi, bs] = brief.children, src = placePic('race', P.id); if (bi.getAttribute('src') !== src) bi.src = src; setText(bs.firstChild, P.name); setText(bs.lastChild, LAPT(s.laps)); for (const b of trackB) b.setAttribute('aria-pressed', b.id_ === P.id);
  setText(title, ruling ? T('1 من 2: القواعد') : running ? T('اختار سيارتك') : (n => (RTL && n < 3 ? ['', 'لاعب واحد', 'لاعبين اثنين'][n] : T`${n} لاعبين`))(s.players.filter(p => p.on).length));
  late.hidden = !running; setText(late, T('السباق ماشي هسه، تدخل بالسباق الجاي. اختار سيارتك بين ما يخلص'));
  for (const b of tiles) {
    const me = s.you.kart === b.car.id, o = s.players.find(p => p.kart === b.car.id && p.seat !== s.you.seat && p.on);
    b.disabled = !!o; b.setAttribute('aria-pressed', me); setText(b.who, me ? T('إلك') : o ? o.name : '');
  }
  people.replaceChildren(...s.players.map(p => { const c = carOf(p.kart), li = el('li', (p.on ? '' : 'off ') + (p.seat === s.you.seat ? 'mine' : '')); li.style.setProperty('--p', c.color); el('i', '', '', li); const n = el('span', '', '', li); n.dir = 'auto'; n.textContent = p.name; if (!p.on) el('small', '', T('انقطع'), li); return li; }));
  brief.hidden = startB.hidden = running; for (const b of lapB) b.setAttribute('aria-pressed', b.n === s.laps); cpuB.setAttribute('aria-checked', !!s.cpu);
}
function drawResults(s) {
  const list = (s.results || []).map((r, i) => ({ ...r, place: r.place ?? i + 1 })), me = list.find(r => r.seat === s.you.seat);
  table.replaceChildren(...list.map(r => { const c = carOf(r.kart), li = el('li', r === me ? 'mine' : ''); el('b', '', String(r.place), li); li.append(pic(c)); const n = el('span', '', '', li); n.dir = 'auto'; n.textContent = r.name || c.name; const t = el('small', '', '', li); t.textContent = pretty(r.time); if (r.time != null) t.dir = 'ltr'; return li; }));
  setText(mine, me ? me.place === 1 ? T('الأول! كفو') : T`المركز ${me.place}` : T('خلص السباق'));
}
function drawHud() {
  if (!state) return; const h = hud, c = carOf(state.you.kart);
  setText(placeE.firstChild, h.place ?? '-'); setText(placeE.lastChild, h.of ? `/${h.of}` : ''); setText(lapE.lastChild, h.laps ? `${Math.max(1, Math.min(h.lap || 1, h.laps))}/${h.laps}` : '-'); setText(meE, c.name);
  controls.item(h.item, h.roll); setClass(race, 'done', h.done); setClass(resetB, 'call', h.wrong && !h.done);
  const n = h.count; setText(count, n == null ? '' : n > 0 ? String(n) : T('يلا!')); setClass(count, 'on', n != null);
  if (h.done) { setText(note, T`خلّصت! المركز ${h.place ?? ''}. ننتظر الباقين`); setClass(note, 'on', true); } else if (h.wrong) { setText(note, T('ماشي بالعكس! لفّ وارجع')); setClass(note, 'on', true); } else if (!note._c?.on || note._t !== T('دوس مطوّل حتى ترجع للشارع')) setClass(note, 'on', false);
}

// ---- the line to the computer ----
let slowT = 0, quietT = 0;
function join() {
  link?.close(); err = null; state = null; hud = {}; online = gone = drove = slow = false; page = null; painted = '';
  try { const u = new URL(location); u.searchParams.set('k', key); history.replaceState(history.state, '', u); if (held) { u.searchParams.delete('side'); parent.history.replaceState(null, '', u); } } catch { /* odd address */ }
  const l = link = createPadLink({ url, key, name }), on = (k, f) => l.on(k, v => { if (l === link) f(v); });
  waiting();
  on('seat', () => { up_(true); draw(); });
  on('status', v => { if (v === 'elsewhere') fail('moved'); else up_(v === 'on'); });
  on('screen', v => { gone = !v; draw(); });
  on('err', fail);
  on('down', m => {
    if (!m) return;
    if (m.k === 'state' && m.you) { const was = state?.phase; state = m; gone = false; if (m.phase === 'race' && !m.you.late) drove = true; else if (m.phase === 'lobby' || m.you.late) drove = false; if (m.phase === 'race' && was !== 'paused' && was !== 'race') { hud = {}; guard(); } up_(true); draw(); }
    else if (m.k === 'hud') { const { k, ...h } = m; Object.assign(hud, h); if (!race.hidden) drawHud(); }
    else if (m.k === 'buzz' && Array.isArray(m.ms)) { const ms = m.ms.slice(0, 9).map(n => Math.max(0, Math.min(400, +n || 0))); buzzing = performance.now() + ms.reduce((a, b) => a + b, 0); buzz(ms); }
  });
  draw();
}
function fail(e) { const l = link; controls.clear(); err = e || 'bad'; link = state = null; l.close(); clearTimeout(slowT); clearTimeout(quietT); if (err === 'nokey' || err === 'over') key = ''; first(err); draw(); }
const waiting = () => { clearTimeout(slowT); slowT = setTimeout(() => { slow = true; draw(); }, 6000); };
// A hiccup of a few tenths is not worth covering the controls for.
function up_(on) { clearTimeout(quietT); if (on) { clearTimeout(slowT); slow = false; if (!online) { online = true; draw(); } } else if (online) quietT = setTimeout(() => { online = false; waiting(); draw(); }, 500); }
function leave() { controls.clear(); link?.leave(); link = null; state = null; awake(false); setTimeout(() => (held ? parent : window).location.replace('index.html'), 90); }

// ---- the phone itself ----
let lit = null, lock = null;
function awake(on) { if (on === lit) return; lit = on; try { if (on) app?.play?.(true); } catch { /* old app */ } /* only awake: the app is always sideways */ if (on) wake(); else lock?.release?.().catch(() => {}), lock = null; }
const wake = () => navigator.wakeLock?.request('screen').then(l => { lock = l; }, () => {}); // only where the page is safe (https); harmless elsewhere
document.addEventListener('visibilitychange', () => { if (!document.hidden && lit) wake(); });
// Whole screen and sideways on Android's browser. Needs a tap, so it is tried again on later ones, but never under a driving thumb.
let tries = 0, tried = -1e9;
function big() {
  const d = document.documentElement; if (app || held /* side.js does it */ || document.fullscreenElement || !d.requestFullscreen || tries > 3 || performance.now() - tried < 1500) return; tried = performance.now();
  try { d.requestFullscreen({ navigationUI: 'hide' }).then(() => { tries = 0; return screen.orientation?.lock?.('landscape'); }).catch(() => { tries++; }); } catch { tries++; }
}
addEventListener('click', e => { if (matchMedia('(pointer:coarse)').matches && !e.target.closest('input')) big(); });
window.qaquoBack = () => {
  if (editing) { editing = false; draw(); return true; }
  if (state?.phase === 'lobby' && page === 'car') { turn('rules'); return true; }
  if (state?.phase === 'race' && !state.you.late && online && !gone) { up({ k: 'pause' }); return true; }
  leave(); return true;
};
// The browser's own back gesture during a race pauses it instead of throwing the player out.
let guarded = false; const guard = () => { if (app || guarded) return; guarded = true; history.pushState({ race: 1 }, ''); };
addEventListener('popstate', () => { guarded = false; if (state?.phase === 'race' && !state.you.late) { up({ k: 'pause' }); guard(); } });
addEventListener('pagehide', () => { controls.clear(); awake(false); });
addEventListener('pageshow', () => { if (state) awake(true); });
const stop = e => { if (e.cancelable) e.preventDefault(); };
document.addEventListener('touchmove', e => { if (!e.target.closest?.('.lobby,.enter,.results')) stop(e); }, { passive: false });
for (const n of ['touchstart', 'touchend']) race.addEventListener(n, e => { if (!e.target.closest?.('button')) stop(e); }, { passive: false }); // iOS: no magnifier, no swipe back, no double-tap zoom
for (const n of ['gesturestart', 'dblclick', 'contextmenu']) document.addEventListener(n, stop, { passive: false });
document.addEventListener('selectstart', e => { if (!e.target.closest?.('input')) stop(e); });
new ResizeObserver(fit).observe(root); addEventListener('resize', () => { scrollTo(0, 0); fit(); });

first(null); if (key && name) join(); else draw();
