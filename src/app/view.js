// First or third person, one choice for every mode, kept on this device. V on a keyboard, a button on a phone.
const KEY = 'qaquo.view'; let now = null; const heard = new Set();
export const getView = () => { if (!now) { try { now = localStorage.getItem(KEY) === 'first' ? 'first' : 'third'; } catch { now = 'third'; } } return now; };
export function setView(v) { now = v === 'first' ? 'first' : 'third'; try { localStorage.setItem(KEY, now); } catch { /* private mode */ } for (const f of heard) f(now); }
export const toggleView = () => setView(getView() === 'first' ? 'third' : 'first');
export const onView = f => { heard.add(f); return () => heard.delete(f); };
export const VIEW_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="3" fill="currentColor"/></svg>';
export const VIEW_LABEL = { first: 'منظور الشخص الثالث', third: 'منظور الشخص الأول' }; // what a press changes to
