import test from 'node:test';
import assert from 'node:assert/strict';
import { homeAt, latin, padPage, readCode } from '../src/app/pc-code.js';

test('the QR on the computer opens the joystick page', () => {
  assert.deepEqual(readCode('http://192.168.1.7:5173/j?k=0821'), { k: '0821', at: '192.168.1.7:5173' });
  assert.equal(padPage(readCode('http://192.168.1.7:5173/j?k=0821')), 'pad.html?k=0821&at=192.168.1.7:5173');
  for (const h of ['10.0.0.2:80', '172.16.0.1:9', '172.31.255.254:65535', 'my-pc.local:5173']) assert.equal(readCode(`http://${h}/j?k=1234`)?.at, h);
  assert.equal(readCode('http://192.168.1.7:5173/j?k=0821&l=en').k, '0821');
  assert.equal(readCode('http://192.168.1.7/j?k=1234').at, '192.168.1.7:80');
});
test('any other code is refused', () => {
  for (const t of ['', 'hello', 'https://192.168.1.7:5173/j?k=1234', 'http://192.168.1.7:5173/?r=1234', 'http://192.168.1.7:5173/j?k=123', 'http://192.168.1.7:5173/j?k=12345', 'http://192.168.1.7:5173/j?k=1234&x=1', 'http://192.168.1.7:5173/j/?k=1234',
    'http://8.8.8.8:5173/j?k=1234', 'http://172.32.0.1:5173/j?k=1234', 'http://127.0.0.1:5173/j?k=1234', 'http://192.168.1.256:5173/j?k=1234', 'http://192.168.1:5173/j?k=1234', 'http://192.168.01.7:5173/j?k=1234', 'http://192.168.1.7:0/j?k=1234', 'http://192.168.1.7:70000/j?k=1234',
    'http://192.168.1.7@evil.com/j?k=1234', 'http://evil.com#.local/j?k=1234', 'http://192.168.1.7.evil.com:80/j?k=1234', 'http://evil.com:5173/j?k=1234', 'javascript:alert(1)//j?k=1234', 'http://.local:80/j?k=1234']) assert.equal(readCode(t), null, t);
});
test('typed addresses', () => {
  assert.equal(homeAt('192.168.1.7:8080'), '192.168.1.7:8080'); assert.equal(homeAt('http://192.168.1.7:5173'), '192.168.1.7:5173'); assert.equal(homeAt(null), null); assert.equal(latin('٤٨۲1'), '4821');
});
