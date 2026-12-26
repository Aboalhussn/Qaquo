// The language changes in place: what T said is told again in the other language, back and forth, and nothing is lost on the way.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../src/lang/names.js';
import { EN } from '../src/lang/en.js';
import * as L from '../src/lang/index.js';
import { CARS } from '../src/net/cars.js';
import { PLACES } from '../shared/places/index.js';
import { WEAPONS } from '../shared/battle/config.js';
import { SKINS, TIERS, CHESTS } from '../shared/skins/index.js';
import { ITEMS } from '../shared/bomb/config.js';
import { TOYS } from '../shared/bomb/cast.js';
const { T, again, both, onLang, plain, rename, switchLang, words } = L, AR = /[\u0600-\u06ff]/, blanks = k => (k.match(/\{\d?\}/g) || []).length, sayAll = () => Object.keys(EN).map(k => { const n = blanks(k); return n ? T({ join: () => k }, ...Array.from({ length: n }, (_, i) => 7 + i)) : T(k); });
test.beforeEach(() => switchLang('ar'));

test('every text finds its way there and back, also when two have the same English', () => {
  const ar = sayAll(); switchLang('en'); const en = sayAll(); assert.deepEqual(ar.map(again), en); switchLang('ar'); assert.deepEqual(en.map(again), ar);
  const same = new Map(); en.forEach((t, i) => { assert.ok(!same.has(t) || same.get(t) === ar[i], `"${plain(t)}" comes from "${same.get(t)}" and "${ar[i]}"`); same.set(t, ar[i]); });
});
test('values inside a text change with it, names of players do not', () => {
  const a = T`${T('سباق')} وحدك`, b = T`فاز ${'Omar $1'}`; switchLang('en'); assert.equal(plain(again(a)), plain(T`${T('سباق')} وحدك`)); assert.ok(!AR.test(again(a))); assert.ok(again(b).includes('Omar $1')); const e = again(a); switchLang('ar'); assert.equal(again(e), a); assert.equal(again('Omar'), 'Omar'); assert.equal(again(undefined), undefined);
});
test('words: the same object, new texts, everything else stays', () => {
  const o = words(() => ({ race: T('سباق'), n: 3, list: [T('سهل'), 5, { deep: T('وسط') }] })), list = o.list, was = JSON.stringify(o); switchLang('en'); assert.equal(o.list, list); assert.ok(!AR.test(JSON.stringify(o))); assert.equal(o.n, 3); assert.equal(o.list[1], 5); switchLang('ar'); assert.equal(JSON.stringify(o), was);
});
test('rename: names of shared/ in the language of now', () => {
  const lists = [...Object.values(PLACES).flat(), ...WEAPONS, ...SKINS, ...TIERS, ...CHESTS, ...ITEMS, ...TOYS], names = () => lists.map(x => x.name), was = names(); assert.ok(was.every(n => AR.test(n))); switchLang('en'); assert.deepEqual(names().filter(n => AR.test(n)), []); switchLang('ar'); assert.deepEqual(names(), was);
  const own = [{ name: 'سباق', id: 4 }]; rename(own, 'name', 'line'); switchLang('en'); assert.equal(own[0].name, T('سباق')); assert.ok(!('line' in own[0])); assert.equal(own[0].id, 4);
});
test('both: a name keeps its own English beside the same word', () => {
  const ar = CARS.map(c => c.name); switchLang('en'); assert.deepEqual(CARS.map(c => plain(c.name)), ['Sagr', 'Noomiya', 'Tantal', 'Raad', 'Hawwinha', 'Shwarib']); const en = CARS.map(c => c.name); switchLang('ar'); assert.deepEqual(CARS.map(c => c.name), ar); assert.deepEqual(en.map(again), ar); assert.equal(plain(both('سباق', 'Zed')), 'سباق'); switchLang('en'); assert.notEqual(plain(T('سباق')), 'Zed');
});
test('many switches: listeners once each, off means off, a broken one stops nobody, a wrong language is ignored', () => {
  let n = 0, m = 0; const warn = console.warn; console.warn = () => {}; const off0 = onLang(() => { throw new Error('x'); }), off1 = onLang(() => n++), off2 = onLang(() => m++); const t = T('سباق'); let now = t;
  for (let i = 0; i < 20; i++) { switchLang(i % 2 ? 'ar' : 'en'); now = again(now); if (i === 9) off2(); } console.warn = warn; off0(); off1(); assert.equal(n, 20); assert.equal(m, 10); assert.equal(now, t); switchLang('ar'); switchLang('fr'); switchLang(); assert.equal(L.LANG, 'ar'); assert.equal(L.RTL, true); assert.equal(L.DIR, 'rtl'); assert.equal(n, 20);
});
test('a long evening: old texts with values are forgotten, plain ones never', () => {
  const keep = T('سباق'); for (let i = 0; i < 30000; i++) T`فاز ${'p' + i}`; const last = T`فاز ${'p29999'}`; switchLang('en'); assert.equal(again(keep), T('سباق')); assert.ok(!AR.test(again(last))); assert.ok(AR.test(again('فاز p3')), 'the oldest went'); assert.ok(!/\u2060/.test(plain(T('سباق') + '\u2060')));
});
