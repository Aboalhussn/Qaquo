// Playing alone: the choices for a race, a war, a paint match or a round with the bomb against the computer, on two pages: the rules with the place, then the car or the person (and the weapon).
// The cup has four: its rules with a drawn place for each mode, then what one takes along (car, person, painter); a mode that is added later uses one of these.
// createSoloMenu({ onRace, onWar, onPaint, onBomb, onCup, onBack, onBag, look }) -> { show('race' | 'war' | 'paint' | 'bomb' | 'cup', page = 0), back(), hide(), draw(), root }
// onRace({ kart, laps, track, bots }), onWar({ char, mode, arena, minutes, bots, skill }), onPaint({ char, weapon, map, minutes, size, skill }), onBomb({ char, yard, bots, level, onLevel }), onCup({ length, places, kart, char, pchar, weapon, skill })
// look() -> the skins that are worn (wallet.look), so the pictures wear them. onBag(mode, page, kind): the button المخزون; kind = 'race' | 'war' | 'paint', what one was picking (in the cup it is not the mode). show(mode, page) afterwards: the same page, nothing lost.
import { T, onLang, words } from '../lang/index.js';
import '../net/lobby.css';
import { CFG } from '../../shared/config.js';
import { RULES, CHARACTERS } from '../../shared/battle/config.js';
import { RULES as PAINT, WEAPONS as ARMS, PAINTERS } from '../../shared/paint/config.js';
import { PLACES, RANDOM, placeOf } from '../../shared/places/index.js';
import { RULES as BOMB, LEVELS } from '../../shared/bomb/config.js';
import { TOYS } from '../../shared/bomb/cast.js';
import { levelLine } from './levels.js';
import { CUP, cupPlaces } from '../../shared/cup.js';
import { CARS } from '../net/cars.js';
import { armPic, LINES } from '../paint/pics.js';
import { MODES, STAR } from './modes.js';
import { dressedArm, dressedPic, personPic } from './people.js';
import { unseen } from '../skins/seen.js';
import { skin } from '../../shared/skins/index.js';
import { bagButton, createPages, DIE, el, placePicker, radios, row } from './pages.js';
import { placePic } from './places.js';

const SKILL = { easy: 0.15, medium: 0.5, hard: 0.9 }, LEVEL = words(() => ({ easy: T('سهل'), medium: T('وسط'), hard: T('صعب') })), BOTS = [1, 2, 3, 4, 5], ids = l => l.map(x => x.id);
export const minutes = (b, v) => { b.textContent = T`${v} د`; b.setAttribute('aria-label', T`${v} دقايق`); }, laps = (b, v) => { b.textContent = v; b.setAttribute('aria-label', v === 2 ? T('لفتين') : T`${v} لفات`); };
const named = names => (b, v) => { b.textContent = names[v] ?? v; }, tile = (b, src, name) => { b.append(el('img', { src, alt: '', draggable: false }), el('b', { textContent: name })); b.setAttribute('aria-label', name); };
export const armTile = (b, w) => { const pic = el('i'); armPic(pic, w); b.append(pic, el('b', { textContent: ARMS[w].name })); b.setAttribute('aria-label', T`${ARMS[w].name}، ${LINES[w]}`); };
// The skins on the tiles, for the dress of radios(): a person's or a car's picture, and the picture of a paint weapon (all of them pictures, so a drawing never stands beside one)
export const dressTile = (b, src) => { const i = b.querySelector('img'); if (i && src && i.getAttribute('src') !== src) i.src = src; };
export const dressArm = (b, w, look) => { const src = dressedArm(look, w); if (!b.querySelector('img')) b.firstChild.replaceWith(el('img', { src, alt: '', draggable: false })); else dressTile(b, src); };
// How many skins for this mode were never looked at
const IN = { race: ['racer'], war: ['hero', 'gun'], paint: ['painter', 'arm'] };
export const freshIn = kind => { const w = globalThis.qaquoWallet; return w ? unseen(w).filter(id => IN[kind].includes(skin(id)?.kind)).length : 0; };
export const bagLine = kind => (kind === 'race' ? T('سكنات السيارات') : T('شخصيات وأسلحة'));

