// The room on two pages: the rules (mode, place, time: the host's), then who is here, one's own car or person, and the start. Friends get the second page alone, with the rules in one line.
// One's own car, person and weapon stand there in the skins that are worn; onBag(kind): the button that opens one's skins, with the kind that is being picked.
// createRoom({ net, share, linkP, noWifi, onLeave, onBag }) -> { root, draw(), enter(), back() }; back: true when it went one page back
import { T, words } from '../lang/index.js';
import './room.css';
import { MODES, WAYS } from '../app/modes.js';
import { CUP } from '../../shared/cup.js';
import { CFG, COLORS } from '../../shared/config.js';
import { RULES, TEAMS, CHARACTERS } from '../../shared/battle/config.js';
import { RULES as PAINT, TEAMS as SIDES, WEAPONS as ARMS, PAINTERS } from '../../shared/paint/config.js';
import { PLACE_KEY, choiceOf, placeOf } from '../../shared/places/index.js';
import { RULES as BOMB } from '../../shared/bomb/config.js';
import { TOYS } from '../../shared/bomb/cast.js';
import { levelLine } from '../app/levels.js';
import { placePic } from '../app/places.js';
import { dressedPic, personPic } from '../app/people.js';
import { wallet } from '../app/wallet.js';
import { bagIcon } from '../skins/icons.js';
import { unseen } from '../skins/seen.js';
import { skin, worn } from '../../shared/skins/index.js';
import { createPages, el, placePicker, radios, row } from '../app/pages.js';
import { armTile, dressArm, cupLength, cupLine, cupPoints, cupWay, laps, minutes } from '../app/solo.js';
import { painterFace } from '../paint/people/faces.js';
import { face } from './faces.js';
import { CARS } from './cars.js';
const hex = n => '#' + (n ?? 0xa7a9bd).toString(16).padStart(6, '0'), HUES = words(() => [T('أحمر'), T('أصفر'), T('أزرق'), T('أخضر'), T('برتقالي'), T('بنفسجي')]);
const START = words(() => ({ race: T('ابدي السباق'), war: T('ابدي الحرب'), paint: T('ابدي الصبغ'), bomb: T('ابدي الجولة') })), KINDS = MODES.map(m => m.id), MODE = words(() => ({ ffa: T('كل واحد ضد الكل'), teams: T('فريقين') })), sizeText = v => (v ? T`${v} ضد ${v}` : T('بدون كمبيوتر')), fillText = v => (v ? T`${v} لاعبين` : T('بدون كمبيوتر'));

