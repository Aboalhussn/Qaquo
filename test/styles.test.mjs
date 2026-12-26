// The modes share the war's shapes (.wb-..., .ws-...), and a mode's styles stay on the page after it was opened once. So a mode's own file
// may only touch a shared shape inside its own page part (.bb, .pw). In 1.4 one rule of the bomb mode did not: after a bomb match the
// stick and every button of the war and the paint mode were gone until the app was closed.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path';
const SRC = new URL('../src/', import.meta.url).pathname, OWN = { bomb: 'bb', paint: 'pw' }, SHARED = /\.(wb|ws)(?![a-z0-9])/;
export const selectors = css => css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/@keyframes [\w-]+\{(?:[^{}]*\{[^{}]*\})*\}/g, '').replace(/@(media|supports|container)[^{]*\{/g, '').split('{').map(s => s.split('}').pop().trim()).filter(Boolean).flatMap(s => s.split(/,(?![^(]*\))/)).map(s => s.trim());
const outside = s => s.replace(/:not\([^)]*\)/g, ''), files = fs.readdirSync(SRC, { recursive: true }).filter(f => f.endsWith('.css'));
for (const f of files) { const dir = f.split(path.sep)[0]; if (dir === 'battle') continue;
  test(`styles: ${f} leaves the shared shapes of the other modes alone`, () => {
    const mark = OWN[dir], bad = selectors(fs.readFileSync(SRC + f, 'utf8')).filter(s => SHARED.test(s) && !/^body:has\(/.test(s)).filter(s => !(mark && new RegExp(`\\.${mark}(-[\\w-]+)?(?![\\w-])`).test(outside(s))));
    assert.deepEqual(bad, []);
  }); }
