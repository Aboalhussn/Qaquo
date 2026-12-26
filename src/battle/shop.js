// The weapon shop: before a match and at any moment in it. It only shows and asks; the match (server or solo.js) decides what is paid.
import { T, words } from '../lang/index.js';
import './shop.css';
import { worn } from '../../shared/skins/index.js';
import { skinPic } from '../skins/pics.js';
import { WEAPONS, BALLOON, SHOP, priceOf } from '../../shared/battle/config.js';
const el = (tag, o = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(o)) k in e ? (e[k] = v) : e.setAttribute(k, v); e.append(...kids); return e; };
export const COIN = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10.500" fill="#e79a12"/><circle cx="12" cy="11.200" r="9.600" fill="#ffc531"/><path d="M12 5.200l1.900 3.800 4.200.6-3 3 .7 4.200-3.800-2-3.800 2 .7-4.200-3-3 4.200-.6z" fill="#fff3c4"/></svg>';
export const CART = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round"><path d="M2.500 4h3l2.300 11h10.400l2.300-7.500H6.300"/><circle cx="9" cy="19.500" r="1.600" fill="currentColor"/><circle cx="17" cy="19.500" r="1.600" fill="currentColor"/></svg>';
export const money = n => n.toLocaleString('en-US');
// what it is, and power, pace and reach out of five
const ABOUT = words(() => ({ pistol: [T('مسدس'), 2, 3, 3], smg: [T('رشاش خفيف'), 2, 5, 2], shotgun: [T('شوزن'), 5, 1, 1], frost: [T('يبطّئ العدو'), 2, 3, 3], ricochet: [T('طلقته ترتد'), 3, 3, 3], shock: [T('موجة تدفع'), 3, 2, 2], blade: [T('شفرة ترجعلك'), 4, 1, 2], rifle: [T('رشاش'), 3, 4, 4], launcher: [T('قاذف انفجار'), 5, 1, 3], sniper: [T('قناص'), 5, 1, 5], balloon: [T('انفجار باليد'), 4, 1, 2] }));
const LIST = [WEAPONS.find(w => w.start), ...WEAPONS.filter(w => !w.start).sort((a, b) => priceOf(a.id) - priceOf(b.id)), BALLOON];

export function createShop({ parent = document.body, icon, look = () => null, onBuy, onHold, onUndo, onClose }) {
  const purse = el('b', { dir: 'ltr' }), clock = el('span', { className: 'ws-clock', dir: 'ltr' }), title = el('h2', { textContent: T('متجر الأسلحة') }), hint = el('p', { className: 'ws-hint', role: 'status' });
  const undo = el('button', { type: 'button', className: 'ws-undo', textContent: T('رجّع آخر شي') }), go = el('button', { type: 'button', className: 'ws-go' });
  const cards = LIST.map(w => {
    const [kind, ...marks] = ABOUT[w.key], tag = el('span', { className: 'ws-tag' }), own = el('em');
    const b = el('button', { type: 'button', className: 'ws-card' }, el('i', { className: 'ws-pic', innerHTML: icon(w.id) }), el('strong', { textContent: w.name }), el('small', { textContent: kind }),
      el('span', { className: 'ws-bars', 'aria-hidden': 'true' }, ...[T('القوة'), T('السرعة'), T('المدى')].map((n, i) => { const d = el('span', {}, el('u', { textContent: n }), el('s')); d.style.setProperty('--n', marks[i]); return d; })), tag, own);
    b.addEventListener('click', () => { const s = b._s; if (s === 'buy') onBuy(w.id); else if (s === 'own') onHold(w.id); else if (s === 'poor') { b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); say(T`${w.name} يحتاج ${money(priceOf(w.id) - now.money)} بعد. كل قتلة بيها ${money(SHOP.kill)}`); } });
    return { w, b, tag, own, pic: b.firstChild, n: 0 };
  });
  const root = el('div', { className: 'wb-shop', hidden: true, role: 'dialog', 'aria-label': T('متجر الأسلحة') }, el('div', { className: 'ws-box' },
    el('header', {}, title, clock, el('span', { className: 'ws-purse', 'aria-label': T('فلوسك') }, el('i', { innerHTML: COIN }), purse)), el('div', { className: 'ws-grid' }, ...cards.map(c => c.b)), el('footer', {}, hint, undo, go)));
  parent.append(root); undo.addEventListener('click', () => onUndo()); go.addEventListener('click', () => onClose());
  let now = { money: 0, own: [], main: -1, balloons: 0, before: true }, said = 0; const text = (e, v) => { if (e.textContent !== v) e.textContent = v; };
  const say = t => { text(hint, t); said = performance.now(); };
  function paint() {
    text(purse, money(now.money)); undo.hidden = !now.before || !now.bills; text(go, now.before ? T('جاهز') : T('رجوع للعب'));
    for (const c of cards) {
      const { w, b, tag, own } = c, n = w.id === BALLOON.id ? 0 : worn(look(), 'gun', w.id); if (n !== c.n) { c.n = n; if (n) c.pic.replaceChildren(el('img', { src: skinPic('gun', w.id, n), alt: '', draggable: false })); else c.pic.innerHTML = icon(w.id); } // the skin that one wears on it
      const cost = priceOf(w.id), nade = w.id === BALLOON.id, mine = w.start || now.own.includes(w.id), full = nade && now.balloons >= BALLOON.carry, hand = !nade && (now.main > 0 ? now.main === w.id : !!w.start);
      const s = hand ? 'hand' : mine ? 'own' : full ? 'full' : now.money >= cost ? 'buy' : 'poor'; b._s = s; b.dataset.s = s; text(tag, s === 'hand' ? T('بيدك') : s === 'own' ? (w.start ? T('مجاني') : T('عندك')) : s === 'full' ? T('مليان') : money(cost)); text(own, nade && now.balloons ? `×${now.balloons}` : '');
      b.setAttribute('aria-disabled', s === 'full'); b.setAttribute('aria-label', T`${w.name}، ${ABOUT[w.key][0]}، ${s === 'hand' ? T('بيدك') : s === 'own' ? T('عندك، اضغط حتى تشيله') : T`السعر ${cost}`}`);
    }
    if (performance.now() - said > 2500) text(hint, now.before ? T('السلاح اللي تشتريه يبقى وياك كل الجولة') : T`كل قتلة تزيدك ${money(SHOP.kill)}`);
  }
  return {
    root, say, get open() { return !root.hidden; },
    show(s) { now = { ...now, ...s }; said = 0; paint(); if (root.hidden) { root.hidden = false; go.focus({ preventScroll: true }); } },
    set(s) { now = { ...now, ...s }; if (!root.hidden) paint(); },
    bought(id) { const c = cards.find(c => c.w.id === id); if (!c) return; c.b.classList.remove('yes'); void c.b.offsetWidth; c.b.classList.add('yes'); },
    clock(s) { const v = s === null ? '' : String(s); if (clock._v !== v) { clock._v = v; clock.textContent = v; clock.classList.toggle('last', s !== null && s <= 5); } },
    hide() { root.hidden = true; }, dispose() { root.remove(); },
  };
}
// Is there something one does not have yet and could pay?
export const canBuy = (cash, own) => WEAPONS.some(w => !w.start && !own.includes(w.id) && priceOf(w.id) <= cash);
