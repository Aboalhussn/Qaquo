// Draws the small pictures for the cards of the skin shop, src/skins/pics/<id>.webp: weapons 224 x 168, people and karts 168 x 224, clear background, under 7 KB each.
//   QAQUO_TOOLS=/dir/with/node_modules node scripts/skins/pictures.mjs            all of them, the originals too
//   QAQUO_TOOLS=... node scripts/skins/pictures.mjs gun hero-2 racer-0-1          only these
// Run it again whenever a skin changes. playwright-core and @sparticuz/chromium live in QAQUO_TOOLS, not in this repo; CHROMIUM=/path uses another browser.
import { mkdirSync, writeFileSync } from 'node:fs'; import { createRequire } from 'node:module'; import { fileURLToPath, pathToFileURL } from 'node:url';
import { KINDS, skinId, skinsOf } from '../../shared/skins/index.js';
const tools = process.env.QAQUO_TOOLS; if (!tools) throw new Error('Set QAQUO_TOOLS to a folder with playwright-core and @sparticuz/chromium');
const root = fileURLToPath(new URL('../..', import.meta.url)), dir = root + 'src/skins/pics/', only = process.argv.slice(2), req = createRequire(tools.replace(/\/?$/, '/') + 'x.js'), load = async n => import(pathToFileURL(req.resolve(n)));
const list = Object.keys(KINDS).flatMap(kind => Array.from({ length: KINDS[kind].count }, (_, of) => [0, ...skinsOf(kind, of).map(s => s.n)].map(n => [kind, of, n])).flat()).filter(l => !only.length || only.some(o => `${l.join('-')}-`.startsWith(o + '-')));
const pw = await load('playwright-core'), launcher = pw.chromium || pw.default.chromium; let executablePath = process.env.CHROMIUM, args = []; if (!executablePath) { const c = (await load('@sparticuz/chromium')).default; executablePath = await c.executablePath(); args = c.args; }
const { createServer } = await import('vite'), v = await createServer({ root, logLevel: 'error', cacheDir: '/tmp/vite-skin-pictures', server: { port: 0, host: '127.0.0.1', hmr: false, watch: null } }); await v.listen();
const b = await launcher.launch({ executablePath, args: [...args, '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'], headless: true }), p = await b.newPage(); p.on('pageerror', e => console.log(String(e.stack).slice(0, 500))); let bad = 0, sum = 0;
try { await p.goto(`http://127.0.0.1:${v.httpServer.address().port}/scripts/skins/pictures.html`); await p.waitForFunction('window.ready', null, { timeout: 90000 }); mkdirSync(dir, { recursive: true });
  for (const l of list) try { const { url, size } = await p.evaluate(l => window.picture(...l), l); if (!url.startsWith('data:image/webp')) throw new Error('no webp'); writeFileSync(`${dir}${skinId(...l)}.webp`, Buffer.from(url.split(',')[1], 'base64')); sum += size; if (size > 7000) console.log(l.join('-'), size, 'bytes: too big'); } catch (e) { bad++; console.log(l.join('-'), String(e).slice(0, 300)); }
} finally { await b.close(); await v.close(); }
console.log(`${list.length - bad} pictures, ${Math.round(sum / 1024)} KB${bad ? `, ${bad} failed` : ''}`); process.exit(bad ? 1 : 0);
