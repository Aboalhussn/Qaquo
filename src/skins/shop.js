// The skin shop, opened from the start menu: all skins on one page, then people, weapons and cars, and the chests; every skin on a turning stand. What it sells stands in shelf.js. (The shop for guns inside a war match is another thing: src/battle/shop.js.)
//   const shop = createSkinShop({ stage, wallet, quality, phone, onClose, onWear }) -> { root, show(tab), hide(), open, back(), update(dt), redraw(), dispose() }
// show('bag', { mode }): the inventory, the same room with only one's own skins, for putting them on: no prices, nothing locked. mode 'race' | 'war' | 'paint' | anything else says whose things come first. It may lead on to the shop or the chests; back() from there comes to the inventory first.
// show('all' | 'who' | 'arms' | 'cars' | 'chests'), 'all' when nothing is said. It draws with the game's one renderer: stage.show(scene, camera) puts its room in place of the world. update(dt) every frame while open.
// back(): true when it went one step back inside (a window, the opening of a chest), false when it should close. onClose: its own back button at the first step. onWear({ kind, of, n }): something else is worn now.
import { T } from '../lang/index.js';
import '../net/lobby.css';
import './shop.css';
import { CHESTS, chest as chestOf, KINDS, skin, skinId, SKINS, skinsOf, tierOf, TIERS } from '../../shared/skins/index.js';
import { createChest } from './chest.js';
import { createDemo, effectName, hasEffect, loadEffects } from './effects.js';
import { bagIcon, beadIcon, chestIcon, present, SIGN, TIER_MARK, tierName } from './icons.js';
import { createOpening } from './opening.js';
import { skinPic } from './pics.js';
import { loadModel } from './pose.js';
import { createRoom } from './room.js';
import { isNew, markSeen, unseen } from './seen.js';
import { nameOf, SHELF, TABS, viewKind } from './shelf.js';
import { sound } from './sound.js';
export { present };

const el = (tag, o = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(o)) k in e ? (e[k] = v) : e.setAttribute(k, v); e.append(...kids.filter(k => k || k === 0)); return e; };
const icon = (html, cls = '') => { const i = el('i', { className: cls, 'aria-hidden': 'true' }); i.innerHTML = html; return i; }, beads = n => el('span', { className: 'sk-beads' }, icon(beadIcon()), el('b', { textContent: n }));
const ids = kind => Array.from({ length: KINDS[kind].count }, (_, i) => i), first = t => [TABS[t][0], 0, 0], MINE = { race: ['racer'], war: ['hero', 'gun'], paint: ['painter', 'arm'] };

