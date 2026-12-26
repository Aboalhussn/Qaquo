// The draw: which of the modes that are left is played next, and where.
// createCupDraw({ parent }) -> { root, show(view), hide(), draw(), shown }; `view` as in src/cup/index.js.
// What one sees depends only on now() - drawAt, so everybody sees the same card land at the same moment, whoever comes in the middle too.
// All of it is made once, as animations of transform and opacity on one time line (0 = drawAt). They go on running while the page loads the next map; nothing is done per frame.
import { T } from '../lang/index.js';
import '../net/lobby.css';
import './draw.css';
import { STAR } from '../app/modes.js';
import { placePic } from '../app/places.js';
import { placeOf } from '../../shared/places/index.js';
import { modeLook } from './mode.js';

const el = (tag, cls = '', ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids); return e; };
const put = (e, s) => { s = String(s); if (e.textContent !== s) e.textContent = s; };
const star = cls => { const i = el('i', cls); i.innerHTML = STAR; return i; };
const img = () => { const i = el('img'); i.alt = ''; i.draggable = false; return i; };
const src = (i, s) => { if (i.getAttribute('src') !== s) i.setAttribute('src', s); };
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), r3 = n => Math.round(n * 1000) / 1000;
// The same numbers for everybody in the room
function dice(s) { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = (h + 0x6d2b79f5) | 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// One card's pose. x, y in hundredths of its own size, so turning the phone needs no new animations
const pose = (x = 0, y = 0, turn = 0, tilt = 0, s = 1) => `perspective(900px) translate(${r3(x)}%,${r3(y)}%) rotateY(${r3(turn)}deg) rotate(${r3(tilt)}deg) scale(${r3(s)})`;
const seat = u => { const a = Math.abs(u); return { transform: pose(104 * u * (1 - 0.055 * a), 0, clamp(-20 * u, -46, 46), 0, 1 - 0.17 * Math.min(a, 2.6)), opacity: r3(a < 1 ? 1 - 0.4 * a : clamp(0.6 - 0.42 * (a - 1))) }; };
const SIDE = 125.5, PAPER = ['#ffc531', '#ff6b57', '#18b7a6', '#fffdf6', '#8f7bff', '#ff9bd0']; // SIDE: where the drawn card stands beside its place, see --panel in draw.css

// The run of the cards: the moments at which each one is in the middle. Fast, then each step longer than the one before, and the last one tips over exactly at `land`.
function steps(land, rnd) {
  const back = [640, 440, 310, 225, 165, 125, 98, 82], t = [land]; let i = 0; while (t[0] > 560) t.unshift(t[0] - (back[i] ?? 74) * (i < 4 ? 0.94 + 0.12 * rnd() : 1)), i++; for (const g of [95, 135, 190]) t.unshift(Math.max(60, t[0] - g)); return t;
}
function placeAt(t, at) {
  const n = at.length - 1; if (t <= at[0]) return 0; if (t >= at[n]) return n; let k = 0; while (at[k + 1] <= t) k++; const g = at[k + 1] - at[k], x = (t - at[k]) / g, heavy = clamp((g - 95) / 260); return k + (k < 2 ? x * x * (3 - 2 * x) : x * (1 - heavy) + heavy * x ** 2.5); // heavy: it hangs on a card, then drops to the next
}

export function createCupDraw({ parent = document.body } = {}) {
  const wash = el('i', 'cd-wash'), rays = el('i', 'cd-rays'), big = star('cd-star'), title = el('small', 'cd-round'), ask = el('h2'), got = el('h2', 'cd-got'), said = el('p', 'cd-said'); said.setAttribute('role', 'status');
  const reel = el('div', 'cd-reel'), frame = el('i', 'cd-frame'), pin = el('i', 'cd-pin'), ring = el('i', 'cd-ring'), bits = el('div', 'cd-bits');
  const pic = img(), where = el('small'), name = el('b'), rule = el('span', 'cd-rule'), count = star('cd-count'), nums = el('span'), panel = el('div', 'cd-panel', el('div', 'cd-view', star(), pic, el('span', 'cd-say', where, name, rule)), count), wait = el('p', 'cd-wait'); count.append(nums);
  const root = el('section', 'qq cup-d', wash, rays, big, el('header', '', title, el('div', '', ask, got)), el('div', 'cd-stage', reel, frame, pin, ring, panel, bits), wait, said); root.hidden = true; root.tabIndex = -1; root.setAttribute('aria-label', T('القرعة')); for (const e of [reel, bits, count, ask, got, panel]) e.setAttribute('aria-hidden', 'true'); parent.append(root);
  let v = null, key = '', base = 0, runs = [], cards = [], telling = 0;
  const left = () => v.modes.filter(k => !v.order.slice(0, v.round).includes(k)), kind = () => v.order[v.round] ?? left()[0];

  function card(k) { const pic = img(), b = el('b'), e = el('div', 'cd-card', el('div', 'cd-in', star(), pic, b)); reel.append(e); const c = { k, e, pic, b }; cards.push(c); return c; }
  function build() {
    for (const a of runs) a.cancel(); runs = []; cards = []; reel.replaceChildren(); bits.replaceChildren(); nums.replaceChildren();
    const land = v.landAt - v.drawAt, end = v.nextAt - v.drawAt, list = left(), want = kind(), rnd = dice(`${v.id}:${v.round}`), dir = document.documentElement.dir === 'ltr' ? -1 : 1, quiet = calm(); root.style.setProperty('--t', modeLook(want).color);
    const track = (e, frames) => { // frames: [ms, look, easing to the next]
      const l = frames.filter((f, i) => !i || f[0] >= frames[i - 1][0]).map(([ms, look, easing = 'linear']) => ({ ...look, easing, offset: clamp(ms / end) })); if (l.at(-1).offset < 1) l.push({ ...l.at(-1), offset: 1 }); runs.push(e.animate(l, { duration: end, fill: 'both' })); };
    const loop = (e, frames, duration, o = {}) => runs.push(e.animate(frames, { duration, iterations: Infinity, ...o })), show = (e, from, ms = 200) => track(e, [[0, { opacity: 0 }], [from, { opacity: 0 }], [from + ms, { opacity: 1 }]]), gone = (e, from, ms = 200) => track(e, [[0, { opacity: 1 }], [from, { opacity: 1 }], [from + ms, { opacity: 0 }]]);
    const OUT = 'cubic-bezier(.2,.8,.3,1)', IN = 'cubic-bezier(.55,0,.9,.55)', SLIDE = 'cubic-bezier(.5,0,.15,1)', win = { transform: pose(SIDE * dir), opacity: 1 }, go = land + 520, side = land + 960;
    root.classList.toggle('cd-one', list.length < 2);
    if (quiet) { // no movement: the cards stand side by side, then the drawn one and its place are there
      list.forEach((k, i) => { const c = card(k), x = (i - (list.length - 1) / 2) * 90 * dir; c.e.style.transform = pose(x, 0, 0, 0, 0.84); gone(c.e, land - 200, 200); }); const c = card(want); c.e.style.transform = win.transform; show(c.e, land, 250); show(panel, land, 250); show(wash, land - 100, 300); show(got, land); gone(ask, land - 200); frame.style.opacity = pin.style.opacity = ring.style.opacity = rays.style.opacity = 0;
    } else {
      frame.style.opacity = pin.style.opacity = ring.style.opacity = rays.style.opacity = '';
      const pop = (c, first) => track(c.e, [...first, [land, { transform: pose(), opacity: 1 }, OUT], [land + 130, { transform: pose(0, -3, 0, -3 * dir, 1.24), opacity: 1 }, 'ease-in-out'], [land + 300, { transform: pose(0, 0, 0, 1.5 * dir, 1.08), opacity: 1 }, 'ease-in-out'], [land + 420, { transform: pose(0, 0, 0, 0, 1.12), opacity: 1 }], [go, { transform: pose(0, 0, 0, 0, 1.12), opacity: 1 }, SLIDE], [side, { transform: pose(SIDE * dir * 1.025, 0, 0, 0, 1), opacity: 1 }, 'ease-in-out'], [side + 160, win]]);
      if (list.length > 1) {
        const seq = [...list]; for (let i = seq.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [seq[i], seq[j]] = [seq[j], seq[i]]; }
        const at = steps(land, rnd), last = at.length - 1, n = seq.length * Math.ceil(6 / seq.length), shift = seq.indexOf(want) - (last % seq.length), times = [], off = (i, p) => { const u = (((i - p) % n) + n) % n; return u > n / 2 ? u - n : u; }; // the row is a ring: a card that has passed comes back on the other side, unseen
        for (let t = 0; t < land; t += t > land - 1500 ? 16 : 20) times.push(t);
        for (let i = 0; i < n; i++) {
          const c = card(seq[(((i + shift) % seq.length) + seq.length) % seq.length]), u1 = off(i, last), first = []; let dark = false;
          for (const t of times) { const u = off(i, placeAt(t, at)), s = seat(u * -dir), hid = !s.opacity; if (hid && dark && first.at(-2)?.[1].opacity === 0) first.pop(); if (t < 260) s.opacity = r3(s.opacity * clamp(t / 220)); first.push([t, s]); dark = hid; }
          if (!u1) { pop(c, first); c.e.classList.add('cd-win'); continue; }
          const s = seat(u1 * -dir), x = 104 * u1 * -dir * (1 - 0.055 * Math.abs(u1)), size = 1 - 0.17 * Math.min(Math.abs(u1), 2.6), away = Math.sign(x), wait = 60 + 70 * Math.abs(u1) + 60 * rnd(), turn = away * (24 + 30 * rnd()); // the others lose their hold and fall
          track(c.e, [...first, [land, s], [land + wait, s, OUT], [land + wait + 130, { transform: pose(x + away * 7, -9, 0, turn * 0.15, size), opacity: s.opacity }, IN], [land + wait + 620, { transform: pose(x + away * 34, 210, 0, turn, size), opacity: s.opacity }], [land + wait + 640, { transform: pose(x + away * 34, 210, 0, turn, size), opacity: 0 }]]);
        }
        const kick = []; for (const t of times) { const p = placeAt(t, at), f = p - Math.floor(p); kick.push([t, { transform: `rotate(${r3(dir * -30 * Math.max(0, 1 - Math.abs(f - 0.5) / 0.34))}deg)`, opacity: clamp(t / 220) }]); } // the edge between two cards pushes the pin
        track(pin, [...kick, [land, { transform: 'rotate(0deg)', opacity: 1 }], [land + 60, { transform: 'rotate(0deg)', opacity: 1 }], [land + 160, { transform: 'rotate(0deg)', opacity: 0 }]]);
      } else { // one is left: its card lies face down, shakes and turns over
        const c = card(want), b = el('div', 'cd-card cd-back', el('div', 'cd-in', star())); reel.append(b); c.e.classList.add('cd-win'); const shake = [], from = 480, half = land - 90; for (let i = 0, t = from; t < land - 260; i++, t += 62) shake.push([t, { transform: pose(0, 0, 0, (i % 2 ? 1 : -1) * (i ? 1 + 5 * ((t - from) / (land - from)) : 0), 1 + 0.06 * ((t - from) / (land - from))), opacity: 1 }]);
        track(b, [[0, { transform: pose(0, -160, 0, -14, 1), opacity: 0 }, 'cubic-bezier(.3,.6,.5,1)'], [120, { transform: pose(0, -80, 0, -9, 1), opacity: 1 }, 'cubic-bezier(.4,.3,.5,1.500)'], [380, { transform: pose(), opacity: 1 }], ...shake, [land - 250, { transform: pose(0, 0, 0, 0, 1.06), opacity: 1 }, 'ease-in'], [half, { transform: pose(0, -4, 90, 0, 1.06), opacity: 1 }], [half + 1, { transform: pose(0, -4, 90, 0, 1.06), opacity: 0 }]]);
        pop(c, [[0, { transform: pose(0, -4, -90, 0, 1.06), opacity: 0 }], [half, { transform: pose(0, -4, -90, 0, 1.06), opacity: 0 }], [half + 1, { transform: pose(0, -4, -90, 0, 1.06), opacity: 1 }]]);
      }
      track(frame, [[0, { transform: 'scale(1.3)', opacity: 0 }, OUT], [300, { transform: 'scale(1)', opacity: 1 }], [land, { transform: 'scale(1)', opacity: 1 }, OUT], [land + 260, { transform: 'scale(1.5)', opacity: 0 }]]);
      track(ring, [[0, { transform: 'scale(.3)', opacity: 0 }], [land, { transform: 'scale(.3)', opacity: 0 }], [land + 30, { transform: 'scale(.45)', opacity: 0.95 }, OUT], [land + 520, { transform: 'scale(1.6)', opacity: 0 }]]);
      track(wash, [[0, { transform: 'scale(0)', opacity: 1 }], [land, { transform: 'scale(0)', opacity: 1 }, 'cubic-bezier(.3,.5,.3,1)'], [land + 560, { transform: 'scale(1)', opacity: 1 }]]);
      track(rays, [[0, { opacity: 0 }], [land + 60, { opacity: 0 }], [land + 420, { opacity: 1 }]]); loop(rays, [{ transform: 'rotate(0deg)' }, { transform: `rotate(${360 * dir}deg)` }], 60000); loop(big, [{ transform: 'rotate(0deg)' }, { transform: `rotate(${-45 * dir}deg)` }], 9000); gone(big, land, 300);
      track(ask, [[0, { transform: 'scale(.7)', opacity: 0 }, 'cubic-bezier(.3,1.600,.5,1)'], [320, { transform: 'scale(1)', opacity: 1 }], [land - 60, { transform: 'scale(1)', opacity: 1 }, 'ease-in'], [land, { transform: 'scale(.8)', opacity: 0 }]]);
      track(got, [[0, { transform: 'scale(.4)', opacity: 0 }], [land, { transform: 'scale(.4)', opacity: 0 }, OUT], [land + 150, { transform: 'scale(1.18)', opacity: 1 }, 'ease-in-out'], [land + 300, { transform: 'scale(1)', opacity: 1 }]]);
      track(panel, [[0, { transform: `translateX(${-125 * dir}%) rotate(${-6 * dir}deg)`, opacity: 0 }], [go + 40, { transform: `translateX(${-125 * dir}%) rotate(${-6 * dir}deg)`, opacity: 0 }], [go + 41, { transform: `translateX(${-125 * dir}%) rotate(${-6 * dir}deg)`, opacity: 1 }, OUT], [side, { transform: `translateX(${1.5 * dir}%) rotate(.6deg)`, opacity: 1 }, 'ease-in-out'], [side + 180, { transform: 'translateX(0%) rotate(0deg)', opacity: 1 }]]);
      track(pic, [[0, { transform: 'scale(1.16)' }], [go, { transform: 'scale(1.16)' }, 'ease-out'], [end, { transform: 'scale(1.01)' }]]);
      const few = (navigator.hardwareConcurrency || 8) <= 4 ? 18 : 30; for (let i = 0; i < few; i++) { // paper and stars out of the middle, up and then down
        const e = i % 4 ? el('i', i % 4 > 2 ? 'cd-dot' : '') : star('cd-spark'), a = (i / few) * 2 * Math.PI + rnd() * 0.5, far = 11 + 17 * rnd(), x = Math.cos(a) * far * 1.25, y = Math.sin(a) * far - 7, z = (rnd() - 0.5) * 900, size = 0.7 + 0.7 * rnd(), life = 1000 + 700 * rnd(), one = (x, y, r, s) => `translate(${r3(x)}vmin,${r3(y)}vmin) rotate(${r3(r)}deg) scale(${r3(s)})`; e.style.color = PAPER[i % PAPER.length]; bits.append(e);
        track(e, [[0, { transform: one(0, 0, 0, 0.2), opacity: 0 }], [land, { transform: one(0, 0, 0, 0.2), opacity: 0 }], [land + 20, { transform: one(x * 0.15, y * 0.15, 0, size * 0.5), opacity: 1 }, 'cubic-bezier(.1,.75,.4,1)'], [land + life * 0.42, { transform: one(x * 1.7, y * 1.7, z * 0.6, size), opacity: 1 }, 'cubic-bezier(.5,0,.85,.7)'], [land + life, { transform: one(x * 2.1, y * 1.7 + 60, z, size), opacity: 1 }], [land + life + 60, { transform: one(x * 2.1, y * 1.7 + 62, z, size), opacity: 0 }]]);
      }
    }
    const start = quiet ? land + 250 : side - 60; let n = Math.floor((end - start) / 1000 + 0.25); track(count, [[0, { transform: 'scale(0)' }], [start, { transform: 'scale(0)' }, quiet ? 'steps(1,start)' : 'cubic-bezier(.3,1.700,.5,1)'], [start + 260, { transform: 'scale(1)' }]]);
    for (; n >= 0; n--) { const b = el('b'), from = n ? end - n * 1000 : end - 1; b.dataset.n = n; nums.append(b); track(b, [[0, { opacity: 0, transform: 'scale(1)' }], [from, { opacity: nums.children.length > 1 ? 0 : 1, transform: 'scale(1)' }], [from + 1, { opacity: 1, transform: quiet ? 'scale(1)' : 'scale(1.6)' }, 'ease-out'], [Math.min(end, from + 220), { opacity: 1, transform: 'scale(1)' }], ...(n ? [[from + 999, { opacity: 1, transform: 'scale(1)' }], [from + 1000, { opacity: 0, transform: 'scale(1)' }]] : [])]); }
    runs.push(wait.animate([{ opacity: 0 }, { opacity: 1 }], { delay: end + 900, duration: 300, fill: 'both' }));
  }
  // The time line of the page counts like performance.now(), but its currentTime stands still while a frame is being made
  const sync = () => { base = performance.now() - (v.now() - v.drawAt); for (const a of runs) a.startTime = base; };
  function tell() { clearTimeout(telling); if (!v) return; const ms = v.landAt - v.now(); if (ms > 0) { put(said, ''); telling = setTimeout(tell, ms + 20); } else put(said, `${modeLook(kind()).name}. ${name.textContent}. ${rule.textContent}`); }
  function draw() {
    if (!v) return; const k = kind(), look = modeLook(k), place = placeOf(k, v.places[k]);
    root.setAttribute('aria-label', T('القرعة')); put(title, T`جولة ${v.round + 1} من ${v.modes.length}`); put(ask, left().length > 1 ? T('شنو الجاي؟') : T('آخر جولة!')); put(got, T`يلا ${look.name}!`);
    for (const c of cards) { const l = modeLook(c.k); c.e.style.setProperty('--c', l.color); src(c.pic, l.pic); put(c.b, l.name); }
    const photo = placePic(k, place.id); pic.hidden = !photo; if (photo) src(pic, photo); put(where, T('المكان')); put(name, place.name); put(rule, look.rule); rule.hidden = !look.rule; put(wait, T('نجهّز المكان')); for (const b of nums.children) put(b, b.dataset.n > 0 ? b.dataset.n : T('يلا')); tell();
  }
  return {
    root, draw, get shown() { return !root.hidden; },
    show(view) {
      const fresh = root.hidden; v = view; const now = [v.id, v.round, kind(), v.landAt - v.drawAt, v.nextAt - v.drawAt, calm(), document.documentElement.dir].join(); if (!v.drawAt) return; // no clock: nothing is drawn
      root.hidden = false; if (fresh || now !== key) { key = now; build(); sync(); if (fresh) root.focus({ preventScroll: true }); } else if (Math.abs(performance.now() - (v.now() - v.drawAt) - base) > 250) sync(); draw();
    },
    hide() { if (root.hidden) return; root.hidden = true; clearTimeout(telling); for (const a of runs) a.cancel(); runs = []; key = ''; v = null; },
  };
}
