// skinModel(gun, n, quality) -> the model of a gun in a skin: what models.js gives (body, moves, act, muzzle, fore, recoil) plus its material; built on
// first use and shared by everybody who wears it, null when there is no such skin. A skin (one file per gun) says:
//   tex   pictures, see paint.js
//   by    style per original paint: INK GRAPH SLATE HULL STEEL PALE BLACK SHELL, GLOW (light) and HOT (its bright spots); see dress.js for a style
//   at    { body | number of the moving part: { '3 5-7': style, or null = left out } }, numbers in the order of the parts in guns/*.js
//   add   (high) => { body | number: [new parts] }
//   spin  high => [{ geo: [parts], at, act(mesh, state) }]: parts that move by themselves; quality low bakes them into the body
import { model } from '../models.js';
import { skinMaterial } from './material.js';
import { pictures } from './paint.js';
import { redo } from './dress.js';
import pistol from './pistol.js';
import rifle from './rifle.js';
import sniper from './sniper.js';
import launcher from './launcher.js';
import shotgun from './shotgun.js';
import shock from './shock.js';
import frost from './frost.js';
import ricochet from './ricochet.js';
import blade from './blade.js';
import smg from './smg.js';
const ALL = [pistol, sniper, launcher, shotgun, shock, rifle, frost, ricochet, blade, smg];
const NAMES = { 0x1d2230: 'INK', 0x2b3142: 'GRAPH', 0x465069: 'SLATE', 0x8b95aa: 'STEEL', 0xc3cad8: 'STEEL', 0xdfe4ee: 'PALE', 0x86d62a: 'SHELL', 0x07090f: 'BLACK', 0x10131c: 'BLACK', 0x120d04: 'BLACK', 0xa8ffe4: 'HOT', 0xfff3c8: 'HOT', 0xff8ade: 'HOT', 0xb8630c: 'DEEP' }; // everything else that is solid is the HULL
const span = s => new Set(s.split(' ').flatMap(r => { const [a, b = a] = r.split('-').map(Number); return Array.from({ length: b - a + 1 }, (_, i) => a + i); }));
const cache = new Map(), pics = new Map();
// the pictures of a skin (one array texture), shared by the gun and by what it does to somebody it knocks out (src/skins/ko)
export function skinPictures(id, n, high) { const def = ALL[id]?.[n - 1], k = `${id}:${n}:${high}`; if (def && !pics.has(k)) pics.set(k, pictures(def.tex, high ? 256 : 128)); return pics.get(k) ?? null; }
export function skinModel(id, n, quality) {
  const def = ALL[id]?.[n - 1]; if (!def) return null; const high = quality !== 'low', key = `${id}:${n}:${high}`; if (cache.has(key)) return cache.get(key);
  const M = model(id), add = def.add?.(high) || {}, spin = def.spin?.(high) || [], body = add.body || [];
  if (!high) for (const s of spin.splice(0)) body.push(...s.geo.map(g => g.translate(...s.at)));
  const dressed = (k, geo, at) => { const own = Object.entries(def.at?.[k] || {}).map(([s, v]) => [span(s), v]);
    return redo(geo, (i, c, light) => { for (const [s, v] of own) if (s.has(i)) return v; const b = def.by, w = NAMES[c]; return light ? { rough: 0.4, metal: 2, ...((w === 'HOT' && b.HOT) || (w === 'DEEP' && b.DEEP) || b.GLOW) } : w === 'BLACK' ? b.BLACK : b[w || 'HULL']; }, k === 'body' ? body : add[k], -at[2]); };
  const out = { ...M, skin: true, body: dressed('body', M.body, [0, 0, 0]), moves: M.moves.map((o, i) => ({ geo: dressed(i, o.geo, o.at), at: o.at })), material: skinMaterial(skinPictures(id, n, high)) };
  const own = out.moves.length; for (const s of spin) out.moves.push({ geo: redo(s.geo[0], () => undefined, s.geo.slice(1)), at: s.at, small: true });
  if (spin.length) out.act = (mv, s) => { M.act?.(mv, s); spin.forEach((q, i) => q.act(mv[own + i], s)); };
  cache.set(key, out); return out;
}
