// Playing alone: the choices for a race, a war, a paint match or a round with the bomb against the computer, on two pages: the rules with the place, then the car or the person (and the weapon).
// createSoloMenu({ onRace, onWar, onPaint, onBomb, onBack }) -> { show('race' | 'war' | 'paint' | 'bomb', page = 0), back(), hide(), root }
// onRace({ kart, laps, track, bots }), onWar({ char, mode, arena, minutes, bots, skill }), onPaint({ char, weapon, map, minutes, size, skill }), onBomb({ char, yard, bots, level, onLevel })
import { T, onLang, words } from '../lang/index.js';
import '../net/lobby.css';
import { CFG } from '../../shared/config.js';
import { RULES, CHARACTERS } from '../../shared/battle/config.js';
import { RULES as PAINT, WEAPONS as ARMS, PAINTERS } from '../../shared/paint/config.js';
import { PLACES, RANDOM } from '../../shared/places/index.js';
import { RULES as BOMB, LEVELS } from '../../shared/bomb/config.js';
import { TOYS } from '../../shared/bomb/cast.js';
import { levelLine } from './levels.js';
import { CARS } from '../net/cars.js';
import { armPic, LINES } from '../paint/pics.js';
import { MODES, STAR } from './modes.js';
import { personPic } from './people.js';
import { createPages, el, placePicker, radios, row } from './pages.js';

const SKILL = { easy: 0.15, medium: 0.5, hard: 0.9 }, LEVEL = words(() => ({ easy: T('سهل'), medium: T('وسط'), hard: T('صعب') })), BOTS = [1, 2, 3, 4, 5], ids = l => l.map(x => x.id);
export const minutes = (b, v) => { b.textContent = T`${v} د`; b.setAttribute('aria-label', T`${v} دقايق`); }, laps = (b, v) => { b.textContent = v; b.setAttribute('aria-label', v === 2 ? T('لفتين') : T`${v} لفات`); };
const named = names => (b, v) => { b.textContent = names[v] ?? v; }, tile = (b, src, name) => { b.append(el('img', { src, alt: '', draggable: false }), el('b', { textContent: name })); b.setAttribute('aria-label', name); };
export const armTile = (b, w) => { const pic = el('i'); armPic(pic, w); b.append(pic, el('b', { textContent: ARMS[w].name })); b.setAttribute('aria-label', T`${ARMS[w].name}، ${LINES[w]}`); };

// The choices of one mode, remembered on this device
function memory(key, lists, first) {
  const now = { ...first }, draws = []; try { const s = JSON.parse(localStorage.getItem(key)) || {}; for (const k in lists) if (lists[k].includes(s[k])) now[k] = s[k]; } catch { /* private mode, or something odd was saved */ }
  const draw = () => draws.forEach(f => f()), set = (k, v) => { now[k] = v; try { localStorage.setItem(key, JSON.stringify(now)); } catch { /* private mode */ } draw(); };
  return { now, draws, draw, set, pick(k, label, fill, className = 'pick') { const r = radios({ label, className, items: lists[k], fill, get: () => now[k], set: v => set(k, v) }); draws.push(() => r.draw()); return r; }, places(k, kind) { const r = placePicker(kind, { get: () => now[k], set: v => set(k, v) }); draws.push(() => r.draw()); return r; } };
}
// The big picture of the picked one, with a small jump when it changes
function hero() {
  const img = el('img', { alt: '', draggable: false }), name = el('b'), art = el('div', { className: 'art' }); art.innerHTML = STAR; art.append(img); let last = '';
  return { box: el('div', { className: 'hero' }, art, name), draw(src, text) { name.textContent = text; if (src === last) return; if (last && !matchMedia('(prefers-reduced-motion:reduce)').matches) img.animate?.([{ transform: 'translateY(7%) scale(.92)', opacity: 0.2 }, { transform: 'scale(1.03)', opacity: 1, offset: 0.65 }, { transform: 'none' }], { duration: 240, easing: 'ease-out' }); img.src = last = src; } };
}

