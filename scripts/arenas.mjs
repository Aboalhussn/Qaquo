// Reads the built world and writes shared/battle/arenas-data.js: solids per arena, places to come back, crates, cover.
//   node scripts/arenas.mjs --world /tmp/world.json      from an export { walls, spots }
//   QAQUO_TOOLS=/dir/with/node_modules node scripts/arenas.mjs   opens the world in Chromium (playwright-core and @sparticuz/chromium live
//   there, not in this repo; CHROMIUM=/path uses another browser). Add --save /tmp/world.json to keep the export.
// Run it again whenever something in src/world moves.
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { execFile } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { ARENAS, BODY } from '../shared/battle/config.js';
import { newWalker, stepWalker, standAt, sees, rayHit, isFree, floorY } from '../shared/battle/sim.js';
import { readFloors, packFloor } from './floor.mjs';
const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; }, root = fileURLToPath(new URL('..', import.meta.url));

async function fromBrowser() {
  const tools = process.env.QAQUO_TOOLS; if (!tools) throw new Error('Set QAQUO_TOOLS to a folder with playwright-core and @sparticuz/chromium, or pass --world file.json');
  const req = createRequire(tools.replace(/\/?$/, '/') + 'x.js'), load = async n => { const m = await import(pathToFileURL(req.resolve(n))); return m; };
  const pw = await load('playwright-core'), launcher = (pw.chromium || pw.default.chromium); let executablePath = process.env.CHROMIUM, args = ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'];
  if (!executablePath) { const c = (await load('@sparticuz/chromium')).default; executablePath = await c.executablePath(); args = c.args; }
  const { createServer } = await import('vite'), v = await createServer({ root, logLevel: 'error', cacheDir: '/tmp/vite-arenas', server: { port: 0, host: '127.0.0.1', hmr: false, watch: null } }); await v.listen();
  const b = await launcher.launch({ executablePath, args, headless: true }), p = await b.newPage({ viewport: { width: 200, height: 120 } });
  await p.goto(`http://127.0.0.1:${v.httpServer.address().port}/world-view.html?still=1&q=high&pr=1`); await p.waitForFunction('window.ready||window.failed', null, { timeout: 90000 });
  const w = await p.evaluate(() => ({ walls: world.walls, spots: world.spots })); w.floors = await p.evaluate(`(${readFloors})(${JSON.stringify(Object.keys(ARENAS))})`); await b.close(); await v.close(); return w;
}
const file = arg('--world'), world = file ? JSON.parse(readFileSync(file, 'utf8')) : await fromBrowser();
if (arg('--save')) writeFileSync(arg('--save'), JSON.stringify(world));

