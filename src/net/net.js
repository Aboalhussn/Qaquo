// Connection to a room. No three.js and no page elements, so any part of the game can use it.
// const net = createNet(); net.on('room' | 'joined' | 'start' | 'lap' | 'finish' | 'results' | 'event' | 'fix' | 'error' | 'outdated' | 'status' | 'left' | 'war' | 'paint' | 'bomb' | 'ink' | 'sheet', fn)
import { CFG, FLAG } from '../../shared/config.js';
import { WF } from '../../shared/battle/config.js';
import { CUP } from '../../shared/cup.js';
import { packUp, readSnap, norm } from '../../shared/protocol.js';
import { learnBomb } from '../../shared/bomb/learn.js';

const POSE = WF.AIR | WF.SPRINT | WF.AIM | WF.SLIDE; // how somebody's body is held in the war: it belongs to the place it was sent with
const store = { get: k => { try { return sessionStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { v === null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, v); } catch { /* private mode */ } } };
const newToken = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');

// Keeps race.states and race.share of a paint match up to date; also used by src/paint/solo.js
export function learnPaint(R, e, me) {
  let s = R.states.find(q => q.id === (e.k === 'tank' || e.k === 'ready' ? me : e.id));
  if (e.k === 'spawn') { if (!s) R.states.push(s = { id: e.id, hp: 100, points: 0, splats: 0, outs: 0, special: 0, ink: 100 }); Object.assign(s, { name: e.name, color: e.color, team: e.team, char: e.char, bot: e.bot, weapon: e.weapon, hp: 100, ink: 100, back: 0, spawn: { x: e.x, y: e.y, z: e.z, yaw: e.yaw } }); }
  else if (e.k === 'gone') R.states = R.states.filter(q => q.id !== e.id); else if (e.k === 'whistle') { R.over = true; R.share = e.share; R.win = e.win; }
  else if (e.k === 'stat') { R.share = e.share; for (const [id, points, splats, outs, special] of e.list) { const q = R.states.find(z => z.id === id); if (q) { q.points = points; q.splats = splats; q.outs = outs; q.special = special; } } }
  else if (e.k === 'storm') (R.storms ||= []).push(e); else if (s) { if (e.k === 'out') { s.back = e.back; s.hp = 0; } else if (e.k === 'boost') s.special = 0; else if (e.k === 'tank') { s.ink = e.ink; s.special = e.special; } else if (e.k === 'ready') s.special = 100; else if (e.hp !== undefined) s.hp = e.hp; }
}

