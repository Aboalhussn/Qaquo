// Playing alone: race or war, then the choices for a war against the computer. A race alone uses the race's own menu.
// createSoloMenu({ onRace, onWar, onBack }) -> { show('pick' | 'war'), hide(), root }; onWar({ char, mode, arena, minutes, bots, skill })
import '../net/lobby.css';
import './solo.css';
import { RULES, ARENAS, CHARACTERS } from '../../shared/battle/config.js';
import { face } from '../net/faces.js';
import racePic from './pic-race.webp';
import warPic from './pic-war.webp';

const KEY = 'qaquo-solo-war', SKILL = { easy: 0.15, medium: 0.5, hard: 0.9 };
const el = (tag, o = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(o)) k in e ? (e[k] = v) : e.setAttribute(k, v); e.append(...kids); return e; };

export function createSoloMenu({ onRace, onWar, onBack }) {
  const LISTS = { char: CHARACTERS.map(c => c.id), mode: RULES.modes, arena: Object.keys(ARENAS), minutes: RULES.minutes, bots: [1, 2, 3, 4, 5], level: Object.keys(SKILL) };
  const now = { char: 0, mode: 'ffa', arena: 'city', minutes: 3, bots: 5, level: 'medium' };
  try { const s = JSON.parse(localStorage.getItem(KEY)) || {}; for (const k in LISTS) if (LISTS[k].includes(s[k])) now[k] = s[k]; } catch { /* private mode, or something odd was saved */ }
  const draws = [], set = (k, v) => { now[k] = v; try { localStorage.setItem(KEY, JSON.stringify(now)); } catch { /* private mode */ } draws.forEach(f => f()); };

  // race or war
  const tile = (cls, name, text, pic, go) => el('button', { type: 'button', className: 'tile ' + cls, onclick: go }, el('img', { src: pic, alt: '', draggable: false }), el('span', {}, el('b', { textContent: name }), el('small', { textContent: text })));
  const head = (title, back) => el('header', {}, el('h2', { textContent: title }), el('button', { type: 'button', className: 'small', textContent: 'رجوع', onclick: back }));
  const pick = el('section', { className: 'solo-pick', tabIndex: -1, 'aria-label': 'العب وحدك' }, head('شتريد تلعب؟', () => onBack()),
    tile('t-race', 'سباق', 'ست سيارات تتسابق بالجزيرة', racePic, () => onRace()), tile('t-war', 'حرب', 'مشي ورمي بأسلحة كارتونية', warPic, () => show('war')));

  // the war's choices
  const group = (k, cls, label, name) => { const b = LISTS[k].map(v => el('button', { type: 'button', onclick: () => set(k, v) })); LISTS[k].forEach((v, i) => name(b[i], v)); draws.push(() => b.forEach((e, i) => e.setAttribute('aria-pressed', String(LISTS[k][i] === now[k])))); return el('div', { className: cls, role: 'group', 'aria-label': label }, ...b); };
  const text = names => (b, v) => { b.textContent = names[v] ?? v; }, row = (label, box) => el('div', { className: 'row' }, el('span', { textContent: label }), box);
  const charName = el('b'); draws.push(() => { charName.textContent = CHARACTERS[now.char].name; });
  const chars = group('char', 'solo-chars', 'شخصيتك', (b, v) => { b.innerHTML = face(CHARACTERS[v].key); b.title = CHARACTERS[v].name; b.setAttribute('aria-label', CHARACTERS[v].name); });
  const arena = el('select', { 'aria-label': 'المكان', onchange: () => { set('arena', arena.value); arena.blur(); } }, ...LISTS.arena.map(k => el('option', { value: k, textContent: ARENAS[k].name }))); draws.push(() => { arena.value = now.arena; });
  const start = el('button', { type: 'button', className: 'big go', textContent: 'ابدي الحرب', onclick: () => { const { level, ...o } = now; onWar({ ...o, skill: SKILL[level] }); } });
  const war = el('section', { className: 'solo-war', tabIndex: -1, 'aria-label': 'حرب وحدك' }, head('حرب ضد الكمبيوتر', () => show('pick')),
    el('div', { className: 'card' }, el('div', { className: 'who1' }, 'شخصيتك', charName), chars),
    el('div', { className: 'card' }, group('mode', 'pick seg', 'شلون تلعبون', text({ ffa: 'كل واحد ضد الكل', teams: 'فريقين' })), row('المكان', arena), row('الوقت', group('minutes', 'pick', 'الوقت بالدقايق', (b, v) => { b.textContent = `${v} د`; b.setAttribute('aria-label', `${v} دقايق`); })), row('الخصوم', group('bots', 'pick', 'كم لاعب كمبيوتر', text({}))), row('الصعوبة', group('level', 'pick', 'الصعوبة', text({ easy: 'سهل', medium: 'وسط', hard: 'صعب' })))), start);

  const root = el('div', { className: 'qq solo-page', hidden: true }, pick, war); document.body.append(root); draws.forEach(f => f());
  function show(page = 'pick') { root.hidden = false; pick.hidden = page !== 'pick'; war.hidden = page !== 'war'; root.scrollTop = 0; (page === 'war' ? war : pick).focus({ preventScroll: true }); }
  addEventListener('keydown', e => { if (e.code !== 'Escape' || e.repeat || root.hidden || e.defaultPrevented || e.target.tagName === 'SELECT') return; war.hidden ? onBack() : show('pick'); });
  return { root, show, hide() { root.hidden = true; } };
}
