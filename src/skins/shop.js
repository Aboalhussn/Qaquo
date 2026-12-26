// The skin shop, opened from the start menu: chests, weapons, and people with their karts; every skin on a turning stand. (The shop for guns inside a war match is another thing: src/battle/shop.js.)
//   const shop = createSkinShop({ stage, wallet, quality, phone, onClose, onWear }) -> { root, show(tab), hide(), open, back(), update(dt), redraw(), dispose() }
// show('chests' | 'arms' | 'who'). It draws with the game's one renderer: stage.show(scene, camera) puts its room in place of the world. update(dt) every frame while open.
// back(): true when it went one step back inside (a window, the opening of a chest), false when it should close. onClose: its own back button at the first step. onWear({ kind, of, n }): something else is worn now.
import { T } from '../lang/index.js';
import '../net/lobby.css';
import './shop.css';
import { CHESTS, chest as chestOf, KINDS, skin, skinId, skinsOf, tierOf, TIERS } from '../../shared/skins/index.js';
import { CHARACTERS, WEAPONS as GUNS } from '../../shared/battle/config.js';
import { PAINTERS, WEAPONS as ARMS } from '../../shared/paint/config.js';
import { CARS } from '../net/cars.js';
import { createChest } from './chest.js';
import { beadIcon, chestIcon, present, SIGN, TIER_MARK, tierName } from './icons.js';
import { createOpening } from './opening.js';
import { skinPic } from './pics.js';
import { loadModel } from './pose.js';
import { createRoom } from './room.js';
import { isNew, markSeen, unseen } from './seen.js';
import { sound } from './sound.js';
export { present };

const el = (tag, o = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(o)) k in e ? (e[k] = v) : e.setAttribute(k, v); e.append(...kids.filter(k => k || k === 0)); return e; };
const icon = (html, cls = '') => { const i = el('i', { className: cls, 'aria-hidden': 'true' }); i.innerHTML = html; return i; }, beads = n => el('span', { className: 'sk-beads' }, icon(beadIcon()), el('b', { textContent: n }));
const TABS = { chests: [], arms: ['gun', 'arm'], who: ['hero', 'painter', 'racer'] }, ids = kind => Array.from({ length: KINDS[kind].count }, (_, i) => i);
const OWN = { gun: i => GUNS[i], hero: i => CHARACTERS[i], arm: i => ARMS[i], painter: i => PAINTERS[i], racer: i => CARS[i] }, nameOf = (kind, of) => T(OWN[kind](of).name);

