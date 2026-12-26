// The computer players of the bomb mode. They walk with the same stepRunner as people and know the ways of a map from nav/ (nav.js).
//   const bot = createBot(id, yard, skill, seed); const input = bot.think(view, dt); view = BombMatch.view(), input: README.md
// skill 0..1: how soon they notice and act, how well they pick ways and time jumps, how they cut people off and throw. bot.stats counts for scripts/bomb/duel.mjs.
import { BODY, RULES, THROW, ITEMS, FRONT, shape } from './config.js';
import { rng, sees, newRunner, stepRunner, spring, floorOf } from './sim.js';
import { loadNav, navOf, runLeg, legState, legOf, wish, straight, WALK, JUMP, PAD, NARROW, SPRING } from './nav.js';
const hyp = Math.hypot, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, k) => a + (b - a) * k, turn = a => Math.atan2(Math.sin(a), Math.cos(a)), KEY = Object.fromEntries(ITEMS.map(i => [i.id, i.key]));
const PUSH = ITEMS.find(i => i.key === 'push').radius, STUN = RULES.stunMs / 1000;

// How long a holder needs to every place: worked out once and shared by all who run away from them
const seen = new WeakMap();
function reach(nav, yard, q, t, sh) {
  let l = seen.get(nav); if (!l) seen.set(nav, l = { i: 0, l: Array.from({ length: 6 }, () => ({ id: null, t: -1e9, x: 0, y: 0, z: 0, f: nav.field() })) });
  for (const c of l.l) if (c.id === q.id && Math.abs(t - c.t) < 140 && Math.abs(c.x - q.x) + Math.abs(c.y - q.y) + Math.abs(c.z - q.z) < 1.6) return c.f;
  const c = l.l[l.i++ % l.l.length]; c.id = q.id; c.t = t; c.x = q.x; c.y = q.y; c.z = q.z; nav.fill(c.f, q.x, q.y, q.z, { yard, sh, max: 5 }); return c.f;
}
const turnTaken = { t: 0, n: 0 }; // a phone thinks for one of them at a time, not for all in the same frame

