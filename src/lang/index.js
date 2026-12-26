// The game's two languages. Every text a player can see is written in Iraqi Arabic in the code and wrapped: T('لحظة...') or T`غرفة ${code}`.
// English comes from en.js, by the Arabic text ({} for each value). The language is read once, when the page loads: changing it loads the page again.
import { EN } from './en.js';
const KEY = 'qaquo.lang', ok = l => l === 'ar' || l === 'en'; // the key of race/ui/i18n.js too
const read = () => { try { const l = localStorage.getItem(KEY); if (ok(l)) return l; } catch { /* private mode, or node */ } const q = typeof location === 'undefined' ? null : new URLSearchParams(location.search).get('l'); return ok(q) ? q : null; }; // ?l=en: a friend's link or the computer's code, for whoever never chose
export const LANG = read() ?? 'ar', RTL = LANG === 'ar', DIR = RTL ? 'rtl' : 'ltr';
export function setLang(l) { if (ok(l)) try { localStorage.setItem(KEY, l); } catch { /* private mode */ } }
const fill = (s, v) => { let i = 0; return typeof s === 'function' ? s(...v) : v.length ? s.replace(/\{(\d?)\}/g, (_, k) => v[k === '' ? i++ : +k]) : s; };
const missed = new Set();
export function T(s, ...v) {
  const key = typeof s === 'string' ? s : s.join('{}'); if (RTL) return fill(key, v);
  if (key in EN) return fill(EN[key], v); if (/[\u0600-\u06ff]/.test(key) && !missed.has(key)) { missed.add(key); console.warn('no English for:', key); } return fill(key, v);
}
// Names in shared/ are Arabic because the server uses them too; the page changes them before anything reads them (see names.js)
export function rename(list, ...fields) { if (!RTL) for (const o of list) for (const f of fields) if (typeof o[f] === 'string') o[f] = T(o[f]); }
if (typeof document !== 'undefined') { const d = document.documentElement; d.lang = LANG; d.dir = DIR; d.style.setProperty('--dir', DIR); }