export function createSkinShop({ stage, wallet, quality, phone = null, onClose = () => {}, onWear = () => {} }) {
  let room = null, opening = null, open = false, tab = 'chests', at = { chests: 'reed', arms: ['gun', 0, 0], who: ['hero', 0, 0] }, ask = 0, model = null, want = '', job = 0, held = null, turn = 0, idle = 0, pop = 1, chests = {}, box = null, odds = null, shownBeads = wallet.beads, count = 0, off = null, lastRect = '', back_ = null;
  const root = el('section', { className: 'qq sk', hidden: true, tabIndex: -1 }), top = el('header', { className: 'sk-top' }), side = el('div', { className: 'sk-side' }), view = el('div', { className: 'sk-view' }), spot = el('div', { className: 'sk-spot', 'aria-hidden': 'true' }), say = el('div', { className: 'sk-say' }), act = el('div', { className: 'sk-act' }), live = el('p', { className: 'sk-sr', role: 'status' }), page = el('div', { className: 'sk-page' }, top, side, view);
  view.append(spot, say, act); root.append(page, live); document.body.append(root);

  // ---- the pieces of the page. Everything is drawn again from the wallet: draw() after every change, so nothing can get out of step
  const price = (n, cls = '') => el('span', { className: 'sk-price ' + cls }, icon(beadIcon()), el('b', { textContent: n })), dot = () => el('span', { className: 'sk-dot', role: 'img', 'aria-label': T('جديد') });
  const tierTag = t => el('span', { className: `sk-tier t-${t.id}` }, icon(TIER_MARK[t.id]), el('span', { textContent: tierName(t) }));
  const newIn = kind => unseen(wallet).some(id => skin(id).kind === kind), many = () => Object.values(wallet.chests).reduce((a, n) => a + n, 0);
  function drawTop() {
    const b = el('button', { type: 'button', className: 'sk-back', 'aria-label': T('رجوع'), onclick: () => { api.back() || onClose(); } }, icon(SIGN.back), el('span', { textContent: T('رجوع') }));
    const names = { chests: T('الصناديق'), arms: T('الأسلحة'), who: T('الشخصيات') }, signs = { chests: SIGN.chest, arms: SIGN.arm, who: SIGN.who };
    const tabs = Object.keys(TABS).map(t => { const fresh = t === 'chests' ? many() > 0 : TABS[t].some(newIn), q = el('button', { type: 'button', role: 'tab', id: `sk-tab-${t}`, 'aria-selected': String(t === tab), tabIndex: t === tab ? 0 : -1, onclick: () => pick(t) }, icon(signs[t]), el('span', { textContent: names[t] })); if (t === 'chests' && many()) q.append(el('b', { className: 'sk-n', textContent: many(), 'aria-label': T`${many()} صناديق ما مفتوحة` })); else if (fresh) q.append(dot()); return q; });
    const n = wallet.next, way = el('div', { className: 'sk-way', role: 'img', 'aria-label': T`الصندوق الجاي: ${T(chestOf(n.chest).name)}، ${n.points} من ${n.of} نقاط`, title: T('كل مباراة نقطة، والفوز نقطتين') }, icon(chestIcon(n.chest)), el('span', { className: 'pips' }, ...Array.from({ length: n.of }, (_, i) => el('u', { className: i < n.points ? 'on' : '' }))));
    top.replaceChildren(b, el('div', { className: 'sk-tabs', role: 'tablist', 'aria-label': T('أقسام المتجر') }, ...tabs), way, el('div', { className: 'sk-purse', role: 'img', 'aria-label': T`عندك ${wallet.beads} خرزة` }, icon(beadIcon()), el('b', { textContent: Math.round(shownBeads) })));
  }
  const inside = c => (c.draws === 1 ? T('سكن واحد وخرز') : c.draws === 2 ? T('سكنين وخرز') : T`${c.draws} سكنات وخرز`);
  function drawChests() {
    const n = wallet.next, list = CHESTS.map(c => { const have = wallet.chests[c.id] || 0, me = at.chests === c.id, poor = !have && wallet.beads < c.price;
      const b = el('button', { type: 'button', className: 'sk-chest', 'data-pick': c.id, 'aria-pressed': String(me), onclick: () => pick('chests', c.id) }, icon(chestIcon(c.id), 'pic'), el('span', { className: 'in' }, el('strong', { textContent: T(c.name) }), el('small', { textContent: inside(c) }), c.sure ? el('small', { className: 'sure', textContent: T('واحد أسطوري مضمون') }) : null, have ? el('span', { className: 'have', textContent: T`عندك ${have}` }) : price(c.price, poor ? 'poor' : '')));
      return el('div', { className: `sk-row c-${c.id}` }, b, el('button', { type: 'button', className: 'sk-info', 'aria-label': T`شنو بـ${T(c.name)}؟`, title: T('شنو بيه؟'), onclick: () => showOdds(c.id) }, icon(SIGN.info))); });
    side.replaceChildren(el('div', { className: 'sk-list', role: 'group', 'aria-label': T('الصناديق') }, ...list), el('div', { className: 'sk-next' }, icon(chestIcon(n.chest)), el('div', {}, el('span', { textContent: T`الجاي ببلاش: ${T(chestOf(n.chest).name)}` }), el('span', { className: 'bar' }, ...Array.from({ length: n.of }, (_, i) => el('u', { className: i < n.points ? 'on' : '' }))), el('small', { textContent: T('كل مباراة نقطة، والفوز نقطتين') })), el('b', { dir: 'ltr', textContent: `${n.points}/${n.of}` })));
  }
  const state = (kind, of, n) => { const id = skinId(kind, of, n), s = skin(id); if (wallet.wornBy(kind, of) === n) return 'worn'; if (!n || wallet.has(id)) return 'own'; return s.price === null ? 'chest' : wallet.beads < s.price ? 'poor' : 'buy'; };
  function drawSkins() {
    const [kind, of, n] = at[tab], title = { gun: T('للحرب'), arm: T('للصبغ'), hero: T('للحرب'), painter: T('للصبغ'), racer: T('للسباق') }, was = side.querySelector('.sk-rail')?.scrollTop, same = side.dataset.rail === tab;
    const rail = el('div', { className: 'sk-rail', role: 'group', 'aria-label': tab === 'arms' ? T('اختار السلاح') : T('اختار الشخصية') }); for (const [g, k] of TABS[tab].entries()) { const h = g ? el('button', { type: 'button', className: 'to', style: `--g:${TABS[tab].length - 1 - g}`, textContent: title[k], onclick: () => { sound.wake(); sound.play('tap', { vol: 0.4 }); h.nextElementSibling.scrollIntoView({ block: 'start', behavior: room.calm ? 'auto' : 'smooth' }); } }) : el('h3', { textContent: title[k] }); if (g && newIn(k)) h.append(dot()); rail.append(h); for (const i of ids(k)) { const b = el('button', { type: 'button', className: `k-${k}`, 'data-pick': `${k}${i}`, 'aria-pressed': String(k === kind && i === of), 'aria-label': nameOf(k, i), title: nameOf(k, i), onclick: () => pick(tab, [k, i, wallet.wornBy(k, i)]) }, el('img', { src: skinPic(k, i, wallet.wornBy(k, i)), alt: '', loading: 'lazy', decoding: 'async', draggable: false })); if (unseen(wallet).some(id => skin(id).kind === k && skin(id).of === i)) b.append(dot()); rail.append(b); } }
    const card = m => { const s = m ? skin(skinId(kind, of, m)) : null, t = s && tierOf(s), st = state(kind, of, m), b = el('button', { type: 'button', className: `sk-card k-${kind}${t ? ` t-${t.id}` : ''}`, 'data-pick': `n${m}`, 'data-s': st, 'aria-pressed': String(m === n), onclick: () => pick(tab, [kind, of, m]) },
      el('img', { src: skinPic(kind, of, m), alt: '', loading: 'lazy', decoding: 'async', draggable: false }), t ? tierTag(t) : null, el('span', { className: 'in' }, el('strong', { textContent: s ? T(s.name) : T('الأصلي') }), t ? null : el('small', { textContent: nameOf(kind, of) })), st === 'worn' ? el('span', { className: 'st worn' }, icon(SIGN.tick), el('span', { textContent: T('مستخدم') })) : st === 'own' ? el('span', { className: 'st own', textContent: T('عندك') }) : st === 'chest' ? el('span', { className: 'st lock' }, icon(SIGN.lock), el('span', { textContent: T('من الصناديق') })) : price(s.price, st === 'poor' ? 'poor' : '')); if (s && isNew(wallet, s.id)) b.append(dot()); return b; };
    const list = [0, ...skinsOf(kind, of).map(s => s.n)]; side.replaceChildren(rail, el('div', { className: `sk-cards n${list.length}`, role: 'group', 'aria-label': T`سكنات ${nameOf(kind, of)}` }, ...list.map(card))); side.dataset.rail = tab;
    if (same) rail.scrollTop = was; else rail.querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'center' });
  }
  function drawAct() {
    const go = (text, f, cls = 'go', extra = null, o = {}) => el('button', { type: 'button', className: `big ${cls}`, onclick: f, ...o }, el('span', { textContent: text }), extra), poor = n => go(T`ناقصك ${n} خرزة`, no, 'poor', null, { 'aria-disabled': 'true' }), sure = n => (ask ? go(T('متأكد؟'), buy, 'go sure', price(n)) : null);
    if (tab === 'chests') { const c = chestOf(at.chests), have = wallet.chests[c.id] || 0, can = wallet.beads >= c.price; say.className = `sk-say c-${c.id}`; say.replaceChildren(el('strong', { textContent: T(c.name) }), el('small', { textContent: c.sure ? T('واحد أسطوري مضمون') : inside(c) }));
      const more = can ? sure(c.price) || go(have ? T('اشتري بعد') : T('اشتري'), buy, have ? 'alt' : 'go', price(c.price)) : have ? null : poor(c.price - wallet.beads); act.replaceChildren(...[have ? go(T('افتح'), start, 'go open', have > 1 ? el('b', { className: 'x', dir: 'ltr', textContent: `×${have}` }) : null) : null, more].filter(Boolean)); return; }
    const [kind, of, n] = at[tab], s = n ? skin(skinId(kind, of, n)) : null, t = s && tierOf(s), st = state(kind, of, n); say.className = `sk-say${t ? ` t-${t.id}` : ''}`; say.replaceChildren(...[t && tierTag(t), el('strong', { textContent: s ? T(s.name) : nameOf(kind, of) }), el('small', { textContent: s ? nameOf(kind, of) : T('الشكل الأصلي') })].filter(Boolean));
    act.replaceChildren(...[st === 'worn' ? (n ? go(T('رجّع الأصلي'), () => wear(0), 'alt') : el('p', { className: 'sk-note' }, icon(SIGN.tick), T('مستخدم هسه'))) : st === 'own' ? go(T('استخدمه'), () => wear(n)) : st === 'chest' ? go(T('يطلع بس من الصناديق'), () => pick('chests'), 'alt', icon(SIGN.chest)) : st === 'poor' ? poor(s.price - wallet.beads) : sure(s.price) || go(T('اشتري'), buy, 'go', price(s.price))]);
  }
  // what had the focus keeps it, though its button is a new one
  const keep = f => { const a = document.activeElement, inAct = act.contains(a), inTop = top.contains(a) && a.id, p = root.contains(a) && a.dataset.pick; f(); if (inAct) act.querySelector('button')?.focus({ preventScroll: true }); else if (inTop) top.querySelector('#' + inTop)?.focus({ preventScroll: true }); else if (p) side.querySelector(`[data-pick="${p}"]`)?.focus({ preventScroll: true }); };
  const draw = () => { if (open) keep(() => { root.dataset.tab = tab; drawTop(); tab === 'chests' ? drawChests() : drawSkins(); drawAct(); }); };

  // ---- what the buttons do
  function calmAsk() { clearTimeout(back_); ask = 0; }
  function pick(t, what) {
    sound.wake(); calmAsk(); const change = t !== tab || (what !== undefined && String(what) !== String(at[t])); if (t !== tab) side.scrollTop = 0; tab = t; if (what !== undefined) at[t] = what; if (t !== 'chests') { const [k, o, n] = at[t]; if (n) markSeen(skinId(k, o, n)); } if (change) { sound.play('tap', { vol: 0.55 }); if (!room.calm) page.animate && say.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 180 }); } draw(); stand();
  }
  function no() { sound.wake(); sound.play('poor'); if (!room.calm) act.animate([{ transform: 'none' }, { transform: 'translateX(-7px)' }, { transform: 'translateX(7px)' }, { transform: 'translateX(-4px)' }, { transform: 'none' }], { duration: 260 }); live.textContent = ''; live.textContent = act.textContent; }
  function buy() {
    sound.wake(); if (!ask) { ask = 1; sound.play('tap'); draw(); clearTimeout(back_); back_ = setTimeout(() => { ask = 0; draw(); }, 4000); live.textContent = T('دوس مرة ثانية حتى تشتري'); return; } calmAsk();
    if (tab === 'chests') { if (!wallet.buyChest(at.chests)) return no(); sound.play('buy'); hopBox = 1; live.textContent = T('صار عندك'); }
    else { const [kind, of, n] = at[tab], id = skinId(kind, of, n); if (!wallet.buy(id)) return no(); markSeen(id); sound.play('buy'); cheer(tierOf(skin(id)).color); onWear({ kind, of, n }); live.textContent = T('صار عندك'); } draw();
  }
  function wear(n) { const [kind, of] = at[tab]; if (!wallet.wear(kind, of, n)) return; sound.wake(); sound.play('wear'); if (n) { model?.cheer(2.4); room.wave(); } else at[tab] = [kind, of, 0]; onWear({ kind, of, n }); draw(); stand(); }
  function cheer(color) { model?.cheer(3); room.wave(); if (!room.calm) pop = 0.55; const y = model?.mid ?? 1; room.burst('star', { n: 24, y, speed: 4, up: 0.9, size: 0.24, life: 1.3, g: 4, spin: 4, flip: 6, color: [color, 0xffc531, 0xfff3d0] }); room.burst('bead', { n: 14, y, speed: 3.6, up: 1, size: 0.17, life: 1.2, g: 6, color: [0x17c3c0] }); }
  let hopBox = 0;
  function start() { sound.wake(); if (!wallet.chests[at.chests]) return; clearStand(); page.hidden = true; root.classList.add('opening'); if (!opening.run(at.chests)) { page.hidden = false; root.classList.remove('opening'); stand(); } }
  function ended() { page.hidden = false; root.classList.remove('opening'); if (!wallet.chests[at.chests]) { const left = Object.keys(wallet.chests)[0]; if (left) at.chests = left; } shownBeads = wallet.beads; want = ''; draw(); stand(); if (matchMedia('(pointer:fine)').matches) act.querySelector('button')?.focus({ preventScroll: true }); }

  // ---- the honest chances
  function showOdds(id) {
    const c = chestOf(id), pct = p => `${Math.round(p * 1000) / 10}%`, rest = c.draws - (c.sure ? 1 : 0); sound.wake(); sound.play('tap', { vol: 0.55 });
    const close = () => { odds?.remove(); odds = null; page.inert = false; side.querySelector(`.c-${id} .sk-info`)?.focus({ preventScroll: true }); };
    const rows = TIERS.map(t => el('li', { className: `t-${t.id}` }, tierTag(t), el('span', { className: 'meter', 'aria-hidden': 'true' }, el('u', { style: `width:${c.odds[t.id] * 100}%` })), el('b', { dir: 'ltr', textContent: pct(c.odds[t.id]) })));
    odds?.remove(); odds = el('div', { className: 'sk-odds', role: 'dialog', 'aria-modal': 'true', 'aria-label': T`شنو بـ${T(c.name)}؟`, onclick: e => { if (e.target === odds) close(); } }, el('div', { className: 'card' }, el('header', {}, icon(chestIcon(id)), el('h2', { textContent: T(c.name) })),
      el('p', {}, icon(beadIcon()), T`من ${c.beads[0]} إلى ${c.beads[1]} خرزة`), c.sure ? el('p', { className: 'sure' }, icon(TIER_MARK.legend), T('سكن أسطوري مضمون')) : null, el('p', { className: 'q', textContent: rest === 1 ? T('فرصة السكن اللي يطلعلك:') : c.sure ? T('فرصة كل سكن من الباقين:') : T('فرصة كل سكن منهم:') }), el('ul', {}, ...rows),
      el('small', { textContent: T('ما يتكرر سكن عندك إلا إذا كملت كل سكنات نوعه، ووقتها يصير خرز.') }), el('button', { type: 'button', className: 'big', textContent: T('تمام'), onclick: close }))); odds.close = close; odds.redo = () => showOdds(id); root.append(odds); page.inert = true; odds.querySelector('.big').focus({ preventScroll: true });
  }

  // ---- the stand
  const TONE = { reed: 0xffd070, copper: 0xff9a55, babil: 0x5a94ff };
  function clearStand() { job++; model?.dispose(); model = null; if (box) box.root.removeFromParent(); box = null; want = ''; }
  async function stand() {
    if (!open || opening.on) return; const key = tab === 'chests' ? at.chests : at[tab].join('-'); if (key === want) return tone(); want = key; const mine = ++job;
    if (tab === 'chests') { model?.dispose(); model = null; box?.root.removeFromParent(); box = chests[key] ||= createChest(key, { quality }); box.open(0); box.root.position.set(0, 0, 0); box.root.scale.setScalar(1); room.holder.add(box.root); turn = -0.42; idle = 2.5; pop = room.calm ? 1 : 0.7; tone(); return aim(true); }
    let m; try { m = await loadModel({ stage, room, quality }, ...at[tab]); } catch (e) { console.warn(e); if (mine === job) want = ''; return; } if (mine !== job || !open || opening.on) return m.dispose();
    const alike = model && model.kind === m.kind && model.of === m.of; box?.root.removeFromParent(); box = null; model?.dispose(); model = m; if (!alike) { turn = m.yaw; idle = 1.6; } pop = room.calm ? 1 : 0.62; room.holder.add(m.group); if (at[tab][2]) m.cheer(1.9); tone(); aim(true);
  }
  function tone() { if (tab === 'chests') { room.tone(TONE[at.chests], 0.75, 0.6); room.shade(2.9); return; } const [k, o, n] = at[tab], t = n ? tierOf(skin(skinId(k, o, n))) : null; room.tone(t?.color ?? 0x8f9be0, t ? 0.7 + TIERS.indexOf(t) * 0.18 : 0.4, t ? 0.35 + TIERS.indexOf(t) * 0.3 : 0.15); room.shade(model?.shade ?? 1.4, 0.7); }
  function aim(force = false) { const r = spot.getBoundingClientRect(), k = `${r.x | 0},${r.y | 0},${r.width | 0},${r.height | 0},${innerWidth}`; if ((!force && k === lastRect) || !r.width) return; lastRect = k; const v = tab === 'chests' ? { tall: 2.35, wide: 2.75, mid: 0.74 } : model; if (v) room.frame({ x: (r.x + r.width / 2) / innerWidth, y: (r.y + r.height / 2) / innerHeight, w: r.width / innerWidth, h: r.height / innerHeight }, v.tall, v.wide, v.mid); }
  // a finger or the mouse turns the model; let go, it keeps some of the swing
  let swing = 0; view.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; held = { id: e.pointerId, x: e.clientX, t: e.timeStamp }; swing = 0; try { view.setPointerCapture(e.pointerId); } catch { /* already up */ } });
  view.addEventListener('pointermove', e => { if (held?.id !== e.pointerId) return; const d = (e.clientX - held.x) * 0.0125; turn += d; swing = d / Math.max(0.008, (e.timeStamp - held.t) / 1000); held.x = e.clientX; held.t = e.timeStamp; }); const drop = e => { if (held?.id === e.pointerId) { held = null; idle = 1.4; swing = Math.max(-9, Math.min(9, swing)); } }; view.addEventListener('pointerup', drop); view.addEventListener('pointercancel', drop);

  // ---- keys: the arrows go to the nearest button in that direction (choices are chosen at once), Enter presses it, Escape goes back
  function keys(e) {
    if (!open || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return; if (e.key === 'Escape') { if (e.repeat) return; e.preventDefault(); if (!api.back()) onClose(); return; }
    if (e.key === 'Tab' || opening.on && e.key.startsWith('Arrow') && opening.step !== 'end') return; const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d) return; e.preventDefault();
    const all = [...(odds || (opening.on ? opening.root : page)).querySelectorAll('button')].filter(b => b.offsetParent && !b.classList.contains('so-tap')), now = all.indexOf(document.activeElement); if (now < 0) return void (all.find(b => b.getAttribute('aria-pressed') === 'true') || all[0])?.focus({ preventScroll: true });
    const a = all[now].getBoundingClientRect(), x = (a.left + a.right) / 2, y = (a.top + a.bottom) / 2; let best = null, far = Infinity; for (const b of all) { if (b === all[now]) continue; const r = b.getBoundingClientRect(), dx = (r.left + r.right) / 2 - x, dy = (r.top + r.bottom) / 2 - y, along = dx * d[0] + dy * d[1], gap = d[0] ? Math.max(0, r.top - a.bottom, a.top - r.bottom) : Math.max(0, r.left - a.right, a.left - r.right), off = d[0] ? Math.abs(dy) : Math.abs(dx); if (along < 5) continue; const v = along + off * 0.7 + gap * 3; if (v < far) { far = v; best = b; } }
    if (!best) return; best.focus({ preventScroll: true }); best.scrollIntoView({ block: 'nearest' }); if (best.dataset.pick || best.getAttribute('role') === 'tab') best.click();
  }

  const api = {
    root, get open() { return open; }, get opening() { return opening; }, get room() { return room; }, get model() { return model; },
    show(t = tab) {
      if (!room) { room = createRoom({ stage, quality }); opening = createOpening({ stage, room, wallet, quality, parent: root, onWear, onEnd: ended }); opening.names = k => nameOf(k.kind, k.of); } if (!room.scene.environment) room.scene.environment = stage.scene.environment;
      if (!open) { open = true; root.hidden = false; page.hidden = false; shownBeads = wallet.beads; stage.show(room.scene, room.camera); addEventListener('keydown', keys); off = wallet.on(() => { if (!opening.on) draw(); }); } tab = TABS[t] ? t : 'chests'; if (tab !== 'chests') { const [k, o] = at[tab]; at[tab] = [k, o, wallet.wornBy(k, o)]; } else if (!wallet.chests[at.chests]) at.chests = Object.keys(wallet.chests)[0] || at.chests; room.dark(0); want = ''; lastRect = ''; draw(); root.focus({ preventScroll: true }); stand();
    },
    hide() { if (!open) return; open = false; calmAsk(); odds?.remove(); odds = null; page.inert = false; if (opening.on) opening.quit(); clearStand(); room.fly.clear(); root.classList.remove('opening'); root.hidden = true; removeEventListener('keydown', keys); off?.(); off = null; stage.show(null); sound.rest(); },
    back() { if (!open) return false; if (odds) { odds.close(); return true; } if (opening.back()) return true; if (ask) { calmAsk(); draw(); return true; } return false; },
    redraw() { if (!open) return; draw(); opening.redraw(); odds?.redo(); },
    update(dt) {
      if (!open) return; if (opening.on) { opening.update(dt); room.update(dt * opening.slow()); return; } aim(); room.dark(0);
      if (Math.abs(wallet.beads - shownBeads) > 0.5) { shownBeads += (wallet.beads - shownBeads) * (1 - Math.exp(-dt * 7)); if (Math.abs(wallet.beads - shownBeads) <= 0.5) shownBeads = wallet.beads; const b = top.querySelector('.sk-purse b'); if (b) b.textContent = Math.round(shownBeads); if ((count += dt) > 0.07) { count = 0; sound.play('bead', { vol: 0.3 }); } }
      if (!held) { swing *= Math.exp(-dt * 3.2); turn += swing * dt; idle -= dt; if (idle < 0 && !room.calm) turn += box ? (Math.sin(room.time * 0.7) * 0.42 - turn) * (1 - Math.exp(-dt * 2)) : dt * 0.42 * Math.min(1, -idle); } pop += (1 - pop) * (1 - Math.exp(-dt * 11));
      if (model) { model.group.rotation.y = turn; model.group.scale.setScalar(pop); model.update(dt); }
      if (box) { box.update(dt); const c = box.root; turn = Math.max(-1.1, Math.min(1.1, turn)); c.rotation.y = turn; hopBox = Math.max(0, hopBox - dt * 2.2); const h = room.calm ? 0 : Math.sin(hopBox * Math.PI) * 0.35; c.position.y = h; c.scale.setScalar(pop); box.light(TONE[box.id], wallet.chests[box.id] ? (room.calm ? 0.25 : 0.24 + Math.sin(room.time * 2.4) * 0.08) : 0); } room.update(dt);
    },
    dispose() { api.hide(); for (const c of Object.values(chests)) c.dispose(); opening?.dispose(); room?.dispose(); root.remove(); },
  };
  return api;
}
