// Tries the app on a running emulator, for .github/workflows/android.yml: node emulator.mjs app-debug.apk out/emulator
// Drives the page through the WebView's devtools socket. Every step is logged PASS or FAIL and the next one runs anyway.
import fs from 'node:fs';
import path from 'node:path';
import { execFile, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import WebSocket from 'ws';
import { Bot } from '../../test/bot.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), [APK = 'out/qaquo-debug.apk', OUT = 'out/emulator'] = process.argv.slice(2);
const PKG = 'io.github.aboalhussn.qaquo', PC = 'http://10.0.2.2:5173', CDP = 9333, FWD = 7173, T0 = Date.now(), END = T0 + 14 * 60000; // the job has 17 minutes with the emulator's start
fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(path.join(OUT, 'log.txt'), '');
const log = (...a) => { const s = `[${((Date.now() - T0) / 1000).toFixed(1).padStart(6)}] ${a.map(x => (typeof x === 'string' ? x : JSON.stringify(x))).join(' ')}`; console.log(s); fs.appendFileSync(path.join(OUT, 'log.txt'), s + '\n'); };
const sleep = ms => new Promise(r => setTimeout(r, ms)), need = (ok, why) => { if (!ok) throw new Error(why); return ok; };
const limit = (p, ms, what) => { let t; p.catch(() => {}); return Promise.race([p, new Promise((_, no) => { t = setTimeout(no, ms, new Error(`${what}: no answer in ${Math.round(ms / 1000)} s`)); })]).finally(() => clearTimeout(t)); };
async function until(f, ms, what, every = 500) {
  const end = Date.now() + ms; let last;
  for (;;) { try { const v = await f(); if (v) return v; last = v; } catch (e) { last = e.message; } if (Date.now() > end) throw new Error(`${what}: not in ${Math.round(ms / 1000)} s (last: ${JSON.stringify(last)?.slice(0, 300)})`); await sleep(every); }
}
process.on('unhandledRejection', e => log('late error:', String(e?.message || e)));

// ---- adb
const own = path.join(process.env.ANDROID_HOME || '', 'platform-tools/adb'), ADB = process.env.ANDROID_HOME && fs.existsSync(own) ? own : 'adb';
const adb = (args, { ms = 60000, raw = false } = {}) => new Promise((ok, no) => execFile(ADB, args, { timeout: ms, maxBuffer: 64e6, encoding: raw ? 'buffer' : 'utf8' }, (e, out, err) => (e ? no(new Error(`adb ${args.join(' ').slice(0, 120)}: ${String(err || e.message).trim().slice(0, 400)} ${raw ? '' : String(out).trim().slice(0, 400)}`)) : ok(raw ? out : out.replace(/\r/g, '').trim()))));
const sh = (cmd, o) => adb(['shell', cmd], o), quiet = p => p.catch(e => (log('  (ignored)', e.message), ''));
const key = k => sh(`input keyevent ${k}`), pid = () => sh(`pidof ${PKG} || true`).then(s => s.split(' ')[0]);
const front = async () => (await sh('dumpsys activity activities')).split('\n').filter(l => /(^\s*|top|\bm)ResumedActivity/.test(l)).some(l => l.includes(PKG));
const install = () => adb(['install', '-r', '-t', APK], { ms: 150000 }).then(s => need(/Success/.test(s), 'install: ' + s));
let activity = '';
async function open() {
  activity ||= need((await sh(`cmd package resolve-activity --brief -a android.intent.action.MAIN -c android.intent.category.LAUNCHER ${PKG}`)).split('\n').pop().match(/^\S+\/\S+$/), 'no launcher activity')[0];
  const s = await sh(`am start -W -a android.intent.action.MAIN -c android.intent.category.LAUNCHER -n ${activity}`); need(!/Error/.test(s), s);
}
const cap = async name => { fs.writeFileSync(path.join(OUT, name + '.png'), await adb(['exec-out', 'screencap', '-p'], { raw: true })); log('  picture', name); };

// ---- the page, over CDP
let page = null;
async function attach(ms = 60000) {
  page?.ws.terminate(); page = null;
  const target = await until(async () => {
    const id = need(await pid(), 'the app is not running'), sock = `webview_devtools_remote_${id}`; need((await sh('cat /proc/net/unix')).includes('@' + sock), 'no devtools socket (is WebView debugging on in the debuggable build?)');
    await adb(['forward', `tcp:${CDP}`, `localabstract:${sock}`]); const l = await (await fetch(`http://127.0.0.1:${CDP}/json`, { signal: AbortSignal.timeout(5000) })).json();
    return l.find(t => t.type === 'page' && /^http:\/\/127\.0\.0\.1/.test(t.url));
  }, ms, 'the page in devtools', 1000);
  const ws = new WebSocket(target.webSocketDebuggerUrl.replace(/^ws:\/\/[^/]*/, `ws://127.0.0.1:${CDP}`), { perMessageDeflate: false, maxPayload: 64e6 }), wait = new Map(); let n = 0;
  await limit(new Promise((ok, no) => { ws.on('open', ok); ws.on('error', no); }), 15000, 'devtools');
  ws.on('message', d => {
    const m = JSON.parse(d); if (m.id) { const w = wait.get(m.id); wait.delete(m.id); return w && (m.error ? w[1](new Error(m.error.message)) : w[0](m.result)); }
    if (m.method === 'Runtime.exceptionThrown') { const x = m.params.exceptionDetails; log('  page error:', (x.exception?.description || x.text).slice(0, 500)); }
    if (m.method === 'Runtime.consoleAPICalled' && /error|warning/.test(m.params.type)) log(`  page ${m.params.type}:`, m.params.args.map(a => a.value ?? a.description ?? '').join(' ').slice(0, 400));
  });
  ws.on('close', () => { for (const w of wait.values()) w[1](new Error('devtools closed')); wait.clear(); });
  const send = (method, params = {}, ms2 = 60000) => limit(new Promise((ok, no) => { if (ws.readyState !== 1) return no(new Error('devtools closed')); const id = ++n; wait.set(id, [ok, no]); ws.send(JSON.stringify({ id, method, params })); }), ms2, method);
  page = { ws, send, url: target.url }; await send('Runtime.enable'); return page;
}
// Runs a function in the page and gives back what it returns.
async function run(f, ...args) {
  need(page, 'no page'); const r = await page.send('Runtime.evaluate', { expression: `(${f})(...${JSON.stringify(args)})`, awaitPromise: true, returnByValue: true, userGesture: true });
  if (r.exceptionDetails) throw new Error('page: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text).slice(0, 300)); return r.result.value;
}
const inPage = (f, ms, what, ...a) => until(() => run(f, ...a), ms, what);
const seen = () => run(() => [...document.querySelectorAll('button,.err,h1,h2,p')].filter(e => e.offsetParent && e.textContent.trim()).map(e => e.textContent.trim().slice(0, 60)).slice(0, 30)).catch(e => e.message);
// Software graphics are slow, so the page draws only for the pictures.
const draw = on => run(v => { window.noRender = !v; return true; }, on);
async function shot(name, viaPage = false) {
  try {
    await draw(true); const from = await run(() => window.frames_ || 0); await until(() => run(n => (window.frames_ || 0) > n + 10, from), 40000, 'ten frames').catch(e => log('  ', e.message)); await cap(name);
    if (viaPage) await page.send('Page.captureScreenshot', { format: 'jpeg', quality: 70 }, 30000).then(r => fs.writeFileSync(path.join(OUT, name + '-page.jpg'), Buffer.from(r.data, 'base64'))).catch(e => log('  page picture:', e.message));
  } finally { await draw(false).catch(() => {}); }
}

// ---- steps
const results = [];
async function step(name, ms, f) {
  const left = END - Date.now(); if (left < 5000) { results.push([name, 'FAIL']); return log(`FAIL ${name}: no time left`); }
  log('----', name); const t = Date.now(); let bad = null;
  try { const note = await limit(f(), Math.min(ms, left), name); log(`PASS ${name} (${((Date.now() - t) / 1000).toFixed(1)} s)`, note || ''); } catch (e) { bad = e; log(`FAIL ${name} (${((Date.now() - t) / 1000).toFixed(1)} s):`, e.message); }
  results.push([name, bad ? 'FAIL' : 'PASS']); if (bad) { if (page) log('  on screen:', await limit(seen(), 15000, 'page').catch(e => e.message)); await quiet(limit(cap('fail-' + results.length), 20000, 'picture')); }
  return !bad;
}
const named = () => run(() => { const i = document.querySelector('.home input[autocomplete=nickname]') || document.querySelector('.home input'); i.value = 'تجربة'; i.dispatchEvent(new Event('input', { bubbles: true })); return true; });
// 0 = the room is on this phone, 1 = on the computer
const place = i => run(k => { document.querySelectorAll('.place button')[k].click(); return true; }, i), create = () => run(() => { document.querySelector('.it.friends').click(); document.querySelector('.tile.t-race').click(); return true; });
const toFront = () => run(() => { if (window.net.room) window.net.leave(); [...document.querySelectorAll('.qq.ask:not([hidden]) button')].find(b => b.textContent === 'اطلع')?.click(); window.game.go('front'); return true; }); // "leave?" is asked while a friend is still in the room

let server = null; const bots = [];
const bot = async (url, first) => { const b = new Bot(url, 'صديق'); bots.push(b); const m = await limit(b.open(first), 10000, 'the friend'); need(m.t === 'joined', 'the friend was refused: ' + m.e); return b; };
const startServer = async () => {
  const out = fs.openSync(path.join(OUT, 'npm-start.txt'), 'a'); server = spawn('npm', ['start', '--', '--no-open'], { cwd: ROOT, detached: true, stdio: ['ignore', out, out] }); server.on('error', e => log('  npm start:', e.message));
  await until(async () => (await fetch('http://127.0.0.1:5173/lan.json', { signal: AbortSignal.timeout(2000) })).ok, 60000, 'npm start');
};
const stopServer = () => { if (server) try { process.kill(-server.pid, 'SIGTERM'); } catch { /* gone */ } server = null; };

async function all() {
  await step('1 opens without internet', 330000, async () => {
    await sh('cmd connectivity airplane-mode enable'); await open(); await until(() => attach(20000), 90000, 'devtools', 3000); await draw(false);
    const up = await inPage(() => { window.noRender = true; const l = document.querySelector('#load'); return l?.className === 'bad' ? 'the page says: ' + l.innerText : window.ready === true; }, 300000, 'window.ready'); need(up === true, up); need(await run(() => !window.qaquoSide), 'the app put the game in a frame'); await inPage(() => innerWidth > innerHeight, 10000, 'the first screen sideways');
    log('  ', await run(() => ({ agent: navigator.userAgent, version: window.QaquoApp?.version(), size: [innerWidth, innerHeight, devicePixelRatio] }))); await shot('1-home', true);
  });
  await step('5 finds the computer', 110000, async () => {
    await sh('cmd connectivity airplane-mode disable'); await quiet(sh('svc wifi enable'));
    await startServer(); await until(() => sh('ip -4 -o addr show').then(s => /\bwlan0\b.*inet|\beth0\b.*inet/.test(s)), 30000, 'the wifi'); log('  ', await sh('ip -4 -o addr show'));
    const got = await until(async () => { const l = await run(() => new Promise(ok => { const old = window.qaquoFound, end = v => { window.qaquoFound = old || (() => {}); ok(v); }; window.qaquoFound = v => { try { old?.(v); } catch { /* the page's own */ } end(v); }; setTimeout(end, 15000, null); window.QaquoApp.find(); })); log('   found', l); return l?.includes(PC) && l; }, 45000, PC); return got;
  });
  await step('5b room made on the computer from the app', 60000, async () => {
    await toFront(); await named(); await place(1); await create(); const code = await inPage(u => (window.net.url === u ? window.net.room?.code : null), 40000, 'net.room.code on the computer', PC.replace('http', 'ws') + '/ws');
    const b = await bot('ws://127.0.0.1:5173/ws', { t: 'join', code }); await inPage(() => window.net.room.players.length === 2, 8000, 'two players in the app'); b.ws.close(); await run(() => { window.net.leave(); return true; }); return code;
  });
  await step('5c four digits lead to the computer', 60000, async () => {
    const b = await bot('ws://127.0.0.1:5173/ws', { t: 'create' }); await named();
    await run(code => { const i = document.querySelector('.digits input'); i.value = code; i.dispatchEvent(new Event('input', { bubbles: true })); return true; }, b.code);
    await inPage(c => window.net.room?.code === c, 40000, 'net.room.code ' + b.code, b.code); await until(() => b.room.players.length === 2, 5000, 'two players'); await cap('5-room'); await run(() => { window.net.leave(); return true; }); b.ws.close(); return b.code;
  });
  stopServer();

  let friend = null, port = 5173;
  await step('6 the phone hosts a room', 60000, async () => {
    await toFront(); await named(); await place(0); await create();
    const code = await inPage(() => (window.net.url.includes('127.0.0.1') ? window.net.room?.code : null), 25000, 'the room'); const lan = await inPage(() => JSON.parse(window.QaquoApp.lan()).url, 10000, 'the wifi address'); log('  ', code, lan, await seen()); port = Number(new URL(lan).port); await cap('6-host');
    const { hostname: ip } = new URL(lan), ans = await sh(`if command -v curl >/dev/null; then curl -s -m 8 http://${ip}:${port}/lan.json; else printf 'GET /lan.json HTTP/1.1\\r\\nHost: ${ip}\\r\\nConnection: close\\r\\n\\r\\n' | toybox nc -w 8 ${ip} ${port}; fi`); need(/"app"\s*:\s*"qaquo"/.test(ans), 'the wifi address answered: ' + ans.slice(0, 200)); return `${code} on ${lan}`;
  });
  await step('6b a friend joins and both race', 90000, async () => {
    const code = need(await run(() => window.net.room?.code), 'no room'); await adb(['forward', `tcp:${FWD}`, `tcp:${port}`]);
    need(/<html|<!doctype/i.test(await (await fetch(`http://127.0.0.1:${FWD}/`, { signal: AbortSignal.timeout(10000) })).text()), 'no page for the friend');
    friend = await bot(`ws://127.0.0.1:${FWD}/ws`, { t: 'join', code }); await inPage(() => window.net.room.players.length === 2, 10000, 'two players in the app');
    await run(() => { window.net.start(); return true; }); await until(() => friend.racing, 15000, "the friend's start"); await inPage(() => window.game.race.online && !!window.game.race.sim, 20000, 'the race in the app');
    await sleep(8000); const n = friend.snaps; await sleep(3000); need(friend.snaps - n > 20, `the friend gets ${friend.snaps - n} updates in 3 s`); await inPage(() => window.net.last?.cars.length === 2, 10000, 'two cars'); await shot('6-race'); return `${friend.snaps - n} updates in 3 s`;
  });
  // Only for knowing: Android may or may not let the room go on
  await step('7 in the background while hosting (for the log)', 60000, async () => {
    need(friend && !friend.closed, 'no friend is connected'); const n = friend.snaps; await key('KEYCODE_HOME'); const each = [];
    for (let i = 0, was = n; i < 4; i++) { await sleep(5000); each.push(friend.snaps - was); was = friend.snaps; } log('   INFO updates in each 5 s:', each, 'closed:', friend.closed ?? 'no');
    await open(); await sleep(3000); const room = await run(() => window.net.room?.code || null).catch(e => e.message); return `served for all 20 s: ${each.every(x => x > 0) && !friend.closed ? 'yes' : 'no'}; back in the app the room is ${room}`;
  });
  for (const b of bots) b.ws?.terminate();
  // The phone as a joystick. These emulators have no camera, so the digits are typed. The front page is left here; step 8 opens it again.
  let screen = null; const padB = () => run(() => { document.querySelector('.it.pc').click(); return true; }), scanning = () => run(() => !!document.querySelector('.qq.scan:not([hidden])'));
  await step('9 the scanner opens, and back closes it', 40000, async () => { await toFront(); await padB(); await until(scanning, 10000, 'the scanner'); await sleep(2500); await cap('9-scan'); await key('KEYCODE_BACK'); await until(async () => !(await scanning()), 8000, 'the scanner closed'); need(await front(), 'the app went away'); });
  await step('9b four digits open the joystick page', 110000, async () => {
    await startServer(); const s = screen = { ws: new WebSocket('ws://127.0.0.1:5173/pad'), key: '', pads: [] }; bots.push(s); s.ws.on('error', e => log('  screen:', e.message)); s.ws.on('open', () => s.ws.send(JSON.stringify({ t: 'screen', token: 'emulator-screen-1' }))); s.ws.on('message', d => { try { const m = JSON.parse(d); if (m.key) s.key = m.key; if (m.pads) s.pads = m.pads; } catch { /* binary */ } });
    await until(() => s.key, 10000, "the party's digits"); await padB(); await until(scanning, 10000, 'the scanner');
    await run(k => { const i = document.querySelector('.scan .hand input'); i.value = k; i.dispatchEvent(new Event('input', { bubbles: true })); return true; }, s.key);
    await inPage(() => location.pathname === '/pad.html' && document.readyState === 'complete', 45000, 'pad.html'); const at = await run(() => decodeURIComponent(location.search)); need(at === `?k=${s.key}&at=${PC.slice(7)}`, 'opened with ' + at);
    await inPage(() => !!window.QaquoApp?.version() && typeof window.qaquoBack === 'function' && document.body.innerText.trim().length > 0, 15000, "the page's own code"); await inPage(() => innerWidth > innerHeight, 15000, 'landscape'); await sleep(2000); await cap('9-pad'); return at;
  });
  await step('9c the phone has a seat on the computer', 30000, async () => { await until(() => screen.pads.some(p => p.on), 20000, 'a phone on the screen'); return screen.pads; });
  await step('9d from the joystick back to the front page', 30000, async () => { await run(() => { location.href = 'index.html'; return true; }); await inPage(() => location.pathname === '/index.html' && !!window.QaquoApp?.version(), 20000, 'index.html'); });
  screen?.ws.terminate(); stopServer();
  await step('8 installs over itself', 220000, async () => { page?.ws.terminate(); page = null; await install(); await open(); await attach(30000); need(await run(() => localStorage.getItem('qaquo-name')), 'what was saved is gone'); await draw(false).catch(() => {}); await inPage(() => { window.noRender = true; return window.ready === true; }, 150000, 'window.ready'); });

  await step('8b the start menu, and the other language', 240000, async () => {
    const ready = () => inPage(() => { window.noRender = true; return window.ready === true; }, 110000, 'window.ready'), list = () => run(() => [...document.querySelectorAll('.home .list:not([hidden]) .it:not([hidden])')].map(b => b.innerText.split('\n')[0]));
    const ar = await list(); need(ar.join() === 'اللعب,المتجر,الإعدادات,ربط الحاسبة,الخروج', 'the menu says ' + ar); await run(() => { window.same = 1; document.querySelector('.it.set').click(); [...document.querySelectorAll('.settings button')].find(b => b.textContent === 'English').click(); return true; });
    await inPage(() => document.documentElement.lang === 'en', 40000, 'English'); await sleep(1500); need(await run(() => window.same === 1 && window.ready === true), 'the page loaded again for the other language'); need(await run(() => document.querySelector('.home').dataset.step === 'settings'), 'not back on the settings'); await cap('8-english'); await key('KEYCODE_BACK'); await sleep(800); const en = await list(); need(en.join() === 'Play,Shop,Settings,Link PC,Exit', 'the menu says ' + en);
    await run(() => { localStorage.setItem('qaquo.lang', 'ar'); location.reload(); return true; }); await inPage(() => document.documentElement.lang === 'ar', 40000, 'Arabic'); await ready(); return en;
  });

  // Drawing comes last: software graphics sometimes take the whole emulator down
  await step('2 race alone', 120000, async () => {
    await sh('cmd connectivity airplane-mode enable'); await toFront();
    await run(() => { window.game.go('front'); window.game.go('solo', 'race'); return true; }); await inPage(() => !!document.querySelector('.solo-race .go')?.checkVisibility(), 10000, 'the race pages');
    await run(() => { document.querySelectorAll('.solo-race .places button')[1].click(); const b = document.querySelector('.solo-race .go'); b.click(); b.click(); return true; }); await inPage(() => !!window.game.race.sim && window.game.tracks.world.id === 'marsh', 60000, 'the race on the marsh track');
    await inPage(() => innerWidth > innerHeight, 15000, 'landscape'); await sleep(7000); await shot('2-race', true);
    const [x, y] = await run(() => { const r = document.querySelector('.qr-tb.gas').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2].map(v => Math.round(v * devicePixelRatio)); });
    const v = () => run(() => { const g = window.game.race; return g.sim.state.karts.find(k => k.id === g.localId).speed ?? null; }), hold = quiet(sh(`input swipe ${x} ${y} ${x} ${y} 6000`)); await sleep(4000); const speed = await v(); await hold; log('   speed with a finger on the gas', speed); need(speed > 3, 'the gas button does nothing: ' + speed);
  });
  await step('2b back pauses the race', 40000, async () => { await key('KEYCODE_BACK'); await inPage(() => !!document.querySelector('.qr-paused'), 15000, 'the pause menu'); need(await front(), 'the app went away'); await cap('2b-pause'); });
  await step('8c the skin shop, and the app\'s own copy of the wallet', 120000, async () => {
    await run(() => { window.game.go('front'); document.querySelector('.it.shop').click(); return true; }); await inPage(() => !!window.game.shop?.open, 60000, 'the shop'); await sleep(3000); await cap('8c-shop');
    const kept = await run(() => { const w = window.qaquoWallet, was = w.beads; w.give({ beads: 5, why: 'test' }); return JSON.parse(window.QaquoApp.kept()).beads === was + 5; }); need(kept, 'the app did not keep the wallet');
    await key('KEYCODE_BACK'); await sleep(1000); need(await front(), 'the app went away from the shop'); need(await run(() => window.game.where === 'front'), 'back does not leave the shop'); return 'kept';
  });
  await step('8d the inventory from the play page: a skin goes on, and back leads to the play page', 120000, async () => {
    const id = 2001; await run(() => { window.game.go('front'); document.querySelector('.it.play').click(); return true; }); // back on the menu after the shop, then the play page
    // The app's wallet gets one skin of the first person of the war, as if it came out of a chest: a newer copy than the one it has
    await run(i => { const w = JSON.parse(window.QaquoApp.kept()), t = JSON.stringify({ ...w, rev: w.rev + 1, own: [...new Set([...w.own, i])], look: w.look.filter(x => x !== i) }); localStorage.setItem('qaquo-wallet', t); window.qaquoWallet.give({ beads: 1, why: 'test' }); return true; }, id);
    need(await run(i => window.qaquoWallet.has(i) && !window.qaquoWallet.look.includes(i), id), 'the wallet did not take the skin');
    await inPage(() => !!document.querySelector('.home .it.bag')?.checkVisibility(), 10000, 'the button on the play page'); await run(() => { document.querySelector('.it.bag').click(); return true; });
    await inPage(() => !!window.game.shop?.open && window.game.where === 'shop' && !!document.querySelector('.sk[data-tab=bag]')?.checkVisibility(), 60000, 'the inventory'); await sleep(2000);
    await run(i => { const b = document.querySelector(`.sk [data-pick=b${i}]`); if (!b) throw new Error('no card of the skin'); b.click(); return true; }, id); await inPage(i => window.qaquoWallet.look.includes(i) && document.querySelector(`.sk [data-pick=b${i}]`)?.getAttribute('aria-pressed') === 'true', 10000, 'the skin is worn', id);
    need(await run(i => JSON.parse(window.QaquoApp.kept()).look.includes(i), id), 'the app did not keep what is worn'); await sleep(3000); await cap('8d-inventory');
    await key('KEYCODE_BACK'); await sleep(1000); need(await front(), 'the app went away from the inventory'); const at = await run(() => [window.game.where, document.querySelector('.home').dataset.step]); need(at.join() === 'front,play', 'back leads to ' + at); await cap('8d-play'); return 'worn, and back on the play page';
  });
  await step('3 war alone', 130000, async () => {
    await run(() => { window.game.go('front'); window.game.go('solo', 'war'); document.querySelectorAll('.solo-war .places button')[7].click(); const b = document.querySelector('.solo-war .go'); b.click(); b.click(); return true; });
    await inPage(() => window.game.where === 'war' && window.game.war?.state?.arena.id === 'station', 80000, 'the war at the station'); await run(() => { document.querySelector('.wb-play:not([hidden]) button')?.click(); return true; });
    await inPage(() => innerWidth > innerHeight, 15000, 'landscape'); await inPage(() => !!document.querySelector('.wb-shop:not([hidden])'), 15000, 'the weapon shop'); await cap('3-shop'); await run(() => { document.querySelector('.ws-go').click(); return true; }); await sleep(7000); await shot('3-war'); need(await run(() => window.game.war.input.state?.touch ?? !!document.querySelector('.wb.touch')), 'no touch buttons'); await sleep(1500); await shot('3-war-b');
  });
  await step('3b paint alone', 130000, async () => {
    await run(() => { window.game.go('front'); window.game.go('solo', 'paint'); document.querySelectorAll('.solo-paint .places button')[1].click(); const b = document.querySelector('.solo-paint .go'); b.click(); b.click(); return true; });
    await inPage(() => window.game.where === 'war' && window.game.warNet?.race?.kind === 'paint' && window.game.warNet.race.map !== 'marsa' && !!window.game.war?.state?.w, 80000, 'the paint match'); await sleep(6000); need(await run(() => !!document.querySelector('.wb.touch')), 'no touch buttons'); await shot('3-paint');
  });
  await step('3c turning the phone changes nothing', 60000, async () => {
    await run(() => { window.kept_ = window.game.warNet.race; return true; }); await quiet(sh('settings put system accelerometer_rotation 0'));
    for (let i = 0; i < 4; i++) { await quiet(adb(['emu', 'rotate'])); await sleep(1500); need(await run(() => innerWidth > innerHeight), 'the page stands upright after turn ' + (i + 1)); }
    need(await run(() => window.kept_ && window.game.warNet.race === window.kept_), 'the match started again');
  });
  await step('4 back key', 75000, async () => {
    await key('KEYCODE_BACK'); await inPage(() => !!document.querySelector('.wb-menu:not([hidden])'), 15000, 'the war menu'); need(await front(), 'the app went away from the war');
    await toFront(); await sleep(1500); await run(() => { window.mark_ = 1; return true; });
    // from the play page back leads to the first page, and only from there out of the app
    if (await run(() => !document.querySelector('.home .it.play')?.checkVisibility())) { await key('KEYCODE_BACK'); await inPage(() => !!document.querySelector('.home .it.play')?.checkVisibility(), 10000, 'the first page'); need(await front(), 'the app went away from the play page'); await sleep(500); }
    await key('KEYCODE_BACK'); await until(async () => !(await front()), 15000, 'the app in the background');
    await open(); await until(front, 15000, 'the app in front again'); if (!await run(() => window.mark_ === 1 && window.ready === true).catch(() => false)) { await attach(); need(await run(() => window.mark_ === 1), 'the page was loaded again'); }
  });
  // The other new places, without pictures: each one is chosen on its page and starts.
  await step('4b typing a name sideways', 60000, async () => {
    await toFront(); await sleep(500); const [x, y] = await run(() => { const r = document.querySelector('.me input').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2].map(v => Math.round(v * devicePixelRatio)); });
    await sh(`input tap ${x} ${y}`); await sleep(3000); await cap('4-keyboard'); const at = await run(() => { const r = document.activeElement.getBoundingClientRect(); return [document.activeElement.tagName, Math.round(r.top), Math.round(r.bottom), innerHeight]; }); await key('KEYCODE_ESCAPE'); await run(() => { document.activeElement?.blur(); return true; });
    need(at[0] === 'INPUT' && at[1] >= 0 && at[2] <= at[3], 'the name is not in view: ' + at); return at;
  });
  await step('10 every new place starts', 330000, async () => {
    await draw(false); const done = [];
    for (const [mode, list] of [['race', [2, 3, 4]], ['war', [5, 6, 8]], ['paint', [2, 3, 4]]]) for (const n of list) {
      await run((m, i) => { window.game.go('front'); window.game.go('solo', m); document.querySelectorAll(`.solo-${m} .places button`)[i].click(); const b = document.querySelector(`.solo-${m} .go`); b.click(); b.click(); return true; }, mode, n);
      done.push(await inPage((m, i) => { const g = window.game, id = m === 'race' ? g.race.sim && g.tracks.world.id : m === 'war' ? g.war?.state?.arena.id : g.war?.state?.w && g.warNet?.race?.kind === 'paint' && g.warNet.race.map; return id && !(window.done_ ||= []).includes(m + id) && (window.done_.push(m + id), m + ' ' + id); }, 70000, `${mode} place ${n}`, mode, n));
    }
    return done.join(', ');
  });
  // Every mode after every other one, without closing the app: in 1.4 the bomb mode's styles stayed on and hid the thumbs' controls of the war and the paint mode.
  await step('11 the controls after every other mode', 480000, async () => {
    const order = ['war', 'bomb', 'war', 'paint', 'bomb', 'paint', 'war', 'race', 'bomb', 'race', 'paint', 'race', 'war'], said = []; await draw(false);
    const WANT = { race: ['.qr-tb.gas'], war: ['.wb-stick', '.wb-b-fire', '.wb-b-jump', '.wb-b-aim', '.wb-b-reload', '.wb-b-slide'], paint: ['.wb-stick', '.pw-b-fire', '.pw-b-dive', '.pw-b-jump', '.pw-b-bomb'], bomb: ['.wb-stick', '.bb-b-jump', '.bb-b-slide'] };
    for (const [i, m] of order.entries()) {
      const what = `${m}${i ? ' after ' + order[i - 1] : ''}`; await run(m => { const g = window.game; g.go('front'); g.go('solo', m); const b = document.querySelector(`.solo-${m} .go`); b.click(); b.click(); return true; }, m);
      await inPage(m => { const g = window.game; return m === 'race' ? !!g.race.sim && !!document.querySelector('.qr-tb.gas') : g.where === 'war' && !!g.war?.state?.w && (g.warNet?.race?.kind || 'war') === m; }, 80000, what, m); await sleep(1200);
      const wrong = await run(list => { document.querySelector('.wb-shop:not([hidden]) .ws-go')?.click(); return list.filter(q => { const e = [...document.querySelectorAll(q)].find(e => !e.closest('.wb[hidden]')), r = e?.getBoundingClientRect(); return !r || r.width < 30 || getComputedStyle(e).visibility === 'hidden' || r.left < 0 || r.top < 0 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1; }); }, WANT[m]); need(!wrong.length, `${what}: not on the screen: ${wrong}`);
      // a real finger on the stick, not only in the one that broke
      if (m !== 'race') { await inPage(() => window.game.warNet.raceTime() > 200, 30000, what + ' begins'); const [x, y, up] = await run(() => { const r = [...document.querySelectorAll('.wb-stick')].find(e => !e.closest('.wb[hidden]')).getBoundingClientRect(), k = devicePixelRatio; return [r.x + r.width / 2, r.y + r.height / 2, 45].map(v => Math.round(v * k)); }); // the finger can need seconds to land on a slow emulator: look for as long as it is on its way or down
        await run(() => { if (!window.felt_) { window.felt_ = []; addEventListener('pointerdown', e => window.felt_.push([Math.round(window.game.warNet?.raceTime() ?? 0), String(e.target.className), window.game.war?.input?.st.playing]), true); } window.felt_.length = 0; return true; });
        let lifted = false, most = 0; const hold = quiet(sh(`input swipe ${x} ${y} ${x} ${y - up} 1500`)).then(() => { lifted = true; }); while (!lifted) { most = Math.max(most, await run(() => { const s = window.game.war.input.st; return Math.hypot(s.mx, s.mz); })); await sleep(150); } await hold; const felt = await run(() => window.felt_); log(`   ${what}: stick ${most.toFixed(2)}, finger [ms, on, playing]`, felt); need(felt.length, `${what}: the finger never reached the page`); need(most > 0.3, `${what}: the stick does nothing`); }
      if (what === 'war after bomb' || what === 'paint after bomb' || m === 'bomb' && i === 1) { await draw(true).catch(() => {}); await sleep(1500); await shot(`11-${what.replaceAll(' ', '-')}`); await draw(false); }
      said.push(what);
    }
    return said.join(', ');
  });
}
// Android 11's WebView is too old for the game, and nothing updates it here: the app must say so and not crash.
async function old() {
  await step('1 old WebView: the update screen', 90000, async () => {
    await open(); await sleep(15000); await cap('1-old'); need(await pid(), 'the app is not running'); need(await front(), 'the app is not in front');
    const xml = await until(async () => { await sh('uiautomator dump /sdcard/ui.xml'); const s = await sh('cat /sdcard/ui.xml'); return s.includes(PKG) && s; }, 40000, 'uiautomator'); fs.writeFileSync(path.join(OUT, 'ui.txt'), xml);
    const text = [...xml.matchAll(/(?:text|content-desc)="([^"]+)"/g)].map(m => m[1]); log('  ', text); need(/حد[ّ]?[ثِ]|تحديث|WebView|Chrome|update/i.test(text.join(' ')), 'no word about an update on the screen');
  });
}

