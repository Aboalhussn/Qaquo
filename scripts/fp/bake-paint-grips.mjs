// The grips of the paint weapons: runs bake-grips.mjs with the holds of paint-holds.js.
// node scripts/fp/bake-paint-grips.mjs [key,key] -> src/paint/fp-grips.js
import { readFileSync, writeFileSync, rmSync } from 'node:fs';
process.argv[3] ||= 'hand'; const from = new URL('./bake-grips.mjs', import.meta.url), own = new URL(`./.paint-${process.pid}.mjs`, import.meta.url);
writeFileSync(own, readFileSync(from, 'utf8').replace("'./holds.js'", "'./paint-holds.js'").replaceAll("'../../src/battle/fp/grips.js'", "'../../src/paint/fp-grips.js'").replace('from holds.js:', 'from paint-holds.js:'));
try { await import(own); } finally { rmSync(own); }
