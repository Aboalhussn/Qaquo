// The Arabic front screens: name, create or join with four digits, room. They sit over the live world.
import './lobby.css';
import { CFG, COLORS } from '../../shared/config.js';
import { RULES, TEAMS, ARENAS, CHARACTERS } from '../../shared/battle/config.js';
import { RULES as PAINT, TEAMS as SIDES, WEAPONS as ARMS, PAINTERS } from '../../shared/paint/config.js';
import { armPic } from '../paint/pics.js';
import { face } from './faces.js';
import { painterFace } from '../paint/people/faces.js';
import { CARS } from './cars.js';
const PICS = import.meta.glob('./cars/*.webp', { eager: true, query: '?inline', import: 'default' }), carPic = i => el('img', { src: PICS[`./cars/${CARS[i]?.id}.webp`] || '', alt: '', draggable: false });
const hex = n => '#' + n.toString(16).padStart(6, '0');
const ERR = { noroom: 'ماكو غرفة بهذا الرمز. تأكد من الأرقام وجرّب مرة ثانية.', full: `الغرفة ممتلئة، بيها ${CFG.maxPlayers} لاعبين.`, name: 'اكتب اسمك أول.', slow: 'جربت رموز هواية. انتظر دقيقة وجرّب مرة ثانية.', busy: 'كل الغرف مشغولة هسه. جرّب بعد شوية.', offline: 'ما كدرنا نتصل. تأكد من الانترنت وجرّب مرة ثانية.', elsewhere: 'اللعبة انفتحت بصفحة ثانية.', closed: 'صاحب الغرفة سدها.', bad: 'صار خطأ. حدّث الصفحة وجرّب مرة ثانية.' };
const latin = s => s.replace(/[٠-٩]/g, d => d.charCodeAt(0) - 0x660).replace(/[۰-۹]/g, d => d.charCodeAt(0) - 0x6f0);
const NAMES = ['أحمر', 'أصفر', 'أزرق', 'أخضر', 'برتقالي', 'بنفسجي'];
const el = (tag, o = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(o)) k === 'on' ? Object.entries(v).forEach(([a, f]) => e.addEventListener(a, f)) : k in e && k !== 'style' ? (e[k] = v) : e.setAttribute(k, v); e.append(...kids.filter(Boolean)); return e; };

const saved = (k, v) => { try { return v === undefined ? localStorage.getItem(k) : localStorage.setItem(k, v); } catch { return null; } }; // null in private mode
const within = (p, ms, none) => Promise.race([Promise.resolve(p).catch(() => none), new Promise(r => setTimeout(r, ms, none))]);
const toWs = u => u.replace(/^http/, 'ws') + '/ws', toHttp = u => u.replace(/^ws/, 'http').replace(/\/ws$/, '');