let api = 0;
try {
  api = Number(await sh('getprop ro.build.version.sdk')); log('android', api, (await quiet(sh('dumpsys webviewupdate'))).split('\n').find(l => /Current WebView/.test(l)) || '');
  // A smaller screen draws faster; no system messages over the game
  for (const c of ['wm size 720x1560', 'wm density 320', 'settings put secure immersive_mode_confirmations confirmed', 'settings put global hide_error_dialogs 1', 'svc power stayon true', 'wm dismiss-keyguard', 'logcat -c']) await quiet(sh(c));
  if (await step('0 installs', 160000, install)) await (api < 33 ? old() : all());
} catch (e) { log('FAIL', e.stack || e.message); results.push(['the script', 'FAIL']); }
stopServer(); for (const b of bots) b.ws?.terminate();
try { const l = (await adb(['logcat', '-d', '-v', 'time'], { ms: 30000 })).split('\n'); fs.writeFileSync(path.join(OUT, 'logcat.txt'), l.filter(s => /qaquo|chromium|cr_|AndroidRuntime|System\.err|FATAL|DEBUG|lowmemorykiller|Force finishing/i.test(s)).slice(-1200).join('\n') + '\n'); } catch (e) { log('logcat:', e.message); }
log('==== android', api); for (const [n, r] of results) log(r, n);
process.exit(!results.length || results.some(r => r[1] !== 'PASS') ? 1 : 0);
