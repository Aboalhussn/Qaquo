// The cup alone: me and five computer players who stay the same six people in all three rounds. The rules are in shared/cup.js.
// createSoloCup({ name() , toTable(), raceStart(opts), footStart(kind, opts) }) -> { start(choices), next(), again(), quit(), stop(), done(kind, rows, extra), view(), on, kind }
// start({ length, places, kart, char, pchar, weapon, skill }) begins the first round at once. No page here, so it runs in node too.
import { T } from '../lang/index.js';
import { CUP, Cup } from '../../shared/cup.js';
import { CHARACTERS } from '../../shared/battle/config.js';
import { PAINTERS, WEAPONS } from '../../shared/paint/config.js';
import { CARS } from '../net/cars.js';
const NAMES = () => [T('حمودي'), T('زهراء'), T('كرار'), T('نور'), T('سجاد'), T('مريم'), T('علاوي'), T('رسل'), T('حيدر'), T('سارة')], ME = 0, SIX = CARS.length; // asked for anew each time: the language may have changed
const NO_PLACES = { race: null, war: null, paint: null }, index = (v, n) => (Number.isInteger(v) && v >= 0 && v < n ? v : 0);

export function createSoloCup({ name = () => '', toTable = () => {}, raceStart = () => {}, footStart = () => {}, random = Math.random, clock = () => performance.now() } = {}) {
  let cup = null, people = [], pick = {}, last = null, past = {}, playing = false, left = false, no = 0; // no: the round that was started last, so that a late failure of an older one does nothing
  const mix = l => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const myName = () => name() || T('إنت'), nameOf = p => (p.id === ME ? myName() : NAMES()[p.name]); // name: which one of NAMES

  // Nobody has my car or my person; the painters are four, so each is there once or twice
  function gather() {
    const color = Math.max(0, CARS.findIndex(c => c.id === pick.kart)), char = index(pick.char, CHARACTERS.length), pchar = index(pick.pchar, PAINTERS.length), mine = myName(), not = (n, v) => mix(Array.from({ length: n }, (_, i) => i).filter(i => i !== v));
    const colors = not(SIX, color), chars = not(CHARACTERS.length, char), first = not(PAINTERS.length, pchar), painters = [...first, ...mix([pchar, ...first])], names = mix(NAMES().map((s, i) => (s === mine ? -1 : i)).filter(i => i >= 0));
    people = [{ id: ME, color, char, pchar }]; for (let k = 1; k < SIX; k++) people.push({ id: k, name: names[k - 1], color: colors[k - 1], char: chars[(k - 1) % chars.length], pchar: painters[k - 1] });
  }
  function begin(places) { // past: the places of the cup before, which are not drawn again
    cup = new Cup({ length: pick.length, places, last: past, random }); past = cup.places; cup.begin(); last = null; left = false; for (const p of people) cup.seat(p.id, p); play();
  }
  function play() {
    if (!cup || cup.over || playing) return; playing = true; left = false; const run = ++no, { kind, places } = cup, s = cup.settings, me = people[ME], bots = people.slice(1), skill = pick.skill ?? 0.5;
    const failed = e => { console.warn(e); if (run === no) quit(); };
    try {
      const r = kind === 'race' ? raceStart({ track: places.race, laps: s.laps, localId: ME, players: [...bots.map(p => ({ id: p.id, kart: CARS[p.color].id, cpu: true, name: nameOf(p) })), { id: ME, kart: CARS[me.color].id, name: myName() }], onResults: rows => { if (run === no) done('race', rows); } })
        : kind === 'war' ? footStart('war', { name: myName(), color: me.color, char: me.char, mode: s.mode, arena: places.war, minutes: s.minutes, skill, cast: bots.map(p => ({ id: p.id, name: nameOf(p), color: p.color, char: p.char })) })
          : (t => footStart('paint', { name: myName(), color: me.color, char: me.pchar, weapon: index(pick.weapon, WEAPONS.length), team: t.get(ME), map: places.paint, minutes: s.pminutes, size: s.size, skill, cast: bots.map(p => ({ id: p.id, name: nameOf(p), color: p.color, pchar: p.pchar, team: t.get(p.id) })) }))(cup.teams());
      r?.catch?.(failed);
    } catch (e) { failed(e); }
  }
  // rows: the results of that mode; extra: lastWar of the war or paint match ({ win, share } after paint)
  function done(kind, rows, extra = null) {
    if (!playing || !cup || kind !== cup.kind || !rows) return; playing = false; left = false; const win = kind === 'paint' ? extra?.win ?? -1 : -1;
    last = { kind, rows, win, share: extra?.share ?? null }; cup.finish(rows, win); toTable();
  }
  // Out of a round in the middle: it gives nothing, and next() plays it again
  function quit() { if (!playing || !cup) return; playing = false; left = true; no++; toTable(); }
  return {
    get on() { return !!cup; }, get kind() { return cup?.kind ?? CUP.rounds[0]; }, get playing() { return playing; },
    start(o = {}) { pick = { ...o }; playing = false; gather(); begin(o.places || null); },
    next() { play(); },
    again() { if (!cup) return; playing = false; begin(null); }, // the same six, other places
    quit, done, stop() { cup = last = null; playing = left = false; no++; },
    view() {
      const rows = cup ? cup.table().map(r => ({ ...r, name: nameOf(people[r.id]) })) : [];
      return { rows, round: cup?.round ?? 0, over: !!cup?.over, places: cup?.places ?? NO_PLACES, me: ME, host: true, solo: true, hostName: myName(), nextAt: 0, now: clock, last, quit: left };
    },
  };
}
