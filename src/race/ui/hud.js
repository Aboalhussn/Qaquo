// Race HUD, menu, results and pause over the canvas.
// createHud({ root, lang, on, track, karts, thumbs, touch })
//   on     { start({ kart, laps }), rematch(), quit(), lang(l), pause(bool) }
//   track  track.data (x, z, N, tx, tz) for the minimap
//   karts  { id: { name: { ar, en }, driver: { ar, en }, color } }   thumbs { id: url or canvas }
// cell: one person's part of a divided screen: place(rect, W, H) says where; no pause, no keys, and a card when they are done
// show('menu', { kart, laps }) | show('race') | show('results', { state, localId }) | show('none')
import { css, el, flash, inkOn, play, setClass, setStyle, setText, touchDevice } from './dom.js';
import { changeLang, dirOf, getLang, onLang, pick, savedLang, t, time } from './i18n.js';
import { ITEM, star, UI } from './icons.js';
import { createItemSlot, feedItemSlots } from './itemSlot.js';
import { createMinimap } from './minimap.js';
import { menuScreen, pauseIcon, pauseScreen, resultKey, resultsScreen } from './screens.js';
import { addStyle } from './style.js';
import { getView, onView, toggleView } from '../../view.js';

const COUNT = { 3: ['#f0202c', '#fffaf0'], 2: ['#ff7a1a', '#1b2140'], 1: ['#ffc21a', '#1b2140'], 0: ['#7fd12b', '#1b2140'] };

