// The game's two languages. Every text a player can see is written in Iraqi Arabic in the code and wrapped: T('لحظة...') or T`غرفة ${code}`.
// English comes from en.js, by the Arabic text ({} for each value). The language can change at any moment, on the same page: switchLang('en').
// What stands on the page then is told again in the new language, because T remembers what it said. So that nothing stays behind:
//   - a constant with texts, made when a file loads:   const NAMES = words(() => ({ race: T('سباق') }))   the same object gets the new texts
//   - a text kept in a variable:                       onLang(() => { title = again(title); draw(); })
//   - whatever is drawn some other way:                onLang(draw)
import { EN } from './en.js';
const KEY = 'qaquo.lang', ok = l => l === 'ar' || l === 'en', MARK = '\u2060'; // the key of race/ui/i18n.js too
const read = () => { try { const l = localStorage.getItem(KEY); if (ok(l)) return l; } catch { /* private mode, or node */ } const q = typeof location === 'undefined' ? null : new URLSearchParams(location.search).get('l'); return ok(q) ? q : null; }; // ?l=en: a friend's link or the computer's code, for whoever never chose
export let LANG = read() ?? 'ar', RTL = LANG === 'ar', DIR = RTL ? 'rtl' : 'ltr';
const fill = (s, v) => { let i = 0; return typeof s === 'function' ? s(...v) : v.length ? s.replace(/\{(\d?)\}/g, (_, k) => v[k === '' ? i++ : +k]) : s; };
// Two Arabic texts may have the same English. The second and third get unseen marks at the end, so the way back finds the right one.
const twin = new Map(); { const n = new Map(); for (const [k, v] of Object.entries(EN)) if (typeof v === 'string') { const c = n.get(v) || 0; if (c) twin.set(k, MARK.repeat(c)); n.set(v, c + 1); } }
const missed = new Set(), said = new Map(); // text as shown -> how to say it: [key, values]
const tell = (key, v) => { if (RTL) return fill(key, v); if (key in EN) return fill(EN[key], v) + (twin.get(key) || ''); if (/[\u0600-\u06ff]/.test(key) && !missed.has(key)) { missed.add(key); console.warn('no English for:', key); } return fill(key, v); };
export function T(s, ...v) {
  const key = typeof s === 'string' ? s : s.join('{}'), out = tell(key, v);
  if (!said.has(out)) { if (said.size > room) forget(); said.set(out, [key, v]); } return out;
}
// A long evening says thousands of texts with numbers and names in them. The old ones go, but never what stands on the page
let room = 6000; function forget() {
  const keep = new Set(); if (typeof document !== 'undefined') each(document.body, s => { keep.add(s); return s; }); const old = [...said].filter(([k, q]) => q[1].length && !keep.has(k)); for (const [k] of old.slice(0, Math.max(0, said.size - 4000))) said.delete(k); room = Math.max(6000, said.size + 2000);
}
// A name with its own English, whatever en.js says of the same word. It carries an unseen mark, so it is told apart from that word
export function both(ar, en) { const k = ar + MARK; EN[k] = en; return T(k); }
export const plain = s => s.replace(/\u2060/g, ''); // for what leaves the page: without the unseen marks
// A text that T gave earlier, in the language of now
export const again = s => { const q = typeof s === 'string' && said.get(s); return q ? T(q[1].length ? { join: () => q[0] } : q[0], ...q[1].map(again)) : s; };

const subs = new Set(), sets = [];
export const onLang = f => { subs.add(f); return () => subs.delete(f); };
export function words(make) { const o = make(); sets.push(() => copy(o, make())); return o; }
function copy(a, b) { for (const k of Object.keys(b)) if (typeof b[k] === 'string') a[k] = b[k]; else if (b[k] && typeof b[k] === 'object' && a[k] && typeof a[k] === 'object') copy(a[k], b[k]); }
// Names in shared/ are Arabic because the server uses them too; the page changes them before anything reads them (see names.js)
export function rename(list, ...fields) { const born = [...list].map(o => fields.map(f => o[f])), put = () => [...list].forEach((o, i) => fields.forEach((f, k) => { if (typeof born[i][k] === 'string') o[f] = T(born[i][k]); })); put(); sets.push(put); }

const ATTR = ['aria-label', 'title', 'placeholder', 'alt', 'aria-description'], page = () => { const d = document.documentElement; d.lang = LANG; d.dir = DIR; d.style.setProperty('--dir', DIR); };
// Everything on the page that T said, also in what is hidden right now: f(text) gives what should stand there
function each(root, f) {
  const walk = document.createTreeWalker(root, 5 /* elements and texts */); for (let n = walk.currentNode; n; n = walk.nextNode()) {
    if (n.nodeType === 3) { const t = n.data, s = said.has(t) ? t : t.trim(); if (s && said.has(s)) { const w = f(s); if (w !== s) n.data = t === s ? w : t.replace(s, () => w); } }
    else for (const a of ATTR) { const s = n.getAttribute(a), w = s && said.has(s) ? f(s) : s; if (w !== s) n.setAttribute(a, w); }
  }
}
export function switchLang(l) {
  if (!ok(l)) return; try { localStorage.setItem(KEY, l); } catch { /* private mode */ } if (l === LANG) return;
  LANG = l; RTL = l === 'ar'; DIR = RTL ? 'rtl' : 'ltr'; for (const f of sets) f();
  if (typeof document !== 'undefined') { page(); document.title = again(document.title); each(document.body, again); } for (const f of [...subs]) try { f(l); } catch (e) { console.warn(e); }
}
if (typeof document !== 'undefined') { page(); T('قاقو'); }