export function createSoloMenu({ onRace, onWar, onPaint, onBomb, onBack }) {
  const all = {}, redraws = []; onLang(() => redraws.forEach(f => f()));
  const make = (id, m, place, rules, who, picked, extra, goText, go) => {
    redraws.push(m.draw); const h = hero(); m.draws.push(() => h.draw(...picked()));
    all[id] = createPages({ className: `solo-${id}`, label: T`${MODES.find(x => x.id === id).name} وحدك`, title: MODES.find(x => x.id === id).name, goText, onExit: () => onBack(), onGo: go, pages: [
      { name: T('القواعد'), focus: place.focus, body: el('div', { className: 'p-rules' }, place.box, el('div', { className: 'card rules' }, ...rules)) },
      { name: id === 'race' ? T('السيارة') : T('الشخصية'), focus: who.focus, body: el('div', { className: 'p-who' + (extra ? ' with-arms' : '') }, h.box, who.box, extra) }] }); m.draw();
  };
  { const m = memory('qaquo-solo-race', { track: [...ids(PLACES.race), RANDOM.id], laps: CFG.lapChoices, bots: BOTS, kart: ids(CARS) }, { track: PLACES.race[0].id, laps: CFG.laps, bots: 5, kart: CARS[0].id }), name = id => CARS.find(c => c.id === id).name;
    make('race', m, m.places('track', 'race'), [row(T('اللفات'), m.pick('laps', T('كم لفة'), laps).box), row(T('الخصوم'), m.pick('bots', T('كم سيارة كمبيوتر'), named({})).box)],
      m.pick('kart', T('سيارتك'), (b, v) => tile(b, personPic('race', v), name(v)), 'who-grid cars-grid'), () => [personPic('race', m.now.kart), name(m.now.kart)], null, T('ابدي السباق'), () => onRace({ ...m.now })); }
  { const m = memory('qaquo-solo-war', { char: ids(CHARACTERS), mode: RULES.modes, arena: [...ids(PLACES.war), RANDOM.id], minutes: RULES.minutes, bots: BOTS, level: Object.keys(SKILL) }, { char: 0, mode: 'ffa', arena: PLACES.war[0].id, minutes: 3, bots: 5, level: 'medium' });
    make('war', m, m.places('arena', 'war'), [m.pick('mode', T('شلون تلعبون'), named({ ffa: T('كل واحد ضد الكل'), teams: T('فريقين') }), 'pick seg').box, row(T('الوقت'), m.pick('minutes', T('الوقت بالدقايق'), minutes).box), row(T('الخصوم'), m.pick('bots', T('كم لاعب كمبيوتر'), named({})).box), row(T('الصعوبة'), m.pick('level', T('الصعوبة'), named(LEVEL)).box)],
      m.pick('char', T('شخصيتك'), (b, v) => tile(b, personPic('war', CHARACTERS[v].key), CHARACTERS[v].name), 'who-grid'), () => [personPic('war', CHARACTERS[m.now.char].key), CHARACTERS[m.now.char].name], null, T('ابدي الحرب'), () => { const { level, ...o } = m.now; onWar({ ...o, skill: SKILL[level] }); }); }
  { const m = memory('qaquo-solo-paint', { char: ids(PAINTERS), weapon: ids(ARMS), map: [...ids(PLACES.paint), RANDOM.id], minutes: PAINT.minutes, size: PAINT.sizes, level: Object.keys(SKILL) }, { char: 0, weapon: 0, map: PLACES.paint[0].id, minutes: PAINT.defaultMinutes, size: PAINT.defaultSize, level: 'medium' });
    const line = el('p', { className: 'arm-line', 'aria-hidden': 'true' }); m.draws.push(() => { line.textContent = LINES[m.now.weapon]; });
    make('paint', m, m.places('map', 'paint'), [row(T('الوقت'), m.pick('minutes', T('الوقت بالدقايق'), minutes).box), row(T('الفريق'), m.pick('size', T('كم لاعب بكل فريق'), (b, v) => { b.textContent = T`${v} ضد ${v}`; }).box), row(T('الصعوبة'), m.pick('level', T('الصعوبة'), named(LEVEL)).box)],
      m.pick('char', T('شخصيتك'), (b, v) => tile(b, personPic('paint', PAINTERS[v].key), PAINTERS[v].name), 'who-grid four'), () => [personPic('paint', PAINTERS[m.now.char].key), PAINTERS[m.now.char].name],
      el('div', { className: 'card arms-card' }, m.pick('weapon', T('سلاحك'), armTile, 'arm-grid').box, line), T('ابدي الصبغ'), () => { const { level, ...o } = m.now; onPaint({ ...o, skill: SKILL[level] }); }); }
  // The bomb: every round played to its end makes the next one a level harder, and one may go back down here
  { const m = memory('qaquo-solo-bomb', { char: ids(TOYS), yard: [...ids(PLACES.bomb), RANDOM.id], bots: BOMB.bots, level: ids(LEVELS) }, { char: 0, yard: PLACES.bomb[0].id, bots: BOMB.defaultBots, level: 1 });
    const line = el('p', { className: 'level-line', role: 'status' }); m.draws.push(() => { line.textContent = levelLine(m.now.level, m.now.bots + 1); });
    make('bomb', m, m.places('yard', 'bomb'), [el('p', { className: 'how', textContent: T('اللي تنفجر القنبلة بإيده يخسر، والباقي كلهم يفوزون.') }), row(T('الخصوم'), m.pick('bots', T('كم لاعب كمبيوتر'), words({})).box), row(T('المستوى'), m.pick('level', T('المستوى'), words({})).box), line],
      m.pick('char', T('شخصيتك'), (b, v) => tile(b, personPic('bomb', TOYS[v].key), TOYS[v].name), 'who-grid'), () => [personPic('bomb', TOYS[m.now.char].key), TOYS[m.now.char].name], null, T('ابدي الجولة'), () => onBomb({ ...m.now, onLevel: v => m.set('level', v) })); }

  const root = el('div', { className: 'qq solo-page', hidden: true }, ...Object.values(all).map(p => p.root)); document.body.append(root); let on = 'war';
  addEventListener('keydown', e => { if (e.code !== 'Escape' || e.repeat || root.hidden || e.defaultPrevented) return; e.preventDefault(); all[on].back(); });
  return { root, show(which = 'war', page = 0) { on = which; root.hidden = false; for (const [k, p] of Object.entries(all)) p.root.hidden = k !== which; root.dataset.wash = which; all[which].show(page); }, back: () => all[on].back(), hide() { root.hidden = true; }, get page() { return all[on].step; } };
}
