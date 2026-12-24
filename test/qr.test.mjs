// The QR encoder. The fingerprints are of codes that a separate reader (jsqr) read back correctly.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { qrMatrix, qrSvg } from '../src/couch/qr.js';
const print = m => createHash('sha256').update(m.map(r => r.map(Number).join('')).join('\n')).digest('hex').slice(0, 24);

test('known good codes', () => {
  for (const [text, size, sum] of [['http://192.168.1.7:5173/j?k=4821', 29, 'c6f63e0540ed7912ffa9cf82'], ['q', 21, '995d8d8df7e3a735c5ee791e'], ['x'.repeat(106), 41, '536f804ac066bd508901c313'], ['قاقو', 21, '35514471590b9bd3dd5517e2']]) {
    const m = qrMatrix(text); assert.equal(m.length, size); assert.ok(m.every(r => r.length === size && r.every(x => typeof x === 'boolean'))); assert.equal(print(m), sum, text);
  }
});
test('the smallest version that fits, and an error above the largest', () => {
  for (const [len, v] of [[14, 1], [15, 2], [26, 2], [27, 3], [42, 3], [43, 4], [62, 4], [63, 5], [84, 5], [85, 6], [106, 6]]) assert.equal(qrMatrix('a'.repeat(len)).length, 17 + 4 * v, len);
  assert.throws(() => qrMatrix('a'.repeat(107)), RangeError);
});
test('the drawing shows the same modules inside a white frame of four', () => {
  const m = qrMatrix('http://10.0.0.5:5173/j?k=1000'), s = qrSvg('http://10.0.0.5:5173/j?k=1000'), n = m.length + 8; assert.ok(s.includes(`viewBox="0 0 ${n} ${n}"`));
  const seen = m.map(r => r.map(() => false)); for (const [, x, y, w] of s.matchAll(/M(\d+) (\d+)h(\d+)v1h-\d+z/g)) for (let i = 0; i < +w; i++) seen[y - 4][x - 4 + i] = true; assert.deepEqual(seen, m);
});
