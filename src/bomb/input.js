// Everything the player does in the bomb mode, from a keyboard and mouse or from two thumbs. No three.js here.
// Left thumb: the stick, fixed in its place. Right thumb: turns the look; a short press on somebody gives the bomb. Look speed and direction are the war mode's own settings.
import { T } from '../lang/index.js';
import { settings } from '../battle/input.js';
export { settings, saveSettings } from '../battle/input.js';

const MOUSE = 0.0021, TOUCH = 0.0062, STICK = 52, TAP_MS = 260, TAP_PX = 18, REST = 5; // radians per pixel, stick radius, what still is a tap, how far a finger moves before it turns the look while a tap could be meant
const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
export const ICONS = {
  jump: svg('<path d="M5 13l7-7 7 7M5 20l7-7 7 7"/>'), slide: svg('<circle cx="6.200" cy="8" r="2.600" fill="currentColor"/><path d="M8 12.500l5 3.500h7.500M13 16l-7.500.5M3 21h18"/>'), menu: svg('<path d="M4 7h16M4 12h16M4 17h16"/>'),
  push: svg('<circle cx="12" cy="12" r="2.600" fill="currentColor"/><path d="M12 6V2.500M9.800 4.500L12 2.300l2.200 2.200M12 18v3.500M9.800 19.500l2.200 2.200 2.200-2.200M6 12H2.500M4.500 9.800L2.300 12l2.200 2.200M18 12h3.500M19.500 9.800l2.200 2.200-2.200 2.200"/>'),
  spring: svg('<path d="M7 21h10M7.500 18l9-2.500M7.500 15.500l9-2.500M7.500 13l9-2.500M12 9V2.500M8.500 5.800L12 2.300l3.500 3.500"/>'),
  smoke: svg('<path d="M7 18.500a4.300 4.300 0 0 1-.6-8.500 5.800 5.800 0 0 1 11-1.300A4.900 4.900 0 0 1 17 18.500z" fill="currentColor"/><path d="M8 22h.01M12.500 22h3.500"/>'),
  eye: svg('<path d="M2 12s3.800-6.500 10-6.500S22 12 22 12s-3.800 6.500-10 6.500S2 12 2 12z"/><circle cx="12" cy="12" r="2.600" fill="currentColor"/>'),
};

