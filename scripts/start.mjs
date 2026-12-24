// `npm start`: the whole game from this computer. Builds the page when the code changed, serves it with the rooms to
// everybody on the same wifi, and prints the address for the phones. No account, no internet needed after the install.
//   --no-open   do not open the browser     --port 8080   first port to try     --check   only say whether npm install is needed
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import net from 'node:net';
import zlib from 'node:zlib';
import { createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { lanAddresses, lanJson } from './lan.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), DIST = path.join(ROOT, 'dist'), STAMP = path.join(DIST, '.built');
const args = process.argv.slice(2), has = f => args.includes(f), first = Number(args[args.indexOf('--port') + 1] || NaN) || Number(process.env.PORT) || 5173;
const say = (...l) => console.log(l.join('\n')), stop = (...l) => { console.error('\n' + l.join('\n') + '\n'); process.exit(1); };

// ---- installed? Compares node_modules with package-lock.json, also for the parts made for this system only.
function missing() {
  let lock; try { lock = JSON.parse(fs.readFileSync(path.join(ROOT, 'package-lock.json'), 'utf8')).packages; } catch { return fs.existsSync(path.join(ROOT, 'node_modules')) ? null : 'node_modules'; }
  const fits = (list, me) => !list || (list.some(x => x[0] === '!') ? !list.includes('!' + me) : list.includes(me));
  for (const [dir, p] of Object.entries(lock)) {
    if (!dir || p.link) continue; if (p.optional && (!(p.os || p.cpu) || p.libc || !fits(p.os, process.platform) || !fits(p.cpu, process.arch))) continue;
    try { if (JSON.parse(fs.readFileSync(path.join(ROOT, dir, 'package.json'), 'utf8')).version !== p.version) return dir; } catch { return dir; }
  }
  return null;
}

// ---- build
const files = d => fs.readdirSync(d, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1)).flatMap(e => (e.isDirectory() ? files(path.join(d, e.name)) : [path.join(d, e.name)]));
function fingerprint() {
  const h = createHash('sha256'), list = ['index.html', 'pad.html', 'vite.config.js', 'package-lock.json'].map(f => path.join(ROOT, f));
  for (const d of ['src', 'shared', 'public']) if (fs.existsSync(path.join(ROOT, d))) list.push(...files(path.join(ROOT, d)));
  for (const f of list) if (fs.existsSync(f)) h.update(path.relative(ROOT, f).split(path.sep).join('/') + '\0').update(fs.readFileSync(f));
  return h.digest('hex');
}
async function build(mark) {
  let old = ''; try { old = fs.readFileSync(STAMP, 'utf8'); } catch { /* never built here */ }
  if (old === mark && fs.existsSync(path.join(DIST, 'index.html'))) return;
  say('', '  نجهّز اللعبة، ثواني...', '  Preparing the game, a few seconds...');
  const { build: vite } = await import('vite'); await vite({ root: ROOT, logLevel: 'error', build: { outDir: DIST, emptyOutDir: true } }); fs.writeFileSync(STAMP, mark);
}

