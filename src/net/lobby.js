// The front screens over the live world. The start menu stands low on the left: play, the shop, and a row of small tiles (settings, the computer's QR, exit). Play asks alone, with friends or a friend's room, then which mode; the inventory stands there too. After it come the room, or the pages of src/app/solo.js.
import { LANG, RTL, T, onLang, plain, switchLang, words } from '../lang/index.js';
import './lobby.css';
import './home.css';
import { logo } from '../app/logo.js';
import { WAYS, tile } from '../app/modes.js';
import { musicOn, setMusic, setSound, soundOn } from '../app/music.js';
import { hush } from '../app/double.js';
import { QUALITIES, quality, setQuality } from '../app/quality.js';
import { CFG } from '../../shared/config.js';
import { MODE_NAME } from '../../shared/bomb/cast.js';
import { bagIcon } from '../skins/icons.js';
import { createRoom } from './room.js';
const ERR = words(() => ({ noroom: T('ماكو غرفة بهذا الرمز. تأكد من الأرقام وجرّب مرة ثانية.'), full: T`الغرفة ممتلئة، بيها ${CFG.maxPlayers} لاعبين.`, name: T('اكتب اسمك أول.'), slow: T('جربت رموز هواية. انتظر دقيقة وجرّب مرة ثانية.'), busy: T('كل الغرف مشغولة هسه. جرّب بعد شوية.'), offline: T('ما كدرنا نتصل. تأكد من الانترنت وجرّب مرة ثانية.'), elsewhere: T('اللعبة انفتحت بصفحة ثانية.'), closed: T('صاحب الغرفة سدها.'), newer: T('الغرفة على نسخة قديمة من قاقو. لازم تتحدّث أول.'), bad: T('صار خطأ. حدّث الصفحة وجرّب مرة ثانية.') }));
// After a change of quality the page opens on the settings again
const reopened = () => { try { const s = sessionStorage.getItem('qaquo-open'); sessionStorage.removeItem('qaquo-open'); return s; } catch { return null; } };
const latin = s => s.replace(/[٠-٩]/g, d => d.charCodeAt(0) - 0x660).replace(/[۰-۹]/g, d => d.charCodeAt(0) - 0x6f0);
const el = (tag, o = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(o)) k === 'on' ? Object.entries(v).forEach(([a, f]) => e.addEventListener(a, f)) : k in e && k !== 'style' ? (e[k] = v) : e.setAttribute(k, v); e.append(...kids.filter(Boolean)); return e; };

const saved = (k, v) => { try { return v === undefined ? localStorage.getItem(k) : localStorage.setItem(k, v); } catch { return null; } }; // null in private mode
const within = (p, ms, none) => Promise.race([Promise.resolve(p).catch(() => none), new Promise(r => setTimeout(r, ms, none))]);
const toWs = u => u.replace(/^http/, 'ws') + '/ws', toHttp = u => u.replace(/^ws/, 'http').replace(/\/ws$/, '');