// press(x, y): a finger just landed there; true = it gave the bomb. tap(x, y): a short press is over. click(): the mouse
export function createInput({ canvas, layer, press = () => false, tap = () => {}, click = () => {}, next = () => {} }) {
  const st = { mx: 0, mz: 0, dyaw: 0, dpitch: 0, jump: false, slide: false, jumpTap: false, slideTap: false, useTap: false, tapping: false /* I hold the bomb: small moves of a finger are not a turn yet */,
    touch: !!window.QaquoApp || matchMedia('(pointer:coarse)').matches, playing: false, looking: false, scale: 1 };
  const keys = new Set(), offs = [], on = (t, k, f, o) => { t.addEventListener(k, f, o); offs.push(() => t.removeEventListener(k, f, o)); };
  let enabled = false, legs = true, menu = false, everLocked = false, free = false, onState = () => {};
  const stick = document.createElement('div'), nub = document.createElement('i'), pad = document.createElement('div'); stick.className = 'wb-stick'; stick.append(nub); pad.className = 'wb-pad';
  const btn = {}; for (const [k, label] of [['jump', T('اقفز')], ['slide', T('ازحلق')], ['use', T('استعمل')]]) { const b = btn[k] = document.createElement('div'); b.className = `wb-b bb-b-${k}`; b.setAttribute('role', 'button'); b.setAttribute('aria-label', label); b.innerHTML = ICONS[k] || ''; } btn.use.hidden = true;
  pad.append(stick, ...Object.values(btn)); layer.append(pad);

  const locked = () => document.pointerLockElement === canvas;
  // 'play' = shows "press to play", 'menu' = the pause menu, '' = in the game
  function sync() { const was = st.playing; st.playing = enabled && !menu && (st.touch || free || locked()); if (was && !st.playing) clear(); layer.classList.toggle('touch', st.touch); pad.hidden = !(st.touch && enabled); onState(!enabled ? '' : menu ? 'menu' : st.playing ? '' : 'play'); }
  function clear() { keys.clear(); dropStick(); for (const b of Object.values(btn)) b.classList.remove('dn'); fingers.clear(); Object.assign(st, { mx: 0, mz: 0, dyaw: 0, dpitch: 0, jump: false, slide: false, jumpTap: false, slideTap: false, useTap: false, looking: false }); }
  function play(loose) { // must run inside a press. loose = without taking the mouse (tests, or a browser that has no lock)
    menu = false; if (loose === true) free = true; if (!st.touch && !locked() && !free) { if (!canvas.requestPointerLock) free = true; else { try { canvas.requestPointerLock()?.catch?.(() => sync()); } catch { free = true; } } } sync();
  }
  function openMenu() { if (!enabled) return; menu = true; if (locked()) document.exitPointerLock(); sync(); }

  // ---- keyboard and mouse
  const typing = e => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName) && e.target.type !== 'range' && e.target.type !== 'checkbox';
  const MOVE = { KeyW: 1, KeyA: 1, KeyS: 1, KeyD: 1, ArrowUp: 1, ArrowDown: 1, ArrowLeft: 1, ArrowRight: 1, ShiftLeft: 1, ShiftRight: 1, KeyC: 1, Space: 1 };
  const move = () => { const k = (a, b) => (keys.has(a) || keys.has(b) ? 1 : 0); let x = k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft'), z = k('KeyW', 'ArrowUp') - k('KeyS', 'ArrowDown'); if (x && z) { x *= Math.SQRT1_2; z *= Math.SQRT1_2; } st.mx = x; st.mz = z; st.jump = keys.has('Space'); st.slide = !!k('ShiftLeft', 'ShiftRight') || keys.has('KeyC'); };
  on(window, 'keydown', e => {
    if (!enabled || typing(e)) return;
    if (e.code === 'Escape' && !e.repeat) { menu ? play() : openMenu(); return; } // while the mouse is locked the browser takes Esc itself, see pointerlockchange
    if (!st.playing || e.ctrlKey || e.metaKey || e.altKey) return;
    if (st.touch && MOVE[e.code]) { st.touch = false; sync(); return; } // a keyboard on a tablet
    if (MOVE[e.code]) { e.preventDefault(); if (e.repeat) return; keys.add(e.code); if (e.code === 'Space') st.jumpTap = true; if (/^Shift|KeyC/.test(e.code)) st.slideTap = true; move(); return; }
    if (!e.repeat && (e.code === 'KeyE' || e.code === 'KeyQ')) st.useTap = true;
  });
  on(window, 'keyup', e => { if (keys.delete(e.code)) move(); });
  on(window, 'blur', () => { if (enabled) clear(); });
  on(document, 'mousemove', e => { if (!st.playing || st.touch || Math.abs(e.movementX) > 400 || Math.abs(e.movementY) > 400) return; look(e.movementX * MOUSE, e.movementY * MOUSE); });
  on(document, 'mousedown', e => { if (!st.playing || st.touch || e.target.closest?.('button')) return; if (!legs) return next(); if (e.button === 0) click(); if (e.button === 2) st.useTap = true; });
  on(document, 'pointerlockchange', () => { if (locked()) { everLocked = true; menu = false; } else if (enabled && everLocked && !st.touch && !menu) menu = document.hasFocus() && !document.hidden; /* Esc opens the menu; leaving the window only asks to press */ sync(); });
  on(document, 'pointerlockerror', () => sync());
  function look(x, y) { st.dyaw -= x * settings.sens * st.scale; st.dpitch -= y * settings.sens * st.scale * (settings.invert ? -1 : 1); }

  // ---- touch: every finger has one job from the moment it lands. Only the ones that turn the look can also be a tap on somebody.
  const fingers = new Map(); let stickId = -1, sx = 0, sy = 0;
  const swipe = f => e => { let dx = e.clientX - f.x, dy = e.clientY - f.y; f.far = Math.max(f.far, Math.hypot(e.clientX - f.x0, e.clientY - f.y0)); if (!f.turns) { if (st.tapping && f.far < REST) return; f.turns = true; if (st.tapping) dx = dy = 0; } f.x = e.clientX; f.y = e.clientY; const v = Math.hypot(dx, dy), k = TOUCH * Math.min(1.5, 0.8 + v / 45); st.looking = true; look(dx * k, dy * k * 0.8); }; // a quick swipe turns further
  function stickMove(e) { const x = e.clientX - sx, y = e.clientY - sy, d = Math.hypot(x, y), m = Math.min(1, d / STICK), n = d || 1, g = m < 0.14 ? 0 : Math.min(1, (m - 0.14) / 0.7); st.mx = x / n * g; st.mz = -y / n * g; const s = Math.min(d, STICK) / n; nub.style.translate = `${x * s}px ${y * s}px`; }
  // the stick never leaves its place: a thumb that lands on it or close by moves the knob, and keeps doing so wherever it slides to
  function onStick(e) { const r = stick.getBoundingClientRect(); sx = r.left + r.width / 2; sy = r.top + r.height / 2; return legs && e.clientX < innerWidth * 0.5 && Math.hypot(e.clientX - sx, e.clientY - sy) < STICK * 2.1; }
  function dropStick() { stickId = -1; st.mx = st.mz = 0; stick.classList.remove('on'); nub.style.translate = ''; }
  on(pad, 'pointerdown', e => {
    e.preventDefault(); if (e.pointerType === 'mouse' && e.button) return; try { pad.setPointerCapture(e.pointerId); } catch { /* already gone */ }
    if (!st.playing) return; const name = Object.keys(btn).find(k => btn[k].contains(e.target)), f = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, at: e.timeStamp, far: 0, turns: !!name, name, used: !!name, move: null };
    if (name) { btn[name].classList.add('dn'); navigator.vibrate?.(8); if (name === 'jump') { st.jump = true; st.jumpTap = true; } if (name === 'slide') { st.slide = true; st.slideTap = true; } if (name === 'use') st.useTap = true; f.move = swipe(f); }
    else if (stickId < 0 && onStick(e)) { stickId = e.pointerId; stick.classList.add('on'); f.move = stickMove; f.stick = f.used = true; stickMove(e); }
    else { f.move = swipe(f); f.used = press(e.clientX, e.clientY); }
    fingers.set(e.pointerId, f);
  });
  on(pad, 'pointermove', e => fingers.get(e.pointerId)?.move(e));
  const up = e => { const f = fingers.get(e.pointerId); if (!f) return; fingers.delete(e.pointerId); if (f.stick) dropStick(); if (f.name) { btn[f.name].classList.remove('dn'); if (f.name === 'jump') st.jump = false; if (f.name === 'slide') st.slide = false; }
    st.looking = [...fingers.values()].some(g => !g.stick); if (e.type === 'pointerup' && !f.used && f.far < TAP_PX && e.timeStamp - f.at < TAP_MS) legs ? tap(f.x0, f.y0) : next(); };
  on(pad, 'pointerup', up); on(pad, 'pointercancel', up);
  on(window, 'pointerdown', e => { if (!enabled) return; const t = e.pointerType === 'touch'; if (t !== st.touch && e.pointerType !== 'pen') { st.touch = t; if (t && locked()) document.exitPointerLock(); sync(); } }, { capture: true });
  // the page itself must not zoom, scroll, select or open a menu during a round
  const stop = e => { if (enabled && e.cancelable && !e.target.closest?.('.wb-menu,.qq,button') /* a prevented touch would never become a click */) e.preventDefault(); };
  for (const k of ['touchstart', 'touchmove', 'gesturestart', 'gesturechange', 'dblclick', 'contextmenu', 'selectstart']) on(document, k, stop, { passive: false });

  return { st, btn, play, openMenu, locked, get menu() { return menu; }, set onState(f) { onState = f; sync(); },
    enable(v, walks = true) { enabled = v; legs = walks; menu = false; layer.classList.toggle('bb-legs', walks); if (!v) { clear(); if (locked()) document.exitPointerLock(); } sync(); }, // walks = false: a watcher, a tap or click shows the next person
    endFrame() { st.dyaw = st.dpitch = 0; st.useTap = false; }, // jumpTap and slideTap stay until a step of the walker has seen them
    dispose() { enabled = false; if (locked()) document.exitPointerLock(); offs.forEach(f => f()); pad.remove(); } };
}