// ---- files. All of dist is read once into memory, so no request can ever reach another file.
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', json: 'application/json', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', ico: 'image/x-icon', woff2: 'font/woff2', woff: 'font/woff', wasm: 'application/wasm', mp3: 'audio/mpeg', txt: 'text/plain; charset=utf-8', webmanifest: 'application/manifest+json' };
const gzip = promisify(zlib.gzip), brotli = promisify(zlib.brotliCompress);
function load() {
  const all = new Map();
  for (const f of files(DIST)) {
    const url = '/' + path.relative(DIST, f).split(path.sep).join('/'), ext = path.extname(f).slice(1).toLowerCase(); if (url.includes('/.')) continue;
    const body = fs.readFileSync(f); all.set(url, { body, type: TYPES[ext] || 'application/octet-stream', small: /^(html|js|css|json|svg|txt|wasm|webmanifest)$/.test(ext) && body.length > 1000, forever: url.startsWith('/assets/'), tag: `"${createHash('sha1').update(body).digest('base64url')}"`, packed: {} });
  }
  all.set('/', all.get('/index.html')); if (all.has('/pad.html')) all.set('/j', all.get('/pad.html')); return all; // /j?k=1234: what the QR code opens
}
const pack = (f, how) => (f.packed[how] ||= how === 'br' ? brotli(f.body, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 6 } }) : gzip(f.body, { level: 7 }));
function handler(all, info) {
  return async (req, res) => {
    try {
      const head = { 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer' }, text = (code, s) => { res.writeHead(code, { ...head, 'content-type': 'text/plain; charset=utf-8' }); res.end(s); };
      if (req.method !== 'GET' && req.method !== 'HEAD') { head.allow = 'GET, HEAD'; return text(405, 'no'); }
      let url; try { url = decodeURIComponent(req.url.split(/[?#]/)[0]); } catch { return text(400, 'bad address'); }
      if (url === '/lan.json') { const s = JSON.stringify(await info()); res.writeHead(200, { ...head, 'content-type': TYPES.json, 'cache-control': 'no-store' }); return res.end(s); }
      const f = all.get(url); if (!f) return text(404, 'not found');
      Object.assign(head, { 'content-type': f.type, 'cache-control': f.forever ? 'public, max-age=31536000, immutable' : 'no-cache', etag: f.tag }); if (f.small) head.vary = 'accept-encoding';
      if (req.headers['if-none-match'] === f.tag) { res.writeHead(304, head); return res.end(); }
      const takes = String(req.headers['accept-encoding'] || ''), how = !f.small ? '' : /\bbr\b/.test(takes) ? 'br' : /\bgzip\b/.test(takes) ? 'gzip' : ''; // phones ask for gzip on plain http
      const body = how ? await pack(f, how) : f.body; if (how) head['content-encoding'] = how;
      res.writeHead(200, { ...head, 'content-length': body.length }); res.end(req.method === 'HEAD' ? undefined : body);
    } catch (e) { console.error(e); if (!res.headersSent) res.writeHead(500); res.end(); }
  };
}

// ---- port
const answers = (port, host) => new Promise(r => { const s = net.connect({ port, host }), end = v => { s.destroy(); r(v); }; s.setTimeout(400, () => end(false)); s.on('connect', () => end(true)); s.on('error', () => end(false)); });
const listen = (srv, port, host) => new Promise((ok, no) => { srv.once('error', no); srv.listen({ port, host }, () => { srv.off('error', no); ok(); }); });
async function open(srv, mark) {
  for (let port = first; port < first + 50 && port < 65536; port++) {
    if (await answers(port, '127.0.0.1') || await answers(port, '::1')) { // some systems let two programs share a port by mistake, so ask first
      const same = await fetch(`http://localhost:${port}/lan.json`, { signal: AbortSignal.timeout(1500) }).then(r => r.json()).catch(() => null);
      if (same?.app === 'qaquo' && same.build === mark) return { port, running: true }; continue;
    }
    try { await listen(srv, port, '::'); return { port }; } catch (e) {
      if (['EAFNOSUPPORT', 'EADDRNOTAVAIL', 'EINVAL'].includes(e.code)) { try { await listen(srv, port, '0.0.0.0'); return { port }; } catch (e2) { e = e2; } } // no IPv6 here
      if (e.code !== 'EADDRINUSE' && e.code !== 'EACCES') throw e;
    }
  }
  stop('كل المنافذ مشغولة. سد البرامج الثانية وجرب مرة لخ.', 'No free port found. Close other programs and try again.');
}
function browser(url) {
  if (has('--no-open') || process.env.BROWSER === 'none') return;
  const [cmd, a] = process.platform === 'win32' ? ['rundll32', ['url.dll,FileProtocolHandler', url]] : process.platform === 'darwin' ? ['open', [url]] : ['xdg-open', [url]];
  try { const c = spawn(cmd, a, { stdio: 'ignore', detached: true }); c.on('error', () => {}); c.unref(); } catch { /* the address is on the screen */ }
}
async function print(port) {
  const l = await lanAddresses(), url = a => `http://${a.address}:${port}`, best = l[0]?.real ? l[0] : null, rest = l.filter(a => a !== best);
  say('', '  ==========================================', '   قاقو شغالة   |   Qaquo is running', '  ==========================================', '', '  هذا الكمبيوتر | This computer:', `     http://localhost:${port}`, '');
  if (best) say('  التلفونات على نفس الواي فاي | Phones on the same wifi:', `     ${url(best)}`, '');
  else say('  ماكو واي فاي. اربط الكمبيوتر بنفس شبكة التلفونات.', '  No wifi found. Connect this computer to the network the phones use.', '');
  if (rest.length) say('  عناوين ثانية اذا ما فتح | Others to try if it does not open:', ...rest.map(a => `     ${url(a)}   (${a.name})`), '');
  if (process.platform === 'win32') say('  اذا سألك ويندوز عن الشبكة، دوس سماح (مرة وحدة).', '  If Windows asks about the network, press Allow (only once).', '');
  say('  خلي هالشباك مفتوح طول اللعب. للاطفاء: Ctrl+C', '  Keep this window open while you play. To stop: Ctrl+C', '');
  return best?.address || '';
}

// ---- go
const lacks = missing();
if (has('--check')) process.exit(lacks ? 1 : 0);
if (lacks) stop('اللعبة تحتاج تنصيب اول مرة. اكتب: npm install', `The game needs its parts first. Run: npm install   (missing: ${lacks})`);
const mark = fingerprint();
try { await build(mark); } catch (e) { console.error(e?.message || e); stop('ما كدرنا نجهز اللعبة، السبب مكتوب فوك.', 'The game could not be built. The reason is above.'); }
const { Hub } = await import('../netlify/server/rooms.js'), { PadHub } = await import('../netlify/server/pads.js'), pads = new PadHub(), all = load(), hub = new Hub();
let port = first; const srv = http.createServer(handler(all, () => lanJson(port, { build: mark }))); hub.attach(srv); pads.attach(srv);
const at = await open(srv, mark); port = at.port; const here = `http://localhost:${port}`;
if (at.running) { hub.close(); pads.close(); say('', '  اللعبة شغالة من قبل بشباك ثاني. فتحناها بالمتصفح.', '  The game is already running in another window. Opened it in the browser.', `     ${here}`, ''); browser(here); setTimeout(() => process.exit(0), 300); } else {
  let last = await print(port); browser(here);
  for (const f of new Set(all.values())) if (f.small) await pack(f, 'gzip'); // so the first phone does not wait
  setInterval(async () => { const a = (await lanAddresses())[0], now = a?.real ? a.address : ''; if (now && now !== last) { last = now; say('', '  العنوان تغير | The address changed:', `     http://${now}:${port}`, ''); } }, 8000).unref();
  const bye = () => { hub.close(); pads.close(); srv.close(); srv.closeAllConnections?.(); process.exit(0); }; for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, bye);
}
