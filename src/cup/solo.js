// The cup alone: me and five computer players who stay the same six people in every round. The rules are in shared/cup.js.
// createSoloCup({ name(), toTable(), raceStart(opts), footStart(kind, opts) }) -> { start(choices), next(), again(), quit(), stop(), done(kind, rows, extra), view(), on, kind }
// The race goes to raceStart, every other mode to footStart(kind, opts).
// start({ length, places, kart, char, pchar, weapon, skill }) shows the draw of the first round. next() from the table: the draw, then the round starts by itself. No page here, so it runs in node too.
import { TOYS, okToy } from '../../shared/bomb/cast.js';
import { T } from '../lang/index.js';
import { CUP, Cup } from '../../shared/cup.js';
import { CHARACTERS } from '../../shared/battle/config.js';
import { PAINTERS, WEAPONS } from '../../shared/paint/config.js';
import { PLACE_KEY } from '../../shared/places/index.js';
import { CARS } from '../net/cars.js';
// The toy picked last for the bomb mode alone; the cup's pages don't ask for a third person
const toy = () => { try { const c = JSON.parse(localStorage.getItem('qaquo-solo-bomb'))?.char; return okToy(c) ? c : 0; } catch { return 0; } };
const NAMES = () => [T('حمودي'), T('زهراء'), T('كرار'), T('نور'), T('سجاد'), T('مريم'), T('علاوي'), T('رسل'), T('حيدر'), T('سارة')], ME = 0, SIX = CARS.length; // asked for anew each time: the language may have changed
const index = (v, n) => (Number.isInteger(v) && v >= 0 && v < n ? v : 0);

export function createSoloCup({ name = () => '', look = () => [], toTable = () => {}, raceStart = () => {}, footStart = () => {}, random = Math.random, clock = () => performance.now(), later = (f, ms) => setTimeout(f, ms), cancel = id => clearTimeout(id) } = {}) {
  let cup = null, people = [], pick = {}, last = null, past = {}, playing = false, left = false, wait = 0, no = 0; // no: the round that was started last, so that a late failure of an older one does nothing
  const mix = l => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const myName = () => name() || T('إنت'), nameOf = p => (p.id === ME ? myName() : NAMES()[p.name]); // name: which one of NAMES

  // Nobody has my car or my person; the painters are four, so each is there once or twice
  function gather() {
    const color = Math.max(0, CARS.findIndex(c => c.id === pick.kart)), char = index(pick.char, CHARACTERS.length), pchar = index(pick.pchar, PAINTERS.length), mine = myName(), not = (n, v) => mix(Array.from({ length: n }, (_, i) => i).filter(i => i !== v));
    const colors = not(SIX, color), chars = not(CHARACTERS.length, char), first = not(PAINTERS.length, pchar), painters = [...first, ...mix([pchar, ...first])], names = mix(NAMES().map((s, i) => (s === mine ? -1 : i)).filter(i => i >= 0));
    const bchar = toy(); people = [{ id: ME, color, char, pchar, bchar, look: look() }]; for (let k = 1; k < SIX; k++) people.push({ id: k, name: names[k - 1], color: colors[k - 1], char: chars[(k - 1) % chars.length], pchar: painters[k - 1], bchar: (bchar + k) % TOYS.length });
  }
  function begin(places) { // past: the places of the cup before, which are not drawn again
    cup = new Cup({ length: pick.length, places, last: past, random }); past = cup.places; cup.begin(); last = null; left = false; for (const p of people) cup.seat(p.id, p); spin();
  }
  // The draw of the next mode, then its round
  function spin() { cup.rest(clock(), 300); cancel(wait); wait = later(() => { wait = 0; play(); }, cup.times.nextAt - clock()); toTable(); }
  function play() {
    if (!cup || cup.over || playing) return; cancel(wait); wait = 0; playing = true; left = false; const run = ++no, { kind, places } = cup, s = cup.settings, me = people[ME], bots = people.slice(1), skill = pick.skill ?? 0.5;
    const failed = e => { console.warn(e); if (run === no) quit(); };
    try {
      const r = kind === 'race' ? raceStart({ track: places.race, laps: s.laps, localId: ME, players: [...bots.map(p => ({ id: p.id, kart: CARS[p.color].id, cpu: true, name: nameOf(p) })), { id: ME, kart: CARS[me.color].id, name: myName() }], onResults: rows => { if (run === no) done('race', rows); } })
        : kind !== 'paint' ? footStart(kind, { name: myName(), color: me.color, char: me.char, ...(kind !== 'war' && { pchar: me.pchar }), ...(kind === 'bomb' && { char: me.bchar, level: CUP.bombLevel }), mode: s.mode, [PLACE_KEY[kind]]: places[kind], minutes: s.minutes, skill, cast: bots.map(p => ({ id: p.id, name: nameOf(p), color: p.color, char: kind === 'bomb' ? p.bchar : p.char, pchar: p.pchar })) }) // a mode that is added later gets both persons and takes the one it needs
          : (t => footStart('paint', { name: myName(), color: me.color, char: me.pchar, weapon: index(pick.weapon, WEAPONS.length), team: t.get(ME), map: places.paint, minutes: s.pminutes, size: s.size, skill, cast: bots.map(p => ({ id: p.id, name: nameOf(p), color: p.color, pchar: p.pchar, team: t.get(p.id) })) }))(cup.teams());
      r?.catch?.(failed);
    } catch (e) { failed(e); }
  }
  // rows: the results of that mode; extra: lastWar of the war or paint match ({ win, share } after paint)
  function done(kind, rows, extra = null) {
    if (!playing || !cup || kind !== cup.kind || !rows) return; playing = false; left = false; const win = kind === 'paint' ? extra?.win ?? -1 : -1;
    last = { kind, rows, win, share: extra?.share ?? null }; cup.finish(rows, win); cup.times = { drawAt: 0, landAt: 0, nextAt: 0 }; toTable();
  }
  // Out of a round in the middle: it gives nothing, and next() plays it again
  function quit() { if (!playing || !cup) return; playing = false; left = true; no++; cup.times = { drawAt: 0, landAt: 0, nextAt: 0 }; toTable(); }
  return {
    get on() { return !!cup; }, get kind() { return cup?.kind ?? CUP.modes[0]; }, get playing() { return playing; },
    start(o = {}) { pick = { ...o }; playing = false; cancel(wait); gather(); begin(o.places || null); },
    next() { if (!cup || cup.over || playing || wait) return; if (left) play(); else spin(); }, // a round that was left is played again without a draw
    again() { if (!cup) return; playing = false; cancel(wait); begin(null); }, // the same six, other places
    quit, done, stop() { cancel(wait); wait = 0; cup = last = null; playing = left = false; no++; },
    view() {
      const rows = cup ? cup.table().map(r => ({ ...r, name: nameOf(people[r.id]) })) : [];
      const { id = '', round = 0, over = false, places = Object.fromEntries(CUP.modes.map(k => [k, null])), modes = CUP.modes, order = [], drawAt = 0, landAt = 0, nextAt = 0 } = cup?.info() ?? {};
      return { rows, id, round, over, places, modes, order, drawAt, landAt, nextAt, me: ME, host: true, solo: true, hostName: myName(), now: clock, last, quit: left };
    },
  };
}
