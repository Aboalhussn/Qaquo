// The skin shop has the English of all its texts, and a picture for every skin; the names of skins, tiers and chests too.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { parseAst } from 'vite';
import MINE from '../src/skins/texts.en.js';
import { EN } from '../src/lang/en.js';
import { CHESTS, KINDS, SKINS, TIERS, skinId } from '../shared/skins/index.js';
const AR = /[\u0600-\u06ff]/, has = k => k in MINE || k in EN, walk = (n, f, up = null) => { if (Array.isArray(n)) return n.forEach(x => walk(x, f, up)); if (!n || typeof n.type !== 'string') return; f(n, up); for (const k in n) if (k !== 'type' && n[k] && typeof n[k] === 'object') walk(n[k], f, n); };
test('every text has its English', () => {
  const bad = []; for (const f of readdirSync('src/skins').filter(f => /\.js$/.test(f) && f !== 'texts.en.js')) walk(parseAst(readFileSync(`src/skins/${f}`, 'utf8')), (n, up) => { const key = n.type === 'Literal' && typeof n.value === 'string' ? n.value : n.type === 'TemplateLiteral' ? n.quasis.map(q => q.value.cooked).join('{}') : null; if (key && AR.test(key) && (!has(key) || !(up?.tag?.name === 'T' || up?.callee?.name === 'T'))) bad.push(`${f}: ${key}`); });
  for (const x of [...SKINS, ...TIERS, ...CHESTS]) if (!has(x.name)) bad.push(x.name); assert.deepEqual(bad, []);
});
test('as many blanks in both languages, and nothing said in two ways', () => { for (const [ar, en] of Object.entries(MINE)) { assert.equal((en.match(/\{\}/g) || []).length, (ar.match(/\{\}/g) || []).length, ar); if (ar in EN) assert.equal(EN[ar], en, ar); } });
test('every skin and every original has a small picture', () => { for (const [kind, k] of Object.entries(KINDS)) for (let of = 0; of < k.count; of++) for (const n of [0, ...SKINS.filter(s => s.kind === kind && s.of === of).map(s => s.n)]) { const f = `src/skins/pics/${skinId(kind, of, n)}.webp`; assert.ok(existsSync(f), f); assert.ok(statSync(f).size <= 7000, f); } });