export function createSkinShop({ stage, wallet, quality, phone = null, onClose = () => {}, onWear = () => {} }) {
  let room = null, opening = null, open = false, tab = 'all', at = { all: null, who: first('who'), arms: first('arms'), cars: first('cars'), chests: 'reed' }, only = 'all', wall = null, wallTop = 0, demo = null, wait = 0, lastPick = 0, fresh_ = [], been = new Set(), ask = 0, model = null, want = '', job = 0, held = null, turn = 0, idle = 0, pop = 1, chests = {}, box = null, odds = null, shownBeads = wallet.beads, count = 0, off = null, lastRect = '', back_ = null, home = '', bagMode = null, bagOnly = 'all', bagTop = 0, bag = null; const looked = new Set();
  const root = el('section', { className: 'qq sk', hidden: true, tabIndex: -1 }), top = el('header', { className: 'sk-top' }), side = el('div', { className: 'sk-side' }), view = el('div', { className: 'sk-view' }), spot = el('div', { className: 'sk-spot' }), say = el('div', { className: 'sk-say' }), act = el('div', { className: 'sk-act' }), live = el('p', { className: 'sk-sr', role: 'status' }), page = el('div', { className: 'sk-page' }, top, side, view);
  view.append(spot, say, act); root.append(page, live); document.body.append(root);

  // ---- the pieces of the page. Everything is drawn again from the wallet: draw() after every change, so nothing can get out of step
  const price = (n, cls = '') => el('span', { className: 'sk-price ' + cls }, icon(beadIcon()), el('b', { textContent: n })), dot = () => el('span', { className: 'sk-dot', role: 'img', 'aria-label': T('جديد') });
  const tierTag = t => el('span', { className: `sk-tier t-${t.id}` }, icon(TIER_MARK[t.id]), el('span', { textContent: tierName(t) }));
  const badge = kind => el('span', { className: 'sk-fx', title: effectName(kind) }, icon(viewKind(kind) === 'kart' ? SIGN.flame : SIGN.burst), el('span', { textContent: effectName(kind) }));
  const newIn = kind => unseen(wallet).some(id => skin(id).kind === kind), many = () => Object.values(wallet.chests).reduce((a, n) => a + n, 0);
  function drawTop() {
    if (tab === 'bag') return drawBagTop();
    const b = el('button', { type: 'button', className: 'sk-back', 'aria-label': T('رجوع'), onclick: () => { api.back() || onClose(); } }, icon(SIGN.back), el('span', { textContent: T('رجوع') }));
    const names = { all: T('الكل'), who: T('الشخصيات'), arms: T('الأسلحة'), cars: T('السيارات'), chests: T('الصناديق') }, signs = { all: SIGN.all, who: SIGN.who, arms: SIGN.arm, cars: SIGN.car, chests: SIGN.chest };
    const tabs = Object.keys(TABS).map(t => { const fresh = t === 'chests' ? many() > 0 : TABS[t].some(newIn), q = el('button', { type: 'button', role: 'tab', id: `sk-tab-${t}`, 'aria-label': names[t], 'aria-selected': String(t === tab), tabIndex: t === tab ? 0 : -1, onclick: () => pick(t) }, icon(signs[t]), el('span', { textContent: names[t] })); if (t === 'chests' && many()) q.append(el('b', { className: 'sk-n', textContent: many(), 'aria-label': T`${many()} صناديق ما مفتوحة` })); else if (fresh) q.append(dot()); return q; });
    top.replaceChildren(b, el('div', { className: 'sk-tabs', role: 'tablist', 'aria-label': T('أقسام المتجر') }, ...tabs), el('div', { className: 'sk-purse', role: 'img', 'aria-label': T`عندك ${wallet.beads} خرزة` }, icon(beadIcon()), el('b', { textContent: Math.round(shownBeads) })));
  }
  const inside = c => (c.draws === 1 ? T('سكن واحد وخرز') : c.draws === 2 ? T('سكنين وخرز') : T`${c.draws} سكنات وخرز`);
  function drawChests() {
    const n = wallet.next, list = CHESTS.map(c => { const have = wallet.chests[c.id] || 0, me = at.chests === c.id, poor = !have && wallet.beads < c.price;
      const b = el('button', { type: 'button', className: 'sk-chest', 'data-pick': c.id, 'aria-pressed': String(me), onclick: () => pick('chests', c.id) }, icon(chestIcon(c.id), 'pic'), el('span', { className: 'in' }, el('strong', { textContent: T(c.name) }), el('small', { textContent: inside(c) }), c.sure ? el('small', { className: 'sure', textContent: T('واحد أسطوري مضمون') }) : null, have ? el('span', { className: 'have', textContent: T`عندك ${have}` }) : price(c.price, poor ? 'poor' : '')));
      return el('div', { className: `sk-row c-${c.id}` }, b, el('button', { type: 'button', className: 'sk-info', 'aria-label': T`شنو بـ${T(c.name)}؟`, title: T('شنو بيه؟'), onclick: () => showOdds(c.id) }, icon(SIGN.info))); });
    side.dataset.rail = 'chests'; side.replaceChildren(el('div', { className: 'sk-list', role: 'group', 'aria-label': T('الصناديق') }, ...list), el('div', { className: 'sk-next' }, icon(chestIcon(n.chest)), el('div', {}, el('span', { textContent: T`الجاي ببلاش: ${T(chestOf(n.chest).name)}` }), el('span', { className: 'bar' }, ...Array.from({ length: n.of }, (_, i) => el('u', { className: i < n.points ? 'on' : '' }))), el('small', { textContent: T('كل مباراة نقطة، والفوز نقطتين') })), el('b', { dir: 'ltr', textContent: `${n.points}/${n.of}` })));
  }
  const state = (kind, of, n) => { const id = skinId(kind, of, n), s = skin(id); if (wallet.wornBy(kind, of) === n) return 'worn'; if (!n || wallet.has(id)) return 'own'; return s.price === null ? 'chest' : wallet.beads < s.price ? 'poor' : 'buy'; };
  const pic = (kind, of, n) => el('img', { src: skinPic(kind, of, n), alt: '', loading: 'lazy', decoding: 'async', draggable: false });
  // the lowest line of a card: what one can do with it, or its price
  const strip = (st, s) => (st === 'worn' ? el('span', { className: 'st worn' }, icon(SIGN.tick), el('span', { textContent: T('مستخدم') })) : st === 'own' ? el('span', { className: 'st own', textContent: T('عندك') }) : st === 'chest' ? el('span', { className: 'st lock' }, icon(SIGN.lock), el('span', { textContent: T('من الصناديق') })) : price(s.price, st === 'poor' ? 'poor' : ''));
  // one skin as a card; wide (page of all skins): a legendary one has the room of two, with the name of whose it is
  function card(kind, of, m, me, { wide = false, key = `n${m}`, low = strip, plain = false, press }) {
    const s = m ? skin(skinId(kind, of, m)) : null, t = s && tierOf(s), st = state(kind, of, m), b = el('button', { type: 'button', className: `sk-card v-${viewKind(kind)}${t ? ` t-${t.id}` : ''}${wide ? ' wide' : ''}`, 'data-pick': key, 'data-s': st, 'aria-pressed': String(me), onclick: press },
      pic(kind, of, m), t ? tierTag(t) : null, hasEffect(kind, of, m) ? badge(kind) : null, el('span', { className: 'in' }, el('strong', { textContent: s ? T(s.name) : T('الأصلي') }), plain || (t && !wide) ? null : el('small', { textContent: nameOf(kind, of) })), low(st, s)); if (s && isNew(wallet, s.id)) b.append(dot()); return b;
  }
  function drawSkins() {
    const [kind, of, n] = at[tab], was = side.querySelector('.sk-rail')?.scrollTop, same = side.dataset.rail === tab, words = { who: T('اختار الشخصية'), arms: T('اختار السلاح'), cars: T('اختار السيارة') };
    const rail = el('div', { className: 'sk-rail', role: 'group', 'aria-label': words[tab] }); for (const [g, k] of TABS[tab].entries()) { const title = SHELF[k].mode(), h = g ? el('button', { type: 'button', className: 'to', style: `--g:${TABS[tab].length - 1 - g}`, textContent: title, onclick: () => { sound.wake(); sound.play('tap', { vol: 0.4 }); h.nextElementSibling.scrollIntoView({ block: 'start', behavior: room.calm ? 'auto' : 'smooth' }); } }) : el('h3', { textContent: title }); if (g && newIn(k)) h.append(dot()); rail.append(h); for (const i of ids(k)) { const b = el('button', { type: 'button', className: `v-${viewKind(k)}`, 'data-pick': `${k}${i}`, 'aria-pressed': String(k === kind && i === of), 'aria-label': nameOf(k, i), title: nameOf(k, i), onclick: () => pick(tab, [k, i, wallet.wornBy(k, i)]) }, pic(k, i, wallet.wornBy(k, i))); if (unseen(wallet).some(id => skin(id).kind === k && skin(id).of === i)) b.append(dot()); rail.append(b); } }
    const list = [0, ...skinsOf(kind, of).map(s => s.n)]; side.replaceChildren(rail, el('div', { className: `sk-cards n${list.length}`, role: 'group', 'aria-label': T`سكنات ${nameOf(kind, of)}` }, ...list.map(m => card(kind, of, m, m === n, { press: () => pick(tab, [kind, of, m]) })))); side.dataset.rail = tab;
    if (same) rail.scrollTop = was; else rail.querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'center' });
  }

  // ---- the page of all skins. It is built once for each visit; after that a press touches only the cards that changed, so nothing blinks and the scrolling stays where it is
  const forSale = s => !wallet.has(s.id) && s.price !== null && wallet.beads >= s.price, FITS = { all: () => true, own: s => wallet.has(s.id), buy: forSale }, counted = f => SKINS.filter(s => TABS.all.includes(s.kind) && FITS[f](s)).length;
  function banner() {
    const n = wallet.next, have = many(); return el('button', { type: 'button', className: `sk-banner${have ? ' have' : ''}`, onclick: () => pick('chests') }, el('span', { className: 'pics' }, ...CHESTS.map(c => icon(chestIcon(c.id), `c-${c.id}`))),
      el('span', { className: 'in' }, el('strong', { textContent: have ? (have === 1 ? T('عندك صندوق ينتظرك!') : have === 2 ? T('عندك صندوقين ينتظروك!') : T`عندك ${have} صناديق تنتظرك!`) : T('صناديق بيها سكنات مميزة') }), el('small', { textContent: T`الجاي ببلاش: ${T(chestOf(n.chest).name)}` }), el('span', { className: 'bar', role: 'img', 'aria-label': T`${n.points} من ${n.of} نقاط`, title: T('كل مباراة نقطة، والفوز نقطتين') }, ...Array.from({ length: n.of }, (_, i) => el('u', { className: i < n.points ? 'on' : '' })))), el('span', { className: 'go', textContent: have ? T('افتح') : T('شوفهن') }));
  }
  function buildAll() {
    const news = only === 'buy' ? [] : unseen(wallet).map(skin).filter(s => TABS.all.includes(s.kind)), cards = new Map(), heads = [], order = s => TIERS.length - TIERS.indexOf(tierOf(s));
    const part = (title, sign, list, kind) => { const n = kind && el('b', { dir: 'ltr' }); if (n) heads.push([n, kind]); return el('section', {}, el('h3', {}, icon(sign), el('span', { textContent: title }), n), el('div', { className: 'grid' }, ...list.map(s => { const c = card(s.kind, s.of, s.n, false, { wide: s.tier === 'legend', key: `s${s.id}`, press: () => pick('all', [s.kind, s.of, s.n]) }); c.setAttribute('aria-label', [T(s.name), nameOf(s.kind, s.of), tierName(tierOf(s))].join(' - ')); cards.set(s.id, c); return c; }))); };
    if (news.length) fresh_ = news.map(s => s.id); // shown together under a heading of their own: with the end of the visit they are not new any more
    const parts = news.length ? [part(T('جديد عليك'), SIGN.star, news)] : [], few = only !== 'all' && counted(only) <= 24; // a handful is one list, without a heading for every two cards
    if (few) { const list = TABS.all.flatMap(k => SKINS.filter(s => s.kind === k && FITS[only](s) && !news.includes(s))); if (list.length) parts.push(part(only === 'own' ? T('سكناتي') : T('أگدر أشتريه'), only === 'own' ? SIGN.tick : SIGN.star, list)); } else for (const k of TABS.all) { const list = SKINS.filter(s => s.kind === k && FITS[only](s) && !news.includes(s)).sort((a, b) => a.of - b.of || order(a) - order(b)); if (list.length) parts.push(part(SHELF[k].title(), { person: SIGN.who, gun: SIGN.arm, kart: SIGN.car }[viewKind(k)], list, k)); }
    const got = only === 'buy' && !SKINS.some(s => s.price !== null && !wallet.has(s.id)), full = got && counted('own') === counted('all'); // nothing left that beads can buy is another thing than too few beads
    const none = !parts.length && el('div', { className: 'sk-none' }, icon(chestIcon('copper')), el('strong', { textContent: only === 'own' ? T('بعد ما عندك سكنات') : got ? T('اشتريت كلشي ينباع!') : T('خرزك ما يكفي هسه') }), el('p', { textContent: only === 'own' ? T('افتح أول صندوق، بيه سكن أكيد.') : full ? T('كل السكنات صارت عندك.') : got ? T('الباقي أسطوري، يطلع بس من الصناديق.') : T('كل مباراة تكملها تجيبلك خرز.') }), el('button', { type: 'button', className: 'big', textContent: T('للصناديق'), onclick: () => pick('chests') }));
    wall = { cards, heads, root: el('div', { className: 'sk-wall', role: 'group', 'aria-label': T('كل السكنات') }, only === 'all' ? banner() : null, ...parts, none || null) }; wall.root.addEventListener('scroll', () => { if (tab === 'all') wallTop = wall.root.scrollTop; }, { passive: true });
  }
  function drawAll(fresh = false) {
    const words = { all: T('كل السكنات'), own: T('عندي'), buy: T('أگدر أشتريه') }; if (side.dataset.rail !== 'all' || !wall) {
      wall = null; const chips = el('div', { className: 'sk-chips', role: 'group', 'aria-label': T('شنو تريد تشوف؟') }, ...Object.keys(FITS).map(f => el('button', { type: 'button', 'data-f': f, onclick: () => { if (only === f) return; sound.wake(); sound.play('tap', { vol: 0.5 }); only = f; wallTop = 0; drawAll(true); } }, f === 'buy' ? icon(beadIcon()) : null, el('span', { textContent: words[f] }), el('b', { dir: 'ltr' })))); side.replaceChildren(chips); side.dataset.rail = 'all'; }
    if (!wall || fresh) { const top_ = wallTop; wall?.root.remove(); buildAll(); side.append(wall.root); wall.root.scrollTop = top_; wallTop = top_; }
    for (const b of side.querySelectorAll('.sk-chips button')) { const f = b.dataset.f; b.setAttribute('aria-pressed', String(f === only)); b.lastChild.textContent = f === 'own' ? `${counted('own')}/${counted('all')}` : counted(f); }
    for (const [b, k] of wall.heads) { const l = SKINS.filter(s => s.kind === k); b.textContent = `${l.filter(s => wallet.has(s.id)).length}/${l.length}`; }
    const now = at.all && at.all[2] ? skinId(...at.all) : 0; for (const [id, b] of wall.cards) { const s = skin(id), st = state(s.kind, s.of, s.n); if (b.dataset.s !== st) { b.dataset.s = st; b.querySelector('.st,.sk-price').replaceWith(strip(st, s)); } if (b.getAttribute('aria-pressed') !== String(id === now)) b.setAttribute('aria-pressed', String(id === now)); const d = b.querySelector('.sk-dot'), n = isNew(wallet, id); if (n && !d) b.append(dot()); else if (!n) d?.remove(); }
  }

  // ---- the inventory: a group for everybody and everything one has a skin of, the original first; one press puts a card on
  const kindsNow = () => { const f = MINE[bagMode] || []; return [...f, ...TABS.all.filter(k => !f.includes(k))]; }, groups = (part = 'all') => kindsNow().filter(k => part === 'all' || SHELF[k].tab === part).flatMap(k => ids(k).map(i => ({ kind: k, of: i, list: skinsOf(k, i).filter(s => wallet.has(s.id)) })).filter(g => g.list.length));
  const bare = () => tab === 'bag' && !wallet.own.length, boxed = () => tab === 'chests' || (bare() && many() > 0); // boxed: a chest is on the stand
  const waitingChest = () => { if (!wallet.chests[at.chests]) at.chests = Object.keys(wallet.chests)[0] || at.chests; };
  // What stands there first: of this mode's things one that wears a skin already
  function bagFirst() { const all = groups(), mine = all.filter(g => (MINE[bagMode] || TABS.all).includes(g.kind)), g = mine.find(g => wallet.wornBy(g.kind, g.of)) || mine[0] || all[0] || { kind: kindsNow()[0], of: 0 }; return [g.kind, g.of, wallet.wornBy(g.kind, g.of)]; }
  const lookedAt = () => { looked.forEach(markSeen); looked.clear(); };
  function toBag(what = null) { calmAsk(); demo.stop(); clearTimeout(wait); tab = home = 'bag'; const k = what || at.bag; at.bag = k && groups().some(g => g.kind === k[0] && g.of === k[1]) ? [k[0], k[1], wallet.wornBy(k[0], k[1])] : bagFirst(); if (bare() && many()) waitingChest(); if (!groups(bagOnly).length) bagOnly = 'all'; draw(); stand(); }
  function putOn(kind, of, n) {
    sound.wake(); const same = String(at.bag) === String([kind, of, n]), on = wallet.wornBy(kind, of) === n; if (same && on) return; demo.stop(); at.bag = [kind, of, n]; if (n) markSeen(skinId(kind, of, n));
    if (on) { sound.play('tap', { vol: 0.55 }); draw(); } else if (wallet.wear(kind, of, n)) { sound.play('wear'); if (n) room.wave(); live.textContent = T`${n ? T(skin(skinId(kind, of, n)).name) : T('الأصلي')}، مستخدم على ${nameOf(kind, of)}`; onWear({ kind, of, n }); draw(); } stand();
  }
  function drawBagTop() {
    const names = { all: T('الكل'), who: T('الشخصيات'), arms: T('الأسلحة'), cars: T('السيارات') }, signs = { all: SIGN.all, who: SIGN.who, arms: SIGN.arm, cars: SIGN.car }, have = ['who', 'arms', 'cars'].filter(t => groups(t).length);
    const chips = have.length < 2 ? null : el('div', { className: 'sk-tabs', role: 'group', 'aria-label': T('شنو تريد تشوف؟') }, ...['all', ...have].map(t => { const b = el('button', { type: 'button', id: `sk-bag-${t}`, 'aria-label': names[t], 'aria-pressed': String(t === bagOnly), onclick: () => { if (bagOnly === t) return; sound.wake(); sound.play('tap', { vol: 0.5 }); bagOnly = t; bagTop = 0; const l = groups(t); if (!l.some(g => g.kind === at.bag[0] && g.of === at.bag[1])) { const g = l.find(g => wallet.wornBy(g.kind, g.of)) || l[0]; demo.stop(); at.bag = [g.kind, g.of, wallet.wornBy(g.kind, g.of)]; stand(); } draw(); } }, icon(signs[t]), el('span', { textContent: names[t] })); if (t !== 'all' && TABS[t].some(newIn)) b.append(dot()); return b; }));
    top.replaceChildren(...[el('button', { type: 'button', id: 'sk-bag-back', className: 'sk-back', 'aria-label': T('رجوع'), onclick: () => { api.back() || onClose(); } }, icon(SIGN.back), el('span', { textContent: T('رجوع') })), el('h2', { className: 'sk-title' }, icon(bagIcon()), el('span', { textContent: T('المخزون') })), chips].filter(Boolean));
  }
  const bagStrip = st => el('span', { className: `st ${st === 'worn' ? 'worn' : 'use'}` }, st === 'worn' ? icon(SIGN.tick) : null, el('span', { textContent: st === 'worn' ? T('مستخدم') : T('استخدمه') }));
  function drawBag() {
    const all = groups(bagOnly), key = [bagOnly, bagMode, many(), ...wallet.own].join();
    if (side.dataset.rail !== 'bag' || bag?.key !== key) {
      const top_ = bagTop, cards = []; bag?.eye?.disconnect(); side.dataset.rail = 'bag';
      if (!all.length) { const n = many(); bag = { key, cards }; side.replaceChildren(el('div', { className: 'sk-none' }, icon(bagIcon(), 'sk-sack'), el('strong', { textContent: T('بعد ما عندك سكنات') }), el('p', { textContent: n ? T('افتح أول صندوق، بيه سكن أكيد.') : T('كل مباراة تكملها تجيبلك خرز.') }), el('button', { type: 'button', className: 'big', textContent: n ? T('افتح الصندوق') : T('للمتجر'), onclick: () => { if (!n) return pick('all'); waitingChest(); start(); } }))); return; }
      const group = g => { const name = nameOf(g.kind, g.of); return el('section', { className: 'sk-group', style: `--n:${g.list.length + 1}`, role: 'group', 'aria-label': [name, SHELF[g.kind].mode()].join(' - ') }, el('h3', {}, el('span', { textContent: name }), el('small', { textContent: SHELF[g.kind].mode() })),
        el('div', { className: 'grid' }, ...[0, ...g.list.map(s => s.n)].map(n => { const c = card(g.kind, g.of, n, false, { key: `b${skinId(g.kind, g.of, n)}`, low: bagStrip, plain: true, press: () => putOn(g.kind, g.of, n) }); c.setAttribute('aria-label', [...(n ? [T(skin(skinId(g.kind, g.of, n)).name), tierName(tierOf(skin(skinId(g.kind, g.of, n))))] : [T('الأصلي')]), name].join(' - ')); cards.push([g.kind, g.of, n, c]); return c; }))); };
      const to = (t, sign, text) => el('button', { type: 'button', className: 'sk-more', onclick: () => pick(t) }, icon(sign), el('span', { textContent: text }), icon(SIGN.back, 'go')), n = many();
      const wall_ = el('div', { className: 'sk-wall sk-mine', role: 'group', 'aria-label': T('سكناتي') }, el('p', { className: 'sk-tip', textContent: T('كل سكن ينلبس على صاحبه، والباقي على شكلهم الأصلي') }), el('div', { className: 'sk-groups' }, ...all.map(group)), el('div', { className: 'sk-ways' }, n ? to('chests', SIGN.chest, n === 1 ? T('عندك صندوق ينتظرك!') : n === 2 ? T('عندك صندوقين ينتظروك!') : T`عندك ${n} صناديق تنتظرك!`) : null, to('all', SIGN.star, T('سكنات أكثر بالمتجر'))));
      side.replaceChildren(wall_); wall_.scrollTop = top_; bagTop = top_; wall_.addEventListener('scroll', () => { if (tab === 'bag') bagTop = wall_.scrollTop; }, { passive: true });
      // a card that really was in sight is not new any more when one leaves
      const eye = typeof IntersectionObserver === 'function' ? new IntersectionObserver(l => { for (const e of l) if (e.isIntersecting) looked.add(+e.target.dataset.pick.slice(1)); }, { root: wall_, threshold: 0.6 }) : null; for (const [k, o, m, c] of cards) if (m && isNew(wallet, skinId(k, o, m))) eye?.observe(c); bag = { key, cards, eye };
    }
    for (const [k, o, n, b] of bag.cards) { const st = state(k, o, n); b.setAttribute('aria-pressed', String(st === 'worn')); b.classList.toggle('shown', String(at.bag) === String([k, o, n])); if (b.dataset.s !== st) { b.dataset.s = st; b.querySelector('.st').replaceWith(bagStrip(st)); } if (n && !isNew(wallet, skinId(k, o, n))) b.querySelector('.sk-dot')?.remove(); }
  }

  // What stands there when the shop opens: something new, or a legendary skin that is still missing, another one every day
  function star() { const n = unseen(wallet).map(skin).find(s => TABS.all.includes(s.kind)), l = SKINS.filter(s => TABS.all.includes(s.kind) && s.tier === 'legend' && !wallet.has(s.id)), s = n || l[((Date.now() / 864e5) * 7 | 0) % (l.length || 1)] || SKINS[0]; return [s.kind, s.of, s.n]; }
  function drawAct() {
    demoButton();
    const go = (text, f, cls = 'go', extra = null, o = {}) => el('button', { type: 'button', className: `big ${cls}`, onclick: f, ...o }, el('span', { textContent: text }), extra), poor = n => go(T`ناقصك ${n} خرزة`, no, 'poor', null, { 'aria-disabled': 'true' }), sure = n => (ask ? go(T('متأكد؟'), buy, 'go sure', price(n)) : null);
    if (tab === 'bag') { const [kind, of, n] = at.bag, s = n ? skin(skinId(kind, of, n)) : null, t = s && tierOf(s); say.className = `sk-say${t ? ` t-${t.id}` : ''}`; if (boxed()) { say.replaceChildren(el('strong', { textContent: T(chestOf(at.chests).name) })); return act.replaceChildren(); }
      say.replaceChildren(...[t && tierTag(t), el('strong', { textContent: s ? T(s.name) : nameOf(kind, of) }), el('small', { textContent: s ? nameOf(kind, of) : T('الشكل الأصلي') })].filter(Boolean)); return act.replaceChildren(...(bare() ? [] : [el('p', { className: 'sk-note' }, icon(SIGN.tick), T('مستخدم هسه'))])); }
    if (tab === 'chests') { const c = chestOf(at.chests), have = wallet.chests[c.id] || 0, can = wallet.beads >= c.price; say.className = `sk-say c-${c.id}`; say.replaceChildren(el('strong', { textContent: T(c.name) }), el('small', { textContent: c.sure ? T('واحد أسطوري مضمون') : inside(c) }));
      const more = can ? sure(c.price) || go(have ? T('اشتري بعد') : T('اشتري'), buy, have ? 'alt' : 'go', price(c.price)) : have ? null : poor(c.price - wallet.beads); act.replaceChildren(...[have ? go(T('افتح'), start, 'go open', have > 1 ? el('b', { className: 'x', dir: 'ltr', textContent: `×${have}` }) : null) : null, more].filter(Boolean)); return; }
    const [kind, of, n] = at[tab], s = n ? skin(skinId(kind, of, n)) : null, t = s && tierOf(s), st = state(kind, of, n); say.className = `sk-say${t ? ` t-${t.id}` : ''}`; say.replaceChildren(...[t && tierTag(t), el('strong', { textContent: s ? T(s.name) : nameOf(kind, of) }), el('small', { textContent: s ? nameOf(kind, of) : T('الشكل الأصلي') })].filter(Boolean));
    act.replaceChildren(...[st === 'worn' ? (n ? go(T('رجّع الأصلي'), () => wear(0), 'alt') : el('p', { className: 'sk-note' }, icon(SIGN.tick), T('مستخدم هسه'))) : st === 'own' ? go(T('استخدمه'), () => wear(n)) : st === 'chest' ? go(T('يطلع بس من الصناديق'), () => pick('chests'), 'alt', icon(SIGN.chest)) : st === 'poor' ? poor(s.price - wallet.beads) : sure(s.price) || go(T('اشتري'), buy, 'go', price(s.price))]);
  }
  // see what the skin does; under it the small print that a skin is only a look
  const play = el('button', { type: 'button', className: 'sk-play', hidden: true, onclick: () => { sound.wake(); if (demo.on) return; if (model && String([model.kind, model.of, model.n]) === String(at[tab])) demo.play(model, { color: tierOf(skin(skinId(...at[tab])))?.color }); } }), rule = el('p', { className: 'sk-rule' }); spot.append(rule, play);
  function demoButton() { const a = !boxed() && at[tab], has = !!a && hasEffect(...a); rule.textContent = T('السكن شكل بس، القوة والسرعة نفسها'); play.hidden = !has; if (has) play.replaceChildren(badge(a[0]), icon(SIGN.play, 'tri'), el('span', { textContent: viewKind(a[0]) === 'kart' ? T('شوف البوست') : T('شوف الحركة') })); }
  // what had the focus keeps it, though its button is a new one
  const keep = f => { const a = document.activeElement, inAct = act.contains(a), inTop = top.contains(a) && a.id, p = root.contains(a) && a.dataset.pick; f(); if (inAct) (act.querySelector('button') || side.querySelector('[data-pick][aria-pressed=true]'))?.focus({ preventScroll: true }); else if (inTop) top.querySelector('#' + inTop)?.focus({ preventScroll: true }); else if (p) side.querySelector(`[data-pick="${p}"]`)?.focus({ preventScroll: true }); };
  const draw = () => { if (open) keep(() => { root.dataset.tab = tab; drawTop(); tab === 'chests' ? drawChests() : tab === 'bag' ? drawBag() : tab === 'all' ? drawAll() : drawSkins(); drawAct(); }); };

  // ---- what the buttons do
  // The big button changes under the finger (buy, sure?, take it off): what spends or changes something wants a moment of quiet since the last press, so a quick double tap is one press
  let lastBig = -1e9; const hasty = () => { const t = performance.now(), d = t - lastBig; lastBig = t; return d < 380; };
  function calmAsk() { clearTimeout(back_); ask = 0; }
  function pick(t, what) {
    sound.wake(); calmAsk(); demo.stop(); if (tab === 'bag') lookedAt(); if (t === 'chests' && t !== tab && !what && !wallet.chests[at.chests]) at.chests = Object.keys(wallet.chests)[0] || at.chests; /* the one that waits, not one to buy */ if (t !== tab && what === undefined && Array.isArray(at[t]) && t !== 'all' && !been.has(t)) { const [k, o] = at[t]; what = [k, o, wallet.wornBy(k, o)]; } been.add(t); const change = t !== tab || (what !== undefined && String(what) !== String(at[t])); tab = t; if (what !== undefined) at[t] = what; if (t !== 'chests' && (t !== 'all' || what)) { const [k, o, n] = at[t]; if (n) markSeen(skinId(k, o, n)); } if (change) { sound.play('tap', { vol: 0.55 }); if (!room.calm) page.animate && say.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 180 }); } draw();
    // running along the cards with the arrows: only the one where it stops is built
    clearTimeout(wait); const now = performance.now(), quick = now - lastPick < 220; lastPick = now; if (quick) wait = setTimeout(stand, 170); else stand();
  }
  function no() { sound.wake(); sound.play('poor'); if (!room.calm) act.animate([{ transform: 'none' }, { transform: 'translateX(-7px)' }, { transform: 'translateX(7px)' }, { transform: 'translateX(-4px)' }, { transform: 'none' }], { duration: 260 }); live.textContent = ''; live.textContent = act.textContent; }
  function buy() {
    sound.wake(); if (hasty()) return; if (!ask) { ask = 1; sound.play('tap'); draw(); clearTimeout(back_); back_ = setTimeout(() => { ask = 0; draw(); }, 4000); live.textContent = T('دوس مرة ثانية حتى تشتري'); return; } calmAsk();
    if (tab === 'chests') { if (!wallet.buyChest(at.chests)) return no(); sound.play('buy'); hopBox = 1; live.textContent = T('صار عندك'); }
    else { const [kind, of, n] = at[tab], id = skinId(kind, of, n); if (!wallet.buy(id)) return no(); markSeen(id); sound.play('buy'); demo.stop(); cheer(tierOf(skin(id)).color); onWear({ kind, of, n }); live.textContent = T('صار عندك'); } draw();
  }
  function wear(n) { if (hasty()) return; const [kind, of] = at[tab]; if (!wallet.wear(kind, of, n)) return; sound.wake(); sound.play('wear'); if (n) { model?.cheer(2.4); room.wave(); } else { demo.stop(); at[tab] = [kind, of, 0]; } onWear({ kind, of, n }); draw(); stand(); }
  function cheer(color) { model?.cheer(3); room.wave(); if (!room.calm) pop = 0.55; const y = model?.mid ?? 1; room.burst('star', { n: 24, y, speed: 4, up: 0.9, size: 0.24, life: 1.3, g: 4, spin: 4, flip: 6, color: [color, 0xffc531, 0xfff3d0] }); room.burst('bead', { n: 14, y, speed: 3.6, up: 1, size: 0.17, life: 1.2, g: 6, color: [0x17c3c0] }); }
  let hopBox = 0, seen = null, played = false;
  function start() { sound.wake(); if (hasty() || !wallet.chests[at.chests]) return; clearTimeout(wait); clearStand(); page.hidden = true; root.classList.add('opening'); if (!opening.run(at.chests)) { page.hidden = false; root.classList.remove('opening'); stand(); } }
  function ended() { page.hidden = false; side.dataset.rail = ''; at.all = star(); wallTop = 0; root.classList.remove('opening'); if (!wallet.chests[at.chests]) { const left = Object.keys(wallet.chests)[0]; if (left) at.chests = left; } shownBeads = wallet.beads; want = ''; const got = tab === 'bag' && opening.prizes.filter(p => p.skin).map(p => skin(p.skin)).pop(); if (tab === 'bag') { bagTop = 0; toBag(got ? [got.kind, got.of] : null); } else { draw(); stand(); } if (matchMedia('(pointer:fine)').matches) act.querySelector('button')?.focus({ preventScroll: true }); }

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
  function clearStand() { job++; demo?.stop(); model?.dispose(); model = null; if (box) box.root.removeFromParent(); box = null; want = ''; }
  async function stand() {
    if (!open || opening.on) return; const key = boxed() ? at.chests : at[tab].join('-'); if (key === want) return tone(); demo.stop(); want = key; const mine = ++job;
    if (boxed()) { model?.dispose(); model = null; box?.root.removeFromParent(); box = chests[key] ||= createChest(key, { quality }); box.open(0); box.root.position.set(0, 0, 0); box.root.scale.setScalar(1); room.holder.add(box.root); turn = -0.42; idle = 2.5; pop = room.calm ? 1 : 0.7; tone(); return aim(true); }
    let m; try { m = await loadModel({ stage, room, quality }, ...at[tab]); } catch (e) { console.warn(e); if (mine === job) want = ''; return; } if (mine !== job || !open || opening.on) return m.dispose();
    const alike = model && model.kind === m.kind && model.of === m.of; box?.root.removeFromParent(); box = null; demo.stop(); model?.dispose(); model = m; if (!alike) { turn = m.yaw; idle = 1.6; } pop = room.calm ? 1 : 0.62; room.holder.add(m.group); if (at[tab][2]) m.cheer(1.9); tone(); aim(true);
  }
  function tone() { if (demo.on) return room.tone(tierOf(skin(skinId(...at[tab])))?.color ?? 0x8f9be0, 0.38, 0.1); if (boxed()) { room.tone(TONE[at.chests], 0.75, 0.6); room.shade(2.9); return; } const [k, o, n] = at[tab], t = n ? tierOf(skin(skinId(k, o, n))) : null; room.tone(t?.color ?? 0x8f9be0, t ? 0.7 + TIERS.indexOf(t) * 0.18 : 0.4, t ? 0.35 + TIERS.indexOf(t) * 0.3 : 0.15); room.shade(model?.shade ?? 1.4, 0.7); }
  function aim(force = false) { const r = spot.getBoundingClientRect(), k = `${r.x | 0},${r.y | 0},${r.width | 0},${r.height | 0},${innerWidth}`; if ((!force && k === lastRect) || !r.width) return; lastRect = k; const v = boxed() ? { tall: 2.35, wide: 2.75, mid: 0.74 } : demo.view || model; if (v) room.frame({ x: (r.x + r.width / 2) / innerWidth, y: (r.y + r.height / 2) / innerHeight, w: r.width / innerWidth, h: r.height / innerHeight }, v.tall, v.wide, v.mid); }
  // a finger or the mouse turns the model; let go, it keeps some of the swing
  let swing = 0; view.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; held = { id: e.pointerId, x: e.clientX, t: e.timeStamp }; swing = 0; try { view.setPointerCapture(e.pointerId); } catch { /* already up */ } });
  view.addEventListener('pointermove', e => { if (held?.id !== e.pointerId) return; const d = (e.clientX - held.x) * 0.0125; turn += d; swing = d / Math.max(0.008, (e.timeStamp - held.t) / 1000); held.x = e.clientX; held.t = e.timeStamp; }); const drop = e => { if (held?.id === e.pointerId) { held = null; idle = 1.4; swing = Math.max(-9, Math.min(9, swing)); } }; view.addEventListener('pointerup', drop); view.addEventListener('pointercancel', drop);

  // ---- keys: the arrows go to the nearest button in that direction (choices are chosen at once), Enter presses it, Escape goes back
  const hiddenIn = b => { const w = b.closest('.sk-wall')?.getBoundingClientRect(), r = w && b.getBoundingClientRect(); return !!w && ((r.top + r.bottom) / 2 < w.top || (r.top + r.bottom) / 2 > w.bottom); }; // scrolled out of sight
  function keys(e) {
    if (!open || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return; if (e.key === 'Escape') { if (e.repeat) return; e.preventDefault(); if (!api.back()) onClose(); return; }
    if (e.repeat && (e.key === 'Enter' || e.key === ' ')) return e.preventDefault(); // a key held down would press the next buttons too, and buy
    if (e.key === 'Tab' || opening.on && e.key.startsWith('Arrow') && opening.step !== 'end') return; const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d) return; e.preventDefault();
    const all = [...(odds || (opening.on ? opening.root : page)).querySelectorAll('button')].filter(b => b.offsetParent && !b.classList.contains('so-tap')), now = all.indexOf(document.activeElement); if (now < 0) return void (all.find(b => b.dataset.pick && b.getAttribute('aria-pressed') === 'true') || all[0])?.focus({ preventScroll: true });
    const a = all[now].getBoundingClientRect(), x = (a.left + a.right) / 2, y = (a.top + a.bottom) / 2; const box_ = all[now].closest('.sk-wall,.sk-rail,.sk-cards'); let best = null, far = Infinity;
    // inside a list that scrolls, its own next one comes first, though it may still lie outside the window; sideways only in the same row
    for (const near of box_ ? [1, 0] : [0]) { if (!best) for (const b of all) { if (near ? !box_.contains(b) : box_?.contains(b)) continue; if (b === all[now]) continue; if (tab === 'bag' && !box_ && hiddenIn(b)) continue; const r = b.getBoundingClientRect(), dx = (r.left + r.right) / 2 - x, dy = (r.top + r.bottom) / 2 - y, along = dx * d[0] + dy * d[1], gap = d[0] ? Math.max(0, r.top - a.bottom, a.top - r.bottom) : Math.max(0, r.left - a.right, a.left - r.right), off = d[0] ? Math.abs(dy) : Math.abs(dx); if (along < 5 || (near && d[0] && gap)) continue; const v = along + off * 0.7 + gap * 3; if (v < far) { far = v; best = b; } } }
    if (!best) return; best.focus({ preventScroll: true }); best.scrollIntoView({ block: 'nearest', inline: 'nearest' }); if (tab !== 'bag' /* there a press puts it on */ && (best.dataset.pick || best.getAttribute('role') === 'tab')) best.click();
  }

  const api = {
    root, get open() { return open; }, get opening() { return opening; }, get room() { return room; }, get model() { return model; },
    show(t = 'all', { mode = null } = {}) {
      if (!room) { room = createRoom({ stage, quality }); demo = createDemo({ stage, room, quality }); opening = createOpening({ stage, room, wallet, quality, parent: root, demo, onWear: k => { markSeen(skinId(k.kind, k.of, k.n)); onWear(k); }, onEnd: ended }); opening.names = k => nameOf(k.kind, k.of); opening.home = () => tab; loadEffects().then(() => { if (open && !opening.on) { side.dataset.rail = ''; draw(); } }); } if (!room.scene.environment) room.scene.environment = stage.scene.environment;
      if (!open) { open = true; root.hidden = false; page.hidden = false; been.clear(); shownBeads = wallet.beads; stage.show(room.scene, room.camera); addEventListener('keydown', keys); off = wallet.on(() => { if (!opening.on) draw(); }); } tab = TABS[t] || t === 'bag' ? t : 'all'; home = tab === 'bag' ? 'bag' : ''; bagMode = mode; bagOnly = 'all'; bagTop = 0; side.dataset.rail = ''; at.all = star(); only = 'all'; wallTop = 0; if (tab === 'all') been.add('all'); else if (tab === 'bag') { at.bag = bagFirst(); if (!wallet.own.length) waitingChest(); } else if (tab !== 'chests') { const [k, o] = at[tab]; at[tab] = [k, o, wallet.wornBy(k, o)]; } else if (!wallet.chests[at.chests]) at.chests = Object.keys(wallet.chests)[0] || at.chests; room.dark(0); want = ''; lastRect = ''; draw(); root.focus({ preventScroll: true }); stand();
    },
    hide() { if (!open) return; open = false; fresh_.forEach(markSeen); fresh_ = []; lookedAt(); bag?.eye?.disconnect(); bag = null; calmAsk(); clearTimeout(wait); odds?.remove(); odds = null; page.inert = false; if (opening.on) opening.quit(); clearStand(); room.fly.clear(); root.classList.remove('opening'); root.hidden = true; removeEventListener('keydown', keys); off?.(); off = null; stage.show(null); sound.rest(); },
    back() { if (!open) return false; if (odds) { odds.close(); return true; } if (opening.back()) return true; if (demo.on) { demo.stop(); lastRect = ''; return true; } if (ask) { calmAsk(); draw(); return true; } if (home === 'bag' && tab !== 'bag') { sound.play('tap', { vol: 0.5 }); toBag(); root.focus({ preventScroll: true }); return true; } return false; },
    redraw() { if (!open) return; side.dataset.rail = ''; draw(); opening.redraw(); odds?.redo(); },
    update(dt) {
      if (!open) return; if (opening.on) { opening.update(dt); room.update(dt * opening.slow()); return; } demo.update(dt); if (demo.on !== played) { played = demo.on; spot.classList.toggle('on', played); tone(); } aim(demo.view !== seen); seen = demo.view; room.dark(demo.dark);
      if (Math.abs(wallet.beads - shownBeads) > 0.5) { shownBeads += (wallet.beads - shownBeads) * (1 - Math.exp(-dt * 7)); if (Math.abs(wallet.beads - shownBeads) <= 0.5) shownBeads = wallet.beads; const b = top.querySelector('.sk-purse b'); if (b) b.textContent = Math.round(shownBeads); if ((count += dt) > 0.07) { count = 0; sound.play('bead', { vol: 0.3 }); } }
      if (demo.yaw !== null) { const d = demo.yaw - turn; turn += Math.atan2(Math.sin(d), Math.cos(d)) * (1 - Math.exp(-dt * 7)); swing = 0; idle = 1.2; } else if (!held) { swing *= Math.exp(-dt * 3.2); turn += swing * dt; idle -= dt; if (idle < 0 && !room.calm) turn += box ? (Math.sin(room.time * 0.7) * 0.42 - turn) * (1 - Math.exp(-dt * 2)) : dt * 0.42 * Math.min(1, -idle); } pop += (1 - pop) * (1 - Math.exp(-dt * 11));
      if (model) { model.group.rotation.y = turn; model.group.scale.setScalar(Math.max(1e-3, pop * demo.size)); model.group.visible = demo.size > 0; model.update(dt); }
      if (box) { box.update(dt); const c = box.root; turn = Math.max(-1.1, Math.min(1.1, turn)); c.rotation.y = turn; hopBox = Math.max(0, hopBox - dt * 2.2); const h = room.calm ? 0 : Math.sin(hopBox * Math.PI) * 0.35; c.position.y = h; c.scale.setScalar(pop); box.light(TONE[box.id], wallet.chests[box.id] ? (room.calm ? 0.25 : 0.24 + Math.sin(room.time * 2.4) * 0.08) : 0); } room.update(dt);
    },
    dispose() { api.hide(); demo?.dispose(); for (const c of Object.values(chests)) c.dispose(); opening?.dispose(); room?.dispose(); root.remove(); },
  };
  return api;
}
