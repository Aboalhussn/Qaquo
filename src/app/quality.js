// How finely the game is drawn: ?q=low|medium|high for tests, then what was picked in the settings, then low on phones and high elsewhere.
import { T, words } from '../lang/index.js';
export const QUALITIES = words(() => [['low', T('خفيفة')], ['medium', T('متوسطة')], ['high', T('عالية')]]);
const KEY = 'qaquo-quality', ok = q => QUALITIES.some(([k]) => k === q), read = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
export const quality = [new URLSearchParams(location.search).get('q'), read()].find(ok) || (window.QaquoApp || matchMedia('(pointer:coarse)').matches ? 'low' : 'high');
export function setQuality(q) { try { localStorage.setItem(KEY, q); } catch { /* private mode */ } } // counts from the next load
