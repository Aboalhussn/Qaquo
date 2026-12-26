// The music of the whole game: every place (menu, race, war) has its own list in tracks.js; when a track is over the next one
// fades in, and each visit starts with another one. Quiet under the effects.
//   const music = createMusic({ tracks, front, solo });   front, solo = the roots of those screens, they get the buttons
//   music.follow({ race, war, warNet })   every frame, finds out by itself what should play
//   music.play('menu' | 'race' | 'war' | 'bomb' | null), duck(bool) quieter, rate(1.06) faster, mute(bool), dispose()
// The switch is settings.music, saved with the war's own settings; settings.mute silences everything, music too.
// A track is loaded shortly before it is needed, and dropped after the change: a minute of music is 15 MB or more in memory.
import { T, again, onLang, words } from '../lang/index.js';
import { saveSettings, settings } from '../battle/input.js';
import { TRACKS } from './tracks.js';
import { MODE_NAME } from '../../shared/bomb/cast.js';
import './music.css';

const LEVEL = 0.35, DUCK = 0.35, FADE = 0.25, GONE = 1300, // FADE is a time constant: about a second until it cannot be heard
  AHEAD = 9, CROSS = 2.2, SLOW = 0.7; // seconds before the end: the next track is loaded, the next track starts; the slower fade between two tracks of a list
const PRESSES = ['pointerdown', 'pointerup', 'touchend', 'keydown'], LABEL = words(() => ({ true: T('سكّت الموسيقى'), false: T('شغّل الموسيقى') }));
const watchers = new Set();
export const hasMusic = (tracks = TRACKS) => Object.values(tracks).flat().some(t => t.url);
export const musicOn = () => settings.music !== false && !settings.mute;
// Turning music on while all sound is off turns the sound on too, otherwise the button would seem broken.
export const soundOn = () => !settings.mute;
export function setSound(on) { settings.mute = !on; saveSettings(); for (const f of watchers) f(); } // off silences the music too
export function setMusic(on) { settings.music = !!on; if (on) settings.mute = false; saveSettings(); for (const f of watchers) f(); }

// One text for each piece, a piece used twice is named once.
export const credits = (tracks = TRACKS) => [...new Set(Object.values(tracks).flat().filter(t => t.url && t.title).map(t => [`${t.title}${t.author ? ` - ${t.author}` : ''}`, t.license, again(t.note), t.link].filter(Boolean).join('\n')))];

const el = (tag, o = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(o)) k in e ? (e[k] = v) : e.setAttribute(k, v); e.append(...kids); return e; };
const NOTE = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 17.500V5.500l10-2v12"/><ellipse cx="6.300" cy="17.500" rx="2.700" ry="2.300" fill="currentColor"/><ellipse cx="16.300" cy="15.500" rx="2.700" ry="2.300" fill="currentColor"/><path class="mu-no" d="M3.500 3.500l17 17"/></svg>';

