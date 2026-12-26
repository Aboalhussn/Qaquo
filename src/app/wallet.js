// What this player owns: beads (the money of the skin shop, not the money inside a war match), chests, skins, and which skins are worn.
// Kept in the page's storage, and in the Android app a second time in the app's own, so neither an update nor another port loses it.
//   wallet.beads, wallet.chests = { reed: 2 }, wallet.has(id), wallet.wornBy('gun', 5) -> n, wallet.look -> [ids]
//   wallet.give({ beads, chest | chests, why }), wallet.buy(id), wallet.buyChest('reed'), wallet.open('reed') -> prizes, wallet.wear('gun', 5, n)
//   wallet.on(what => ...): 'give' | 'buy' | 'open' | 'wear' | 'load'
// Other parts of the game that only want to give something use globalThis.qaquoWallet?.give({ ... }): without the shop it is not there and nothing happens.
import { present } from '../skins/icons.js';
import { CHESTS, KINDS, ROUND, STEPS, chest as chestOf, cleanLook, openChest, skin, skinId, worn } from '../../shared/skins/index.js';
const KEY = 'qaquo-wallet', whole = (v, max = 1e7) => (Number.isFinite(v) ? Math.max(0, Math.min(max, Math.floor(v))) : 0);
const FRESH = () => ({ v: 1, rev: 0, beads: 300, chests: { reed: 1 }, own: [], look: [], points: 0, turn: 0 }); // the first chest and some beads are a welcome
const clean = s => { if (!s || typeof s !== 'object' || s.v !== 1) return null; const own = Array.isArray(s.own) ? [...new Set(s.own.filter(id => skin(id)))] : [], chests = {}; for (const c of CHESTS) if (whole(s.chests?.[c.id], 999)) chests[c.id] = whole(s.chests[c.id], 999);
  return { v: 1, rev: whole(s.rev, 1e12), beads: whole(s.beads), chests, own, look: cleanLook(s.look).filter(id => own.includes(id)), points: whole(s.points, 1e6), turn: whole(s.turn, 1e9) }; };
const parse = t => { try { return clean(JSON.parse(t)); } catch { return null; } };

const storage = () => { try { return globalThis.localStorage; } catch { return null; } }; // with cookies blocked even asking for it throws, and that would stop the whole game

export function createWallet({ store = storage(), app = globalThis.window?.QaquoApp, rnd = Math.random } = {}) {
  const subs = new Set(); let s = FRESH();
  const read = () => { const all = []; try { all.push(parse(store.getItem(KEY))); } catch { /* private mode */ } try { all.push(parse(app?.kept?.())); } catch { /* an older app */ } return all.filter(Boolean).sort((a, b) => b.rev - a.rev)[0] || null; };
  const save = () => { s.rev++; const t = JSON.stringify(s); try { store.setItem(KEY, t); } catch { /* private mode: it lasts until the page closes */ } try { app?.keep?.(t); } catch { /* an older app */ } };
  const load = () => { const t = read(); if (t && t.rev >= s.rev) s = t; }, tell = (what, info) => { for (const f of [...subs]) f(what, info); };
  // Another tab may have changed it: always start from what is stored
  const change = (what, f) => { load(); const r = f(); if (r) { save(); tell(what, r); } return r; };
  load(); if (typeof addEventListener === 'function') addEventListener('storage', e => { if (e.key === KEY) { load(); tell('load'); } });
  const w = {
    get beads() { return s.beads; }, get chests() { return { ...s.chests }; }, get own() { return [...s.own]; }, get look() { return [...s.look]; },
    // the way to the next free chest: points of STEPS, and which chest it is
    get next() { return { points: s.points, of: STEPS, chest: ROUND[s.turn % ROUND.length] }; },
    has: id => s.own.includes(id), wornBy: (kind, of) => worn(s.look, kind, of),
    on(f) { subs.add(f); return () => subs.delete(f); },
    // { beads, chest: 'copper', chests: { reed: 2 }, points } -> what was really given: { beads, chests: [ids], why }, or null
    give({ beads = 0, chest = null, chests = null, points = 0, why = '' } = {}) {
      return change('give', () => { const got = { beads: whole(beads, 1e5), chests: [], why }, add = (id, n = 1) => { if (chestOf(id)) for (let i = 0; i < whole(n, 50); i++) { s.chests[id] = (s.chests[id] || 0) + 1; got.chests.push(id); } };
        s.beads = whole(s.beads + got.beads); if (chest) add(chest); for (const [id, n] of Object.entries(chests || {})) add(id, n);
        s.points += whole(points, 100); while (s.points >= STEPS) { s.points -= STEPS; add(ROUND[s.turn++ % ROUND.length]); } return got.beads || got.chests.length || points ? got : null; });
    },
    buy(id) { return change('buy', () => { const k = skin(id); if (!k || k.price === null || s.own.includes(id) || s.beads < k.price) return null; s.beads -= k.price; s.own.push(id); put(k.kind, k.of, k.n); return { skin: id }; }); },
    buyChest(id) { return change('buy', () => { const c = chestOf(id); if (!c || s.beads < c.price) return null; s.beads -= c.price; s.chests[id] = (s.chests[id] || 0) + 1; return { chest: id }; }); },
    // Opened and saved at once; the show comes after it, so closing the game in the middle loses nothing
    open(id) { let out = null; change('open', () => { if (!s.chests[id]) return null; if (!--s.chests[id]) delete s.chests[id]; out = openChest(id, s.own, rnd); for (const p of out) { if (p.beads) s.beads = whole(s.beads + p.beads); if (p.skin && p.again) s.beads = whole(s.beads + p.again); else if (p.skin) s.own.push(p.skin); } return { chest: id, prizes: out }; }); return out; },
    show: present, // how to show a chest, a skin or beads in a notice: { name, svg, beads }
    wear(kind, of, n) { return change('wear', () => { if (!KINDS[kind] || (n && !s.own.includes(skinId(kind, of, n)))) return null; put(kind, of, n); return { kind, of, n }; }); },
  };
  function put(kind, of, n) { s.look = s.look.filter(id => { const k = skin(id); return k.kind !== kind || k.of !== of; }); if (n) s.look.push(skinId(kind, of, n)); }
  return w;
}
export const wallet = createWallet(); globalThis.qaquoWallet = wallet;
