// First or third person: one choice for every mode, kept on this device under "qaquo.view" ('third' until somebody chooses).
const KEY = 'qaquo.view', ok = v => v === 'first' || v === 'third', subs = new Set();
let view = 'third'; try { const v = localStorage.getItem(KEY); if (ok(v)) view = v; } catch { /* private mode */ }
export const getView = () => view;
export function setView(v) { if (!ok(v) || v === view) return; view = v; try { localStorage.setItem(KEY, v); } catch { /* private mode */ } for (const f of [...subs]) f(v); }
export const toggleView = () => setView(view === 'first' ? 'third' : 'first');
export function onView(f) { subs.add(f); return () => subs.delete(f); }
