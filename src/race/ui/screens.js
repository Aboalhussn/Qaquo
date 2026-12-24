// Menu, results and pause. Built when shown or when the language changes; they cost nothing during the race.
import { css, el, inkOn, play } from './dom.js';
import { changeLang, getLang, pick, t, time } from './i18n.js';
import { kartPicture, star, UI } from './icons.js';
import { hasMusic, musicOn, setMusic } from '../../app/music.js';

const LAPS = [2, 3, 5];
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const flood = (e, color) => { e.style.setProperty('--kc', css(color)); e.style.setProperty('--kt', inkOn(color)); };

export function picture(ctx, id) {
  let p = ctx.thumbs?.[id];
  if (p instanceof HTMLCanvasElement) p = ctx.thumbs[id] = p.toDataURL();
  return p ? `<img src="${esc(p)}" alt="" draggable="false">` : kartPicture(css(ctx.karts[id]?.color));
}
const langButton = (parent, ctx) => {
  const b = el('button', 'qr-lang', t('other'), parent);
  b.setAttribute('aria-label', t('otherHint')); b.lang = getLang() === 'ar' ? 'en' : 'ar';
  b.onclick = () => { changeLang(b.lang); ctx.on.lang?.(getLang()); };
};
// One choice out of several: arrow keys move, as in a native radio group.
function radios(box, label, items, value, make, change) {
  box.setAttribute('role', 'radiogroup'); box.setAttribute('aria-label', label);
  const all = items.map(v => { const b = make(v); b.setAttribute('role', 'radio'); b.onclick = () => set(v, false); return b; });
  const mark = () => all.forEach((b, i) => { b.setAttribute('aria-checked', items[i] === value); b.tabIndex = items[i] === value ? 0 : -1; });
  const set = (v, focus) => { if (v !== value) { value = v; mark(); change(v); } if (focus) all[items.indexOf(v)].focus(); };
  mark();
  return { step(n, focus = true) { const i = items.indexOf(value) + n; if (i >= 0 && i < items.length) set(items[i], focus); } };
}

export function menuScreen(ctx, choice) {
  const root = el('section', 'qr-screen qr-menu'), ids = Object.keys(ctx.karts);
  if (!ids.includes(choice.kart)) choice.kart = ids[0];
  if (!LAPS.includes(choice.laps)) choice.laps = 3;
  const head = el('header', '', `<div class="qr-word" lang="ar">قاقو</div><h2>${t('pickKart')}</h2>`, root);
  el('button', 'qr-lang qr-back', t('back'), head).onclick = () => ctx.on.quit?.();
  langButton(head, ctx);
  const picks = el('div', 'qr-picks', '', root), stage = el('div', 'qr-stage', star('qr-fill'), root);
  const pic = el('div', 'qr-pic', '', stage), name = el('h3', '', '', stage), driver = el('p', 'qr-driver', '', stage);
  el('p', 'qr-note', t('sameSpeed'), stage);
  const foot = el('footer', '', '', root), laps = el('div', 'qr-laps', `<span>${t('laps')}</span>`, foot);

  const paint = first => {
    const k = ctx.karts[choice.kart];
    if (!k) return;
    flood(root, k.color);
    pic.innerHTML = picture(ctx, choice.kart); name.textContent = pick(k.name); driver.textContent = pick(k.driver);
    if (!first) play(pic, [{ transform: 'translateX(-14%)', opacity: 0 }, { transform: 'translateX(3%)', opacity: 1, offset: 0.7 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'ease-out' });
  };
  const karts = radios(picks, t('pickKart'), ids, choice.kart, id => {
    const b = el('button', 'qr-pick', `<span class="qr-pic">${picture(ctx, id)}</span><b>${esc(pick(ctx.karts[id].name))}<small>${esc(pick(ctx.karts[id].driver))}</small></b>`, picks);
    b.style.setProperty('--pc', css(ctx.karts[id].color));
    return b;
  }, id => { choice.kart = id; paint(); });
  const lapRow = radios(el('div', '', '', laps), t('laps'), LAPS, choice.laps, n => el('button', 'num', String(n), laps.lastChild), n => { choice.laps = n; });
  const go = el('button', 'qr-btn is-main qr-start', `${star('qr-star')}<span>${t('start')}</span>`, foot);
  go.onclick = () => ctx.on.start?.({ kart: choice.kart, laps: choice.laps });
  paint(true);

  const key = e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target.closest?.('input,textarea,select')) return;
    const rtl = getLang() === 'ar' ? -1 : 1, inLaps = laps.contains(e.target);
    const n = { ArrowRight: rtl, ArrowLeft: -rtl, ArrowDown: inLaps ? 1 : 3, ArrowUp: inLaps ? -1 : -3 }[e.code];
    if (n) { (inLaps ? lapRow : karts).step(n); e.preventDefault(); }
    else if (e.code === 'Enter' && !e.repeat && !(e.target.closest?.('.qr-lang,.qr-start'))) { e.preventDefault(); go.click(); }
  };
  addEventListener('keydown', key);
  return { el: root, dispose: () => { removeEventListener('keydown', key); root.remove(); } };
}