export function createMusic({ tracks = TRACKS, front = null, solo = null } = {}) {
  let ctx = null, bus = null, pressed = false, want = null, cur = null, job = null, low = false, speed = 1, shown = null, sleep = 0, ready = null;
  const old = new Set(), broken = new Set(), at = {}, // at = which track of each list is on now
    pick = (name, from) => { const l = tracks[name] || []; for (let k = 0; k < l.length; k++) { const i = (from + k) % l.length; if (l[i].url && !broken.has(l[i].url)) return i; } return -1; },
    on = () => pressed && musicOn() && !document.hidden;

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
  function fade(v, t = FADE) { if (!on()) return drop(v); slide(v.out.gain, 0, t); old.add(v); v.end = setTimeout(drop, GONE * t / FADE, v); }
  function start(name, i, buffer) {
    const src = ctx.createBufferSource(), out = ctx.createGain(); src.buffer = buffer; src.playbackRate.value = speed; out.gain.value = 0; src.connect(out).connect(bus); src.start();
    return { name, i, src, out, end: 0, len: buffer.duration, played: 0, since: ctx.currentTime }; // played = seconds of the tune up to since
  }
  const enter = (v, t = FADE) => { cur = v; at[v.name] = v.i; slide(v.out.gain, tracks[v.name][v.i].gain ?? 1, t); }, played = v => v.played + (ctx.currentTime - v.since) * speed;

  // next = made ready while another one of the same list still plays
  async function load(name, i, next = false) {
    const me = job = { name, i, next, stop: new AbortController() }, url = tracks[name][i].url;
    try {
      const r = await fetch(url, { signal: me.stop.signal }); if (!r.ok) throw r.status;
      const data = await r.arrayBuffer(); if (job !== me) return;
      const buffer = await new Promise((ok, no) => ctx.decodeAudioData(data, ok, no)?.catch(no)); if (job !== me) return; // old Safari only knows the callbacks
      job = null; if (next) { ready = { name, i, buffer }; return; }
      if (cur) { fade(cur); cur = null; } if (on()) enter(start(name, i, buffer));
    } catch { if (job !== me) return; job = null; broken.add(url); if (!next) sync(); } // no file, no internet: the next one, or silence and another try at the next change
  }
  // every frame: hand over to the next track of the list
  function turn() {
    if (!cur || !on() || ctx.state !== 'running') return; const left = (cur.len - played(cur)) / speed;
    if (left > AHEAD) return; if (!ready && !job) { const i = pick(cur.name, cur.i + 1); if (i >= 0) load(cur.name, i, true); else if (left <= 0) { drop(cur); cur = null; } return; }
    if (left <= CROSS && ready) { const { name, i, buffer } = ready; ready = null; fade(cur, SLOW); enter(start(name, i, buffer), SLOW); }
  }
  function sync() {
    paint(); const list = want && tracks[want] ? want : null, name = list && pick(list, 0) >= 0 ? list : null;
    if (job && job.name !== name) { job.stop.abort(); job = null; } if (ready && ready.name !== name) ready = null;
    if (!on()) { level(); if (cur && cur.name !== name) { drop(cur); cur = null; } for (const v of [...old]) drop(v); return document.hidden ? ctx?.suspend().catch(() => {}) : rest(400); }
    if (!name) { if (cur) { fade(cur); cur = null; } return rest(GONE + 200); }
    if (!wake()) return; level(); if (cur?.name === name || job) return;
    for (const v of old) if (v.name === name && v.len - played(v) > AHEAD) { clearTimeout(v.end); old.delete(v); if (cur) fade(cur); return enter(v); } // back again before it was gone
    load(name, pick(name, at[name] === undefined ? Math.floor(Math.random() * tracks[name].length) : at[name] + 1));
  }
  const press = () => { if (!pressed || (ctx && on() && ctx.state !== 'running' && (cur || job))) { pressed = true; sync(); } }; // browsers keep sound off until a press, and iPhones stop it after a call

  // ---- the buttons, and the window with the names
  const has = hasMusic(tracks), buttons = [], button = () => { const b = el('button', { type: 'button', className: 'mu-b', innerHTML: NOTE, onclick: () => setMusic(!musicOn()) }); buttons.push(b); return b; };
  let was = null, seen = null; const paint = () => { const v = musicOn(); if (v === shown) return; shown = v; for (const b of buttons) { b.setAttribute('aria-label', LABEL[v]); b.title = LABEL[v]; b.classList.toggle('off', !v); } };
  const names = () => (has ? [...credits(tracks), T('أصوات المسدس والقناص\nRed Eclipse Team, Q009\nCC BY-SA 4.0\nقصّيناها وساوينا علوها\nhttps://github.com/redeclipse/sounds'), T('أصوات باقي الأسلحة\nThe Free Firearm Sound Library\nCC0'), T('محرك صقر\nCar Engine Loop - Iwan Gabovitch (qubodup)\nCC BY-SA 3.0\nقصّيناه وساوينا علوه\nhttps://creativecommons.org/licenses/by-sa/3.0/'), T('محرك طنطل وهونها، وتيربو رعد وصقر وهونها\nOculus Audio Pack 01 - Oculus VR, LLC\nCC BY 4.0\nقصّيناها وساوينا علوها\nhttps://creativecommons.org/licenses/by/4.0/'), T('درفت رعد وشوارب وطنطل\nCar Tire Squeal Skid Loop - Tom Haigh, Iwan Gabovitch (qubodup)\nCC BY 3.0\nقصّيناه وساوينا علوه\nhttps://creativecommons.org/licenses/by/3.0/'), T('باقي أصوات السيارات\nKenney, Landeplage, Nic3_one, Marianne Gagnon\nCC0'), T('أصوات {}: الضربات والأقدام والأنغام\nOculus Audio Pack 01 - Oculus VR, LLC\nCC BY 4.0\nقصّيناها وخلطناها وساوينا علوها\nhttps://creativecommons.org/licenses/by/4.0/', T(MODE_NAME.name)), T('باقي أصوات {}\nBen Burnes, bart, BMacZero, AntumDeluge, rubberduck, Kenney, themightyglider, qubodup, code4fukui, Almitory, 0new4y\nCC0', T(MODE_NAME.name)), T('الخط والمكتبة\nCairo: SIL Open Font License 1.1\nthree.js: MIT')] : []); // the weapon and car sounds are named here too
  const ul = el('ul'), drawNames = () => ul.replaceChildren(...names().map(s => el('li', {}, ...s.split('\n').map((l, i) => (/^https?:\/\/\S+$/.test(l) ? el('a', { href: l, target: '_blank', rel: 'noopener noreferrer', dir: 'ltr', textContent: l.replace(/^https?:\/\/(www\.)?/, '') }) : el(i ? 'span' : 'b', { dir: 'auto', textContent: l })))))); drawNames(); onLang(drawNames);
  const shut = el('button', { type: 'button', className: 'big', textContent: T('رجوع'), onclick: () => close() }), dialog = el('div', { className: 'qq ask mu-ask', hidden: true, role: 'dialog', 'aria-modal': 'true', 'aria-label': T('الموسيقى'), onclick: e => { if (e.target === dialog) close(); } },
    el('div', { className: 'card' }, el('h2', { textContent: T('الموسيقى والأصوات') }), ul, shut));
  let from = null; const open = () => { from = document.activeElement; dialog.hidden = false; shut.focus({ preventScroll: true }); seen = window.qaquoBack; if (seen) window.qaquoBack = () => { close(); return true; }; };
  function close() { if (dialog.hidden) return; dialog.hidden = true; if (seen) window.qaquoBack = seen; seen = null; from?.focus({ preventScroll: true }); }
  const key = e => { if (dialog.hidden) return; if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(); } else if (e.code === 'Tab') { const all = [...dialog.querySelectorAll('a,button')], i = all.indexOf(document.activeElement) + (e.shiftKey ? -1 : 1); e.preventDefault(); all[(i + all.length) % all.length].focus(); } };
  if (has) { for (const h of [...(solo?.querySelectorAll('header') || []), ...(front?.querySelectorAll('.room>header') || [])]) h.lastElementChild.before(button()); document.body.append(dialog); }

  for (const n of PRESSES) addEventListener(n, press, { capture: true, passive: true }); addEventListener('keydown', key, { capture: true }); document.addEventListener('visibilitychange', sync); watchers.add(sync); paint();

  const api = {
    play(name) { if (name === want) return; want = name; broken.clear(); sync(); },
    duck(b) { if (low !== !!b) { low = !!b; level(); } },
    rate(x) { if (speed === x) return; if (ctx && cur) { cur.played = played(cur); cur.since = ctx.currentTime; } speed = x; if (cur) slide(cur.src.playbackRate, x, 0.4); },
    mute(b) { setMusic(!b); }, names: open, // the window with the names, from the settings
    follow({ race, war, warNet }) {
      const fight = war?.state && warNet?.room?.state !== 'results', sim = !fight && race?.sim, st = sim ? sim.state : null, racing = st && st.phase !== 'finished', bomb = fight && warNet?.race?.kind === 'bomb' && warNet.race, me = racing && st.karts.find(k => k.id === race.localId);
      const left = bomb && !bomb.over ? bomb.boomAt - warNet.raceTime() : 1e9; // the bomb's last 20 seconds: a little faster in steps, up to 8 %
      api.rate(bomb ? (left < 20000 && left > 0 ? 1 + Math.min(4, 1 + Math.floor((20000 - left) / 4000)) * 0.02 : 1) : me && st.phase === 'racing' && !me.finished && st.laps > 1 && me.lap >= st.laps - 1 ? 1.06 : 1); api.duck(fight ? war.input?.menu : racing && (race.hud.paused || race.paused));
      api.play(bomb ? 'bomb' : fight ? 'war' : racing ? 'race' : 'menu'); const v = musicOn(); if (v !== was) { was = v; sync(); } // the war's menu and the race's sound button change the settings directly
      turn();
    },
    get now() { return { want, playing: cur?.name ?? null, track: cur?.i ?? null, left: cur ? (cur.len - played(cur)) / speed : null, ready: ready?.i ?? null, loading: job?.name ?? null, fading: old.size, state: ctx?.state ?? 'none', low, speed }; }, get ctx() { return ctx; }, get bus() { return bus; },
    dispose() {
      for (const n of PRESSES) removeEventListener(n, press, { capture: true }); removeEventListener('keydown', key, { capture: true }); document.removeEventListener('visibilitychange', sync); watchers.delete(sync); clearTimeout(sleep);
      job?.stop.abort(); job = ready = null; if (cur) drop(cur); cur = null; for (const v of [...old]) drop(v); close(); dialog.remove(); for (const b of buttons) b.remove(); ctx?.close().catch(() => {}); ctx = null;
    },
  };
  return api;
}