export function createBot(id, yard, skill, seed = 1) {
  const rand = rng(seed), gauss = () => (rand() + rand() + rand() - 1.5) * 1.15, between = (a, b) => a + (b - a) * rand(), k = clamp(skill + between(-0.05, 0.05), 0.05, 1), dull = 1 - k, wit = 0.3 + 0.45 * k; // wit: how well they run away. Even the best can be caught, even the worst try
  const taste = { star: between(0.6, 1.3), high: between(0.3, 1.2), calm: between(-0.25, 0.25), side: rand() < 0.5 ? -1 : 1 };
  let nav = navOf(yard); if (!nav) loadNav(yard).then(n => { nav = n; });
  const inp = { mx: 0, mz: 0, yaw: 0, pitch: 0, jump: false, slide: false, pass: undefined, throw: undefined, use: false }, out = { x: 0, z: 0, jump: false, slide: false }, stats = { plans: 0, stuck: 0, failed: 0, done: 0, catches: [], jumps: 0 };
  let mine = null, leg = null, st = null, off = 0, way = null, at = 0, last = null, next = 0, pause = 0, role = null, now = 0, goal = null, mode = '', path2 = 0; // the way being run
  const banned = new Map(), bans = new Set(), known = new Map(); // edges that failed a moment ago; what I know about the others
  let look = null, glance = 0, glanceTo = null, nextGlance = 1, near = 0, tapAt = 0, tapId = -1, gaveTo = -1, gaveAt = -1e9, target = -1, aim = null, itemAt = 0, sideT = rand() * 9, moved = { x: 0, y: 0, z: 0, d: 0, t: 0, go: 0 }, shake = null, slideAt = 0, gotAt = -1e9, panic = false, first = true, homeR = 0;

  // ---- legs
  const busy = w => !!leg && leg.kind !== WALK && (!!st.up || st.on || !!st.slid || !w.ground || !!w.climb), start = w => (busy(w) ? [leg.bx, leg.by, leg.bz] : [w.x, w.y, w.z]);
  const drop = () => { way = null; leg = null; st = null; };
  function follow(w, f, to, end = null) { // run to node `to` of field f, then to the point `end`
    way = nav.way(f, to); way.end = end; at = -1; if (!busy(w)) { leg = null; st = null; } path2 = 0;
  }
  const point = (w, x, y, z, o = {}) => ({ kind: WALK, flag: 0, ax: w.x, ay: w.y, az: w.z, bx: x, by: y, bz: z, s: 0, spare: 1, pad: null, ...o });
  function pick(w, sh) { // the next leg of the way; even ground is cut short
    if (!way) return false; const { edges, first } = way; let i = at; // at = -1: on the way to the first node; otherwise the edge done last + 1
    const nodeAt = j => (j < 0 ? first : nav.to[edges[j]]), plain = j => nav.kind[edges[j]] === WALK && !(nav.flag[edges[j]] & NARROW);
    if (i >= edges.length) { if (way.end) { const e = way.end; way.end = null; leg = point(w, e.x, e.y, e.z); st = legState(); return true; } return false; }
    let j = i; if (i < 0 || plain(i)) { let best = i, tried = 0; for (j = i + 1; j < edges.length && plain(j) && tried < 7; j++, tried++) { const q = nodeAt(j); if (hyp(nav.x[q] - w.x, nav.z[q] - w.z) > 9) break; if (straight(yard, w.x, w.y, w.z, nav.x[q], nav.z[q], sh, 0.12, nav.y[q])) best = j; else if (tried > 3) break; } const q = nodeAt(best); at = best + 1; leg = point(w, nav.x[q], nav.y[q], nav.z[q], { tail: best < edges.length - 1 }); st = legState(); return true; }
    leg = legOf(nav, edges[i], yard); leg.tail = i < edges.length - 1; at = i + 1; st = legState(); off = 0;
    if (leg.kind >= JUMP && leg.kind !== PAD) { stats.jumps++; off = gauss() * mix(0.42, 0.05, k) * (panic ? 1.2 : 1); if (dull > 0.3 && rand() < dull * 0.5 && w.ground) pause = between(0.05, 0.12 + dull * 0.28); } return true;
  }
  const fail = w => { stats.failed++; if (globalThis.TELL) globalThis.TELL("fail", { m: mode, x: +w.x.toFixed(2), y: +w.y.toFixed(2), z: +w.z.toFixed(2), on: w.on?.t, off, leg, st }); if (leg?.e !== undefined) banned.set(leg.e, now + between(2500, 6000)); drop(); next = Math.min(next, now + 60 + dull * 260); };
  // Runs on along the way. False when there is nothing left to run
  function run(w, dt, sh) {
    out.x = out.z = 0; out.jump = out.slide = false; if (leg && w.thrown > 0 && !w.ground && leg.kind !== PAD) drop(); if (pause > 0) { pause -= dt; if (w.ground) return true; }
    for (let g = 0; g < 4; g++) {
      if (!leg && !pick(w, sh)) { way = null; return false; } if (leg.kind === WALK && st.t > path2 + 0.22 && at < (way ? way.edges.length : 0) && w.ground && way && nav.kind[way.edges[at]] === WALK) { path2 = st.t; const was = at, b = leg; at = was - 0; if (pull(w, sh)) path2 = 0; else leg = b; }
      const r = runLeg(w, leg, st, dt, out, off); if (r === 0) return true; if (r < 0) { fail(w); return false; } stats.done++; leg = null; st = null; path2 = 0;
    }
    return true;
  }
  function pull(w, sh) { // further along the same even stretch, as soon as it can be seen
    const e = way.edges; let best = -1; for (let j = at; j < e.length && j < at + 4; j++) { if (nav.kind[e[j]] !== WALK || nav.flag[e[j]] & NARROW) break; const q = nav.to[e[j]]; if (hyp(nav.x[q] - w.x, nav.z[q] - w.z) > 9) break; if (straight(yard, w.x, w.y, w.z, nav.x[q], nav.z[q], sh, 0.12, nav.y[q])) best = j; } if (best < 0) return false;
    const q = nav.to[e[best]]; at = best + 1; leg = point(w, nav.x[q], nav.y[q], nav.z[q], { tail: at < e.length }); st = legState(); return true;
  }
  // ---- plans
  const opts = (sh, left, max) => { const s = left < RULES.shrinkMs + 3000 ? shape(left - mix(900, 3200, k), yard.r) : null; for (const [e, t] of banned) if (t < now) banned.delete(e); bans.clear(); for (const e of banned.keys()) bans.add(e); return { yard, sh, max, hard: dull * 0.7, not: bans.size ? bans : null, soon: s }; };
  const holderOf = v => v.others.filter(q => q.holds);
  function chase(v, w, sh) {
    const [x, y, z] = start(w); nav.fill(mine, x, y, z, opts(sh, v.left, 7)); let best = null, cost = 1e9, node = -1, least = Infinity; for (const q of v.others) least = Math.min(least, known.get(q.id)?.held || 0);
    for (const q of v.others) {
      if (q.holds || q.id === v.guard) continue; const f = floorOf(yard, q.x, q.z, q.y, sh), air = q.y - f > 0.35; let n = air ? nav.near(q.x + q.vx * 0.4 * k, q.y + (q.y - f > 1.5 ? 0 : -0.5), q.z + q.vz * 0.4 * k, 1.5) : nav.near(q.x, q.y, q.z, 0.9); if (n < 0) n = nav.near(q.x, f, q.z, 1.2); if (n < 0) continue; let t = mine.t[n]; if (t === Infinity) continue;
      const see = mix(0.2, 2.4, k * k); for (let T = 0.3; T <= see && T < t + 0.2; T += 0.3) { const m = nav.near(q.x + q.vx * T, q.y, q.z + q.vz * T, 1.2); if (m < 0) break; if (mine.t[m] <= T + 0.1) { n = m; t = Math.min(t, T); break; } if (T + 0.3 > see || T + 0.3 >= t + 0.2) { if (mine.t[m] < t + 0.3) n = m; } } // where they will be when I get there: cut them off
      const c = t + (q.id === target ? -0.7 + Math.max(0, (now - since) / 1000 - 4) * 0.4 : 0) + (q.id === gaveTo ? 0.9 : 0) + Math.min(1.2, ((known.get(q.id)?.held || 0) - least) * 0.06) + dull * between(0, 1.2); if (c < cost) { cost = c; best = q; node = n; }
    }
    if (!best) return wander(v, w, sh, true); if (target !== best.id) { target = best.id; since = now; near = 0; } mode = 'chase'; goal = node; follow(w, mine, node);
  }
  function flee(v, w, sh, fields, tt) {
    const f = mine, order = f.order, worst = w0, s = shape(v.left - 2500, yard.r); let best = -1, score = -1e9; const horizon = mix(1.7, 3.4, wit), hx = goal >= 0 && goal !== null ? nav.x[goal] : w.x, hz = goal >= 0 && goal !== null ? nav.z[goal] : w.z, throwing = v.left < RULES.throwMs + 1500;
    for (let i = 0; i < f.count; i++) {
      const n = order[i], m = f.t[n]; if (m > horizon) break; let h = 9; for (const q of fields) h = Math.min(h, q.f.t[n] === Infinity ? 5.5 : q.f.t[n] / 1.08 + q.late); const lead = h - m, e = f.by[n], up = e >= 0 ? worst[nav.from[e]] : 9; worst[n] = Math.min(up, lead); if (m < 0.35) continue;
      let c = Math.min(lead, 4) * 1.1 + clamp(worst[n], -1.5, 1.6) * 1.3 + m * 0.35 + nav.open[n] / 90 * mix(0.1, 1, wit) + (nav.y[n] > 1.5 ? 0.35 * taste.high * k : 0) - hyp(nav.x[n] - hx, nav.z[n] - hz) * 0.05 + (1 - wit) * between(-1.1, 1.1);
      if (s) { const r = hyp(nav.x[n], nav.z[n]); if ((nav.wave[n] && nav.wave[n] <= s.fallen) || r > s.r - 0.8) c -= 3.5; } else if (hyp(nav.x[n], nav.z[n]) > yard.r - 2.5) c -= 0.6 * k;
      if (k > 0.5) for (const q of v.stars) if (Math.abs(q.x - nav.x[n]) + Math.abs(q.z - nav.z[n]) < 0.6 && Math.abs(q.y - nav.y[n]) < 0.5 && worst[n] > 0.5) c += 0.9 * taste.star;
      if (c > score) { score = c; best = n; }
    }
    if (best < 0) return false; if (wit > 0.35 && rand() < wit && (throwing || score < 3)) { let c = 0; for (let i = f.count - 1; i > 0 && c < 5; i -= 1 + (rand() * 40 | 0)) { const n = order[i]; if (f.t[n] > horizon || f.t[n] < 0.5 || worst[n] < worst[best] - 0.4) continue; c++; if (!fields.some(q => sees(yard, q.x, q.y + 1.4, q.z, nav.x[n], nav.y[n] + 1.2, nav.z[n], sh)) && !(s && hyp(nav.x[n], nav.z[n]) > s.r - 0.8)) { best = n; break; } } } // out of sight
    mode = 'flee'; goal = best; follow(w, f, best); return true;
  }
  const w0 = new Float32Array(4096);
  function wander(v, w, sh, holder = false) {
    const f = mine, fields = holder ? [] : holderOf(v).map(q => ({ f: reach(nav, yard, q, v.t, sh) })), s = shape(v.left - 3500, yard.r), lead = n => { let h = 9; for (const q of fields) h = Math.min(h, q.f.t[n]); return h - f.t[n]; }, ok = n => n >= 0 && f.t[n] < 7 && lead(n) > mix(0.9, 0.5, k) && !(s && ((nav.wave[n] && nav.wave[n] <= s.fallen) || hyp(nav.x[n], nav.z[n]) > s.r - 0.8)); let best = -1, score = -1e9, end = null;
    if (!holder) { for (const q of v.stars) { const n = nav.near(q.x, q.y, q.z); if (ok(n)) { const c = 3 * taste.star - f.t[n] * 0.8 + Math.min(2, lead(n)) * 0.5 + dull * between(-1.5, 1) - crowd(v, q, f.t[n]); if (c > score) { score = c; best = n; end = q; } } } }
    if (!v.item) for (const q of v.boxes) { const n = nav.near(q.x, q.y, q.z); if (ok(n)) { const c = 2.6 - f.t[n] * 0.85 + dull * between(-1, 1) - crowd(v, q, f.t[n]); if (c > score) { score = c; best = n; end = q; } } }
    for (let i = 0; i < 14; i++) { const n = f.order[(rand() * f.count) | 0]; if (!ok(n) || f.t[n] < 1.2 || f.t[n] > 4) continue; const c = -1 + nav.open[n] / 100 + (nav.y[n] > 1.5 ? 0.9 * taste.high : 0) + between(0, 1); if (c > score) { score = c; best = n; end = null; } }
    if (best < 0) return false; mode = 'go'; goal = best; follow(w, f, best, end && hyp(end.x - nav.x[best], end.z - nav.z[best]) > 0.45 ? end : null); return true;
  }
  const crowd = (v, q, t) => { let c = 0; for (const o of v.others) { const d = hyp(o.x - q.x, o.z - q.z) / BODY.run; if (d < t - 0.3) c += 0.9 * k; } return c; };

  function learn(v, w, dt) { // what a person would know: a holder in sight or loud nearby; otherwise the place where they were last
    for (const q of v.others) {
      let m = known.get(q.id); if (!m) known.set(q.id, m = { id: q.id, x: q.x, y: q.y, z: q.z, held: 0, since: -1, aware: 0, late: 0 }); if (q.holds) { m.held += dt; if (m.since < 0) m.since = now; } else m.since = -1;
      const d = hyp(q.x - w.x, q.z - w.z), a = Math.abs(turn(Math.atan2(-(q.x - w.x), -(q.z - w.z)) - w.yaw)), hears = d < mix(5, 13, k); m.look = (m.look ?? 0) - dt; if (m.look <= 0) { m.look = 0.12; m.clear = d < 30 && a < 1.5 && sees(yard, w.x, w.y + 1.5, w.z, q.x, q.y + 1.3, q.z, v.shape); } if (hears || m.clear || (m.aware -= dt) < 0) { m.x = q.x; m.y = q.y; m.z = q.z; m.aware = mix(3.2, 0.5, k); }
    }
  }

  function think(v, dt) {
    const w = v.me; now = v.t; inp.pass = undefined; inp.throw = undefined; inp.use = false; inp.jump = inp.slide = false; inp.mx = inp.mz = 0; inp.yaw = w.yaw; inp.pitch = w.pitch * 0.9; if (first) { first = false; inp.yaw = w.yaw; next = now + between(0, 200 + dull * 500); } sideT += dt;
    if (!nav) { nav = navOf(yard); if (!nav) return plainly(v, w); } mine ||= nav.field(); const sh = v.shape; learn(v, w, dt);
    const holds = !!v.bomb; if (holds !== role) { if (role === true && !holds) { gaveAt = now; } role = holds; if (holds) { gotAt = now; target = -1; } drop(); aim = null; next = now + (holds ? (v.stunned ? 80 : 0) : 0) + mix(420, 60, k) * between(0.6, 1.3); near = 0; tapId = -1; }
    const holders = holderOf(v), fields = []; let close = 1e9, foe = null;
    for (const q of holders) { const m = known.get(q.id); if (q.id === gaveTo && now - gaveAt < 1500 && k > 0.4) continue; const d = hyp(q.x - w.x, q.z - w.z) + Math.abs(q.y - w.y) * 0.6; if (d < close) { close = d; foe = q; } if (now - m.since > mix(520, 110, k)) fields.push({ id: q.id, x: m.x, y: m.y, z: m.z, f: null, late: Math.max(0, STUN - (now - m.since) / 1000) }); }
    if (v.stunned) { const q = holds ? v.others.filter(q => !q.holds && q.id !== v.guard).sort((a, b) => hyp(a.x - w.x, a.z - w.z) - hyp(b.x - w.x, b.z - w.z))[0] : null; if (q) face(w, Math.atan2(-(q.x - w.x), -(q.z - w.z)), 0, dt, 0.5); return inp; }

    // ---- which way
    const idle = !leg && !way, done = idle && w.ground; let think2 = now >= next || (done && now >= next - 400 * k);
    if (think2 && !(w.ground || w.climb) && !busy(w)) think2 = false; // in the air without a plan: land first
    if (think2) { if (turnTaken.t !== now) { turnTaken.t = now; turnTaken.n = 0; } if (turnTaken.n >= 2 && now < next + 160 && !done) think2 = false; else turnTaken.n++; }
    if (think2) {
      stats.plans++; next = now + mix(850, 330, k) * between(0.75, 1.25);
      if (holds) chase(v, w, sh);
      else {
        const [x, y, z] = start(w); for (const q of fields) q.f = reach(nav, yard, q, v.t, sh); nav.fill(mine, x, y, z, opts(sh, v.left, 6)); const n = nav.near(x, y, z, 1.4); let tt = 9; for (const q of fields) if (n >= 0) tt = Math.min(tt, (q.f.t[n] === Infinity ? 6 : q.f.t[n]) + q.late); const safe = mix(1.1, 0.85, k) + taste.calm + (v.left < RULES.throwMs + 1000 ? 0.7 * k : 0); panic = tt < safe + (panic ? 0.6 : 0);
        if (panic) { if (!flee(v, w, sh, fields, tt)) wander(v, w, sh); } else if (mode !== 'go' || done || !way || !sound(v, goal, sh)) { if (!wander(v, w, sh)) flee(v, w, sh, fields, tt); }
      }
    }
    // ---- legs
    if (think2 && !mine.count && w.ground) { let d = 1e9, b = -1; for (let n = 0; n < nav.n; n++) { const e = hyp(nav.x[n] - w.x, nav.z[n] - w.z) + (nav.y[n] > w.y + 0.5 ? 9 : 0) + (banned.has(-1 - n) ? 6 : 0); if (e < d) { d = e; b = n; } } if (b >= 0) { mode = 'lost'; goal = b; banned.set(-1 - b, now + 5000); lost = 0.9; next = now + 900; drop(); } }
    let going = false, lock = false; const q = holds && target >= 0 ? v.others.find(o => o.id === target && !o.holds && o.id !== v.guard) : null;
    if (holds && !q && target >= 0) { target = -1; next = Math.min(next, now + mix(300, 40, k)); }
    if (q && !busy(w) && w.ground) { // near and nothing between: straight at them, a little ahead of them
      const d = hyp(q.x - w.x, q.z - w.z); if (d < mix(5, 13, k) && Math.abs(q.y - w.y) < 1.2) { const T = Math.min(0.8, d / 9) * k, tx = q.x + q.vx * T, tz = q.z + q.vz * T; if ((near -= dt) <= 0) { near = 0.12; near2 = straight(yard, w.x, w.y, w.z, tx, tz, sh) ? 1 : straight(yard, w.x, w.y, w.z, q.x, q.z, sh) ? 2 : 0; } if (near2) { drop(); const x = near2 === 1 ? tx : q.x, z = near2 === 1 ? tz : q.z, l = hyp(x - w.x, z - w.z); if (l > 0.3) { out.x = (x - w.x) / l; out.z = (z - w.z) / l; } else out.x = out.z = 0; out.jump = out.slide = false; going = true; if (next < now + 250) next = now + 250; if (k > 0.3 && d > 2.6 && now > slideAt && hyp(w.vx, w.vz) > 5 && rand() < k * k * dt * 14) { slideAt = now + mix(2600, 1130, k); slideT = 0.3; hop = k > 0.55 && d > 4 && rand() < k ? 0.34 : 0; } } } else near2 = 0;
    }
    if (lost > 0 && !going) { lost -= dt; const x = nav.x[goal] - w.x, z = nav.z[goal] - w.z, l = hyp(x, z) || 1; out.x = x / l; out.z = z / l; out.slide = false; out.jump = lost < 0.6 && lost > 0.35; going = true; }
    if (!going) { going = run(w, dt, sh); lock = busy(w) || (leg && leg.kind >= JUMP); }
    if (!going && !w.ground) { const l = hyp(w.vx, w.vz); if (goal !== null && goal >= 0 && nav.y[goal] < w.y + 1) { const gx = nav.x[goal] - w.x, gz = nav.z[goal] - w.z, d = hyp(gx, gz) || 1; out.x = gx / d; out.z = gz / d; } else if (l > 1) { out.x = w.vx / l; out.z = w.vz / l; } }
    if (!going && w.ground) next = Math.min(next, now + (panic || holds ? mix(260, 40, k) : mix(800, 50, k)));
    // sliding on an open stretch: faster for a moment
    if (leg && leg.kind === WALK && w.ground && now > slideAt && (mode !== 'go' || rand() < 0.02) && k > 0.3) { const d = hyp(leg.bx - w.x, leg.bz - w.z), sp = hyp(w.vx, w.vz); if (d > 5 && sp > 6.5 && (w.vx * (leg.bx - w.x) + w.vz * (leg.bz - w.z)) / (sp * d) > 0.97 && rand() < k * dt * 6) { slideAt = now + (holds ? between(1200, 1900) : between(2800, 5200)); slideT = 0.3; hop = 0; } }
    if (slideT > 0) { slideT -= dt; if (w.ground) out.slide = true; } if (hop > 0 && (hop -= dt) <= 0 && near2 && w.slide > 0) hopT = 0.35; if (hopT > 0) { hopT -= dt; if (near2) out.jump = true; else hopT = 0; } // out of the slide into a jump keeps the speed
    // nobody runs like on a rail
    if (going && leg?.kind === WALK && !(leg.flag & NARROW) && !lock && w.ground && w.y < 0.1) { const a = Math.sin(sideT * 2.1 + id) * 0.1 + Math.sin(sideT * 5.3) * 0.04 * (1 + dull) + (foe && close < 7 && v.left < RULES.throwMs ? Math.sin(sideT * 7) * 0.35 * k : 0), c = Math.cos(a), s = Math.sin(a), x = out.x * c - out.z * s; out.z = out.x * s + out.z * c; out.x = x; }

    // ---- stuck: something the net does not know
    const go = hyp(out.x, out.z); moved.t += dt; moved.go += go * dt; moved.d += hyp(w.x - moved.x, w.z - moved.z) + Math.abs(w.y - moved.y); moved.x = w.x; moved.y = w.y; moved.z = w.z; if (moved.t > 0.6) { if (moved.go > 0.42 && moved.d < 0.55) { stats.stuck++; if (globalThis.TELL) globalThis.TELL("stuck", { m: mode, x: +w.x.toFixed(2), y: +w.y.toFixed(2), z: +w.z.toFixed(2), low: w.low, near2, leg, at, out: { ...out }, shake: !!shake }); if (leg?.e !== undefined) banned.set(leg.e, now + 8000); drop(); near2 = 0; near = 0.8; shake = { t: between(0.25, 0.5), a: rand() * Math.PI * 2 }; next = now + 200; } moved.t = moved.go = moved.d = 0; }
    // running to and fro on one spot, unable to decide: hop off in some direction
    if (hyp(w.x - spot.x, w.z - spot.z) + Math.abs(w.y - spot.y) > 1.6 || go < 0.3) { spot.x = w.x; spot.y = w.y; spot.z = w.z; spot.t = 0; } else if ((spot.t += dt) > 1.5 && !shake) { spot.t = 0; stats.stuck++; if (leg?.e !== undefined) banned.set(leg.e, now + 5000); drop(); near2 = 0; near = 0.8; shake = { t: 0.5, a: rand() * Math.PI * 2 }; next = now + 450; }
    if (shake) { shake.t -= dt; out.x = Math.sin(shake.a); out.z = Math.cos(shake.a); out.jump = shake.t > 0.15; if (shake.t <= 0) shake = null; }

    // ---- hands
    if (holds) hands(v, w, dt, q); else gifts(v, w, foe, close);
    // ---- eyes
    let yaw = go > 0.1 ? Math.atan2(-out.x, -out.z) : w.yaw, pitch = lock && leg && leg.by > w.y + 1 ? 0.25 : -0.05; const mv = yaw;
    if (aim) { yaw = aim.yaw; pitch = aim.pitch; } else if (q && !lock) { const a = Math.atan2(-(q.x - w.x), -(q.z - w.z)), d = hyp(q.x - w.x, q.z - w.z); if (d < 14 && (go < 0.1 || Math.abs(turn(a - mv)) < 1.35)) { yaw = a + gauss() * 0.02; pitch = clamp(Math.atan2(q.y + 0.2 - w.y, d), -0.7, 0.8); } }
    else if (!lock && !holds) { glance -= dt; nextGlance -= dt; if (nextGlance <= 0) { nextGlance = between(0.9, 2.6) - (panic ? 0.5 : 0); glance = between(0.18, 0.4); glanceTo = foe && k > rand() * 0.8 ? foe : null; if (!glanceTo) look = between(-0.9, 0.9); } if (glance > 0) { const a = glanceTo ? turn(Math.atan2(-(glanceTo.x - w.x), -(glanceTo.z - w.z)) - mv) : look; yaw = mv + clamp(a, -1.45, 1.45); } }
    face(w, yaw, pitch, dt, lock ? 1.8 : 1); wish(out, inp.yaw, inp); inp.jump = out.jump; inp.slide = out.slide; return inp;
  }
  const spot = { x: 0, y: 0, z: 0, t: 0 }; let near2 = 0, slideT = 0, since = 0, hop = 0, hopT = 0, lost = 0; // lost: not on any place of the net, simply runs towards the nearest one
  const face = (w, yaw, pitch, dt, fast) => { const d = turn(yaw - w.yaw), most = mix(5.5, 12, k) * fast * dt; inp.yaw = turn(w.yaw + clamp(d * Math.min(1, dt * mix(9, 16, k) * fast), -most, most)); inp.pitch = w.pitch + clamp((pitch - w.pitch) * Math.min(1, dt * 9), -4 * dt, 4 * dt); };
  const sound = (v, n, sh) => { // does the place one runs to still make sense
    if (n === null || n < 0) return false; for (const h of holderOf(v)) if (hyp(h.x - nav.x[n], h.z - nav.z[n]) < 3.5) return false; if (way?.end && ![...v.stars, ...v.boxes].includes(way.end)) return false; const s = shape(v.left - 2500, yard.r); return !(s && ((nav.wave[n] && nav.wave[n] <= s.fallen) || hyp(nav.x[n], nav.z[n]) > s.r - 0.8)) && (way?.end || nearAny(v, n));
  }, nearAny = (v, n) => { for (const l of [v.stars, v.boxes]) for (const q of l) if (Math.abs(q.x - nav.x[n]) + Math.abs(q.z - nav.z[n]) < 0.7) return true; return !!way; };

  // Handing over and throwing
  function hands(v, w, dt, q) {
    let best = null, bd = 1e9; const eye = w.y + (w.low ? 0.5 : 1.6); for (const o of v.others) { if (o.holds || o.id === v.guard) continue; const d = hyp(o.x - w.x, o.z - w.z); if (d > RULES.reach - 0.12 || Math.abs(o.y - w.y) > RULES.high - 0.1 || d > bd || Math.abs(turn(Math.atan2(-(o.x - w.x), -(o.z - w.z)) - w.yaw)) > FRONT * 0.92 && d > 0.6) continue; best = o; bd = d; }
    if (best) { if (tapId !== best.id) { tapId = best.id; tapAt = now + mix(330, 70, k) * between(0.6, 1.4) + (rand() < dull * 0.4 ? between(150, 450) : 0); } if (now >= tapAt && sees(yard, w.x, eye, w.z, best.x, best.y + 1.2, best.z, v.shape)) { inp.pass = best.id; gaveTo = best.id; stats.catches.push(now - gotAt); tapAt = now + 180; } } else tapId = -1;
    if (!v.canThrow || best) { aim = null; return; }
    if (aim) { aim.t -= dt; const o = v.others.find(o => o.id === aim.id); if (!o || o.holds) { aim = null; return; } const a = solve(w, o); if (!a) { aim = null; return; } aim.yaw = a.yaw + aim.ey; aim.pitch = a.pitch + aim.ep; if (aim.t <= 0 && Math.abs(turn(aim.yaw - w.yaw)) < 0.35) { inp.throw = { yaw: aim.yaw, pitch: aim.pitch }; aim = null; throwAt = now + 900 + dull * 900; } return; }
    if (now < throwAt) return; const far = mix(8, 13.5, k); let o = null, c = 1e9; for (const p of v.others) { if (p.holds || p.id === v.guard) continue; const d = hyp(p.x - w.x, p.z - w.z); if (d < 2.6 || d > far || (d < 3.6 && v.left > 4000)) continue; const u = d + hyp(p.vx, p.vz) * 0.5 + Math.abs(p.y - w.y); if (u < c && sees(yard, w.x, w.y + 1.4, w.z, p.x, p.y + 1, p.z, v.shape)) { c = u; o = p; } }
    if (o && rand() < dt * mix(1.6, 5, k)) aim = { id: o.id, t: mix(0.5, 0.16, k), ey: gauss() * mix(0.13, 0.03, k), ep: gauss() * mix(0.07, 0.02, k), yaw: w.yaw, pitch: 0 };
  }
  let throwAt = 0;
  function solve(w, o) { // where to look so that the bomb and the running person meet
    let T = 0.4, yaw = 0, a = 0; for (let i = 0; i < 4; i++) { const m = T * mix(0.35, 1, k), dx = o.x + o.vx * m - w.x, dz = o.z + o.vz * m - w.z, d = Math.max(0.5, hyp(dx, dz)), dy = o.y + 0.95 - w.y - THROW.eye, V = THROW.speed * THROW.speed, root = V * V - THROW.gravity * (THROW.gravity * d * d + 2 * dy * V); if (root < 0) return null; a = Math.atan((V - Math.sqrt(root)) / (THROW.gravity * d)); T = d / (THROW.speed * Math.cos(a)); yaw = Math.atan2(-dx, -dz); } return T > THROW.life ? null : { yaw, pitch: a - THROW.up };
  }
  // What was in a box, against a holder who comes near
  function gifts(v, w, foe, close) {
    if (!v.item || !foe || now < itemAt) { if (!foe || close > 9) itemAt = now + mix(500, 60, k); return; } const key = KEY[v.item], d = hyp(foe.x - w.x, foe.z - w.z), clear = known.get(foe.id)?.clear || d < 3; if (rand() > mix(0.1, 0.22, k)) return;
    if (key === 'push') { if (d < Math.min(PUSH - 0.6, mix(3, 3.9, k)) && Math.abs(foe.y - w.y) < 2.2 && clear) inp.use = true; }
    else if (key === 'smoke') { if (d < 6 && d > 2.6) inp.use = true; }
    else if (key === 'spring' && d < 4 && w.ground && !busy(w)) { // up on something high, tried out in the head first
      let c = 0; for (let i = 0; i < 40 && c < 2; i++) { const n = (rand() * nav.n) | 0, h = nav.y[n] - w.y, r = hyp(nav.x[n] - w.x, nav.z[n] - w.z); if (h < 1.6 || h > 4 || r > 5 || r < 0.8) continue; c++; const l = point(w, nav.x[n], nav.y[n], nav.z[n], { kind: PAD, pad: { x: w.x, y: w.y, z: w.z, r: 1 } }), s = legState(), g = { ...newRunner(w), vx: w.vx, vz: w.vz, yaw: w.yaw }, i2 = { mx: 0, mz: 0, yaw: 0, pitch: 0 }; spring(g, SPRING); let r2 = 0; for (let j = 0; j < 50 && !r2; j++) { r2 = runLeg(g, l, s, 1 / 30, out); i2.yaw = Math.atan2(-out.x, -out.z); wish(out, i2.yaw, i2); stepRunner(g, i2, 1 / 30, yard, v.shape); } if (r2 > 0) { inp.use = true; way = null; leg = l; st = legState(); next = now + 1300; return; } }
      if (d < 2.8 && k < 0.6) inp.use = true;
    }
  }
  function plainly(v, w) { // the ways are not loaded yet: a stroll towards the middle
    const a = Math.atan2(w.x, w.z) + Math.sin(sideT + id) * 0.9; inp.yaw = turn(w.yaw + clamp(turn(a - w.yaw), -0.15, 0.15)); inp.mz = 1; inp.jump = Math.sin(sideT * 2.3 + id) > 0.8; return inp;
  }
  return { think, stats, get mode() { return mode; }, get leg() { return leg; }, get state() { return { mode, panic, goal, target, way, at, st }; } };
}
