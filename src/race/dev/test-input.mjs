// node src/race/dev/test-input.mjs  - the race keys work in a race and leave every other screen alone
import assert from 'node:assert/strict';
const on = {}; globalThis.addEventListener = (n, f) => { on[n] = f; }; globalThis.removeEventListener = () => {};
const { createLatch } = await import('../input/latch.js'), { createKeyboard } = await import('../input/keyboard.js');
const latch = createLatch(), keys = createKeyboard(latch);
const down = (code, repeat = false) => { let stopped = false; on.keydown({ code, repeat, preventDefault() { stopped = true; } }); return stopped; };
assert.equal(down('Space'), false); assert.equal(down('Enter'), false); assert.equal(down('ArrowUp'), false); assert.equal(latch.take('drift'), false);
console.log('ok   outside a race Space, Enter and the arrows are left to the page');
keys.setActive(true); assert.equal(down('ArrowUp', true), true); assert.equal(latch.take('gas'), true);
console.log('ok   gas already held when the race starts counts');
down('Enter', true); assert.equal(latch.take('item'), false);
console.log('ok   Enter still held from the start button does not use an item');
down('Space'); assert.equal(latch.take('drift'), true); on.keyup({ code: 'Space' }); assert.equal(latch.take('drift'), false);
keys.setActive(false); assert.equal(down('KeyE'), false);
console.log('all input rules pass');
