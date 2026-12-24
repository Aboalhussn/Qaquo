// First or third person (src/view.js) with a fake localStorage. Every load() is a fresh page.
import test from 'node:test';
import assert from 'node:assert/strict';
const KEY = 'qaquo.view'; let n = 0;
const store = v => { const m = new Map(v === undefined ? [] : [[KEY, v]]); return { m, getItem: k => m.get(k) ?? null, setItem: (k, x) => { m.set(k, String(x)); } }; };
const load = get => { Object.defineProperty(globalThis, 'localStorage', { configurable: true, get }); return import(`../src/view.js?fresh=${n++}`); };

test('third until somebody chooses, and the choice is kept', async () => {
  const s = store(), a = await load(() => s); assert.equal(a.getView(), 'third'); assert.equal(s.m.size, 0, 'reading saves nothing');
  a.setView('first'); assert.equal(a.getView(), 'first'); assert.equal(s.m.get(KEY), 'first'); assert.equal((await load(() => s)).getView(), 'first', 'after a reload');
  a.toggleView(); assert.equal(a.getView(), 'third'); assert.equal(s.m.get(KEY), 'third'); a.toggleView(); assert.equal(a.getView(), 'first');
});
test('a bad value is ignored, saved or set', async () => {
  for (const v of ['', 'FIRST', 'second', 'null', '{"view":"first"}']) assert.equal((await load(() => store(v))).getView(), 'third', JSON.stringify(v));
  const s = store('first'), a = await load(() => s), log = []; a.onView(v => log.push(v));
  for (const v of [undefined, null, '', 0, true, 'second', ['third'], {}]) a.setView(v); assert.equal(a.getView(), 'first'); assert.equal(s.m.get(KEY), 'first'); assert.deepEqual(log, []);
});
test('storage that throws: the choice still works, for this visit', async () => {
  const no = () => { throw new Error('denied'); };
  for (const get of [no, () => ({ getItem: no, setItem: no }), () => undefined]) { const a = await load(get), log = []; a.onView(v => log.push(v)); assert.equal(a.getView(), 'third'); a.setView('first'); assert.equal(a.getView(), 'first'); assert.deepEqual(log, ['first']); }
});
test('onView: once per change, until it is let go', async () => {
  const s = store(), a = await load(() => s), one = [], two = [], off = a.onView(v => one.push([v, a.getView()])); a.onView(v => two.push(v)); assert.deepEqual(one, [], 'not called at once');
  a.setView('third'); a.setView('first'); a.setView('first'); assert.deepEqual(one, [['first', 'first']]); a.toggleView(); assert.equal(one.length, 2);
  off(); off(); a.toggleView(); assert.equal(one.length, 2); assert.deepEqual(two, ['first', 'third', 'first'], 'the other one still hears it');
  const three = [], end = a.onView(v => { three.push(v); end(); }); a.toggleView(); a.toggleView(); assert.deepEqual(three, ['third'], 'letting go while being called'); assert.equal(two.length, 5);
});