// look(): the skins this player wears, told to every room
export function createNet({ look = null, url = `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws` } = {}) {
  const subs = {}, fire = (k, v) => (subs[k] || []).slice().forEach(f => f(v));
  let token = store.get('qaquo-token'); if (!token) store.set('qaquo-token', token = newToken());
  let ws = null, want = null, tries = 0, timer = 0, pinger = 0, openedAt = 0, status = 'off', offset = 0, bestRtt = Infinity, rtt = 0, samples = 0, lastPong = 0, lastSent = 0, delay = 110, next = null, shown = null, shownAt = 0;
  let at = url, nextAt = url; // the server in use, and the one for the next connection
  const buf = new Map(), jitter = []; let shotNo = 0, told = null; // told: the look the room was told last
  const net = {
    lastKind: 'race', lastWar: null, // of the last results; lastWar = { mode, teams: [a, b] | null }, after paint { kind: 'paint', share: [a, b], win }, after bomb { kind: 'bomb', level }
    room: null, me: -1, race: null, status: 'off', ping: 0,
    on(k, f) { (subs[k] ||= []).push(f); return () => { subs[k] = subs[k].filter(g => g !== f); }; },
    create(name, color) { join({ t: 'create', name, color }); }, join(code, name, color) { join({ t: 'join', code, name, color }); },
    use(u) { nextAt = u || url; }, get url() { return at; }, // another server, from the next create or join on
    // After a page reload. gone: a server that ended with the old page, so a room there is over.
    resume(gone) { if (want) return true; const { url: u, ...r } = JSON.parse(store.get('qaquo-room') || 'null') || {}; if (!r.code) return false; if (u && u === gone) { store.set('qaquo-room', null); return false; } nextAt = u || url; join({ t: 'rejoin', ...r }); return true; },
    leave() { say({ t: 'leave' }); drop(); fire('left'); },
    set(o) { say({ t: 'set', ...o }); }, config(o) { say({ t: 'cfg', ...o }); }, start() { say({ t: 'start' }); }, ready(track) { if (net.room) say({ t: 'has', track }); }, backToLobby() { say({ t: 'lobby' }); }, end() { say({ t: 'end' }); }, // host only
    dress() { const l = look?.(), m = net.room?.players.find(p => p.id === net.me); if (l && m && String(l) !== (told ?? String(m.look || []))) { told = String(l); say({ t: 'set', look: l }); } }, // the skins changed in a room: tell it. With the line down it goes with the next connection
    get isHost() { return !!net.room && net.room.host === net.me; },
    // Two teams need somebody who is connected in each
    get canStart() { const r = net.room; if (r?.cup) return (r.cup.on && !r.cup.over) || r.players.filter(p => p.on).length >= CUP.least; if (r?.kind === 'bomb') return r.fill > 0 || r.players.filter(p => p.on).length > 1; return !!r && ((r.kind === 'paint' ? r.size > 0 : r.kind !== 'war' || r.mode !== 'teams') || [0, 1].every(t => r.players.some(p => p.on && p.team === t))); },
    now: () => Date.now() + offset,
    raceTime: () => (net.race ? net.now() - net.race.at : 0), // ms; below 0 during the countdown
    // Call every frame with the own car; it sends at the right rate. c: { x, y, z, h, v, steer, item, flags }
    send(c) { const t = performance.now(); if (!net.race || !(net.race.racing || t < net.race.rollTo) || t - lastSent < 1000 / CFG.sendHz - 4 || ws?.readyState !== 1 || ws.bufferedAmount > 2000) return; lastSent = t; const rt = net.raceTime(); if (rt >= 0) ws.send(packUp(net.race.no, rt, c)); },
    // War mode. shoot returns the shot's id, the same as in everyone's 'shot' event and the one hit() needs. reload(w) without w means the weapon in the last packet.
    war: {
      shoot(o) { shotNo = Math.max(shotNo + 1, Math.floor(net.raceTime())); say({ t: 'war', k: 'shoot', ...o, n: shotNo }); return net.me * 1e7 + shotNo; },
      hit(o) { say({ t: 'war', k: 'hit', ...o }); }, crate(c) { say({ t: 'war', k: 'crate', c }); }, reload(w) { say({ t: 'war', k: 'reload', w }); }, buy(w) { say({ t: 'war', k: 'buy', w }); }, undo() { say({ t: 'war', k: 'undo' }); }, ready() { say({ t: 'war', k: 'ready' }); },
    },
    // Paint mode. shoot and bomb return the shot's id, the same as in everyone's 'shot' event and the one hit() needs.
    paint: {
      shoot(o) { return shot('shoot', o); }, bomb(o) { return shot('bomb', o); }, hit(o) { say({ t: 'paint', k: 'hit', ...o }); },
      special(o = {}) { say({ t: 'paint', k: 'special', ...o }); }, leap(to) { say({ t: 'paint', k: 'leap', to }); }, weapon(w) { say({ t: 'paint', k: 'weapon', w }); },
    },
    // Bomb mode. at: the moment of the tap, so a late line does not take it away in the last second
    bomb: { pass(to) { say({ t: 'bomb', k: 'pass', to, at: Math.round(net.raceTime()) }); }, throw(yaw, pitch) { say({ t: 'bomb', k: 'throw', yaw, pitch }); }, use() { say({ t: 'bomb', k: 'use' }); } },
    emit(e) { say({ t: 'ev', e }); }, // tell everyone, me included, through 'event'
    cars, // smooth states of the other cars for this frame
    standings: () => net.last?.cars || [],
    last: null,
    close: drop,
  };
  const set = s => { if (status !== s) { status = net.status = s; fire('status', s); } };
  const shot = (k, o) => { shotNo = Math.max(shotNo + 1, Math.floor(net.raceTime())); say({ t: 'paint', ...o, k, n: shotNo }); return net.me * 1e7 + shotNo; };
  const say = o => { if (ws?.readyState === 1) ws.send(JSON.stringify(o)); };
  function drop() { want = null; clearTimeout(timer); clearInterval(pinger); store.set('qaquo-room', null); const w = ws; ws = null; w?.close(); net.room = net.race = net.last = null; net.me = -1; buf.clear(); shown = null; set('off'); }
  function join(m) { if (ws) { const w = ws; ws = null; w.close(); } want = m; at = nextAt; tries = 0; connect(); }
  // swap: the old connection stays in use until the new one is open; the server then closes the old one
  function connect(swap = false) {
    const old = ws; if (!swap) { clearTimeout(timer); clearInterval(pinger); set(tries || net.room ? 'reconnecting' : 'connecting'); }
    const w = new WebSocket(at); if (swap) next = w; else ws = w; w.binaryType = 'arraybuffer'; const limit = setTimeout(() => w.readyState === 0 && w.close(), 8000);
    w.onopen = () => { clearTimeout(limit); if (next === w) { next = null; if (ws !== old || !want) return w.close(); ws = w; } openedAt = lastPong = Date.now(); ping(); setTimeout(ping, 150); setTimeout(ping, 350); clearInterval(pinger); pinger = setInterval(() => { ping(); if (Date.now() - lastPong > 9000) lost(w); else rest(); }, 2000); say({ ...want, token, v: CFG.v, ...(look && { look: look() }) }); };
    w.onmessage = e => { if (ws === w) typeof e.data === 'string' ? onText(JSON.parse(e.data)) : onBin(e.data); };
    w.onclose = e => { clearTimeout(limit); if (next === w) next = null; if (ws !== w) return; clearInterval(pinger); ws = null;
      if (e.code === 4001) { const was = net.room; drop(); if (was) fire('left'); return fire('error', 'elsewhere'); } if (!want) return set('off');
      if (!net.room && ++tries > 4) { drop(); return fire('error', 'offline'); }
      if (document.hidden && net.room && !tries) { tries++; return connect(); } // timers hardly run in a hidden tab
      set('reconnecting'); timer = setTimeout(connect, e.code === 1012 ? 300 : Math.min(5000, 400 * 1.7 ** Math.min(tries++, 8)) * (0.8 + Math.random() * 0.4)); };
  }
  // On a dead line close() can take a minute to report, so do not wait for it.
  const lost = w => { if (ws === w) { w.close(); w.onclose({ code: 0 }); } };
  const wake = () => { if (!want) return; if (!ws) return connect(); if (ws.readyState !== 1) return; const w = ws, at = lastPong; ping(); setTimeout(() => lastPong === at && lost(w), 3000); };
  const ping = () => say({ t: 'ping', c: performance.now() });
  // The host closes any connection after 30 minutes, so swap it for a fresh one while nobody is racing.
  const rest = () => { if (!next && Date.now() - openedAt > 20 * 60000 && net.room && net.room.state !== 'racing') connect(true); };
  function onText(m) {
    if (m.t === 'pong') { const now = Date.now(), r = performance.now() - m.c, o = m.s + r / 2 - now; lastPong = now; rtt = rtt ? rtt * 0.7 + r * 0.3 : r; net.ping = Math.round(rtt); if (samples && Math.abs(o - offset) > (r + bestRtt) / 2 + 20) { samples = 0; bestRtt = Infinity; } /* more than lag can explain: a clock was changed */ if (r < bestRtt + 8) { offset = samples && r > bestRtt ? offset * 0.7 + o * 0.3 : o; bestRtt = Math.min(bestRtt, r); } bestRtt += 0.4; samples++; return; }
    if (m.t === 'err') { if (net.room) { drop(); fire('left'); } else drop(); return fire('error', m.e); }
    if (m.t === 'old') return fire('outdated', m.name); // a friend whose game is older could not come in
    if (m.t === 'joined' && m.v !== CFG.v) { say({ t: 'leave' }); const was = net.room; drop(); if (was) fire('left'); return fire('error', 'newer'); } // a server from before versions were compared
    if (m.t === 'joined') { tries = 0; net.me = m.you; const p = m.players.find(q => q.id === m.you); want = { t: 'rejoin', code: m.code, name: p.name, color: p.color, char: p.char, bchar: p.bchar, wchar: p.wchar, pchar: p.pchar, team: p.team, weapon: p.weapon }; store.set('qaquo-room', JSON.stringify({ code: m.code, name: p.name, color: p.color, ...(at === url ? {} : { url: at }) })); buf.clear(); room(m); set('on'); if (m.race) begin(m.race, true); else net.race = null; told = null; net.dress(); /* changed while it was joining */ return fire('joined', { room: net.room, race: net.race }); }
    if (m.t === 'room') { room(m); if (m.state !== 'racing' && net.race) net.race = null; return; }
    if (m.t === 'start') { room(m.room); begin(m.race, false); fire('start', net.race); return fire('room', net.room); } // again: by now the race or the war is really on
    if (m.t === 'lap') return fire('lap', m); if (m.t === 'fin') { if (m.id === net.me && net.race) { net.race.racing = false; net.race.rollTo = performance.now() + 4000; } /* the others still see us roll out */ return fire('finish', m); }
    if (m.t === 'war') return onWar(m.e); if (m.t === 'paint') return onPaint(m.e); if (m.t === 'bomb') return onBomb(m.e); if (m.t === 'results') { net.lastKind = m.kind || 'race'; net.lastWar = m.kind === 'bomb' ? { kind: 'bomb', level: m.level } : m.kind === 'paint' ? { kind: 'paint', share: m.share, win: m.win } : m.kind === 'war' ? { mode: m.mode, teams: m.teams } : null; room(m.room); net.race = null; buf.clear(); return fire('results', m.list); }
    if (m.t === 'at') { if (net.race?.no === m.no) net.race.at = m.at; return; }
    if (m.t === 'ev') return fire('event', { from: m.from, at: m.at, n: m.n, ...m.e, e: m.e }); if (m.t === 'fix') return fire('fix', m);
  }
  function room(m) { net.room = { code: m.code, state: m.state, host: m.host, laps: m.laps, max: m.max, players: m.players, kind: m.kind || 'race', mode: m.mode, arena: m.arena, track: m.track, map: m.map, minutes: m.minutes, pminutes: m.pminutes, size: m.size, skill: m.skill, yard: m.yard, fill: m.fill, level: m.level, cup: m.cup || null }; const p = m.players.find(q => q.id === net.me); if (p && want) { want.name = p.name; want.color = p.color; want.char = p.char; want.bchar = p.bchar; want.wchar = p.wchar; want.pchar = p.pchar; want.team = p.team; want.weapon = p.weapon; } fire('room', net.room); }
  // race.states stays up to date during a paint match too
  function onPaint(e) { const R = net.race; if (!R || R.kind !== 'paint') return; if (e.k === 'spawn' || e.k === 'gone') buf.delete(e.id); learnPaint(R, e, net.me); fire('paint', e); }
  function onBomb(e) { const R = net.race; if (!R || R.kind !== 'bomb') return; if (e.k === 'spawn' || e.k === 'gone') buf.delete(e.id); learnBomb(R, e); fire('bomb', e); }
  // race.states stays up to date during a war match
  function onWar(e) {
    const R = net.race; if (!R || R.kind !== 'war') return; let s = R.states.find(q => q.id === e.id);
    if (e.k === 'spawn') { if (!s) { const p = net.room.players.find(q => q.id === e.id); R.states.push(s = { id: e.id, team: e.team ?? p?.team ?? -1, char: e.char ?? p?.char ?? 0, score: 0, outs: 0 }); if (R.mode !== 'teams') s.team = -1; } s.hp = 100; s.back = 0; s.spawn = { x: e.x, y: e.y, z: e.z, yaw: e.yaw }; buf.delete(e.id); }
    else if (e.k === 'score') { R.teams = e.teams || null; R.states = R.states.filter(q => e.players.some(p => p[0] === q.id)); for (const [id, score, outs] of e.players) { const q = R.states.find(z => z.id === id); if (q) { q.score = score; q.outs = outs; } } }
    else if (e.k === 'out') { if (s) s.back = e.back; } else if (e.k === 'crate') R.crates = R.crates.filter(c => c !== e.c); else if (e.k === 'crateBack') R.crates.push(e.c); else if (e.k === 'go') R.at = e.at; else if (s && e.hp !== undefined) s.hp = e.hp;
    fire('war', e);
  }
  function begin(r, late) { buf.clear(); net.last = null; jitter.length = 0; shown = null; if (r.kind === 'war' || r.kind === 'paint' || r.kind === 'bomb') { const s = r.states.find(q => q.id === net.me); net.race = { ...r, late, racing: !!s, spawn: s?.spawn || null }; return; } const done = (r.fin || []).some(f => f.id === net.me), slot = !late || r.me || done ? r.grid[net.me] : undefined; /* a late friend can get the seat number of someone who left */ net.race = { kind: 'race', no: r.no, at: r.at, track: r.track, laps: r.laps, grid: r.grid, slot, me: r.me || null, fin: r.fin || [], late, racing: slot !== undefined && !done }; }
  function onBin(b) { // 2 = places, 3 = new paint, 4 = the whole painted sheet
    const u = new Uint8Array(b); if (u[0] !== 3 && u[0] !== 4) return onSnap(b); if (net.race?.kind !== 'paint' || u[1] !== (net.race.no & 255)) return;
    if (u[0] === 4) fire('sheet', u.subarray(2)); else if (u.length === 4 + ((u[2] << 8) | u[3]) * 8) fire('ink', u.subarray(4));
  }
  function onSnap(b) {
    const s = readSnap(b); if (!s || !net.race || s.race !== (net.race.no & 255)) return; net.last = s; for (const id of buf.keys()) if (!s.cars.some(c => c.id === id)) buf.delete(id);
    for (const c of s.cars) { let l = buf.get(c.id); if (!l) buf.set(c.id, l = []); const z = l[l.length - 1]; if (!z || c.t > z.t) { l.push(c); if (l.length > 40) l.shift(); if (z && c.id !== net.me && c.t > 0) { jitter.push(net.raceTime() - c.t); if (jitter.length > 60) jitter.shift(); } } else if (c.t === z.t) Object.assign(z, { pos: c.pos, flags: c.flags, prog: c.prog }); }
    if (jitter.length > 10) { const j = [...jitter].sort((a, c) => a - c), goal = Math.max(80, Math.min(400, j[Math.floor(j.length * 0.92)] + 25)); delay += (goal - delay) * (goal > delay ? 0.12 : 0.015); }
  }
  // The moment to show. It only runs a little slower or faster when the lag changes, so cars never roll back.
  function playTime() { const p = performance.now(), goal = net.raceTime() - delay, dt = p - shownAt; shown = shown === null || Math.abs(goal - shown) > 1000 ? goal : Math.max(shown + dt * 0.5, Math.min(shown + dt * 1.5, goal)); shownAt = p; return shown; }
  function cars() {
    const out = [], t = playTime();
    for (const [id, l] of buf) {
      if (id === net.me || !l.length) continue; let i = l.length - 1; while (i > 0 && l[i].t > t) i--; const a = l[i], b = l[i + 1], z = l[l.length - 1]; let x, y, zz, h, v = a.v, st = a.steer;
      if (net.race?.kind && net.race.kind !== 'race') { walker(out, id, l, t, i); continue; }
      if (b && t >= a.t) { const T = b.t - a.t, u = Math.min(1, (t - a.t) / T), u2 = u * u, u3 = u2 * u, D = Math.min(T, 400) / 1000; // curve through both places using the speeds
        const A = 2 * u3 - 3 * u2 + 1, B = u3 - 2 * u2 + u, C = -2 * u3 + 3 * u2, E = u3 - u2; x = A * a.x + B * -Math.sin(a.h) * a.v * D + C * b.x + E * -Math.sin(b.h) * b.v * D; zz = A * a.z + B * -Math.cos(a.h) * a.v * D + C * b.z + E * -Math.cos(b.h) * b.v * D;
        y = a.y + (b.y - a.y) * u; h = a.h + norm(b.h - a.h) * u; v = a.v + (b.v - a.v) * u; st = a.steer + (b.steer - a.steer) * u;
      } else { const e = Math.max(0, Math.min(250, t - a.t)) / 1000; x = a.x - Math.sin(a.h) * a.v * e; zz = a.z - Math.cos(a.h) * a.v * e; y = a.y; h = a.h; }
      // When real places replace a guess, glide over the difference (not for a respawn).
      const g = !b && t > a.t, m = l.shown, dt = m ? shownAt - m.now : 0; let ex = 0, ez = 0;
      if (m) { const k = Math.exp(-dt / 150); ex = m.ex * k; ez = m.ez * k; if (m.g && (!g || m.from !== a.t)) { ex = m.x - Math.sin(h) * v * dt / 1000 - x; ez = m.z - Math.cos(h) * v * dt / 1000 - zz; if (ex * ex + ez * ez > 64) ex = ez = 0; } }
      x += ex; zz += ez; l.shown = { x, z: zz, ex, ez, g, from: a.t, now: shownAt };
      out.push({ id, x, y, z: zz, h, v, steer: st, item: a.item, flags: a.flags & 255, finished: !!(z.flags & FLAG.FINISHED), offline: !!(z.flags & FLAG.OFFLINE), pos: z.pos, prog: z.prog, player: net.room?.players.find(p => p.id === id) });
    }
    return out;
  }
  // People: v is where they look (up / down), so the speed comes from the places. A jump of several metres is a return, not a run.
  function walker(out, id, l, t, i) {
    const a = l[i], b = l[i + 1], z = l[l.length - 1], o = b ? a : l[i - 1], q = b || a, T = o ? q.t - o.t : 0, far = o ? Math.hypot(q.x - o.x, q.z - o.z) : 99, ok = T > 0 && far < 1.5 + T * 0.025; let u = 0, x = a.x, y = a.y, zz = a.z, h = a.h, v = a.v, st = a.steer;
    if (ok && b) { u = Math.max(0, Math.min(1, (t - a.t) / T)); h = a.h + norm(b.h - a.h) * u; v = a.v + (b.v - a.v) * u; st += (b.steer - st) * u; } else if (ok) u = Math.max(0, Math.min(120, t - a.t)) / Math.max(T, 40);
    if (ok) { x += (q.x - o.x) * u; zz += (q.z - o.z) * u; if (b) y += (q.y - o.y) * u; }
    const m = l.shown, p = shownAt; if (m && !m.b && (b || m.from !== a.t) && ok) { m.ex = m.x - x; m.ez = m.z - zz; if (m.ex * m.ex + m.ez * m.ez > 9) m.ex = m.ez = 0; } // glide from the guess to the real place, or to a better guess
    const k = m ? Math.exp(-(p - m.now) / 100) : 0, ex = m ? m.ex * k : 0, ez = m ? m.ez * k : 0; x += ex; zz += ez; l.shown = { x, z: zz, ex, ez, b: !!b, from: a.t, now: p };
    out.push({ id, x, y, z: zz, h, v, steer: st, item: a.item, flags: (net.race.kind === 'war' ? (z.flags & ~POSE) | ((b && u >= 0.5 ? b : a).flags & POSE) : z.flags) & 255, finished: false, offline: !!(z.flags & FLAG.OFFLINE), pos: z.pos, prog: z.prog, hp: z.prog, player: net.room?.players.find(p => p.id === id) || net.race?.states?.find(p => p.id === id) });
  }
  addEventListener('online', wake); document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
  return net;
}