const r2 = v => Math.round(v * 100) / 100, r4 = v => Math.round(v * 1e4) / 1e4, hyp = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
// Which square metres can really be walked or jumped to, by moving a walker with the game's own rules.
export function flood(arena, start) {
  const n = Math.ceil(arena.r), id = (i, j) => (j + n) * (2 * n + 1) + i + n, at = (i, j) => [arena.x + i, arena.z + j], nodes = new Map(), back = new Map(), D = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const add = (i, j, y, from) => { const k = id(i, j); if (!back.has(k)) back.set(k, []); if (from !== null) back.get(k).push(from); if (nodes.has(k)) return; const [x, z] = at(i, j); nodes.set(k, { i, j, x, y, z }); q.push(k); };
  const go = (a, tx, tz, jump) => { const w = newWalker(a), d = Math.hypot(tx - a.x, tz - a.z), inp = { mx: 0, mz: 1, yaw: Math.atan2(-(tx - a.x), -(tz - a.z)), pitch: 0, sprint: jump, jump }; w.y = a.y;
    for (let k = 0; k < (jump ? 26 : 7); k++) { const e = Math.hypot(tx - w.x, tz - w.z); inp.mz = Math.min(1, e / 0.4); stepWalker(w, inp, 0.05, arena); inp.jump = false; if (w.ground && Math.hypot(tx - w.x, tz - w.z) < (jump ? 0.45 : 0.25)) return w; } return null; };
  const q = []; add(start[0], start[1], start[2], null);
  while (q.length) {
    const k = q.pop(), a = nodes.get(k);
    for (const [dx, dz] of D) {
      const i = a.i + dx, j = a.j + dz, [x, z] = at(i, j), have = nodes.get(id(i, j)); if (Math.hypot(i, j) > arena.r - 0.6) continue;
      let w = go(a, x, z, false), y = w && standAt(arena, x, z, w.y); if (w && y !== null) { if (!have || Math.abs(have.y - y) < 0.6) add(i, j, y, k); continue; }
      for (let m = 1; m <= 4; m++) { const I = a.i + dx * m, J = a.j + dz * m, [X, Z] = at(I, J); if (Math.hypot(I, J) > arena.r - 0.6) break; w = go(a, X, Z, true); if (!w) continue; y = standAt(arena, X, Z, w.y); if (y === null) continue; const h = nodes.get(id(I, J)); if (!h || Math.abs(h.y - y) < 0.6) add(I, J, y, k); }
    }
  }
  const both = new Set(), s = [id(start[0], start[1])]; while (s.length) { const k = s.pop(); if (both.has(k)) continue; both.add(k); for (const p of back.get(k) || []) if (!both.has(p)) s.push(p); }
  return [...both].map(k => nodes.get(k)).filter(Boolean);
}
function pick(id) {
  const A = ARENAS[id], walls = world.walls.filter(b => { // touching the circle
    const c = Math.cos(b.rot), s = Math.sin(b.rot), dx = A.x - b.x, dz = A.z - b.z, u = Math.max(0, Math.abs(c * dx - s * dz) - b.hx), q = Math.max(0, Math.abs(s * dx + c * dz) - b.hz); return Math.hypot(u, q) <= A.r;
  }).map(b => ({ x: r2(b.x), z: r2(b.z), hx: r2(Math.max(b.hx, 0.05)), hz: r2(Math.max(b.hz, 0.05)), rot: r4(b.rot), y0: r2(b.y0), y1: r2(b.y1) }));
  const floor = packFloor(world.floors[id]), arena = { id, x: A.x, z: A.z, r: A.r, walls, floor };
  let start = null; for (let d = 0; d < 20 && !start; d++) for (let i = -d; i <= d && !start; i++) for (let j = -d; j <= d && !start; j++) { const g = floorY(arena, A.x + i, A.z + j), y = standAt(arena, A.x + i, A.z + j, g); if (y !== null && Math.abs(y - g) < 0.01) start = [i, j, y]; }
  const cells = flood(arena, start), key = new Map(cells.map(c => [c.i + ',' + c.j, c]));
  const flat = c => { let lo = 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) { const n = key.get((c.i + a) + ',' + (c.j + b)); if (!n || Math.abs(n.y - c.y) > 0.4) return false; lo++; } return lo === 8; };
  const open = cells.filter(c => Math.abs(c.y - floorY(arena, c.x, c.z)) < 0.02 && flat(c)), eye = (a, b) => sees(arena, a.x, a.y + BODY.eye, a.z, b.x, b.y + 1.2, b.z) || sees(arena, a.x, a.y + BODY.eye, a.z, b.x, b.y + BODY.eye, b.z);
  const mid = c => Math.hypot(c.x - A.x, c.z - A.z), len = (c, a) => { const h = rayHit(arena, c.x, c.y + 1.4, c.z, -Math.sin(a), 0, -Math.cos(a), 30); return h ? h.t : 30; };
  // Places to come back: apart, spread around, hidden from each other.
  const cand = open.filter(c => mid(c) > A.r * 0.35 && mid(c) < A.r - 3), spawns = [];
  while (spawns.length < 12) {
    let best = null, bs = -1e9;
    for (const c of cand) { let d = 40; for (const s of spawns) d = Math.min(d, hyp(c, s)); if (d < 10) continue; let s = Math.min(d, 26); if (s > bs) { let seen = 0; for (const o of spawns) if (hyp(c, o) < 60 && eye(c, o)) seen++; s -= seen * 12; if (s > bs) { bs = s; best = c; } } }
    if (!best) break; let yaw = 0, ys = -1; const home = Math.atan2(-(A.x - best.x), -(A.z - best.z)); for (let k = -4; k <= 4; k++) { const a = home + k * 0.22, l = Math.min(len(best, a), 20) - Math.abs(k) * 1.2; if (l > ys) { ys = l; yaw = a; } }
    spawns.push({ ...best, yaw: Math.atan2(Math.sin(yaw), Math.cos(yaw)) });
  }
  // Crates: at marked places of the world where there are any (lookouts, entrances, cover), well apart, one near the middle.
  const near = (s, l = 3) => { let b = null, d = l; for (const c of open) { const e = hyp(c, s) + Math.abs(c.y - (s.y ?? c.y)); if (e < d) { d = e; b = c; } } return b; };
  const marks = world.spots.filter(s => Math.hypot(s.x - A.x, s.z - A.z) < A.r - 3).map(s => { const c = near(s); return c && { ...c, w: { lookout: 9, entrance: 4, cover: 2, spawn: 0 }[s.kind] || 0 }; }).filter(Boolean);
  const all = [...marks, ...open.filter((c, k) => k % 7 === 0).map(c => ({ ...c, w: -4 }))].filter(c => spawns.every(s => hyp(s, c) > 5)), spots = [];
  const centre = all.filter(c => mid(c) < 14).sort((a, b) => mid(a) - a.w - (mid(b) - b.w))[0]; if (centre) spots.push(centre);
  while (spots.length < 9) { let best = null, bs = -1e9; for (const c of all) { let d = 28; for (const s of spots) d = Math.min(d, hyp(c, s)); if (d < 10) continue; const s = d + c.w - Math.max(0, mid(c) - A.r * 0.8); if (s > bs) { bs = s; best = c; } } if (!best) break; spots.push(best); }
  // strongest in the middle; the rest dealt so that equal kinds are not neighbours
  const kinds = [['weapon', 2], ['weapon', 1], ['weapon', 4], ['health', 0], ['balloon', 0], ['weapon', 3], ['health', 0], ['balloon', 0], ['weapon', 3]], crates = [], rest = [...spots];
  for (const k of kinds) { let bi = 0, bs = -1e9; rest.forEach((c, i) => { let s = k[1] === 1 ? c.y * 0.5 + mid(c) * 0.3 : k[1] === 2 ? -mid(c) : 0; for (const o of crates) if (o.kind === k[0] && (k[0] !== 'weapon' || o.weapon === k[1])) s += hyp(o, c); if (s > bs) { bs = s; bi = i; } }); const c = rest.splice(bi, 1)[0]; if (c) crates.push({ kind: k[0], weapon: k[1], x: c.x, y: c.y, z: c.z }); }
  // Cover: places right beside something taller than a person and wide enough to hide one.
  const covers = [], hide = c => { let n = 0; for (let k = 0; k < 8; k++) if (len(c, k * Math.PI / 4) < 1.6) n++; return n; };
  const hid = cells.filter(c => isFree(arena, c.x, c.y, c.z)).map(c => ({ ...c, n: hide(c) })).filter(c => c.n >= 1 && c.n <= 5).sort((a, b) => b.n - a.n || mid(a) - mid(b));
  for (const c of hid) if (covers.length < 36 && covers.every(o => hyp(o, c) > 6)) covers.push(c);
  let seen = 0; for (const a of spawns) for (const b of spawns) if (a !== b && eye(a, b)) seen++;
  console.log(id, 'solids', walls.length, 'reachable m2', cells.length, 'of', Math.round(Math.PI * A.r ** 2), 'spawns', spawns.length, 'pairs in sight', seen / 2, 'nearest pair', Math.min(...spawns.flatMap(a => spawns.filter(b => b !== a).map(b => hyp(a, b)))).toFixed(1), 'crates', crates.length, 'covers', covers.length);
  return { floor, walls: walls.map(b => [b.x, b.z, b.hx, b.hz, b.rot, b.y0, b.y1]), spawns: spawns.map(s => [r2(s.x), r2(s.y), r2(s.z), r2(s.yaw)]), crates: crates.map(c => [c.kind, c.weapon, r2(c.x), r2(c.y), r2(c.z)]), covers: covers.map(c => [r2(c.x), r2(c.y), r2(c.z)]) };
}
if (arg('--only')) { process.stdout.write('@@' + JSON.stringify(pick(arg('--only')))); }
else { // one process per arena
  const tmp = join(mkdtempSync(join(tmpdir(), 'arenas-')), 'world.json'); writeFileSync(tmp, JSON.stringify(world));
  const runs = await Promise.all(Object.keys(ARENAS).map(id => new Promise((ok, no) => execFile(process.execPath, [fileURLToPath(import.meta.url), '--world', tmp, '--only', id], { maxBuffer: 1e8 }, (e, so) => { if (e) return no(e); const [log, json] = so.split('@@'); console.log(log.trim()); ok([id, JSON.parse(json)]); }))));
  let out = '// Made by scripts/arenas.mjs from the real world. Do not edit by hand.\n// walls: x, z, half x, half z, rot, bottom, top\n// floor: the drawn ground against groundAt() in centimetres, every half metre, as [value, how many, ...] row by row from the corner (see sim.js)\nexport const DATA = {\n';
  for (const [id, d] of runs) out += `${id}: { floor: ${JSON.stringify(d.floor)},\n walls: ${JSON.stringify(d.walls)},\n spawns: ${JSON.stringify(d.spawns)},\n crates: ${JSON.stringify(d.crates)},\n covers: ${JSON.stringify(d.covers)} },\n`;
  writeFileSync(new URL('../shared/battle/arenas-data.js', import.meta.url), out + '};\n');
}