// onSolo: called when the player wants to race the computer alone. onPad: this phone as a joystick for the computer, only in the app. phone: src/app/phone.js inside the Android app, null on the website
export function createLobby(net, { onSolo = null, onPad = null, phone = null, parent = document.body } = {}) {
  let name = ''; try { name = localStorage.getItem('qaquo-name') || ''; } catch { /* private mode */ }
  const invited = (latin(new URLSearchParams(location.search).get('r') || '').match(/^\d{4}$/) || [''])[0];
  const err = el('p', { className: 'err', role: 'alert', hidden: true }), note = el('div', { className: 'qq-net', role: 'status', hidden: true });
  const nameIn = el('input', { value: name, maxLength: 14, autocomplete: 'nickname', enterKeyHint: 'done', placeholder: 'اسمك باللعبة', on: { keydown: e => { if (e.key === 'Enter' && !e.isComposing) { if (code().length === 4) join(); else nameIn.blur(); } } } });
  const boxes = Array.from({ length: 4 }, (_, i) => el('input', { inputMode: 'numeric', autocomplete: 'off', maxLength: 4, value: invited[i] || '', 'aria-label': `الرقم ${i + 1} من 4`, on: {
    input: e => { const d = latin(e.target.value).replace(/\D/g, ''); e.target.value = ''; for (let k = 0; k < d.length && i + k < 4; k++) boxes[i + k].value = d[k]; if (d) boxes[Math.min(3, i + d.length)].focus(); if (code().length === 4 && d) join(); },
    keydown: e => { if (e.key === 'Backspace' && !boxes[i].value && i) { boxes[i - 1].value = ''; boxes[i - 1].focus(); } if (e.key === 'ArrowLeft' && i) boxes[i - 1].focus(); if (e.key === 'ArrowRight' && i < 3) boxes[i + 1].focus(); if (e.key === 'Enter') join(); }, focus: e => e.target.select() } }));
  const code = () => boxes.map(b => b.value).join('');
  const ok = () => { name = nameIn.value.trim(); if (!name) { show(ERR.name); nameIn.focus(); return false; } try { localStorage.setItem('qaquo-name', name); } catch { /* private mode */ } err.hidden = true; return true; };
  const join = () => { if (net.status === 'connecting') return; if (code().length < 4) { show('اكتب الأرقام الأربعة مال الغرفة.'); boxes.find(b => !b.value).focus(); return; } if (ok()) phone ? seek(joinRoom) : net.join(code(), name); };
  const show = t => { err.textContent = t; err.hidden = false; err.scrollIntoView({ block: 'nearest' }); };
  const createB = el('button', { className: 'big', textContent: 'سوّي غرفة جديدة', on: { click: () => ok() && (phone ? seek(makeRoom) : net.create(name)) } }), joinB = el('button', { className: 'big go', textContent: 'ادخل الغرفة', on: { click: join } });
  const digits = el('div', { className: 'digits', role: 'group', 'aria-label': 'رمز الغرفة' }, ...boxes), or = el('div', { className: 'or', textContent: 'عندك رمز؟' });
  const soloB = el('button', { className: 'big solo', textContent: 'العب وحدك', on: { click: () => { if (!ok()) return; if (phone?.hosting) phone.stopHub(); onSolo(name); } } });
  const padB = el('button', { className: 'big padb', on: { click: () => { const n = nameIn.value.trim(); if (n) saved('qaquo-name', n); onPad(); } } }, el('span', {}, 'جوستك للحاسبة', el('small', { textContent: 'صوّر الكود اللي على شاشة الحاسبة' }))); padB.insertAdjacentHTML('afterbegin', '<svg viewBox="0 0 48 32" aria-hidden="true"><path d="M13 3h22c7 0 11 8 11 17 0 6-2 9-6 9s-6-7-10-7H18c-4 0-6 7-10 7s-6-3-6-9C2 11 6 3 13 3z" fill="#2a3160"/><path d="M15 8v10M10 13h10" stroke="#fffdf6" stroke-width="3.6" stroke-linecap="round"/><circle cx="32" cy="16" r="2.7" fill="#ff6b57"/><circle cx="37" cy="10" r="2.7" fill="#7cc8ff"/></svg>');
  // Only in the app: the room is on this phone or on the PC, and a friend's room is looked for on the wifi.
  let seeking = false, last = null, onPc = saved('qaquo-place') === 'pc';
  const tell = el('p', { className: 'tell', role: 'status', hidden: true }), addrIn = el('input', { dir: 'ltr', inputMode: 'url', autocomplete: 'off', autocapitalize: 'off', spellcheck: false, enterKeyHint: 'go', placeholder: '192.168.1.7', on: { keydown: e => { if (e.key === 'Enter') tryAddr(); } } });
  const addrB = el('button', { className: 'small', textContent: 'جرّب', on: { click: () => tryAddr() } }), addr = el('div', { className: 'addr', hidden: true }, el('label', {}, 'عنوان الحاسبة', addrIn), addrB);
  const placeB = [['هذا التلفون', false], ['الحاسبة', true]].map(([t, pc]) => el('button', { textContent: t, on: { click: () => { onPc = pc; saved('qaquo-place', pc ? 'pc' : 'phone'); err.hidden = addr.hidden = true; drawPlace(); } } })), place = el('div', { className: 'pick seg place', role: 'group', 'aria-label': 'وين تصير الغرفة' }, ...placeB);
  const drawPlace = () => placeB.forEach((b, i) => b.setAttribute('aria-pressed', String(!!i === onPc))); drawPlace();
  const doing = t => { tell.textContent = t; tell.hidden = !t; }, askAddr = () => { addr.hidden = false; addrIn.value ||= (saved('qaquo-pc') || '').replace(/^http:\/\//, ''); };
  const tryAddr = () => { const t = latin(addrIn.value).replace(/[٫,،]/g, '.').replace(/\s/g, ''); if (!t) return addrIn.focus(); if (last === joinRoom && code().length < 4) return join(); if (ok()) seek(last, t); };
  // One thing at a time; job gives back the text of what went wrong
  async function seek(job, typed = '') { if (seeking) return; seeking = true; last = job; err.hidden = addr.hidden = true; busy(); let bad; try { bad = await job(typed); } catch { bad = ERR.bad; } seeking = false; doing(''); busy(); if (bad && !net.room) { if (!addr.hidden) askAddr(); show(bad); } }
  const attempt = (url, go) => new Promise(done => { const offs = ['joined', 'error'].map(k => net.on(k, v => { offs.forEach(f => f()); done(k === 'error' ? v : ''); })); net.use(url); go(); }); // '' or the error's name
  const check = u => within(phone.check(u), 20000, null), noGame = 'ماكو لعبة بهذا العنوان. تأكد منه وجرّب مرة ثانية.';
  async function makeRoom(typed) {
    if (!onPc) { doing('نفتح الغرفة...'); await within(phone.startHub(), 12000, false); const e = await attempt(phone.local, () => net.create(name)); return e === 'offline' ? 'ما كدرنا نفتح الغرفة على هذا التلفون. سد اللعبة وافتحها وجرّب مرة ثانية.' : e && (ERR[e] || ERR.bad); }
    doing('ندور على الحاسبة...'); const old = saved('qaquo-pc'), pc = typed ? await check(typed) : (old && await check(old)) || (await within(phone.find(true), 20000, []))[0];
    if (pc) { const e = await attempt(toWs(pc), () => net.create(name)); if (!e) { saved('qaquo-pc', pc); saved('qaquo-at', pc); return ''; } if (e !== 'offline') return ERR[e] || ERR.bad; }
    addr.hidden = false; return typed ? noGame : 'ما لكينا الحاسبة. شغّل اللعبة عليها، وخلي التلفون والحاسبة على نفس الواي فاي.';
  }
  async function joinRoom(typed) {
    doing('ندور على الغرفة...'); if (phone.hosting) await phone.stopHub(); const c = code(), tried = new Set();
    const at = async u => { if (!u || tried.has(u)) return 'noroom'; tried.add(u); const e = await attempt(toWs(u), () => net.join(c, name)); if (!e) saved('qaquo-at', u); return e; }, next = e => e === 'noroom' || e === 'offline';
    let e = 'noroom';
    if (typed) { const u = await check(typed); if (!u) { addr.hidden = false; return noGame; } e = await at(u); }
    else { const old = saved('qaquo-at'); if (old) e = await at(await check(old)); if (next(e)) for (const u of await within(phone.find(), 20000, [])) { e = await at(u); if (!next(e)) break; } }
    if (!next(e)) return e && (ERR[e] || ERR.bad); addr.hidden = false; return 'ما لكينا الغرفة. تأكد من الرمز، ولازم تكونون على نفس الواي فاي أو على نقطة اتصال واحد منكم.';
  }
  const home = el('div', { className: 'home', tabIndex: -1 }, el('h1', { textContent: 'قاقو' }), el('div', { className: 'card' }, el('label', {}, 'الاسم', nameIn), err, ...(phone ? [tell, addr] : []), ...(invited ? [digits, joinB, createB] : [createB, phone && place, or, digits, joinB]), onSolo && soloB), phone && onPad && padB);
  // room
  const invite = () => ({ war: 'نلعب حرب', paint: 'نلعب صبغ' }[net.room.kind] || 'نتسابق');
  const codeB = el('b'), share = el('button', { className: 'small', textContent: 'دز الرابط', 'aria-live': 'polite', on: { click: async () => { if (phone) return shareRoom(); const link = linkOf(), text = `تعال ${invite()} بقاقو! رمز الغرفة ${net.room.code}`; try { if (navigator.share && matchMedia('(pointer:coarse)').matches) await navigator.share({ title: 'قاقو', text, url: link }); else { await navigator.clipboard.writeText(`${text}\n${link}`); linkP.hidden = true; share.textContent = 'تم النسخ'; setTimeout(() => { share.textContent = 'دز الرابط'; }, 2000); } } catch (e) { if (e.name !== 'AbortError') show2(link); } } } });
  // Opened on localhost? The friends need this computer's wifi address, which the server tells in /lan.json. A real site keeps its own address.
  let lan = null; const askLan = () => { if (!phone && /^(localhost|127\.|\[::1\])/.test(location.hostname)) fetch('/lan.json').then(r => r.json()).then(j => { lan = /^http:\/\/[\d.]+:\d+$/.test(j.url) ? j.url : null; if (lan && net.room) show2(linkOf()); }).catch(() => {}); };
  const linkOf = () => `${lan || location.origin}${location.pathname}?r=${net.room.code}`; askLan();
  // In the app the page is always on 127.0.0.1: friends need this phone's wifi address, or that of the server we are on.
  const mine = () => !!phone && !!net.room && net.url === phone.local, appLink = () => { const u = mine() ? phone.lanUrl() : toHttp(net.url); return u && `${u}/?r=${net.room.code}`; };
  const shareRoom = () => { const u = appLink(); phone.share(`تعال ${invite()} بقاقو! رمز الغرفة ${net.room.code}\nبالتطبيق: اكتب الرمز.${u ? `\nبدون تطبيق: افتح الرابط بالمتصفح وإنت على نفس الواي فاي.\n${u}` : ''}`); };
  const drawLink = () => { if (!phone || !net.room) return; const u = mine() || net.isHost ? appLink() : null; linkP.hidden = !u; if (u) linkP.textContent = u; noWifi.hidden = !mine() || !!u; }; if (phone) setInterval(drawLink, 3000); // the wifi may come, go or change
  const noWifi = el('p', { className: 'tell', role: 'status', hidden: true, textContent: 'أصدقاءك لازم على نفس الواي فاي، أو على نقطة اتصال تلفونك.' });
  const linkP = el('p', { className: 'url', dir: 'ltr', hidden: true }), show2 = link => { linkP.textContent = link; linkP.hidden = false; }; // no share or copy here: show the link to copy by hand
  const list = el('ul'), laps = el('div', { className: 'pick' }), cols = el('div', { className: 'pick cols cars' }), carName = el('b'), startB = el('button', { className: 'big go', textContent: 'ابدي السباق', on: { click: () => net.start() } }), wait = el('p', { className: 'wait' });
  const room = el('div', { className: 'room', hidden: true, tabIndex: -1 }, el('div', { className: 'card' }, el('div', { className: 'code' }, el('div', {}, 'رمز الغرفة', el('br'), codeB), share), linkP, phone && noWifi, list), el('div', { className: 'card foot' }, el('div', { className: 'row' }, el('span', { className: 'who' }, 'سيارتك', carName), cols), el('div', { className: 'row' }, 'اللفات', laps), startB, wait), el('button', { className: 'link', textContent: 'اطلع من الغرفة', on: { click: () => net.leave() } }));
  // war: what the room plays, and each one's character and team
  const pick = (cls, items, set) => { const b = items.map(([, text]) => el('button', { textContent: text })); items.forEach(([v], i) => b[i].addEventListener('click', () => set(v))); return { box: el('div', { className: 'pick ' + cls }, ...b), draw: (now, off) => b.forEach((e, i) => { e.setAttribute('aria-pressed', String(items[i][0] === now)); e.disabled = off; }) }; };
  const kind = pick('seg kind', [['race', 'سباق'], ['war', 'حرب'], ['paint', 'صبغ']], v => net.config({ kind: v })), mode = pick('seg', [['ffa', 'كل واحد ضد الكل'], ['teams', 'فريقين']], v => net.config({ mode: v })), mins = pick('', RULES.minutes.map(n => [n, `${n} د`]), v => net.config({ minutes: v }));
  mins.box.querySelectorAll('button').forEach(b => b.setAttribute('aria-label', `${parseInt(b.textContent)} دقايق`));
  const arena = el('select', { 'aria-label': 'المكان', on: { change: () => { net.config({ arena: arena.value }); arena.blur(); } } }, ...Object.entries(ARENAS).map(([k, a]) => el('option', { value: k, textContent: a.name })));
  const chB = CHARACTERS.map(c => { const b = el('button', { 'aria-label': c.name, title: c.name, on: { click: () => net.set({ char: c.id }) } }); b.innerHTML = face(c.key); return b; }), chars = el('div', { className: 'pick cols chars' }, ...chB), charName = el('b'); let cast = null; // the war's people or the painters
  const people = paint => { if (cast === paint) return; cast = paint; chB.forEach((b, i) => { const c = (paint ? PAINTERS : CHARACTERS)[i]; b.hidden = !c; if (c) { b.innerHTML = paint ? painterFace(i) : face(c.key); b.title = c.name; b.setAttribute('aria-label', c.name); } }); };
  const teamB = TEAMS.map(t => { const b = el('button', { on: { click: () => net.set({ team: t.id }) } }); b.style.setProperty('--p', hex(t.color)); return b; }), teams = el('div', { className: 'teams', role: 'group', 'aria-label': 'اختار فريقك' }, ...teamB);
  const [colRow, lapRow] = room.querySelectorAll('.foot .row'), warRows = [mode.box, el('div', { className: 'row' }, arena, el('div', { className: 'mins' }, mins.box)), el('div', { className: 'row' }, el('span', { className: 'who' }, 'شخصيتك', charName), chars)];
  // paint: minutes, how many in a team, everyone's weapon
  const pmins = pick('', PAINT.minutes.map(n => [n, `${n} د`]), v => net.config({ pminutes: v })), size = pick('sizes', [[0, 'بدون كمبيوتر'], ...PAINT.sizes.map(n => [n, `${n} ضد ${n}`])], v => net.config({ size: v })), armName = el('b');
  const armB = ARMS.map(w => { const i = el('i'), b = el('button', { 'aria-label': w.name, title: w.name, on: { click: () => net.set({ weapon: w.id }) } }, i); armPic(i, w.id); return b; }), arms = el('div', { className: 'pick arms' }, ...armB), paintRows = [size.box, el('div', { className: 'row' }, el('span', { className: 'who' }, 'سلاحك', armName), arms), el('div', { className: 'row' }, 'الوقت', el('div', { className: 'mins' }, pmins.box))];
  colRow.before(kind.box, ...warRows, ...paintRows); list.before(teams);
  const root = el('div', { className: 'qq' }, home, room); parent.append(root, note);
  // The buttons stay the same elements, so a room update does not steal the focus or a tap
  const colB = COLORS.map((c, i) => { const b = el('button', { 'aria-label': `${CARS[i]?.name}، ${NAMES[i]}`, title: CARS[i]?.name, on: { click: () => net.set({ color: i }) } }, carPic(i)); b.style.setProperty('--p', hex(c)); return b; }), lapB = CFG.lapChoices.map(n => el('button', { textContent: n, 'aria-label': `${n} لفات`, on: { click: () => net.config({ laps: n }) } })); cols.append(...colB); laps.append(...lapB);
  // Phones draw the keyboard over the page: keep the screens in the part that stays visible
  const vv = window.visualViewport, fit = () => { const kb = vv.scale < 1.01 && innerHeight - vv.height > 80; root.style.inset = kb ? `${vv.offsetTop}px 0 auto` : ''; root.style.height = kb ? `${vv.height}px` : ''; };
  const reveal = () => { const a = document.activeElement; if (a?.tagName === 'INPUT' && root.contains(a)) a.scrollIntoView({ block: 'center' }); }; vv?.addEventListener('resize', () => { fit(); reveal(); }); vv?.addEventListener('scroll', fit);
  // The app's own question before leaving. A room on this phone ends for everybody when its player leaves, from whatever screen that is.
  const askT = el('p'), stayB = el('button', { className: 'big', textContent: 'ابقى', on: { click: () => stay() } }), ask = el('div', { className: 'qq ask', hidden: true, role: 'alertdialog', 'aria-label': 'تطلع من الغرفة؟' }, el('div', { className: 'card' }, askT, el('div', { className: 'two' }, el('button', { className: 'big go', textContent: 'اطلع', on: { click: () => { stay(); leaveNow(); } } }), stayB))); if (phone) parent.append(ask);
  const stay = () => { ask.hidden = true; }, leaveNow = net.leave;
  const askLeave = () => { askT.textContent = mine() ? 'الغرفة على تلفونك، إذا طلعت تنسد على الكل.' : 'تطلع من الغرفة؟'; ask.hidden = false; stayB.focus({ preventScroll: true }); };
  if (phone) { net.leave = () => (mine() && net.room.players.some(p => p.on && p.id !== net.me) ? askLeave() : leaveNow()); const end = () => { if (!net.room) { stay(); if (phone.hosting) phone.stopHub(); } }; net.on('left', end); net.on('error', end); }
  const ui = { root, visible: v => { root.hidden = !v; }, error: show, askLeave, stay, get asking() { return !ask.hidden; } };
  function draw() {
    const r = net.room; const swap = home.hidden === !r; home.hidden = !!r; room.hidden = !r; if (swap) { linkP.hidden = true; if (r) askLan(); (r ? room : home).focus({ preventScroll: true }); root.scrollTop = 0; } if (!r) return; codeB.textContent = r.code; drawLink(); const me = r.players.find(p => p.id === net.me), host = net.isHost;
    const paint = r.kind === 'paint', war = r.kind === 'war' || paint /* on foot */, split = paint || (war && r.mode === 'teams'), TEAM = paint ? SIDES : TEAMS, ready = net.canStart !== false; room.classList.toggle('war', war); teams.hidden = !split; room.classList.toggle('paint', paint); for (const e of warRows) e.hidden = !war || (paint && e !== warRows[2]); for (const e of paintRows) e.hidden = !paint; colRow.hidden = lapRow.hidden = war;
    const row = p => { const i = el('i'), li = el('li', { className: p.on ? '' : 'off' }, i, el('div', {}, el('span', { textContent: p.name, title: p.name, dir: 'auto' }), el('small', { textContent: [war ? '' : CARS[p.color]?.name, !p.on ? 'انقطع' : p.id === net.me ? 'إنت' : p.id === r.host ? 'المضيف' : ''].filter(Boolean).join('، ') }))); if (paint) i.innerHTML = painterFace(p.char, hex(TEAM[p.team]?.color)); else if (war) i.innerHTML = face(CHARACTERS[p.char]?.key); else i.append(carPic(p.color)); li.style.setProperty('--p', hex(split ? TEAM[p.team]?.color : COLORS[p.color])); return li; }, none = () => el('li', { className: 'empty', textContent: 'مكان فارغ' });
    if (split) { // a column for each team
      const by = TEAM.map(t => r.players.filter(p => p.team === t.id)), rows = Math.max(3, ...by.map(l => l.length)), out = []; for (let k = 0; k < rows; k++) for (const l of by) out.push(l[k] ? row(l[k]) : none()); list.replaceChildren(...out);
      teamB.forEach((b, i) => { const on = me?.team === i; b.setAttribute('aria-pressed', String(on)); b.textContent = TEAM[i].name; b.style.setProperty('--p', hex(TEAM[i].color)); b.setAttribute('aria-label', `${TEAM[i].name}، ${by[i].length} لاعبين`); });
    } else list.replaceChildren(...r.players.map(row), ...Array.from({ length: r.max - r.players.length }, none));
    kind.draw(r.kind || 'race', !host); mode.draw(r.mode, !host); mins.draw(r.minutes, !host); arena.value = r.arena; arena.disabled = !host; chB.forEach((b, i) => b.setAttribute('aria-pressed', String(me?.char === i))); people(paint); charName.textContent = (paint ? PAINTERS : CHARACTERS)[me?.char]?.name || '';
    if (paint) { pmins.draw(r.pminutes, !host); size.draw(r.size, !host); armB.forEach((b, i) => b.setAttribute('aria-pressed', String((me?.weapon ?? 0) === i))); armName.textContent = ARMS[me?.weapon ?? 0]?.name || ''; }
    carName.textContent = CARS[me?.color]?.name || ''; colB.forEach((b, i) => { b.setAttribute('aria-pressed', String(me?.color === i)); b.disabled = r.players.some(p => p.id !== net.me && p.color === i); });
    lapB.forEach((b, i) => { b.setAttribute('aria-pressed', String(r.laps === CFG.lapChoices[i])); b.disabled = !host; });
    const racing = r.state === 'racing'; startB.hidden = !host || racing; startB.disabled = !ready; startB.textContent = !ready ? 'كل فريق يحتاج لاعب' : paint ? 'ابدي الصبغ' : war ? 'ابدي الحرب' : 'ابدي السباق'; wait.hidden = host && !racing && (!ready || r.players.length > 1);
    wait.textContent = racing ? (war ? 'أصدقاؤك دا يلعبون. انتظر الجولة الجاية.' : 'أصدقاؤك دا يتسابقون. تدخل وياهم بالسباق الجاي.') : host ? 'دز الرمز لأصدقائك، لو ابدي وحدك.' : 'ننتظر صاحب الغرفة يبدي.';
  }
  const busy = (s = net.status) => { for (const b of [createB, joinB]) b.disabled = seeking || s === 'connecting' || (s === 'reconnecting' && !net.room); for (const b of [soloB, addrB, padB, ...placeB]) b.disabled = seeking; note.hidden = seeking || s !== 'reconnecting'; note.textContent = 'انقطع الاتصال، دا نرجعك...'; };
  net.on('room', draw); net.on('left', draw); net.on('status', s => { busy(s); if (s === 'off') draw(); }); net.on('error', e => { draw(); if (seeking) return; show(ERR[e] || ERR.bad); if (e === 'noroom') { boxes.forEach(b => { b.value = ''; }); boxes[0].focus(); } });
  draw(); return ui;
}