export function createRoom({ net, share, linkP, noWifi, onLeave, onBag = null }) {
  const R = () => net.room || {}, me = () => R().players?.find(p => p.id === net.me), kindOf = () => (R().cup ? 'cup' : R().kind || 'race'), all = [], cfg = k => v => net.config({ [k]: v });
  const pick = (kind, o) => { const r = radios(o); all.push({ kind, draw: off => r.draw(off) }); return r; }, tile = (b, src, name) => { b.append(el('img', { src, alt: '', draggable: false }), el('b', { textContent: name })); b.setAttribute('aria-label', name); };
  // page 1
  const place = Object.fromEntries(KINDS.map(k => { const p = placePicker(k, { get: () => R()[PLACE_KEY[k]], set: cfg(PLACE_KEY[k]) }); all.push({ kind: k, rules: true, draw: p.draw }); return [k, p]; }));
  const rule = (kind, label, items, key, fill, className) => { const r = radios({ label, items, className, fill, get: () => R()[key], set: cfg(key) }); all.push({ kind, rules: true, draw: r.draw }); return r.box; };
  const kinds = radios({ label: T('شنو تلعبون'), className: 'kind', items: WAYS.map(m => m.id), get: kindOf, set: k => k !== kindOf() && cfg('kind')(k), fill(b, k) { const m = WAYS.find(x => x.id === k); b.append(el('img', { src: m.pic, alt: '', draggable: false }), el('span', { textContent: m.name })); } }); all.push({ rules: true, draw: kinds.draw });
  const level = el('p', { className: 'level-line' }), rules = {
    race: [row(T('اللفات'), rule('race', T('كم لفة'), CFG.lapChoices, 'laps', laps))],
    war: [rule('war', T('شلون تلعبون'), RULES.modes, 'mode', (b, v) => { b.textContent = MODE[v]; }, 'pick seg'), row(T('الوقت'), rule('war', T('الوقت بالدقايق'), RULES.minutes, 'minutes', minutes))],
    paint: [row(T('الفريق'), rule('paint', T('كم لاعب بكل فريق، والكمبيوتر يكمّل'), [0, ...PAINT.sizes], 'size', (b, v) => { b.textContent = sizeText(v); }, 'pick sizes')), row(T('الوقت'), rule('paint', T('الوقت بالدقايق'), PAINT.minutes, 'pminutes', minutes))],
    bomb: [el('p', { className: 'how', textContent: T('اللي تنفجر القنبلة بإيده يخسر، والباقي كلهم يفوزون.') }), row(T('اللاعبين'), rule('bomb', T('الكمبيوتر يكمّل العدد'), BOMB.fills, 'fill', (b, v) => { b.textContent = v || T('بس إحنا'); b.setAttribute('aria-label', v ? T`الكمبيوتر يكمّل ${v}` : T('بدون كمبيوتر')); })), level],
  };
  const blocks = Object.fromEntries(KINDS.map(k => [k, el('div', { className: 'p-rules' }, place[k].box, el('div', { className: 'card rules' }, ...(rules[k] || [])))]));
  // the cup: a drawn place for each mode, its length and its points; on page 2 a switch between what one takes into each round
  const way = place.cup = cupWay(() => net.config({ places: true })), long = cupLength(() => R().cup?.length, cfg('length')), points = cupPoints(), longT = el('span'); blocks.cup = el('div', { className: 'p-rules cup-rules' }, way.box, el('div', { className: 'card rules' }, el('div', { className: 'rule' }, longT, long.box), points.box));
  const TAKE = CUP.modes.filter(k => ['race', 'war', 'paint'].includes(k)); let tab = TAKE[0]; const cupTabs = radios({ label: T('شنو تختار'), className: 'cup-tabs', items: TAKE, get: () => tab, set: k => { tab = k; draw(); }, fill(b, k) { b.className = `t-${k}`; b.append(el('img', { alt: '', draggable: false }), el('span', {}, el('b'), el('small'))); } }), cupNote = el('p', { className: 'hint cup-note' });
  function drawCup(c, off) {
    way.draw(c.places, off); longT.textContent = T('الطول'); long.draw(off); points.draw(); cupNote.textContent = `${T('كأس قاقو')}${T('، ')}${cupLine(c.length)}`; cupTabs.box.setAttribute('aria-label', T('شنو تختار')); cupTabs.draw();
    TAKE.forEach((k, i) => { const b = cupTabs.all[i], p = placeOf(k, c.places[k]), src = placePic(k, p.id), img = b.querySelector('img'); if (img.getAttribute('src') !== src) img.src = src; b.querySelector('b').textContent = MODES.find(x => x.id === k).name; b.querySelector('small').textContent = p.name; });
  }
  // page 2
  const codeB = el('b'), chip = el('p', { className: 'chip' }, el('span', { textContent: T('رمز الغرفة') }), el('b')), list = el('ul'), hint = el('p', { className: 'hint' });
  const teamB = TEAMS.map(t => el('button', { type: 'button', onclick: () => net.set({ team: t.id }) })), teams = el('div', { className: 'teams', role: 'group', 'aria-label': T('اختار فريقك') }, ...teamB);
  const people = el('div', { className: 'card who-in' }, el('div', { className: 'code' }, el('div', {}, T('رمز الغرفة'), codeB), share), linkP, noWifi, teams, list, hint, cupNote);
  const who = {
    race: pick('race', { label: T('سيارتك'), className: 'who-grid cars-grid', items: COLORS.map((c, i) => i), get: () => me()?.color, set: v => net.set({ color: v }), blocked: i => R().players?.some(p => p.id !== net.me && p.color === i), fill(b, i) { tile(b, personPic('race', CARS[i].id), CARS[i].name); b.style.setProperty('--p', hex(COLORS[i])); b.setAttribute('aria-label', T`${CARS[i].name}، ${HUES[i]}`); } }),
    war: pick('war', { label: T('شخصيتك'), className: 'who-grid', items: CHARACTERS.map(c => c.id), get: () => me()?.wchar ?? me()?.char, set: v => net.set({ char: v }), fill: (b, i) => tile(b, personPic('war', CHARACTERS[i].key), CHARACTERS[i].name) }),
    paint: pick('paint', { label: T('شخصيتك'), className: 'who-grid four', items: PAINTERS.map(c => c.id), get: () => me()?.pchar ?? me()?.char, set: v => net.set(R().cup ? { pchar: v } : { char: v }), fill: (b, i) => tile(b, personPic('paint', PAINTERS[i].key), PAINTERS[i].name) }),
    bomb: pick('bomb', { label: T('شخصيتك'), className: 'who-grid', items: TOYS.map(c => c.id), get: () => me()?.char, set: v => net.set({ char: v }), fill: (b, i) => tile(b, personPic('bomb', TOYS[i].key), TOYS[i].name) }),
  }, armPick = pick('paint', { label: T('سلاحك'), className: 'arm-grid', items: ARMS.map(w => w.id), get: () => me()?.weapon ?? 0, set: v => net.set({ weapon: v }), fill: armTile }), arms = el('div', { className: 'card arms-card' }, armPick.box);
  const briefPic = el('img', { alt: '', draggable: false }), briefT = el('b'), briefS = el('small'), brief = el('button', { type: 'button', className: 'brief', onclick: () => ui.show(0) }, briefPic, el('span', {}, briefT, briefS), el('em', { textContent: T('غيّر') }));
  const bagN = el('u', { hidden: true }), bagB = el('button', { type: 'button', className: 'r-bag', onclick: () => onBag(R().cup ? tab : kindOf()) }, el('i'), el('b', { textContent: T('المخزون') }), bagN); bagB.firstChild.innerHTML = bagIcon(); for (const b of [brief, bagB]) b.addEventListener('keydown', e => { if (e.key === 'Enter') e.stopPropagation(); }); // Enter presses them and starts nothing
  // the skins that are worn, on the tiles; and a dot on the button for one of this mode that was never looked at
  const PARTS = { race: ['racer'], war: ['hero', 'gun'], paint: ['painter', 'arm'] }, put = (img, src) => { if (img.getAttribute('src') !== src) img.src = src; };
  function dress(kind) {
    bagB.hidden = !onBag || kind === 'bomb'; if (kind === 'bomb') return; const look = wallet.look; bagN.hidden = !unseen(wallet).some(id => PARTS[kind].includes(skin(id).kind)); who[kind].all.forEach((b, i) => put(b.querySelector('img'), dressedPic(look, kind, i)));
    if (kind === 'paint') armPick.all.forEach((b, w) => dressArm(b, w, look));
  }
  const wait = el('p', { className: 'wait', role: 'status' });
  const ui = createPages({ className: 'room', label: T('الغرفة'), head: chip, exitText: T('اطلع'), goText: START.race, onExit: onLeave, onGo: () => net.start(), onStep: () => draw(), pages: [
    { name: T('القواعد'), focus: () => place[kindOf()].focus(), body: el('div', { className: 'r-rules' }, kinds.box, ...Object.values(blocks)) },
    { name: T('الغرفة'), focus: () => who[R().cup ? tab : kindOf()].focus(), body: el('div', { className: 'r-who' }, people, el('div', { className: 'mine' }, el('div', { className: 'mine-top' }, brief, cupTabs.box, bagB), ...Object.values(who).map(w => w.box), arms)) }] });
  ui.root.querySelector('footer').append(wait); ui.backB.classList.add('leave');

  function draw() {
    const r = net.room; if (!r) return; const host = net.isHost, cup = r.cup, kind = cup ? tab : kindOf() /* of the cup: the round one picks for */, page = cup ? 'cup' : kind, paint = kind === 'paint', bomb = kind === 'bomb', foot = kind !== 'race', split = !cup && (paint || (kind === 'war' && r.mode === 'teams')), TEAM = paint ? SIDES : TEAMS, m = me(), ready = net.canStart !== false, racing = r.state === 'racing';
    ui.only(host ? null : 1); ui.text(cup ? (ready ? T('ابدي الكأس') : T('الكأس يحتاج لاعبين اثنين')) : ready ? START[kind] : bomb ? T('تحتاجون لاعب ثاني') : T('كل فريق يحتاج لاعب')); codeB.textContent = chip.lastChild.textContent = r.code; ui.root.dataset.kind = kind; ui.root.classList.toggle('split', split); ui.root.classList.toggle('cup', !!cup); if (cup) drawCup(cup, !host || cup.on);
    for (const k in blocks) blocks[k].hidden = k !== page; for (const k in who) who[k].box.hidden = k !== kind; brief.hidden = !!cup; cupTabs.box.hidden = cupNote.hidden = !cup; arms.hidden = !paint; teams.hidden = !split;
    for (const c of all) if (!c.kind || c.kind === kind) c.draw(c.rules ? !host : !!cup && racing); // the server takes no picks during a round
    dress(kind);
    if (bomb) level.textContent = T`المستوى ${r.level}: ${levelLine(r.level, Math.max(r.fill, r.players.length))}`;
    const p = choiceOf(kind, r[PLACE_KEY[kind]]), src = placePic(kind, p.id); if (briefPic.getAttribute('src') !== src) briefPic.src = src; briefT.textContent = p.name; briefS.textContent = [MODES.find(x => x.id === kind).name, kind === 'race' ? (r.laps === 2 ? T('لفتين') : T`${r.laps} لفات`) : bomb ? T`المستوى ${r.level}` : paint ? sizeText(r.size) : MODE[r.mode], bomb ? fillText(r.fill) : foot && T`${paint ? r.pminutes : r.minutes} دقايق`].filter(Boolean).join(T('، ')); brief.disabled = !host;
    const iAm = q => (cup ? (paint ? q.pchar : q.wchar) : q.char);
    const seat = q => { const i = el('i'), li = el('li', { className: q.on ? '' : 'off' }, i, el('div', {}, el('span', { textContent: q.name, title: q.name, dir: 'auto' }), el('small', { textContent: [foot ? '' : CARS[q.color]?.name, !q.on ? T('انقطع') : q.id === net.me ? T('إنت') : q.id === r.host ? T('المضيف') : ''].filter(Boolean).join(T('، ')) })));
      if (bomb) i.append(el('img', { className: 'toy', src: personPic('bomb-face', TOYS[q.char]?.key), alt: '', draggable: false })); else if (foot && worn(q.look, paint ? 'painter' : 'hero', iAm(q))) i.append(el('img', { className: 'dressed', src: dressedPic(q.look, kind, iAm(q)), alt: '', draggable: false })); else if (paint) i.innerHTML = painterFace(cup ? q.pchar : q.char, hex(cup ? COLORS[q.color] : TEAM[q.team]?.color)); else if (foot) i.innerHTML = face(CHARACTERS[cup ? q.wchar : q.char]?.key); else i.append(el('img', { src: dressedPic(q.look, 'race', q.color), alt: '', draggable: false })); li.style.setProperty('--p', hex(split ? TEAM[q.team]?.color : COLORS[q.color])); return li; }, none = () => el('li', { className: 'empty', textContent: T('مكان فارغ') });
    if (split) { // a column for each team
      const by = TEAM.map(t => r.players.filter(q => q.team === t.id)), rows = Math.max(3, ...by.map(l => l.length)), out = []; for (let k = 0; k < rows; k++) for (const l of by) out.push(l[k] ? seat(l[k]) : none()); list.replaceChildren(...out);
      teamB.forEach((b, i) => { b.setAttribute('aria-pressed', String(m?.team === i)); b.textContent = TEAM[i].name; b.style.setProperty('--p', hex(TEAM[i].color)); b.setAttribute('aria-label', T`${TEAM[i].name}، ${by[i].length} لاعبين`); });
    } else list.replaceChildren(...r.players.map(seat), ...Array.from({ length: r.max - r.players.length }, none));
    const last = !host || ui.step === 1; ui.goB.hidden = !host || (last && racing); ui.goB.disabled = last && !ready; wait.hidden = !(!host || (last && racing)); hint.hidden = !host || racing || r.players.length > 1; hint.textContent = bomb && !ready ? T('دز الرمز لأصدقائك، أو خلّي الكمبيوتر يكمّل.') : cup ? T('دز الرمز لأصدقائك.') : T('دز الرمز لأصدقائك، لو ابدي وحدك.');
    const run = racing && cup?.on && MODES.find(x => x.id === (cup.order[cup.round] || r.kind));
    wait.textContent = run ? T`هسه جولة ${run.name}، ${cup.round + 1} من ${cup.modes.length}. تدخل بالجولة الجاية.` : racing ? (foot ? T('أصدقاؤك دا يلعبون. تدخل بالجولة الجاية.') : T('أصدقاؤك دا يتسابقون. تدخل بالسباق الجاي.')) : T('ننتظر صاحب الغرفة يبدي.');
  }
  wallet.on(() => draw());
  return { root: ui.root, draw, enter() { ui.only(net.isHost ? null : 1); ui.show(net.isHost && net.room.state === 'lobby' ? 0 : 1); }, back() { if (!net.isHost || ui.step === 0) return false; ui.show(0); return true; } };
}