// Rows from state.karts, the one place that always has everything.
export const resultKey = state => state.phase + state.karts.map(k => `${k.id}${k.place}${k.finished}${k.finishTime}${k.bestLap}`).join();
export function resultsScreen(ctx, state, localId, animate) {
  const root = el('section', 'qr-screen qr-results');
  const rows = [...state.karts].sort((a, b) => a.place - b.place), me = rows.find(k => k.id === localId);
  flood(root, ctx.karts[me?.kart]?.color ?? '#28b4ff');
  const best = Math.min(...rows.map(k => k.bestLap ?? Infinity));
  const mine = el('div', 'qr-mine', me ? `<div>${star('qr-star')}<b class="num">${me.place}</b></div><h2>${esc(pick(ctx.karts[me.kart]?.name))}</h2>` : '', root);
  const over = state.phase === 'finished';
  const table = el('table', 'qr-table', `<caption hidden>${t('results')}</caption><colgroup><col style="width:11%"><col><col style="width:23%"><col style="width:21%"></colgroup>
    <thead><tr><th></th><th>${t('results')}</th><th>${t('time')}</th><th>${t('bestLap')}</th></tr></thead><tbody>${rows.map(k => `<tr class="${k === me ? 'me' : ''}">
      <td><span class="num">${k.place}</span></td>
      <td><span class="chip">${picture(ctx, k.kart)}</span><bdi>${esc(ctx.nameOf(k))}</bdi>${k === me ? `<span class="tag">${t('you')}</span>` : ''}</td>
      <td>${k.finishTime != null ? `<span class="num">${time(k.finishTime)}</span>` : `<span class="muted">${t(over ? 'dnf' : 'racing')}</span>`}</td>
      <td>${k.bestLap != null ? `<span class="num${k.bestLap === best ? ' fast' : ''}">${time(k.bestLap)}</span>` : ''}</td></tr>`).join('')}</tbody>`, root);
  const foot = el('footer', '', '', root);
  el('button', 'qr-btn is-plain', t('change'), foot).onclick = () => ctx.on.quit?.();
  el('button', 'qr-btn is-main', `${star('qr-star')}<span>${t('rematch')}</span>`, foot).onclick = () => ctx.on.rematch?.();
  if (animate) {
    if (me) play(mine.firstChild, [{ transform: 'scale(0) rotate(-140deg)' }, { transform: 'scale(1.15) rotate(8deg)', offset: 0.7 }, { transform: 'none' }], { duration: 520, easing: 'ease-out' });
    const from = getLang() === 'ar' ? '-12%' : '12%';
    [...table.tBodies[0].rows].forEach((r, i) => play(r, [{ opacity: 0, transform: `translateX(${from})` }, { opacity: 1, transform: 'none' }], { duration: 260, delay: 60 * i, fill: 'backwards', easing: 'ease-out' }));
  }
  return { el: root, dispose: () => root.remove() };
}

export function pauseScreen(ctx, resume, quit) {
  const root = el('section', 'qr-screen qr-paused', `<h2>${t('pause')}</h2>`);
  root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', t('pause'));
  const b = el('button', 'qr-btn is-main', t('resume'), root); b.onclick = resume;
  el('button', 'qr-btn is-plain', t('quit'), root).onclick = quit;
  if (ctx.on.mute) { // one switch for both modes, and one for the music in the whole game
    const row = el('div', '', '', root); row.style.cssText = 'display:flex;justify-content:center;gap:4px;white-space:nowrap';
    const m = el('button', 'qr-lang qr-sound', '', row), n = hasMusic() ? el('button', 'qr-lang qr-music', '', row) : null;
    const draw = () => { m.textContent = t(ctx.on.muted() ? 'soundOn' : 'soundOff'); if (n) n.textContent = t(musicOn() ? 'musicOff' : 'musicOn'); };
    m.onclick = () => { ctx.on.mute(!ctx.on.muted()); draw(); }; if (n) n.onclick = () => { setMusic(!musicOn()); ctx.on.mute(ctx.on.muted()); draw(); }; draw();
  }
  langButton(root, ctx);
  return { el: root, focus: () => b.focus({ preventScroll: true }), dispose: () => root.remove() };
}
export const pauseIcon = UI.pause;