// onSolo(name, mode): called when the player wants to play a mode alone, against the computer. onNames: the window with the names of the musicians. phone: src/app/phone.js inside the Android app, null on the website
export function createLobby(net, { onSolo = null, onNames = null, phone = null, parent = document.body } = {}) {
  const old = () => { ERR.old = phone ? T('نسختك من قاقو قديمة. نزّل النسخة الجديدة وجرّب مرة ثانية.') : T('نسختك من قاقو قديمة. حدّث الصفحة وجرّب مرة ثانية.'); }; old(); onLang(old);
  let name = ''; try { name = localStorage.getItem('qaquo-name') || ''; } catch { /* private mode */ }
  const invited = (latin(new URLSearchParams(location.search).get('r') || '').match(/^\d{4}$/) || [''])[0];
  const err = el('p', { className: 'err', role: 'alert', hidden: true, on: { click: () => { err.hidden = true; } } }), note = el('div', { className: 'qq-net', role: 'status', hidden: true });
  const nameIn = el('input', { value: name, maxLength: 14, autocomplete: 'nickname', enterKeyHint: 'done', placeholder: T('شنو اسمك؟'), 'aria-label': T('اسمك باللعبة'), on: { keydown: e => { if (e.key === 'Enter' && !e.isComposing) { const go = after; after = null; e.preventDefault(); if (go) go(); else if (step === 'join' && code().length === 4) join(); else nameIn.blur(); } } } });
  const boxes = Array.from({ length: 4 }, (_, i) => el('input', { inputMode: 'numeric', autocomplete: 'off', maxLength: 4, value: invited[i] || '', 'aria-label': T`الرقم ${i + 1} من 4`, on: {
    input: e => { const d = latin(e.target.value).replace(/\D/g, ''); e.target.value = ''; for (let k = 0; k < d.length && i + k < 4; k++) boxes[i + k].value = d[k]; if (d) boxes[Math.min(3, i + d.length)].focus(); if (code().length === 4 && d) join(); },
    keydown: e => { if (e.key === 'Backspace' && !boxes[i].value && i) { boxes[i - 1].value = ''; boxes[i - 1].focus(); } if (e.key === 'ArrowLeft' && i) boxes[i - 1].focus(); if (e.key === 'ArrowRight' && i < 3) boxes[i + 1].focus(); if (e.key === 'Enter') join(); }, focus: e => e.target.select() } }));
  const code = () => boxes.map(b => b.value).join('');
  let after = null; // what to go on with once the name is there
  const ok = go => { name = nameIn.value.trim(); if (!name) { after = go; show(ERR.name); nameIn.focus(); return false; } after = null; try { localStorage.setItem('qaquo-name', name); } catch { /* private mode */ } err.hidden = true; return true; };
  const join = () => { if (net.status === 'connecting') return; if (code().length < 4) { show(T('اكتب الأرقام الأربعة مال الغرفة.')); boxes.find(b => !b.value).focus(); return; } if (ok(join)) phone ? seek(joinRoom) : net.join(code(), name); };
  const show = t => { err.textContent = t; err.hidden = false; };
  const joinB = el('button', { className: 'big go', textContent: T('ادخل'), on: { click: join } });
  const create = () => { if (!ok(create)) return; if (phone) return seek(makeRoom); making = mode; net.create(name); };
  // The new room plays the mode that was picked before it
  let making = null; net.on('joined', () => { const k = making; making = null; if (k && net.isHost && net.room.state === 'lobby' && net.room.kind !== k) net.config({ kind: k }); }); net.on('error', () => { making = null; });
  const digits = el('div', { className: 'digits', role: 'group', 'aria-label': T('رمز الغرفة') }, ...boxes);
  // The steps: menu -> play -> modes (alone, or a new room) | join (a friend's room), and menu -> settings.
  const PARENT = { play: 'menu', settings: 'menu', modes: 'play', join: 'play' };
  let mode = 'race', how = 'solo', step = invited ? 'join' : reopened() || 'menu';
  const alone = () => { if (!ok(alone)) return; if (phone?.hosting) phone.stopHub(); onSolo(name, mode); };
  const pic = d => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">${d}</svg>`, item = (cls, d, text, click, small = '') => { const b = el('button', { type: 'button', className: 'it ' + cls, on: { click } }, el('span', {}, text, small && el('small', { textContent: small }))); b.insertAdjacentHTML('afterbegin', pic(d)); return b; };
  const pickMode = id => { if (seeking || net.status === 'connecting') return; mode = id; how === 'solo' ? alone() : create(); }, play = h => { const go = () => play(h); if (!ok(go)) return; how = h; goStep('modes', true); }, code4 = () => { if (ok(code4)) goStep('join', true); };
  const playB = item('play', '<path d="M6 3.600v16.800c0 1.100 1.200 1.800 2.200 1.200l13.200-8.400c.9-.6.9-1.800 0-2.400L8.200 2.400C7.200 1.800 6 2.500 6 3.600z"/>', T('اللعب'), () => goStep('play', true));
  const qrB = item('pc', '<path d="M3 3h8v8H3zm2.500 2.500v3h3v-3zM13 3h8v8h-8zm2.500 2.500v3h3v-3zM3 13h8v8H3zm2.500 2.500v3h3v-3zM13 13h3.500v3.500H13zm4.500 0H21V17h-3.500zM13 17.500h3.500V21H13zm5 .500h3v3h-3z" fill-rule="evenodd"/>', T('ربط الحاسبة'), () => { const n = nameIn.value.trim(); if (n) saved('qaquo-name', n); onQr?.(); }); qrB.hidden = true; qrB.title = T('ربط الحاسبة بالـ QR: التلفون يصير جوستك'); qrB.setAttribute('aria-label', qrB.title); let onQr = null;
  const setB = item('set', '<path d="M10.300 1.500h3.400l.6 2.900 1.900.8 2.500-1.600 2.400 2.400-1.600 2.500.8 1.900 2.900.6v3.400l-2.900.6-.8 1.900 1.600 2.500-2.400 2.400-2.500-1.600-1.900.8-.6 2.900h-3.400l-.6-2.900-1.900-.8-2.500 1.600-2.400-2.400 1.600-2.500-.8-1.900-2.900-.6v-3.400l2.900-.6.8-1.900-1.600-2.500 2.400-2.400 2.500 1.600 1.900-.8zM12 8.200a3.800 3.800 0 1 0 0 7.600 3.800 3.800 0 0 0 0-7.600z" transform="translate(.4 .4) scale(.967)" fill-rule="evenodd"/>', T('الإعدادات'), () => goStep('settings', true));
  // the skins; its badge counts the chests to open and what is new
  const shopB = item('shop', '<path fill-rule="evenodd" d="M3 10C3 5.500 5.500 3 9 3h6c3.500 0 6 2.500 6 7v1h-6.500V9.500h-5V11H3zM3 13h6.500v2.500h5V13H21v6.500a1.500 1.500 0 0 1-1.500 1.500h-15A1.500 1.500 0 0 1 3 19.500z"/>', T('المتجر'), () => { const n = nameIn.value.trim(); if (n) saved('qaquo-name', n); onShop?.(); }, T('سكنات وصناديق')), badge = el('em', { className: 'n', hidden: true }); shopB.hidden = true; shopB.append(badge); let onShop = null;
  // the player's own skins; its badge counts the ones never looked at
  const bagB = item('bag', '', T('المخزون'), () => { const n = nameIn.value.trim(); if (n) saved('qaquo-name', n); onBag?.(null); }, T('سكناتك: شخصيات، أسلحة، سيارات')), fresh = el('em', { className: 'n', hidden: true }); bagB.firstChild.outerHTML = bagIcon(); bagB.hidden = true; bagB.append(fresh); let onBag = null;
  const outB = phone?.exit && item('exit', '<path d="M4 2.500h9a1.500 1.500 0 0 1 1.500 1.500v4h-3V5.500h-6v13h6V16h3v4a1.500 1.500 0 0 1-1.500 1.500H4A1.500 1.500 0 0 1 2.500 20V4A1.500 1.500 0 0 1 4 2.500zM16.500 6.500 22.300 12l-5.800 5.500v-4H8.500v-3h8z"/>', T('الخروج'), () => phone.exit());
  const backTo = cls => el('button', { type: 'button', className: cls, textContent: T('رجوع'), on: { click: () => goStep(PARENT[step], true) } });
  const soloB = item('solo', '<circle cx="12" cy="7.500" r="4.500"/><path d="M3.500 21c0-5 3.700-7.500 8.500-7.500s8.500 2.500 8.500 7.500z"/>', T('العب وحدك'), () => play('solo')), friendsB = item('friends', '<circle cx="8" cy="8" r="4"/><circle cx="16.800" cy="8.800" r="3.200"/><path d="M.8 20.500c0-4.600 3-7 7.200-7s7.200 2.400 7.200 7zM16.900 20.500h6.300c0-4.200-2.300-6.500-6-6.500-.9 0-1.700.1-2.400.4 1.400 1.400 2.100 3.500 2.100 6.100z"/>', T('ويه أصدقائك'), () => play('friends'));
  const joinIt = item('join', '<path d="M8.600 2.500h3l-.8 5h4.100l.8-5h3l-.8 5H21v3h-3.600l-.5 3H20v3h-3.600l-.8 5h-3l.8-5H9.300l-.8 5h-3l.8-5H3v-3h3.800l.5-3H4v-3h3.800zm1.700 8-.5 3h4.100l.5-3z" fill-rule="evenodd"/>', T('دخول غرفة'), code4);
  const list = (label, ...kids) => el('nav', { className: 'list', 'aria-label': label }, ...kids), side = (cls, ...kids) => el('div', { className: 'side ' + cls }, ...kids);
  const menuP = list(T('القائمة'), playB, shopB, side('tiles', setB, qrB, outB)), playP = list(T('شلون تريد تلعب؟'), onSolo && soloB, side('two', friendsB, joinIt), bagB, backTo('it back'));
  const tiles = WAYS.map(m => tile(m, () => pickMode(m.id)));
  const goStep = (to, focus) => { hush(); if (!net.room && (seeking || net.status === 'connecting')) { hunt++; seeking = false; making = null; net.status === 'connecting' ? leaveNow() : busy(); } step = home.dataset.step = to; err.hidden = true; after = null; root.scrollTop = 0; for (const [k, p] of Object.entries(panels)) p.hidden = k !== to; doing(''); addr.hidden = true; if (phone && (to === 'modes' || to === 'join')) (to === 'modes' ? foot : joinWay).before(tell, addr); to === 'modes' ? foot.before(err) : to === 'join' ? joinWay.before(err) : home.append(err); if (place) place.hidden = how === 'solo';
    if (focus && matchMedia('(pointer:fine)').matches) (to === 'join' ? boxes[0] : [...panels[to].querySelectorAll('button')].find(b => !b.hidden))?.focus({ preventScroll: true }); else if (focus) home.focus({ preventScroll: true }); };
  const wash = () => { const m = net.room && (net.room.cup ? 'cup' : net.room.kind || 'race'); if (m) root.dataset.wash = m; else delete root.dataset.wash; }; // the colour behind the room
  // Only in the app: the room is on this phone or on the PC, and a friend's room is looked for on the wifi.
  let seeking = false, last = null, onPc = saved('qaquo-place') === 'pc';
  const tell = el('p', { className: 'tell', role: 'status', hidden: true }), addrIn = el('input', { dir: 'ltr', inputMode: 'url', autocomplete: 'off', autocapitalize: 'off', spellcheck: false, enterKeyHint: 'go', placeholder: '192.168.1.7', on: { keydown: e => { if (e.key === 'Enter') tryAddr(); } } });
  const addrB = el('button', { className: 'small', textContent: T('جرّب'), on: { click: () => tryAddr() } }), addr = el('div', { className: 'addr', hidden: true }, el('label', {}, T('عنوان الحاسبة'), addrIn), addrB);
  const placeB = !phone ? [] : [[T('هذا التلفون'), false], [T('الحاسبة'), true]].map(([t, pc]) => el('button', { textContent: t, on: { click: () => { onPc = pc; saved('qaquo-place', pc ? 'pc' : 'phone'); err.hidden = addr.hidden = true; drawPlace(); } } })), place = phone && el('div', { className: 'where' }, el('span', { textContent: T('الغرفة تصير على') }), el('div', { className: 'pick seg place', role: 'group', 'aria-label': T('وين تصير الغرفة') }, ...placeB));
  const drawPlace = () => placeB.forEach((b, i) => b.setAttribute('aria-pressed', String(!!i === onPc))); drawPlace();
  const doing = t => { tell.textContent = t; tell.hidden = !t; }, askAddr = () => { addr.hidden = false; addrIn.value ||= (saved('qaquo-pc') || '').replace(/^http:\/\//, ''); };
  const tryAddr = () => { const t = latin(addrIn.value).replace(/[٫,،]/g, '.').replace(/\s/g, ''); if (!t) return addrIn.focus(); if (last === joinRoom && code().length < 4) return join(); if (ok()) seek(last, t); };
  // One thing at a time; job gives back the text of what went wrong
  let hunt = 0; const STOP = {}; // a step back ends the search: live() throws from then on
  async function seek(job, typed = '') { if (seeking) return; const mine = ++hunt, live = () => { if (mine !== hunt) throw STOP; }; seeking = true; last = job; err.hidden = addr.hidden = true; busy(); let bad; try { bad = await job(typed, live); live(); } catch (e) { if (e === STOP) { if (!seeking && !net.room && phone.hosting) phone.stopHub(); return; } bad = ERR.bad; } seeking = false; doing(''); busy(); if (bad && !net.room) { if (!addr.hidden) askAddr(); show(bad); } }
  const attempt = (url, go) => new Promise(done => { const offs = ['joined', 'error'].map(k => net.on(k, v => { offs.forEach(f => f()); done(k === 'error' ? v : ''); })); net.use(url); go(); offs.push(net.on('left', () => { offs.forEach(f => f()); done('offline'); })); }); // '' or the error's name
  const check = u => within(phone.check(u), 20000, null), noGame = () => T('ماكو لعبة بهذا العنوان. تأكد منه وجرّب مرة ثانية.');
  async function makeRoom(typed, live) {
    making = mode;
    if (!onPc) { doing(T('نفتح الغرفة...')); await within(phone.startHub(), 12000, false); live(); const e = await attempt(phone.local, () => net.create(name)); return e === 'offline' ? T('ما كدرنا نفتح الغرفة على هذا التلفون. سد اللعبة وافتحها وجرّب مرة ثانية.') : e && (ERR[e] || ERR.bad); }
    doing(T('ندور على الحاسبة...')); const old = saved('qaquo-pc'), pc = typed ? await check(typed) : (old && await check(old)) || (await within(phone.find(true), 20000, []))[0];
    live(); if (pc) { const e = await attempt(toWs(pc), () => net.create(name)); if (!e) { saved('qaquo-pc', pc); saved('qaquo-at', pc); return ''; } if (e !== 'offline') return ERR[e] || ERR.bad; }
    live(); addr.hidden = false; return typed ? noGame() : T('ما لكينا الحاسبة. شغّل اللعبة عليها، وخلي التلفون والحاسبة على نفس الواي فاي.');
  }
  async function joinRoom(typed, live) {
    making = null;
    doing(T('ندور على الغرفة...')); if (phone.hosting) await phone.stopHub(); const c = code(), tried = new Set();
    const at = async u => { live(); if (!u || tried.has(u)) return 'noroom'; tried.add(u); const e = await attempt(toWs(u), () => net.join(c, name)); if (!e) saved('qaquo-at', u); return e; }, next = e => e === 'noroom' || e === 'offline';
    let e = 'noroom';
    if (typed) { const u = await check(typed); if (!u) { live(); addr.hidden = false; return noGame(); } e = await at(u); }
    else { const old = saved('qaquo-at'); if (old) e = await at(await check(old)); if (next(e)) for (const u of await within(phone.find(), 20000, [])) { e = await at(u); if (!next(e)) break; } }
    if (!next(e)) return e && (ERR[e] || ERR.bad); live(); addr.hidden = false; return T('ما لكينا الغرفة. تأكد من الرمز، ولازم تكونون على نفس الواي فاي أو على نقطة اتصال واحد منكم.');
  }
  const foot = el('div', { className: 'foot' }, backTo('small'), place), modesP = el('section', { className: 'pickmode', 'aria-label': T('شتريد تلعب؟') }, el('h2', { textContent: T('شتريد تلعب؟') }), el('div', { className: 'modes' }, ...tiles), foot);
  const head = t => el('header', {}, el('h2', { textContent: t }), backTo('small')), joinWay = el('div', { className: 'way' }, digits, joinB), joinP = el('div', { className: 'card join' }, head(T('رمز الغرفة')), joinWay);
  // settings: the quality changes the whole page, so it is saved and the page loads again, back on this step. The language changes on the spot
  const reload = () => { try { sessionStorage.setItem('qaquo-open', 'settings'); } catch { /* private mode */ } const u = new URL(location.href); u.searchParams.delete('q'); u.searchParams.delete('l'); u.searchParams.delete('r'); history.replaceState(null, '', u); window.qaquo?.show(); window.qaquo?.step(0.1, T('نطبّق التغيير...'), 0); setTimeout(() => location.reload(), 60); };
  const seg = (label, items, now, set) => { const all = items.map(([v, t, lang]) => el('button', { type: 'button', textContent: t, ...(lang && { lang }), on: { click: () => { if (v !== now()) { set(v); draw(); } } } })), draw = () => all.forEach((b, i) => b.setAttribute('aria-pressed', String(items[i][0] === now()))); draw(); return Object.assign(el('div', { className: 'opt' }, el('span', { textContent: label }), el('div', { className: 'pick seg', role: 'group', 'aria-label': label, style: `grid-template-columns:repeat(${items.length},1fr)` }, ...all)), { draw }); };
  const ON = [[true, T('شغّال')], [false, T('طافي')]], musicO = seg(T('الموسيقى'), ON, musicOn, v => { setMusic(v); soundO.draw(); }), soundO = seg(T('أصوات اللعبة'), ON, soundOn, v => { setSound(v); musicO.draw(); });
  const settingsP = el('div', { className: 'card settings' }, head(T('الإعدادات')),
    seg(T('الدقة'), QUALITIES, () => quality, v => { setQuality(v); reload(); }), seg(T('اللغة'), [['ar', 'عربي', 'ar'], ['en', 'English', 'en']], () => LANG, switchLang), musicO, soundO,
    onNames && el('button', { type: 'button', className: 'names', textContent: T('أصحاب الموسيقى والأصوات'), on: { click: onNames } }));
  const panels = { menu: menuP, play: playP, modes: modesP, join: joinP, settings: settingsP };
  const title = el('h1', { className: 'logo', 'aria-label': T('قاقو') }), draw1 = () => { title.innerHTML = logo() + (RTL ? '' : '<b>Qaquo</b>'); }; draw1(); onLang(draw1);
  const home = el('div', { className: 'home in', tabIndex: -1 }, el('label', { className: 'me' }, nameIn), title, ...Object.values(panels), err);
  // the arrow keys walk through what is on the page: up and down from row to row, left and right inside a row (a row of one: to the next one)
  const step2 = (all, at, key) => {
    const box = new Map(all.map(b => [b, b.getBoundingClientRect()])), mid = b => box.get(b).top + box.get(b).height / 2, edge = b => (RTL ? -box.get(b).right : box.get(b).left), rows = [];
    for (const b of [...all].sort((a, b) => mid(a) - mid(b))) { const r = rows.at(-1); r && mid(b) - mid(r[0]) < box.get(r[0]).height / 2 ? r.push(b) : rows.push([b]); } rows.forEach(r => r.sort((a, b) => edge(a) - edge(b)));
    const y = rows.findIndex(r => r.includes(at)), up = key === 'ArrowUp' ? -1 : key === 'ArrowDown' ? 1 : 0, on = (key === 'ArrowLeft') === RTL ? 1 : -1, turn = (l, i) => l[(i + l.length) % l.length]; if (y < 0) return up < 0 ? rows.at(-1)[0] : rows[0][0];
    if (up) return turn(rows, y + up).reduce((a, b) => (Math.abs(edge(b) - edge(at)) < Math.abs(edge(a) - edge(at)) ? b : a)); return rows[y].length > 1 ? turn(rows[y], rows[y].indexOf(at) + on) : turn(rows, y + on)[0];
  };
  addEventListener('keydown', e => { if (e.defaultPrevented || root.hidden || home.hidden || !/^Arrow(Up|Down|Left|Right)$/.test(e.key) || document.querySelector('.qq.ask:not([hidden]),.qq.scan:not([hidden])') || step === 'join' || e.target === nameIn) return; const all = [...panels[step].querySelectorAll('button')].filter(b => b.offsetParent && !b.disabled); if (!all.length) return; e.preventDefault(); step2(all, document.activeElement, e.key).focus(); });
  setTimeout(() => home.classList.remove('in'), 6000); addEventListener('keydown', e => { if (e.key !== 'Escape' || e.repeat || e.defaultPrevented || root.hidden || document.querySelector('.qq.ask:not([hidden]),.qq.scan:not([hidden])')) return; if (net.room) return void (roomUi.back() && e.preventDefault()); if (PARENT[step]) goStep(PARENT[step], true); });
  // room
  const invite = () => (net.room.cup ? T('نلعب كأس') : { war: T('نلعب حرب'), paint: T('نلعب صبغ'), bomb: T`نلعب ${MODE_NAME.name}` }[net.room.kind] || T('نتسابق'));
  const share = el('button', { className: 'small', textContent: T('دز الرابط'), 'aria-live': 'polite', on: { click: async () => { if (phone) return shareRoom(); const link = linkOf(), text = plain(T`تعال ${invite()} بقاقو! رمز الغرفة ${net.room.code}`); try { if (navigator.share && matchMedia('(pointer:coarse)').matches) await navigator.share({ title: plain(T('قاقو')), text, url: link }); else { await navigator.clipboard.writeText(`${text}\n${link}`); linkP.hidden = true; share.textContent = T('تم النسخ'); setTimeout(() => { share.textContent = T('دز الرابط'); }, 2000); } } catch (e) { if (e.name !== 'AbortError') show2(link); } } } });
  // Opened on localhost? The friends need this computer's wifi address, which the server tells in /lan.json. A real site keeps its own address.
  const L = () => (RTL ? '' : '&l=en'); let lan = null; const askLan = () => { if (!phone && /^(localhost|127\.|\[::1\])/.test(location.hostname)) fetch('/lan.json').then(r => r.json()).then(j => { lan = /^http:\/\/[\d.]+:\d+$/.test(j.url) ? j.url : null; if (lan && net.room) show2(linkOf()); }).catch(() => {}); };
  const linkOf = () => `${lan || location.origin}${location.pathname}?r=${net.room.code}${L()}`; askLan();
  // In the app the page is always on 127.0.0.1: friends need this phone's wifi address, or that of the server we are on.
  const mine = () => !!phone && !!net.room && net.url === phone.local, appLink = () => { const u = mine() ? phone.lanUrl() : toHttp(net.url); return u && `${u}/?r=${net.room.code}${L()}`; };
  const shareRoom = () => { const u = appLink(); phone.share(plain(T`تعال ${invite()} بقاقو! رمز الغرفة ${net.room.code}\nبالتطبيق: اكتب الرمز.${u ? T`\nبدون تطبيق: افتح الرابط بالمتصفح وإنت على نفس الواي فاي.\n${u}` : ''}`)); };
  const drawLink = () => { if (!phone || !net.room) return; const u = mine() || net.isHost ? appLink() : null; linkP.hidden = !u; if (u) linkP.textContent = u; noWifi.hidden = !mine() || !!u; }; if (phone) setInterval(drawLink, 3000); // the wifi may come, go or change
  const noWifi = el('p', { className: 'tell', role: 'status', hidden: true, textContent: T('أصدقاءك لازم على نفس الواي فاي، أو على نقطة اتصال تلفونك.') });
  const linkP = el('p', { className: 'url', dir: 'ltr', hidden: true }), show2 = link => { linkP.textContent = link; linkP.hidden = false; }; // no share or copy here: show the link to copy by hand
  const roomUi = createRoom({ net, share, linkP, noWifi: phone && noWifi, onLeave: () => net.leave(), onBag: kind => onBag?.(kind) }), room = roomUi.root; room.hidden = true;
  const root = el('div', { className: 'qq front' }, home, room); parent.append(root, note); goStep(step);
  // Phones draw the keyboard over the page: keep the screens in the part that stays visible
  const vv = window.visualViewport, fit = () => { const kb = vv.scale < 1.01 && innerHeight - vv.height > 80; root.style.inset = kb ? `${vv.offsetTop}px 0 auto` : ''; root.style.height = kb ? `${vv.height}px` : ''; };
  const reveal = () => { const a = document.activeElement; if (a?.tagName === 'INPUT' && root.contains(a)) a.scrollIntoView({ block: 'center' }); }; vv?.addEventListener('resize', () => { fit(); reveal(); }); vv?.addEventListener('scroll', fit);
  // The app's own question before leaving. A room on this phone ends for everybody when its player leaves, from whatever screen that is.
  const askT = el('p'), stayB = el('button', { className: 'big', textContent: T('ابقى'), on: { click: () => stay() } }), ask = el('div', { className: 'qq ask', hidden: true, role: 'alertdialog', 'aria-label': T('تطلع من الغرفة؟') }, el('div', { className: 'card' }, askT, el('div', { className: 'two' }, el('button', { className: 'big go', textContent: T('اطلع'), on: { click: () => { stay(); leaveNow(); } } }), stayB))); if (phone) parent.append(ask);
  const stay = () => { ask.hidden = true; }, leaveNow = net.leave;
  const askLeave = () => { askT.textContent = mine() ? T('الغرفة على تلفونك، إذا طلعت تنسد على الكل.') : T('تطلع من الغرفة؟'); ask.hidden = false; stayB.focus({ preventScroll: true }); };
  if (phone) { net.leave = () => (mine() && net.room.players.some(p => p.on && p.id !== net.me) ? askLeave() : leaveNow()); const end = () => { if (!net.room) { stay(); if (phone.hosting) phone.stopHub(); } }; net.on('left', end); net.on('error', end); }
  const ui = { root, visible: v => { root.hidden = !v; }, error: show, back: () => { if (net.room) return roomUi.back(); if (!PARENT[step]) return false; goStep(PARENT[step]); return true; }, // back: true when it went one step back
    qr(go) { onQr = go; qrB.hidden = !go; }, // what the computer's QR button does; without it there is no button
    shop(go) { onShop = go; shopB.hidden = !go; }, bag(go) { onBag = go; bagB.hidden = !go; }, // go(mode): the inventory, with this mode's things first; null from the play page
    news(n, skins = 0) { for (const [b, k] of [[badge, n], [fresh, skins]]) { b.hidden = !k; b.textContent = k > 99 ? '99+' : k; b.setAttribute('aria-label', T`${k} جديد`); } }, // the shop's badge, and the inventory's: skins never looked at
    askLeave, stay, get asking() { return !ask.hidden; } };
  function draw() {
    const r = net.room, swap = home.hidden === !r; home.hidden = !!r; room.hidden = !r;
    if (swap) { linkP.hidden = true; root.scrollTop = 0; if (r) { askLan(); roomUi.enter(); } else { home.focus({ preventScroll: true }); goStep('menu'); } } wash(); if (r) { drawLink(); roomUi.draw(); }
  }
  const busy = (s = net.status) => { for (const b of [...tiles, joinB]) b.disabled = seeking || s === 'connecting' || (s === 'reconnecting' && !net.room); for (const b of [addrB, ...placeB]) b.disabled = seeking; note.hidden = seeking || s !== 'reconnecting'; note.textContent = T('انقطع الاتصال، دا نرجعك...'); };
  net.on('room', draw); net.on('left', draw); net.on('status', s => { busy(s); if (s === 'off') draw(); }); net.on('error', e => { draw(); if (seeking) return; show(ERR[e] || ERR.bad); if (e === 'noroom' && step === 'join') { boxes.forEach(b => { b.value = ''; }); boxes[0].focus(); } });
  let oldT = 0; net.on('outdated', n => { clearTimeout(oldT); note.textContent = T`الغرفة ما تنفتح ويه نسخة ${n} القديمة. لازم تتحدّث أول.`; note.hidden = false; oldT = setTimeout(() => busy(), 9000); });
  draw(); return ui;
}
