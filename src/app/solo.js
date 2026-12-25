// Playing alone: the choices for a war or a paint match against the computer. The first screen picks the mode, and a race alone uses the race's own menu.
// createSoloMenu({ onWar, onPaint, onBack }) -> { show('war' | 'paint'), hide(), root }; onWar({ char, mode, arena, minutes, bots, skill }), onPaint({ char, weapon, minutes, size, skill })
import '../net/lobby.css';
import './solo.css';
import { RULES, ARENAS, CHARACTERS } from '../../shared/battle/config.js';
import { RULES as PAINT, WEAPONS as ARMS, PAINTERS } from '../../shared/paint/config.js';
import { armPic, LINES } from '../paint/pics.js';
import { face } from '../net/faces.js';
import { painterFace } from '../paint/people/faces.js';
import { MODES, STAR } from './modes.js';

const KEY = 'qaquo-solo-war', SKILL = { easy: 0.15, medium: 0.5, hard: 0.9 };
const el = (tag, o = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(o)) k in e ? (e[k] = v) : e.setAttribute(k, v); e.append(...kids); return e; };

export function createSoloMenu({ onWar, onPaint, onBack }) {
  const LISTS = { char: CHARACTERS.map(c => c.id), mode: RULES.modes, arena: Object.keys(ARENAS), minutes: RULES.minutes, bots: [1, 2, 3, 4, 5], level: Object.keys(SKILL) };
  const now = { char: 0, mode: 'ffa', arena: 'city', minutes: 3, bots: 5, level: 'medium' };
  try { const s = JSON.parse(localStorage.getItem(KEY)) || {}; for (const k in LISTS) if (LISTS[k].includes(s[k])) now[k] = s[k]; } catch { /* private mode, or something odd was saved */ }
  const draws = [], set = (k, v) => { now[k] = v; try { localStorage.setItem(KEY, JSON.stringify(now)); } catch { /* private mode */ } draws.forEach(f => f()); };

  // One page: title and back, the picture with the picked one's name, the choices, and the start button that never scrolls away
  const page = (id, cls, label, who, cards, go) => {
    const art = el('div', { className: 'art' }), m = MODES.find(x => x.id === id); art.innerHTML = `${STAR}<img src="${m.pic}" alt="" draggable="false">`; go.insertAdjacentHTML('afterbegin', STAR);
    return el('section', { className: cls, tabIndex: -1, 'aria-label': label }, el('header', {}, el('h2', { textContent: m.name }), el('button', { type: 'button', className: 'small', textContent: 'رجوع', onclick: () => onBack() })), el('div', { className: 'mid' }, el('div', { className: 'stage' }, art, who), ...cards), el('footer', {}, go));
  };
  // the war's choices
  const group = (k, cls, label, name) => { const b = LISTS[k].map(v => el('button', { type: 'button', onclick: () => set(k, v) })); LISTS[k].forEach((v, i) => name(b[i], v)); draws.push(() => b.forEach((e, i) => e.setAttribute('aria-pressed', String(LISTS[k][i] === now[k])))); return el('div', { className: cls, role: 'group', 'aria-label': label }, ...b); };
  const text = names => (b, v) => { b.textContent = names[v] ?? v; }, row = (label, box) => el('div', { className: 'row' }, el('span', { textContent: label }), box);
  const charName = el('b'), charFace = el('i'); draws.push(() => { charName.textContent = CHARACTERS[now.char].name; charFace.innerHTML = face(CHARACTERS[now.char].key); });
  const chars = group('char', 'solo-chars', 'شخصيتك', (b, v) => { b.innerHTML = face(CHARACTERS[v].key); b.title = CHARACTERS[v].name; b.setAttribute('aria-label', CHARACTERS[v].name); });
  const arena = el('select', { 'aria-label': 'المكان', onchange: () => { set('arena', arena.value); arena.blur(); } }, ...LISTS.arena.map(k => el('option', { value: k, textContent: ARENAS[k].name }))); draws.push(() => { arena.value = now.arena; });
  const start = el('button', { type: 'button', className: 'big go', textContent: 'ابدي الحرب', onclick: () => { const { level, ...o } = now; onWar({ ...o, skill: SKILL[level] }); } });
  const war = page('war', 'solo-war', 'حرب وحدك', el('div', { className: 'who1' }, charFace, charName), [
    el('div', { className: 'card' }, chars),
    el('div', { className: 'card' }, group('mode', 'pick seg', 'شلون تلعبون', text({ ffa: 'كل واحد ضد الكل', teams: 'فريقين' })), row('المكان', arena), row('الوقت', group('minutes', 'pick', 'الوقت بالدقايق', (b, v) => { b.textContent = `${v} د`; b.setAttribute('aria-label', `${v} دقايق`); })), row('الخصوم', group('bots', 'pick', 'كم لاعب كمبيوتر', text({}))), row('الصعوبة', group('level', 'pick', 'الصعوبة', text({ easy: 'سهل', medium: 'وسط', hard: 'صعب' }))))], start);

  // the paint match's choices, with a memory of their own
  function paintPage() {
    const KEY2 = 'qaquo-solo-paint', L = { char: PAINTERS.map(c => c.id), weapon: ARMS.map(w => w.id), minutes: PAINT.minutes, size: PAINT.sizes, level: LISTS.level }, my = { char: 0, weapon: 0, minutes: PAINT.defaultMinutes, size: PAINT.defaultSize, level: 'medium' }, redo = [];
    try { const s = JSON.parse(localStorage.getItem(KEY2)) || {}; for (const k in L) if (L[k].includes(s[k])) my[k] = s[k]; } catch { /* private mode, or something odd was saved */ }
    const put = (k, v) => { my[k] = v; try { localStorage.setItem(KEY2, JSON.stringify(my)); } catch { /* private mode */ } redo.forEach(f => f()); };
    const pick2 = (k, cls, label, fill) => { const b = L[k].map(v => { const e = el('button', { type: 'button', onclick: () => put(k, v) }); fill(e, v); return e; }); redo.push(() => b.forEach((e, i) => e.setAttribute('aria-pressed', String(L[k][i] === my[k])))); return el('div', { className: cls, role: 'group', 'aria-label': label }, ...b); };
    const who = el('b'), whoFace = el('i'); const hint = el('p', { className: 'hint', 'aria-hidden': 'true' }); redo.push(() => { who.textContent = PAINTERS[my.char].name; whoFace.innerHTML = painterFace(my.char); hint.textContent = LINES[my.weapon]; });
    const made = page('paint', 'solo-war solo-paint', 'صبغ وحدك', el('div', { className: 'who1' }, whoFace, who), [
      el('div', { className: 'card' }, pick2('char', 'solo-chars four', 'شخصيتك', (b, v) => { b.innerHTML = painterFace(v); b.title = PAINTERS[v].name; b.setAttribute('aria-label', PAINTERS[v].name); }),
        pick2('weapon', 'solo-arms', 'سلاحك', (b, v) => { const pic = el('i'); armPic(pic, v); b.append(pic, el('span', {}, el('b', { textContent: ARMS[v].name }), el('small', { textContent: LINES[v] }))); }), hint),
      el('div', { className: 'card' }, row('الوقت', pick2('minutes', 'pick', 'الوقت بالدقايق', (b, v) => { b.textContent = `${v} د`; b.setAttribute('aria-label', `${v} دقايق`); })), row('الفريق', pick2('size', 'pick', 'كم لاعب بكل فريق', (b, v) => { b.textContent = `${v} ضد ${v}`; })), row('الصعوبة', pick2('level', 'pick', 'الصعوبة', (b, v) => { b.textContent = { easy: 'سهل', medium: 'وسط', hard: 'صعب' }[v]; })))],
      el('button', { type: 'button', className: 'big go', textContent: 'ابدي الصبغ', onclick: () => { const { level, ...o } = my; onPaint({ ...o, skill: SKILL[level] }); } }));
    redo.forEach(f => f()); return made;
  }

  const paint = paintPage(); const root = el('div', { className: 'qq solo-page', hidden: true }, war, paint); document.body.append(root); draws.forEach(f => f());
  function show(which = 'war') { root.hidden = false; const now = which === 'paint' ? paint : war; war.hidden = now !== war; paint.hidden = now !== paint; root.dataset.wash = now === war ? 'war' : 'paint'; now.querySelector('.mid').scrollTop = 0; now.focus({ preventScroll: true }); }
  addEventListener('keydown', e => { if (e.code !== 'Escape' || e.repeat || root.hidden || e.defaultPrevented || e.target.tagName === 'SELECT') return; onBack(); });
  return { root, show, hide() { root.hidden = true; } };
}