// The choices of one mode, remembered on this device
function memory(key, lists, first) {
  const now = { ...first }, draws = []; try { const s = JSON.parse(localStorage.getItem(key)) || {}; for (const k in lists) if (lists[k].includes(s[k])) now[k] = s[k]; } catch { /* private mode, or something odd was saved */ }
  const draw = () => draws.forEach(f => f()), set = (k, v) => { now[k] = v; try { localStorage.setItem(key, JSON.stringify(now)); } catch { /* private mode */ } draw(); };
  return { now, draws, draw, set, pick(k, label, fill, className = 'pick', dress) { const r = radios({ label, className, dress, items: lists[k], fill, get: () => now[k], set: v => set(k, v) }); draws.push(() => r.draw()); return r; }, places(k, kind) { const r = placePicker(kind, { get: () => now[k], set: v => set(k, v) }); draws.push(() => r.draw()); return r; } };
}
// The big picture of the picked one, with a small jump when it changes
function hero(bag) {
  const img = el('img', { alt: '', draggable: false }), name = el('b'), art = el('div', { className: 'art' }); art.innerHTML = STAR; art.append(img); let last = '';
  return { box: el('div', { className: 'hero' }, art, name, bag), draw(src, text) { name.textContent = text; if (src === last) return; if (last && !calm()) img.animate?.([{ transform: 'translateY(7%) scale(.92)', opacity: 0.2 }, { transform: 'scale(1.03)', opacity: 1, offset: 0.65 }, { transform: 'none' }], { duration: 240, easing: 'ease-out' }); img.src = last = src; } };
}

// ---- the cup's rules, alone and in a room (net/room.js). Every text is set in draw(), so another language only needs a draw.
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
// The modes of the cup, each with its place, and the button that draws other places. Their order is drawn later, round by round, so the cards have no numbers.
export function cupWay(onOther) {
  const cards = CUP.modes.map((k, i) => {
    const m = MODES.find(x => x.id === k), pic = el('img', { className: 'pl', alt: '', draggable: false }), name = el('b'), where = el('small'), li = el('li', { className: `t-${k}` }, pic, el('img', { className: 'who', src: m.pic, alt: '', draggable: false }), el('span', {}, name, where)); return { k, i, m, li, pic, name, where, id: '' };
  }), t = el('b'), say = el('p'), other = el('button', { type: 'button', className: 'other', onclick: onOther }); other.innerHTML = DIE; other.append(t);
  return { box: el('div', { className: 'cup-way' + (cards.length > 3 ? ' many' : '') }, el('ul', {}, ...cards.map(c => c.li)), el('div', { className: 'lot' }, say, other)), focus: () => other.focus(), draw(places, off = false) {
    other.disabled = off; t.textContent = off ? T('الأماكن يختارها صاحب الغرفة') : T('أماكن ثانية'); say.textContent = T('القرعة تختار منو يبدي');
    for (const c of cards) { const p = placeOf(c.k, places[c.k]); c.name.textContent = c.m.name; c.where.textContent = p.name; c.li.title = p.line; if (c.id === p.id) continue; c.pic.src = placePic(c.k, p.id); if (c.id && !calm()) c.li.animate?.([{ transform: 'perspective(900px) rotateY(88deg)' }, { transform: 'perspective(900px) rotateY(-9deg)', offset: 0.7 }, { transform: 'none' }], { duration: 380, delay: c.i * 70, easing: 'ease-out', fill: 'backwards' }); c.id = p.id; }
  } };
}
export const cupLine = l => [CUP.laps[l] === 2 ? T('لفتين') : T`${CUP.laps[l]} لفات`, CUP.minutes[l] === 2 ? T('دقيقتين') : T`${CUP.minutes[l]} دقايق`].join(T('، '));
export function cupLength(get, set) {
  const big = CUP.lengths.map(() => el('b')), small = CUP.lengths.map(() => el('small')), r = radios({ label: T('طول الكأس'), className: 'pick seg len', items: CUP.lengths, get, set, fill(b, l) { const i = CUP.lengths.indexOf(l); b.append(big[i], small[i]); } });
  return { box: r.box, draw(off) { r.box.setAttribute('aria-label', T('طول الكأس')); CUP.lengths.forEach((l, i) => { big[i].textContent = l === 'long' ? T('طويل') : T('قصير'); small[i].textContent = cupLine(l); }); r.draw(off); } };
}
// Who gets how much: the points by place, and the same in a sentence
export function cupPoints() {
  const say = el('p'), box = el('div', { className: 'cup-pts' }, el('ol', { 'aria-hidden': 'true' }, ...CUP.points.map((n, i) => { const li = el('li', {}, el('b', { textContent: n }), el('i', { textContent: i + 1 })); li.style.setProperty('--n', n); return li; })), say);
  return { box, draw() { say.textContent = T`الأول ياخذ ${CUP.points[0]} نقاط، وبعده ${CUP.points[1]} و${CUP.points[2]} و${CUP.points[3]} و${CUP.points[4]} و${CUP.points[5]}، والفريق الفايز بالصبغ ${CUP.teamBonus} زيادة لكل واحد` + (CUP.modes.includes('bomb') ? T`. الفتيلة: السالم ${CUP.bomb} زيادة، والي تنفجر بيده تنخصم منه ${CUP.bomb}` : ''); } };
}