export function createHud({ root = document.body, lang, on = {}, track = null, karts = {}, thumbs = {}, cell = false, touch = !cell && touchDevice() } = {}) {
  addStyle();
  if (!savedLang() && lang) changeLang(lang, false);
  const ctx = { on, karts, thumbs, nameOf: k => pick(k.name) || pick(karts[k.kart]?.name) };
  const colorOf = id => css(karts[id]?.color);
  const wrap = el('div', cell ? 'qr qr-cell' : 'qr', '', root), race = el('div', `qr-race${touch ? ' is-touch' : ''}`, '', wrap);
  race.hidden = true;

  const top = el('div', 'qr-top', '', race);
  const id = el('div', 'qr-id', '', top), pos = el('div', 'qr-pos', '<b></b><small></small>', id), [posN, posOf] = pos.children;
  const info = el('div', 'qr-info', '<div class="qr-lap"><span></span><span class="num"></span></div><div class="qr-time"><span class="num"></span></div>', id);
  const [lapWord, lapN] = info.children[0].children, clock = info.children[1].children[0];
  const side = el('div', 'qr-side', '', top), mapBox = el('div', 'qr-mapbox', '', side);
  const map = track ? createMinimap(mapBox, track) : null;
  const speed = el('div', 'qr-speed', '<span class="num"></span><span></span>', mapBox), [speedN, speedU] = speed.children;
  const tools = cell ? null : el('div', 'qr-tools', '', side), pauseB = cell ? null : el('button', 'qr-pause', pauseIcon, tools);
  const viewB = cell ? null : el('button', 'qr-pause qr-view', '', tools), eyeMark = () => { viewB.innerHTML = `${UI[getView() === 'first' ? 'third' : 'first']}<kbd>V</kbd>`; };
  const itemBox = el('div', 'qr-itembox', '', race), slot = createItemSlot(itemBox, { own: cell }), feedSlot = cell ? slot.set : feedItemSlots;
  if (!cell) el('kbd', '', 'E', itemBox);
  const plate = cell ? el('div', 'qr-plate', '<i></i><b></b>', race) : null, done = cell ? el('div', 'qr-done', `<div>${star('qr-star')}<b class="num"></b></div><h2></h2><p></p>`, race) : null; let over = false;

  const count = el('div', 'qr-mid qr-count', `<div>${star('qr-star')}<b></b></div>`, race).firstChild, countN = count.lastChild;
  const feed = el('div', 'qr-mid qr-feed', '<div role="status"><i></i><span></span><em></em></div>', race).firstChild, [feedI, feedT, feedE] = feed.children;
  const wrong = el('div', 'qr-mid qr-wrong', `<div class="qr-slab"><i>${UI.uturn}</i><div><b></b><span></span></div></div>`, race), wrongT = wrong.querySelector('b'), wrongS = wrong.querySelector('span');
  const banner = el('div', 'qr-mid qr-banner', '<div class="qr-slab" role="status"><b></b><span></span></div>', race).firstChild, [bannerT, bannerS] = banner.children;

  let screen = 'none', panel = null, paused = null, last = null, lastId = null, lastKey = '';
  let place = 0, countShown = null, prevClock = null, wrongFor = 0, choice = {};

  const say = (icon, text, extra = '', ms = 1900, num = false) => {
    feedI.innerHTML = icon ? ITEM[icon] : ''; feedT.textContent = text; feedE.textContent = extra; feedE.className = num ? 'num' : '';
    flash(feed, ms, 'translateY(-60%)', 'translateY(-60%)');
  };
  const shout = (title, sub, color, ms = 1700) => {
    bannerT.textContent = title; bannerS.textContent = sub; banner.style.setProperty('--c', color); banner.style.setProperty('--ct', inkOn(color));
    flash(banner, ms, 'translateX(-60%) scale(.8)', 'translateX(60%) scale(.8)');
  };
  const showCount = n => {
    countShown = n; countN.textContent = n || t('go'); count.classList.toggle('is-go', !n);
    count.style.setProperty('--c', COUNT[n][0]); count.style.setProperty('--ct', COUNT[n][1]);
    play(count, n ? [
      { opacity: 0, transform: 'scale(2.1) rotate(-50deg)', easing: 'cubic-bezier(.2,.7,.3,1)' }, { opacity: 1, transform: 'scale(.9) rotate(4deg)', offset: 0.2 },
      { opacity: 1, transform: 'none', offset: 0.32 }, { opacity: 1, transform: 'none', offset: 0.78, easing: 'ease-in' }, { opacity: 0, transform: 'scale(.5)' }]
      : [{ opacity: 1, transform: 'scale(.4) rotate(-45deg)', easing: 'cubic-bezier(.2,.8,.3,1)' }, { opacity: 1, transform: 'scale(1.15)', offset: 0.22 },
        { opacity: 1, transform: 'none', offset: 0.34 }, { opacity: 1, transform: 'none', offset: 0.7, easing: 'ease-in' }, { opacity: 0, transform: 'scale(1.7)' }], { duration: 950 });
  };

  function hear(events, state, me) {
    const who = i => { const k = state.karts.find(q => q.id === i); return k ? ctx.nameOf(k) : ''; };
    let slowed = false;
    for (const e of events) {
      const mine = e.kart === me.id, byMe = e.by != null && e.by === me.id;
      if (mine) switch (e.type) {
        case 'spin': say('bomb', byMe ? t('bombOwn') : e.by != null ? t('bombBy', { name: who(e.by) }) : t('bombAny')); break;
        case 'slow': say('slow', e.by != null ? t('slowBy', { name: who(e.by) }) : t('slowAny')); break;
        case 'shieldBreak': say('shield', t('shieldSaved')); break;
        case 'rocket': shout(t('rocket'), '', '#ff7a1a', 1300); break;
        case 'stall': shout(t('stall'), t('stallSub'), '#8b4dff', 1700); break;
        case 'lap': if (!me.finished) say('', `${t('lap')} ${e.lap}`, time(e.time) + (e.lap > 1 && me.bestLap != null && e.time <= me.bestLap + 1e-6 ? `  ${t('bestLapNow')}` : ''), 2600); break;
        case 'finalLap': shout(t('finalLap'), '', '#ffc21a', 2000); break;
        case 'finish': if (!cell) shout(t('finished'), t('place', { n: e.place ?? me.place }), css(karts[me.kart]?.color), 2600); break;
      } else if (byMe) {
        if (e.type === 'spin') say('bomb', t('youHit', { name: who(e.kart) }));
        else if (e.type === 'shieldBreak') say('shield', t('shieldOther', { name: who(e.kart) }));
        else if (e.type === 'slow') slowed = true;
      }
    }
    if (slowed) say('slow', t('youSlowed'));
  }

  function update(state, localId, dt = 0, events = []) {
    last = state; lastId = localId;
    if (screen === 'results') { const k = resultKey(state); if (k !== lastKey) openResults(false); return; }
    if (screen !== 'race') return;
    const me = state.karts.find(k => k.id === localId);
    if (!me) return;

    // Read from the clock, so a dropped event cannot lose a number.
    const c = state.clock;
    if (c < 0) { const n = Math.ceil(-c); if (n <= 3 && n !== countShown) showCount(n); }
    else if (prevClock !== null && prevClock < 0) showCount(0);
    else if (c > 0) countShown = null;
    prevClock = c;

    setStyle(race, '--kc', colorOf(me.kart)); setStyle(race, '--kt', inkOn(colorOf(me.kart)));
    if (me.place !== place) {
      const up = me.place < place;
      if (place && c > 0.5) play(posN, [{ transform: `translateY(${up ? 45 : -45}%) scale(.7)`, opacity: 0.2 }, { transform: 'scale(1.22)', opacity: 1, offset: 0.5 }, { transform: 'none' }], { duration: 320, easing: 'ease-out' });
      place = me.place; setText(posN, String(place));
    }
    setText(posOf, `/${state.karts.length}`);
    setText(lapN, `${Math.min(state.laps, Math.max(1, me.lap + 1))}/${state.laps}`);
    setText(clock, time(me.finishTime ?? Math.max(0, c), me.finishTime != null ? 2 : 1)); // tenths while running: 10 writes a second
    setText(speedN, String(Math.round(Math.abs(me.speed) * 3.6 / 2) * 2));
    map?.update(state.karts, localId, colorOf);
    feedSlot(me.held, me.roulette);
    if (cell) {
      setText(plate.lastChild, ctx.nameOf(me)); if (me.finished) { setText(done.firstChild.lastChild, String(me.place)); setText(done.lastChild, state.phase === 'finished' || state.karts.every(k => k.cpu || k.finished) ? '' : t('waiting')); }
      if (over !== me.finished) { over = me.finished; setClass(race, 'is-over', over); if (over) play(done.firstChild, [{ transform: 'scale(0) rotate(-140deg)' }, { transform: 'scale(1.15) rotate(8deg)', offset: 0.7 }, { transform: 'none' }], { duration: 520, easing: 'ease-out' }); }
    }
    wrongFor = me.wrongWay && !me.finished && !me.respawn ? wrongFor + dt : 0;
    setClass(wrong, 'is-on', wrongFor > 0);
    if (events?.length) hear(events, state, me);
  }

  function openResults(animate) {
    if (!last) return;
    // keep keyboard focus when only the numbers changed
    const f = panel ? [...panel.el.querySelectorAll('button')].indexOf(document.activeElement) : -1;
    panel?.dispose(); lastKey = resultKey(last);
    panel = resultsScreen(ctx, last, lastId, animate); wrap.append(panel.el);
    if (f >= 0) panel.el.querySelectorAll('button')[f].focus();
  }
  function closePause(tell) { if (!paused) return; paused.dispose(); paused = null; if (tell) on.pause?.(false); }
  function openPause() {
    if (screen !== 'race' || paused) return;
    paused = pauseScreen(ctx, () => closePause(true), () => { closePause(false); on.quit?.(); });
    wrap.append(paused.el); if (!touch) paused.focus();
    on.pause?.(true);
  }

  function show(next, data = {}) {
    closePause(false); panel?.dispose(); panel = null;
    if (data?.state) { last = data.state; lastId = data.localId ?? lastId; }
    screen = next; race.hidden = next !== 'race';
    if (next === 'race') {
      place = 0; countShown = prevClock = null; wrongFor = 0; setClass(wrong, 'is-on', false);
      for (const e of [feed, banner, count]) e._a?.cancel();
      feedSlot(null, 0); if (!cell) document.activeElement?.blur?.();
    } else if (next === 'menu') { Object.assign(choice, data); panel = menuScreen(ctx, choice); wrap.append(panel.el); }
    else if (next === 'results') openResults(true);
  }

  function words() {
    wrap.dir = dirOf(); wrap.lang = getLang();
    lapWord.textContent = t('lap'); speedU.textContent = t('kmh'); wrongT.textContent = t('wrongWay'); wrongS.textContent = t('wrongWaySub');
    pauseB?.setAttribute('aria-label', t('pauseHint')); viewB?.setAttribute('aria-label', t('view')); if (done) done.children[1].textContent = t('finished');
    if (screen === 'menu') { panel?.dispose(); panel = menuScreen(ctx, choice); wrap.append(panel.el); }
    if (screen === 'results') openResults(false);
    if (paused) { paused.dispose(); paused = null; paused = pauseScreen(ctx, () => closePause(true), () => { closePause(false); on.quit?.(); }); wrap.append(paused.el); }
  }

  const key = e => {
    if (e.code === 'KeyV' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && screen === 'race' && !paused && !e.target?.closest?.('input,textarea,select,[contenteditable]')) return toggleView();
    if (e.code === 'Escape' && !e.repeat && screen === 'race') { paused ? closePause(true) : openPause(); e.preventDefault(); }
  };
  const away = () => { if (document.hidden) openPause(); };
  if (!cell) { pauseB.onclick = openPause; viewB.onclick = () => { toggleView(); viewB.blur(); }; eyeMark(); addEventListener('keydown', key); document.addEventListener('visibilitychange', away); }
  const off = onLang(words), offView = cell ? null : onView(v => { eyeMark(); if (screen === 'race') say('', t(v)); });
  words();

  return {
    update, show,
    place(q, W, H) { const w = q.w * W, h = q.h * H; wrap.style.cssText = `left:${q.x * 100}%;top:${q.y * 100}%;width:${q.w * 100}%;height:${q.h * 100}%;--qu:${(0.94 * Math.max(0.6, Math.min(0.5 + h / 720, 0.5 + w / 1480, w / 400, 2))).toFixed(3)}px`; },
    setLang(l) { changeLang(l); },
    setThumbs(th) { ctx.thumbs = th; if (screen === 'menu' || screen === 'results') words(); },
    get paused() { return !!paused; },
    dispose() {
      off(); offView?.(); closePause(false); panel?.dispose(); slot.dispose(); wrap.remove();
      removeEventListener('keydown', key); document.removeEventListener('visibilitychange', away);
    },
  };
}
