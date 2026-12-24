// The music of the whole game: one track at a time from tracks.js, looped without a gap, quiet under the effects.
//   const music = createMusic({ tracks, front, solo });   front, solo = the roots of those screens, they get the buttons
//   music.follow({ race, war, warNet })   every frame, finds out by itself what should play
//   music.play('menu' | 'race' | 'war' | null), duck(bool) quieter, rate(1.06) faster, mute(bool), dispose()
// The switch is settings.music, saved with the war's own settings; settings.mute silences everything, music too.
// A track is loaded only when it is needed, and dropped after the change: a minute of music is 15 MB or more in memory.
import { saveSettings, settings } from '../battle/input.js';
import { TRACKS } from './tracks.js';
import './music.css';

const LEVEL = 0.35, DUCK = 0.35, FADE = 0.25, GONE = 1300; // FADE is a time constant: about a second until it cannot be heard
const PRESSES = ['pointerdown', 'pointerup', 'touchend', 'keydown'], LABEL = { true: 'سكّت الموسيقى', false: 'شغّل الموسيقى' };
const watchers = new Set();
export const hasMusic = (tracks = TRACKS) => Object.values(tracks).some(t => t.url);
export const musicOn = () => settings.music !== false && !settings.mute;
// Turning music on while all sound is off turns the sound on too, otherwise the button would seem broken.
export function setMusic(on) { settings.music = !!on; if (on) settings.mute = false; saveSettings(); for (const f of watchers) f(); }

// One text for each piece, a piece used twice is named once.
export const credits = (tracks = TRACKS) => [...new Set(Object.values(tracks).filter(t => t.url && t.title).map(t => [`${t.title}${t.author ? ` - ${t.author}` : ''}`, t.license, t.note, t.link].filter(Boolean).join('\n')))];

const el = (tag, o = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(o)) k in e ? (e[k] = v) : e.setAttribute(k, v); e.append(...kids); return e; };
const NOTE = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 17.500V5.500l10-2v12"/><ellipse cx="6.300" cy="17.500" rx="2.700" ry="2.300" fill="currentColor"/><ellipse cx="16.300" cy="15.500" rx="2.700" ry="2.300" fill="currentColor"/><path class="mu-no" d="M3.500 3.500l17 17"/></svg>';

