// First or third person: one choice for every mode, kept on this device under "qaquo.view" ('third' until somebody chooses).
const KEY = 'qaquo.view', ok = v => v === 'first' || v === 'third', subs = new Set();
let view = 'third'; try { const v = localStorage.getItem(KEY); if (ok(v)) view = v; } catch { /* private mode */ }
export const getView = () => view;
export function setView(v) { if (!ok(v) || v === view) return; view = v; try { localStorage.setItem(KEY, v); } catch { /* private mode */ } for (const f of [...subs]) f(v); }
export const toggleView = () => setView(view === 'first' ? 'third' : 'first');
export function onView(f) { subs.add(f); return () => subs.delete(f); }
// The same button in every mode.
export const VIEW_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="3" fill="currentColor"/></svg>';
export const VIEW_LABEL = { first: 'منظور الشخص الثالث', third: 'منظور الشخص الأول' }; // what a press changes to
