// The skins of the weapons and the people: only looks, never a number of the game. Client and server read this; the looks themselves are
// drawn in src/ (see skins.md there). A skin is one number, id = kind + who * 10 + n, so a player's whole choice is a short list of numbers.
import { GUNS } from './guns.js';
import { HEROES } from './heroes.js';
import { ARMS } from './arms.js';
import { PAINTERS } from './painters.js';
import { RACERS } from './racers.js';
// gun: war weapons · hero: war people · arm: paint weapons · painter: paint people · racer: kart with its driver (the order of COLORS). count: how many of them there are
export const KINDS = { gun: { base: 1000, count: 10, list: GUNS }, hero: { base: 2000, count: 6, list: HEROES }, arm: { base: 3000, count: 6, list: ARMS }, painter: { base: 4000, count: 4, list: PAINTERS }, racer: { base: 5000, count: 6, list: RACERS } };
// price in beads for a rare and a royal one; a legendary one only comes out of a chest. again: beads for one that is already owned
export const TIERS = [{ id: 'rare', name: 'نادر', color: 0x3fb6ff, price: 400, again: 120 }, { id: 'royal', name: 'ملكي', color: 0xb14cff, price: 1200, again: 350 }, { id: 'legend', name: 'أسطوري', color: 0xffb81f, price: null, again: 900 }];
export const tierOf = s => TIERS.find(t => t.id === s.tier);
export const skinId = (kind, of, n) => KINDS[kind].base + of * 10 + n;
// { id, kind, of, n, name, tier, price }
export const SKINS = Object.entries(KINDS).flatMap(([kind, k]) => k.list.map(s => ({ ...s, kind, id: skinId(kind, s.of, s.n), price: TIERS.find(t => t.id === s.tier).price })));
const BY = new Map(SKINS.map(s => [s.id, s]));
export const skin = id => BY.get(id) ?? null;
export const skinsOf = (kind, of) => SKINS.filter(s => s.kind === kind && s.of === of);
// What somebody wears: a list of ids, at most one for each weapon or person. Anything else is dropped.
export function cleanLook(list) { if (!Array.isArray(list)) return []; const seen = new Set(), out = []; for (const id of list.slice(0, 64)) { const s = BY.get(id), k = s && s.kind + s.of; if (!s || seen.has(k)) continue; seen.add(k); out.push(id); } return out; }
// n of the skin that a look has for this weapon or person; 0 is the look it was born with
export function worn(look, kind, of) { if (look) for (const id of look) { const s = BY.get(id); if (s && s.kind === kind && s.of === of) return s.n; } return 0; }

// The chests. draws: how many skins; odds: the chance of each kind of skin for every draw; sure: the first draw is this kind; beads: [least, most] beside them
export const CHESTS = [
  { id: 'reed', name: 'صندوق القصب', price: 250, draws: 1, odds: { rare: 0.8, royal: 0.17, legend: 0.03 }, beads: [40, 90] },
  { id: 'copper', name: 'صندوق الصفافير', price: 700, draws: 2, odds: { rare: 0.55, royal: 0.36, legend: 0.09 }, beads: [90, 180] },
  { id: 'babil', name: 'صندوق بابل', price: 2200, draws: 3, odds: { rare: 0.3, royal: 0.5, legend: 0.2 }, sure: 'legend', beads: [200, 400] },
];
export const chest = id => CHESTS.find(c => c.id === id) ?? null;
// Finished matches bring chests: every STEPS points one, in this order, round and round. A match gives one point, a won one two.
export const STEPS = 5, ROUND = ['reed', 'copper', 'reed', 'copper', 'babil'];
// Beads for a finished match. place of players; won: first, or the winning side; minutes really played.
export function prize({ place = 0, of = 0, won = false, minutes = 0 }) { if (!(minutes >= 1)) return null; const long = Math.min(8, minutes) * 16, better = of > 1 && place > 0 ? ((of - place) / (of - 1)) * 40 : 0; return { beads: Math.round((30 + long + better + (won ? 40 : 0)) / 5) * 5, points: won ? 2 : 1 }; }
// Opens a chest: what comes out, the best last. own: Set of ids, rnd: 0..1. A kind of skin that is complete gives beads instead.
export function openChest(id, own, rnd = Math.random) {
  const c = chest(id); if (!c) return null; const have = new Set(own), out = [{ beads: Math.round((c.beads[0] + rnd() * (c.beads[1] - c.beads[0])) / 5) * 5 }];
  for (let i = 0; i < c.draws; i++) {
    let r = rnd(), tier = 'rare'; for (const [k, p] of Object.entries(c.odds)) { tier = k; if ((r -= p) < 0) break; } if (!i && c.sure) tier = c.sure;
    const all = SKINS.filter(s => s.tier === tier), left = all.filter(s => !have.has(s.id)), from = left.length ? left : all, s = from[Math.min(from.length - 1, Math.floor(rnd() * from.length))]; out.push({ skin: s.id, again: left.length ? 0 : tierOf(s).again }); have.add(s.id);
  }
  const rank = p => (p.skin ? 1 + TIERS.indexOf(tierOf(skin(p.skin))) : 0); return out.sort((a, b) => rank(a) - rank(b));
}