export function createMusic({ tracks = TRACKS, front = null, solo = null } = {}) {
  let ctx = null, bus = null, pressed = false, want = null, cur = null, job = null, low = false, speed = 1, shown = null, sleep = 0;
  const old = new Set(), broken = new Set(), on = () => pressed && musicOn() && !document.hidden;

  function wake() {
    if (!ctx) {
      const A = globalThis.AudioContext || globalThis.webkitAudioContext; if (!A) return false;
      const small = matchMedia('(pointer:coarse)').matches; // phones decode to 32000 a second, a third less memory
      try { ctx = new A({ latencyHint: 'playback', ...(small && { sampleRate: 32000 }) }); } catch { try { ctx = new A(); } catch { return false; } }
      bus = ctx.createGain(); bus.gain.value = 0; bus.connect(ctx.destination);
    }
    clearTimeout(sleep); sleep = 0; if (ctx.state !== 'running') ctx.resume().catch(() => {}); return true;
  }
  const slide = (p, v, t) => p.setTargetAtTime(v, ctx.currentTime, t), level = () => { if (ctx) slide(bus.gain, on() ? LEVEL * (low ? DUCK : 1) : 0, 0.08); };
  // The sound card rests while nothing can be heard. The track keeps its place and goes on from there.
  function rest(ms) { if (!ctx || sleep) return; sleep = setTimeout(() => { sleep = 0; if (ctx && (!on() || (!cur && !job))) ctx.suspend().catch(() => {}); }, ms); }

  function drop(v) { clearTimeout(v.end); old.delete(v); v.src.onended = null; try { v.src.stop(); } catch { /* never started */ } v.src.disconnect(); v.src.buffer = null; v.out.disconnect(); }
  function fade(v) { if (!on()) return drop(v); slide(v.out.gain, 0, FADE); old.add(v); v.end = setTimeout(drop, GONE, v); }
  function start(name, buffer) {
    const t = tracks[name], src = ctx.createBufferSource(), out = ctx.createGain(), end = t.end > 0 ? Math.min(t.end, buffer.duration) : buffer.duration;
    src.buffer = buffer; src.loop = true; src.loopEnd = end; src.loopStart = t.start > 0 && t.start < end ? t.start : 0; src.playbackRate.value = speed;
    out.gain.value = 0; src.connect(out).connect(bus); src.start(); return { name, src, out, end: 0 };
  }
  const enter = v => { cur = v; slide(v.out.gain, tracks[v.name].gain ?? 1, FADE); };

  async function load(name) {
    const me = job = { name, stop: new AbortController() };
    try {
      const r = await fetch(tracks[name].url, { signal: me.stop.signal }); if (!r.ok) throw r.status;
      const data = await r.arrayBuffer(); if (job !== me) return;
      const buffer = await new Promise((ok, no) => ctx.decodeAudioData(data, ok, no)?.catch(no)); if (job !== me) return; // old Safari only knows the callbacks
      job = null; if (cur) { fade(cur); cur = null; } if (on()) enter(start(name, buffer));
    } catch { if (job !== me) return; job = null; broken.add(name); sync(); } // no file, no internet: silence, and another try at the next change
  }
  function sync() {
    paint(); const name = want && tracks[want]?.url && !broken.has(want) ? want : null;
    if (job && job.name !== name) { job.stop.abort(); job = null; }
    if (!on()) { level(); if (cur && cur.name !== name) { drop(cur); cur = null; } for (const v of [...old]) drop(v); return document.hidden ? ctx?.suspend().catch(() => {}) : rest(400); }
    if (!name) { if (cur) { fade(cur); cur = null; } return rest(GONE + 200); }
    if (!wake()) return; level(); if (cur?.name === name || job) return;
    for (const v of old) if (v.name === name) { clearTimeout(v.end); old.delete(v); if (cur) fade(cur); return enter(v); } // back again before it was gone
    load(name);
  }
  const press = () => { if (!pressed || (ctx && on() && ctx.state !== 'running' && (cur || job))) { pressed = true; sync(); } }; // browsers keep sound off until a press, and iPhones stop it after a call

  // ---- the buttons, and the window with the names
  const has = hasMusic(tracks), buttons = [], button = () => { const b = el('button', { type: 'button', className: 'mu-b', innerHTML: NOTE, onclick: () => setMusic(!musicOn()) }); buttons.push(b); return b; };
  let was = null, seen = null; const paint = () => { const v = musicOn(); if (v === shown) return; shown = v; for (const b of buttons) { b.setAttribute('aria-label', LABEL[v]); b.title = LABEL[v]; b.classList.toggle('off', !v); } };
  const names = has ? credits(tracks) : [];
  const shut = el('button', { type: 'button', className: 'big', textContent: 'رجوع', onclick: () => close() }), dialog = el('div', { className: 'qq ask mu-ask', hidden: true, role: 'dialog', 'aria-modal': 'true', 'aria-label': 'الموسيقى', onclick: e => { if (e.target === dialog) close(); } },
    el('div', { className: 'card' }, el('h2', { textContent: 'الموسيقى' }), el('ul', {}, ...names.map(s => el('li', {}, ...s.split('\n').map((l, i) => (/^https?:\/\/\S+$/.test(l) ? el('a', { href: l, target: '_blank', rel: 'noopener noreferrer', dir: 'ltr', textContent: l.replace(/^https?:\/\/(www\.)?/, '') }) : el(i ? 'span' : 'b', { dir: 'auto', textContent: l })))))), shut));
  const link = el('button', { type: 'button', className: 'mu-link', textContent: 'الموسيقى', 'aria-haspopup': 'dialog', onclick: () => { dialog.hidden = false; shut.focus({ preventScroll: true }); seen = window.qaquoBack; if (seen) window.qaquoBack = () => { close(); return true; }; } });
  function close() { if (dialog.hidden) return; dialog.hidden = true; if (seen) window.qaquoBack = seen; seen = null; link.focus({ preventScroll: true }); }
  const key = e => { if (dialog.hidden) return; if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(); } else if (e.code === 'Tab') { const all = [...dialog.querySelectorAll('a,button')], i = all.indexOf(document.activeElement) + (e.shiftKey ? -1 : 1); e.preventDefault(); all[(i + all.length) % all.length].focus(); } };
  const corner = el('div', { className: 'mu' });
  if (has) { corner.append(button()); if (names.length) corner.append(link); front?.append(corner); for (const h of solo?.querySelectorAll('header') || []) h.lastElementChild.before(button()); document.body.append(dialog); }

  for (const n of PRESSES) addEventListener(n, press, { capture: true, passive: true }); addEventListener('keydown', key, { capture: true }); document.addEventListener('visibilitychange', sync); watchers.add(sync); paint();

  const api = {
    play(name) { if (name === want) return; want = name; broken.clear(); sync(); },
    duck(b) { if (low !== !!b) { low = !!b; level(); } },
    rate(x) { if (speed === x) return; speed = x; if (cur) slide(cur.src.playbackRate, x, 0.4); },
    mute(b) { setMusic(!b); },
    follow({ race, war, warNet }) {
      const fight = war?.state && warNet?.room?.state !== 'results', sim = !fight && race?.sim, st = sim ? sim.state : null, racing = st && st.phase !== 'finished', me = racing && st.karts.find(k => k.id === race.localId);
      api.rate(me && st.phase === 'racing' && !me.finished && st.laps > 1 && me.lap >= st.laps - 1 ? 1.06 : 1); api.duck(fight ? war.input?.menu : racing && race.hud.paused);
      api.play(fight ? 'war' : racing ? 'race' : 'menu'); const v = musicOn(); if (v !== was) { was = v; sync(); } // the war's menu and the race's sound button change the settings directly
    },
    get now() { return { want, playing: cur?.name ?? null, loading: job?.name ?? null, fading: old.size, state: ctx?.state ?? 'none', low, speed }; }, get ctx() { return ctx; }, get bus() { return bus; },
    dispose() {
      for (const n of PRESSES) removeEventListener(n, press, { capture: true }); removeEventListener('keydown', key, { capture: true }); document.removeEventListener('visibilitychange', sync); watchers.delete(sync); clearTimeout(sleep);
      job?.stop.abort(); job = null; if (cur) drop(cur); cur = null; for (const v of [...old]) drop(v); close(); corner.remove(); dialog.remove(); for (const b of buttons) b.remove(); ctx?.close().catch(() => {}); ctx = null;
    },
  };
  return api;
}
