// Phones as joysticks, joined: the line to the phones, the session, the screens and the race on the divided screen. See README.md.
// createCouch({ race, onOpen, onClose }) -> { front(on), show(on), root }; it asks the computer that serves the page for its wifi address.
import { T } from '../lang/index.js';
import { KARTS } from '../race/karts/index.js';
import { createScreenLink } from './link.js';
import { createSession } from './session.js';
import { announce } from '../app/drawn.js';
import { createCouchUi } from './ui.js';
import { qrSvg } from './qr.js';

const askLan = () => fetch('/lan.json', { signal: AbortSignal.timeout(4000) }).then(r => (r.ok ? r.json() : null)).then(j => (j?.pads ? j : null)).catch(() => null);
const BUZZ = { spin: [180, 60, 120], rocket: [220], itemReady: [35], shieldBreak: [90], slow: [60, 40, 60], respawn: [50], stall: [60, 50, 60, 50, 60], finish: [80, 60, 80, 60, 200] };

// null when nobody can serve phones here: on a phone, a plain website, or the page inside the Android app.
export async function createCouch({ race, onOpen, onClose }) {
  if (matchMedia('(pointer:coarse)').matches) return null; const lan = await askLan(); if (!lan) return null; // a phone is no screen for everybody
  const link = createScreenLink(), session = createSession({ link, karts: KARTS.map(k => k.meta.id) }), ui = createCouchUi({ session, link, qrSvg, lan, onOpen, onClose });
  let last = JSON.stringify(lan), shown = false;
  setInterval(async () => { if (document.hidden || session.phase === 'race') return; const l = await askLan(), s = JSON.stringify(l); if (l && s !== last) { last = s; ui.setLan(l); } }, 5000); // the wifi came, went or changed

  // What each phone shows and feels during the race
  const huds = new Map();
  function tell(st, events) {
    const now = performance.now();
    for (const k of st.karts) {
      if (!/^s\d$/.test(k.id)) continue; const on = session.isOn(k.id), seat = +k.id[1]; k.cpu = !on; if (!on) { huds.delete(seat); continue; } // the computer drives for a phone that is gone, until it is back
      const c = st.clock, n = Math.ceil(-c), h = { count: c < 0 ? (n <= 3 ? n : null) : c < 1 ? 0 : null, place: k.place, of: st.karts.length, lap: Math.min(st.laps, Math.max(1, k.lap + 1)), laps: st.laps, item: k.held ?? null, roll: k.roulette > 0, wrong: !!k.wrongWay, done: !!k.finished };
      const s = JSON.stringify(h), was = huds.get(seat); if (was?.s === s || (was && now - was.at < 125 && was.count === h.count && was.item === h.item)) continue; huds.set(seat, { s, at: now, count: h.count, item: h.item }); link.down({ k: 'hud', ...h }, seat);
    }
    for (const e of events) {
      const ms = e.type === 'boost' ? (e.kind === 'rocket' ? null : [70]) : e.type === 'bump' || e.type === 'wall' ? (e.power > 4 ? [Math.min(110, 20 + e.power * 6 | 0)] : null) : BUZZ[e.type]; if (!ms) continue;
      for (const id of e.type === 'bump' ? [e.kart, e.other] : [e.kart]) if (/^s\d$/.test(id) && session.isOn(id)) link.down({ k: 'buzz', ms }, +id[1]);
    }
  }
  session.on('start', ({ locals, ...o }) => { huds.clear(); if (o.pick === 'random') announce('race', o.track); race.start({ ...o, couch: { locals, read: session.read, onFrame: tell, onFinish: r => session.finish(r) } }); });
  session.on('pause', on => { race.pause(on); if (!on) huds.clear(); }); session.on('stop', () => race.stop());
  document.addEventListener('visibilitychange', () => { if (document.hidden) session.pause(); });

  // Browsers keep the sound off until somebody touches this computer once, and here the phones do everything.
  const hush = document.createElement('p'); hush.className = 'cc cc-hush'; hush.textContent = T('حتى يطلع الصوت، دوس أي زر بالحاسبة'); hush.hidden = true; document.body.append(hush);
  const quiet = () => { hush.hidden = !shown || !!navigator.userActivation?.hasBeenActive; }; for (const n of ['pointerup', 'keyup']) addEventListener(n, quiet, true);
  return { session, link, ui, front: ui.front, show(on, joined) { shown = on; on ? session.open() : session.close(); ui.show(on, joined); quiet(); } };
}
