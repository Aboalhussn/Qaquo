// Everything the couch race knows: who sits where, what they drive, and in which phase we are. No page elements and no three.js,
// so node can test it. The phones ask, this decides, and every change goes back to all of them. Contract: README.md.
import { T } from '../lang/index.js';
import { BTN, PADS } from '../../shared/pads.js';
import { emptyInput } from '../race/sim/state.js';
import { createLatch } from '../race/input/latch.js';
import { PLACES, isChoice, drawPlace } from '../../shared/places/index.js';
import { LAP_CHOICES, DEFAULT_LAPS } from '../race/sim/config.js';

const NAMES = Object.keys(BTN), cleanName = s => String(s ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f<>]/g, '').trim().slice(0, 14);
export function createSession({ link, karts, now = () => performance.now() }) {
  const subs = {}, fire = (k, v) => (subs[k] || []).slice().forEach(f => f(v));
  const seats = new Map(); let phase = 'lobby', opened = false, laps = DEFAULT_LAPS, track = PLACES.race[0].id, cpu = true, results = null, played = null;
  const freeKart = () => { const used = [...seats.values()].map(p => p.kart); return karts.find(k => !used.includes(k)) ?? karts[0]; };
  const list = () => [...seats.values()].sort((a, b) => a.seat - b.seat);
  const brief = p => ({ seat: p.seat, name: p.name, kart: p.kart, on: p.on });
  const tell = p => link.down({ k: 'state', phase, you: { ...brief(p), late: p.late }, players: list().map(brief), laps, track, cpu, results }, p.seat);
  let queued = false; const changed = () => { if (queued) return; queued = true; queueMicrotask(() => { queued = false; for (const p of seats.values()) if (p.on) tell(p); fire('change', s); }); };
  const go = to => { phase = to; for (const p of seats.values()) p.latch.clear(); changed(); };

  link.on('pads', pads => {
    for (const q of pads) {
      let p = seats.get(q.seat);
      if (!p) seats.set(q.seat, p = { seat: q.seat, given: cleanName(q.name), get name() { return this.given || T`لاعب ${this.seat + 1}`; }, kart: freeKart(), late: phase !== 'lobby', latch: createLatch(), steer: 0, nudge: 0, buttons: 0, heard: 0 });
      if (p.on && !q.on) { p.steer = p.nudge = p.buttons = 0; p.latch.clear(); } p.on = q.on;
    }
    for (const seat of [...seats.keys()]) if (!pads.some(q => q.seat === seat)) seats.delete(seat);
    if (phase === 'race' && !list().some(p => p.on && !p.late)) return s.pause(); // nobody is left holding a phone
    changed();
  });
  link.on('input', ({ seat, steer, buttons }) => {
    const p = seats.get(seat); if (!p) return; p.steer = steer; p.nudge = steer || p.nudge; p.heard = now();
    for (const n of NAMES) { const on = !!(buttons & BTN[n]); if (on !== !!(p.buttons & BTN[n])) on ? p.latch.press(n, 'pad') : p.latch.release(n, 'pad'); } p.buttons = buttons;
  });
  link.on('up', ({ seat, m }) => {
    const p = seats.get(seat); if (!p || !m) return;
    if (m.k === 'name') { const n = cleanName(m.name); if (n) p.given = n; changed(); }
    else if (m.k === 'kart') s.setKart(seat, m.kart); else if (m.k === 'laps') s.setLaps(m.laps); else if (m.k === 'track') s.setTrack(m.track); else if (m.k === 'cpu') s.setCpu(m.on);
    else if (['start', 'pause', 'resume', 'again', 'lobby'].includes(m.k)) s[m.k]();
  });

  const s = {
    on(k, f) { (subs[k] ||= []).push(f); return () => { subs[k] = subs[k].filter(g => g !== f); }; },
    get phase() { return phase; }, get players() { return list(); }, get laps() { return laps; }, get track() { return track; }, get cpu() { return cpu; }, get results() { return results; }, get opened() { return opened; },
    get canStart() { return list().some(p => p.on); },
    // open: the couch screens are up. close: back to the front page; the phones stay seated.
    open() { opened = true; changed(); }, close() { if (phase !== 'lobby') s.lobby(); opened = false; changed(); },
    setLaps(n) { if (LAP_CHOICES.includes(n) && (phase === 'lobby' || phase === 'results')) laps = n; changed(); }, setTrack(id) { if (isChoice('race', id) && (phase === 'lobby' || phase === 'results')) track = id; changed(); }, setCpu(on) { if (phase === 'lobby' || phase === 'results') cpu = !!on; changed(); },
    // A kart somebody else has stays theirs. A phone that is gone does not hold one back: the two swap.
    setKart(seat, id) { const p = seats.get(seat), other = list().find(q => q.kart === id && q.seat !== seat); if (p && karts.includes(id) && (phase === 'lobby' || phase === 'results' || p.late) && !other?.on) { if (other) other.kart = p.kart; p.kart = id; } changed(); },
    kick(seat) { seats.delete(seat); link.kick(seat); changed(); },
    start() {
      if (!opened || phase === 'race' || phase === 'paused' || !s.canStart) return; // not while the computer shows something else
      results = null; for (const p of seats.values()) p.late = !p.on;
      go('race'); const mine = list().filter(p => !p.late), players = mine.map(p => ({ id: 's' + p.seat, kart: p.kart, name: p.name }));
      if (cpu) for (const k of karts) if (!mine.some(p => p.kart === k) && players.length < PADS.max) players.push({ id: 'cpu-' + k, kart: k, cpu: true });
      played = drawPlace('race', track, played); fire('start', { laps, track: played, pick: track, seed: (Math.random() * 1e9) | 0, players, locals: mine.map(p => 's' + p.seat) });
    },
    pause() { if (phase === 'race') { go('paused'); fire('pause', true); } }, resume() { if (phase === 'paused' && s.canStart) { go('race'); fire('pause', false); } },
    again() { if (phase === 'results') s.start(); },
    lobby() { if (phase === 'lobby') return; results = null; for (const p of seats.values()) p.late = false; go('lobby'); fire('stop'); },
    finish(list_) { if (phase !== 'race') return; results = list_.map(r => ({ ...r, seat: /^s\d$/.test(r.id) ? +r.id.slice(1) : null, name: r.name || null })); for (const p of seats.values()) p.late = false; go('results'); },
    // One physics step's input. Short taps between two steps still count, exactly once.
    read(id) {
      const p = seats.get(+id.slice(1)), i = emptyInput(); if (!p?.on) return i; const t = n => p.latch.take(n);
      i.throttle = t('gas') ? 1 : 0; i.brake = t('brake') ? 1 : 0; i.drift = t('drift'); i.item = t('item'); i.reset = t('reset');
      if (now() - p.heard > PADS.staleMs) return emptyInput(); // a phone out of reach says nothing, so do not keep its gas down
      i.steer = p.steer || p.nudge; p.nudge = 0; return i; // a tap that came and went between two steps still turns once
    },
    isOn: id => !!seats.get(+id.slice(1))?.on,
  };
  return s;
}