export function createSoloMenu({ onRace, onWar, onPaint, onBomb, onCup, onBack, onBag = () => {}, look = () => [] }) {
  const all = {}, redraws = {}; let away = null; // the page from which one went to the inventory
  const bagOf = (id, page, kind) => bagButton(bagLine(kind), () => { away = id; onBag(id, page(), kind); });
  onLang(() => Object.values(redraws).forEach(f => f()));
  const make = (id, m, place, rules, who, picked, extra, goText, go) => {
    redraws[id] = m.draw; const bag = id === 'bomb' ? null : bagOf(id, () => all[id].step, id), h = hero(bag?.box); m.draws.push(() => { h.draw(...picked()); bag?.draw(freshIn(id)); }); // the people of the bomb have no skins
    all[id] = createPages({ className: `solo-${id}`, label: T`${MODES.find(x => x.id === id).name} وحدك`, title: MODES.find(x => x.id === id).name, goText, onExit: () => onBack(), onGo: go, pages: [
      { name: T('القواعد'), focus: place.focus, body: el('div', { className: 'p-rules' }, place.box, el('div', { className: 'card rules' }, ...rules)) },
      { name: id === 'race' ? T('السيارة') : T('الشخصية'), focus: who.focus, body: el('div', { className: 'p-who' + (extra ? ' with-arms' : '') }, h.box, who.box, extra) }] }); m.draw();
  };
  { const m = memory('qaquo-solo-race', { track: [...ids(PLACES.race), RANDOM.id], laps: CFG.lapChoices, bots: BOTS, kart: ids(CARS) }, { track: PLACES.race[0].id, laps: CFG.laps, bots: 5, kart: CARS[0].id }), name = id => CARS.find(c => c.id === id).name, pic = id => dressedPic(look(), 'race', CARS.findIndex(c => c.id === id));
    make('race', m, m.places('track', 'race'), [row(T('اللفات'), m.pick('laps', T('كم لفة'), laps).box), row(T('الخصوم'), m.pick('bots', T('كم سيارة كمبيوتر'), named({})).box)],
      m.pick('kart', T('سيارتك'), (b, v) => tile(b, pic(v), name(v)), 'who-grid cars-grid', (b, v) => dressTile(b, pic(v))), () => [pic(m.now.kart), name(m.now.kart)], null, T('ابدي السباق'), () => onRace({ ...m.now })); }
  { const m = memory('qaquo-solo-war', { char: ids(CHARACTERS), mode: RULES.modes, arena: [...ids(PLACES.war), RANDOM.id], minutes: RULES.minutes, bots: BOTS, level: Object.keys(SKILL) }, { char: 0, mode: 'ffa', arena: PLACES.war[0].id, minutes: 3, bots: 5, level: 'medium' });
    make('war', m, m.places('arena', 'war'), [m.pick('mode', T('شلون تلعبون'), named({ ffa: T('كل واحد ضد الكل'), teams: T('فريقين') }), 'pick seg').box, row(T('الوقت'), m.pick('minutes', T('الوقت بالدقايق'), minutes).box), row(T('الخصوم'), m.pick('bots', T('كم لاعب كمبيوتر'), named({})).box), row(T('الصعوبة'), m.pick('level', T('الصعوبة'), named(LEVEL)).box)],
      m.pick('char', T('شخصيتك'), (b, v) => tile(b, dressedPic(look(), 'war', v), CHARACTERS[v].name), 'who-grid', (b, v) => dressTile(b, dressedPic(look(), 'war', v))), () => [dressedPic(look(), 'war', m.now.char), CHARACTERS[m.now.char].name], null, T('ابدي الحرب'), () => { const { level, ...o } = m.now; onWar({ ...o, skill: SKILL[level] }); }); }
  { const m = memory('qaquo-solo-paint', { char: ids(PAINTERS), weapon: ids(ARMS), map: [...ids(PLACES.paint), RANDOM.id], minutes: PAINT.minutes, size: PAINT.sizes, level: Object.keys(SKILL) }, { char: 0, weapon: 0, map: PLACES.paint[0].id, minutes: PAINT.defaultMinutes, size: PAINT.defaultSize, level: 'medium' });
    const line = el('p', { className: 'arm-line', 'aria-hidden': 'true' }); m.draws.push(() => { line.textContent = LINES[m.now.weapon]; });
    make('paint', m, m.places('map', 'paint'), [row(T('الوقت'), m.pick('minutes', T('الوقت بالدقايق'), minutes).box), row(T('الفريق'), m.pick('size', T('كم لاعب بكل فريق'), (b, v) => { b.textContent = T`${v} ضد ${v}`; }).box), row(T('الصعوبة'), m.pick('level', T('الصعوبة'), named(LEVEL)).box)],
      m.pick('char', T('شخصيتك'), (b, v) => tile(b, dressedPic(look(), 'paint', v), PAINTERS[v].name), 'who-grid four', (b, v) => dressTile(b, dressedPic(look(), 'paint', v))), () => [dressedPic(look(), 'paint', m.now.char), PAINTERS[m.now.char].name],
      el('div', { className: 'card arms-card' }, m.pick('weapon', T('سلاحك'), armTile, 'arm-grid', (b, w) => dressArm(b, w, look())).box, line), T('ابدي الصبغ'), () => { const { level, ...o } = m.now; onPaint({ ...o, skill: SKILL[level] }); }); }
  // The bomb: every round played to its end makes the next one a level harder, and one may go back down here
  { const m = memory('qaquo-solo-bomb', { char: ids(TOYS), yard: [...ids(PLACES.bomb), RANDOM.id], bots: BOMB.bots, level: ids(LEVELS) }, { char: 0, yard: PLACES.bomb[0].id, bots: BOMB.defaultBots, level: 1 });
    const line = el('p', { className: 'level-line', role: 'status' }); m.draws.push(() => { line.textContent = levelLine(m.now.level, m.now.bots + 1); });
    make('bomb', m, m.places('yard', 'bomb'), [el('p', { className: 'how', textContent: T('اللي تنفجر القنبلة بإيده يخسر، والباقي كلهم يفوزون.') }), row(T('الخصوم'), m.pick('bots', T('كم لاعب كمبيوتر'), named({})).box), row(T('المستوى'), m.pick('level', T('المستوى'), named({})).box), line],
      m.pick('char', T('شخصيتك'), (b, v) => tile(b, personPic('bomb', TOYS[v].key), TOYS[v].name), 'who-grid'), () => [personPic('bomb', TOYS[m.now.char].key), TOYS[m.now.char].name], null, T('ابدي الجولة'), () => onBomb({ ...m.now, onLevel: v => m.set('level', v) })); }

  let places = null;
  function makeCup() {
    const m = memory('qaquo-solo-cup', { length: CUP.lengths, level: Object.keys(SKILL), kart: ids(CARS), char: ids(CHARACTERS), pchar: ids(PAINTERS), weapon: ids(ARMS) }, { length: CUP.length, level: 'medium', kart: CARS[0].id, char: 0, pchar: 0, weapon: 0 });
    const way = cupWay(() => { places = cupPlaces(places); m.draw(); }), length = cupLength(() => m.now.length, v => m.set('length', v)), points = cupPoints(), line = el('p', { className: 'arm-line', 'aria-hidden': 'true' });
    m.draws.push(() => { places ||= cupPlaces(); way.draw(places); length.draw(); points.draw(); line.textContent = LINES[m.now.weapon]; });
    const who = (kind, name, k, label, className, of, extra = null) => { const bag = bagOf('cup', () => all.cup.step, kind), h = hero(bag.box), p = m.pick(k, label, (b, v) => tile(b, ...of(v)), 'who-grid ' + className, (b, v) => dressTile(b, of(v)[0])); m.draws.push(() => { h.draw(...of(m.now[k])); bag.draw(freshIn(kind)); }); return { name, focus: p.focus, body: el('div', { className: 'p-who' + (extra ? ' with-arms' : '') }, h.box, p.box, extra) }; };
    const car = id => { const i = CARS.findIndex(c => c.id === id); return [dressedPic(look(), 'race', i), CARS[i].name]; }, person = (kind, list) => i => [dressedPic(look(), kind, i), list[i].name];
    all.cup = createPages({ className: 'solo-cup', label: T('كأس قاقو'), title: T('كأس قاقو'), goText: T('ابدي الكأس'), onExit: () => onBack(), onStep: i => { root.dataset.wash = ['cup', 'race', 'war', 'paint'][i]; }, onGo: () => { const { level, ...o } = m.now; onCup({ ...o, places, skill: SKILL[level] }); }, pages: [
      { name: T('القواعد'), focus: way.focus, body: el('div', { className: 'p-rules cup-rules' }, way.box, el('div', { className: 'card rules' }, row(T('الطول'), length.box), row(T('الصعوبة'), m.pick('level', T('الصعوبة'), named(LEVEL)).box), points.box)) },
      who('race', T('السيارة'), 'kart', T('سيارتك'), 'cars-grid', car),
      who('war', T('الحرب'), 'char', T('شخصيتك'), '', person('war', CHARACTERS)),
      who('paint', T('الصبغ'), 'pchar', T('شخصيتك'), 'four', person('paint', PAINTERS), el('div', { className: 'card arms-card' }, m.pick('weapon', T('سلاحك'), armTile, 'arm-grid', (b, w) => dressArm(b, w, look())).box, line))] });
    m.draw(); all.cup.draws = m.draw;
  }
  makeCup();

  const root = el('div', { className: 'qq solo-page', hidden: true }, ...Object.values(all).map(p => p.root)); document.body.append(root); let on = 'war';
  addEventListener('keydown', e => { if (e.code !== 'Escape' || e.repeat || root.hidden || e.defaultPrevented) return; e.preventDefault(); all[on].back(); });
  return { root, show(which = 'war', page = 0) { on = which; root.hidden = false; for (const [k, p] of Object.entries(all)) p.root.hidden = k !== which; root.dataset.wash = which; if (which === 'cup') { if (away !== 'cup') places = cupPlaces(places || {}); all.cup.draws(); } else redraws[which](); away = null; all[which].show(page); }, back: () => all[on].back(), hide() { root.hidden = true; },
    draw() { const old = all.cup, at = old.step, shown = !old.root.hidden; makeCup(); const note = old.root.querySelector('header .mu-b'); if (note) all.cup.root.querySelector('header').lastElementChild.before(note); all.cup.root.hidden = !shown; old.root.replaceWith(all.cup.root); if (shown) all.cup.show(at, false); }, // the cup's pages again, in the language of now
    get page() { return all[on].step; } };
}
