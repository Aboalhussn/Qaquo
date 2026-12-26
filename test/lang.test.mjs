// Every Arabic text that a player can see is wrapped in T(...) and has its English.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { parseAst } from 'vite';
import { EN } from '../src/lang/en.js';
import { PLACES, RANDOM } from '../shared/places/index.js';
import * as WAR from '../shared/battle/config.js';
import * as PAINT from '../shared/paint/config.js';
import { ITEMS } from '../shared/bomb/config.js';
import { TOYS, MODE_NAME } from '../shared/bomb/cast.js';
const AR = /[\u0600-\u06ff]/, files = d => readdirSync(d, { withFileTypes: true }).flatMap(e => (e.isDirectory() ? files(`${d}/${e.name}`) : /\.js$/.test(e.name) ? [`${d}/${e.name}`] : []));
// Arabic on purpose: signs and drawings in the world, names of the languages, files with both languages, pages for developers
const FREE = [/^src\/lang\//, /^src\/world\//, /^src\/race\//, /\/(dev|vendor|arena|arms)\//, /\.look\.js$/, /^src\/paint\/places\//, /^src\/net\/cars\.js$/, /test-page\.js$/, /^src\/battle\/maps\//, /^src\/bomb\/maps\//, /^src\/battle\/(test|dev)/, /signs?\.js$/], KEEP = new Set(['عربي', 'لاعب واحد', 'لاعبين اثنين']);
const each = (n, f, up = []) => { if (Array.isArray(n)) return n.forEach(x => each(x, f, up)); if (!n || typeof n.type !== 'string') return; f(n, up); for (const k in n) if (k !== 'type' && n[k] && typeof n[k] === 'object') each(n[k], f, [...up, n]); };
test('Arabic texts are wrapped and have their English', () => {
  const bad = [], keys = new Set();
  for (const f of files('src').filter(x => !FREE.some(r => r.test(x)))) each(parseAst(readFileSync(f, 'utf8')), (n, up) => {
    const p = up.at(-1), key = n.type === 'Literal' && typeof n.value === 'string' ? n.value : n.type === 'TemplateLiteral' ? n.quasis.map(q => q.value.cooked).join('{}') : null; if (key === null) return;
    const wrapped = p?.tag?.name === 'T' || p?.callee?.name === 'T'; if (wrapped) keys.add(key);
    if (AR.test(key) && !KEEP.has(key) && !wrapped && !up.some(u => u.type === 'CallExpression' && u.callee.name === 'T')) bad.push(`${f}: ${key.slice(0, 60)}`); });
  assert.deepEqual(bad, []); assert.deepEqual([...keys].filter(k => AR.test(k) && !(k in EN)), []);
});
test('names in shared/ have their English', () => {
  const all = [...Object.values(PLACES).flat(), RANDOM].flatMap(p => [p.name, p.line]).concat([...WAR.TEAMS, ...WAR.WEAPONS, WAR.BALLOON, ...Object.values(WAR.ARENAS), ...WAR.CHARACTERS, ...PAINT.TEAMS, ...PAINT.WEAPONS, PAINT.BOMB, ...Object.values(PAINT.SPECIALS), ...PAINT.PAINTERS, ...TOYS, ...ITEMS, MODE_NAME].map(x => x.name), MODE_NAME.line);
  assert.deepEqual([...new Set(all)].filter(n => n && !(n in EN)), []);
});
test('an English text has the same number of blanks', () => { for (const [ar, en] of Object.entries(EN)) if (typeof en === 'string') assert.equal((en.match(/\{\}/g) || []).length, (ar.match(/\{\}/g) || []).length, ar); });
