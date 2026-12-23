// Load check, not part of the test run: node test/load.mjs [seconds] [rooms...]   (default: 15 1 10 30)
// Each size gets a fresh server process running the real hosting entry; the bots live in this process.
import { fork } from 'node:child_process';
import { fileURLToPath } from 'node:url';

if (process.argv[2] === 'serve') await serve(); else await drive();

async function serve() {
  // Watch the room ticks from outside: they are the only 50 ms intervals in the server.
  const { CFG } = await import('../shared/config.js'), step = 1000 / CFG.tickHz, real = globalThis.setInterval;
  let late = [], work = [], on = false;
  globalThis.setInterval = (fn, ms, ...a) => {
    if (ms !== step) return real(fn, ms, ...a);
    let due = performance.now() + ms;
    return real(() => { const t = performance.now(); if (on) late.push(t - due); fn(...a); due = t + ms; if (on) work.push(performance.now() - t); }, ms);
  };
  const { default: server } = await import('../netlify/server/index.mjs');
  if (server.listening) throw new Error('the entry must not listen by itself');
  const socks = new Set(); server.on('connection', s => { socks.add(s); s.on('close', () => socks.delete(s)); });
  const bytes = () => [...socks].reduce((a, s) => [a[0] + s.bytesWritten, a[1] + s.bytesRead], [0, 0]);
  let c0, t0, b0, peak, mem;
  process.on('message', m => {
    if (m === 'begin') { late = []; work = []; on = true; peak = 0; mem = real(() => { peak = Math.max(peak, process.memoryUsage.rss()); }, 250); b0 = bytes(); c0 = process.cpuUsage(); t0 = performance.now(); }
    if (m === 'end') {
      const c = process.cpuUsage(c0), ms = performance.now() - t0, b = bytes(); on = false; clearInterval(mem);
      process.send({ ms, cpu: (c.user + c.system) / 10 / ms, rss: peak / 1048576, heap: process.memoryUsage().heapUsed / 1048576, down: b[0] - b0[0], up: b[1] - b0[1], sockets: socks.size, late, work });
    }
  });
  server.listen(0, '127.0.0.1', () => process.send({ port: server.address().port }));
}

async function drive() {
  const { Bot } = await import('./bot.mjs');
  const { CFG } = await import('../shared/config.js');
  const [secs = 15, ...sizes] = process.argv.slice(2).map(Number), wait = ms => new Promise(r => setTimeout(r, ms));
  const pct = (a, q) => { a.sort((x, y) => x - y); return a.length ? a[Math.min(a.length - 1, Math.floor(a.length * q))] : NaN; }, f = (v, d = 1) => v.toFixed(d);
  for (const n of sizes.length ? sizes : [1, 10, 30]) {
    const child = fork(fileURLToPath(import.meta.url), ['serve']), next = () => new Promise((ok, bad) => { child.once('message', ok); child.once('exit', c => bad(new Error('server exited ' + c))); });
    const { port } = await next(), url = `ws://127.0.0.1:${port}/ws`, rooms = [];
    for (let r = 0; r < n; r++) {
      const bots = Array.from({ length: CFG.maxPlayers }, (_, k) => new Bot(url, 'b' + k, { lane: k - 2.5, skill: 0.9 + k * 0.03 }));
      const { code } = await bots[0].open({ t: 'create' });
      for (const b of bots.slice(1)) { const m = await b.open({ t: 'join', code }); if (m.t === 'err') throw new Error('join: ' + m.e); }
      rooms.push(bots); bots[0].say({ t: 'start' });
    }
    await wait(CFG.countdownMs + 1000); // measure racing only
    const all = rooms.flat(), snaps = all.map(b => b.snaps), c0 = process.cpuUsage(), t0 = performance.now();
    let got = next(); child.send('begin'); await wait(secs * 1000); child.send('end'); const s = await got;
    const c = process.cpuUsage(c0), botCpu = (c.user + c.system) / 10 / (performance.now() - t0), sec = s.ms / 1000, P = all.length;
    const rate = all.map((b, k) => (b.snaps - snaps[k]) / sec), fixes = all.reduce((a, b) => a + (b.fixes || 0), 0), closed = all.filter(b => b.closed).length;
    const down = s.down / P / sec, up = s.up / P / sec;
    console.log(`${n} rooms, ${P} players, ${f(sec)} s (sockets ${s.sockets}, closed ${closed}, position fixes ${fixes})`);
    console.log(`  server: CPU ${f(s.cpu)}% of one core, peak RSS ${f(s.rss, 0)} MB, heap ${f(s.heap, 0)} MB   bots: CPU ${f(botCpu)}%`);
    console.log(`  ticks: ${s.late.length}, late ms p50 ${f(pct(s.late, 0.5), 2)} p99 ${f(pct(s.late, 0.99), 2)} max ${f(pct(s.late, 1), 2)}; work ms p50 ${f(pct(s.work, 0.5), 3)} p99 ${f(pct(s.work, 0.99), 3)}`);
    console.log(`  one player: ${f(down, 0)} B/s down, ${f(up, 0)} B/s up; snapshots/s min ${f(Math.min(...rate))} of ${CFG.tickHz}`);
    console.log(`  6 players for 1 h: ${f((down + up) * 6 * 3600 / 1e6)} MB on the socket (${f(down * 6 * 3600 / 1e6)} out of the server, ${f(up * 6 * 3600 / 1e6)} in), before TCP/TLS overhead`);
    all.forEach(b => b.ws.terminate()); child.kill(); await new Promise(r => child.once('exit', r));
  }
  process.exit(0);
}
