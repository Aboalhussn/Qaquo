// The lobby must show the vehicle that the race really gives.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { CARS } from '../src/net/cars.js';
import { COLORS } from '../shared/config.js';
import { KART_BY_COLOR } from '../src/race/online.js';
import { KARTS } from '../src/race/karts/index.js';
test('every colour is one vehicle, with its own name and picture', () => {
  assert.equal(CARS.length, COLORS.length); assert.deepEqual(CARS.map(c => c.id), KART_BY_COLOR); assert.equal(new Set(KART_BY_COLOR).size, COLORS.length);
  for (const c of CARS) { assert.equal(KARTS.find(k => k.meta.id === c.id)?.meta.name.ar, c.name.replace(/\u2060/g, '')); assert(existsSync(new URL(`../src/race/karts/pics/${c.id}.webp`, import.meta.url)), c.id); }
});
