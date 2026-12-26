// Paint mode: keyboard and mouse, or two thumbs, as one state object. The look settings are shared with the war mode.
import { T, words } from '../lang/index.js';
import { settings } from '../battle/input.js';
export { settings, saveSettings } from '../battle/input.js';
const MOUSE = 0.0021, TOUCH = 0.0062, STICK = 52; // radians per pixel, stick radius in pixels
const svg = (d, w = 2.6) => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
export const ICONS = {
  fire: svg('<circle cx="12" cy="12" r="6.5"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5"/>'), jump: svg('<path d="M5 13l7-7 7 7M5 20l7-7 7 7"/>'), dive: svg('<path d="M12 2.500v10M7.500 8.500l4.500 4.500 4.500-4.500"/><path d="M2.500 18c2.400-2.200 4.700-2.200 7 0s4.700 2.200 7 0c1.700-1.600 3.300-2.100 5-1.500"/>'),
  bomb: svg('<path d="M12 6 6 12.500a6.400 6.400 0 1 0 12 0z" fill="currentColor"/><path d="M12 6V3h4"/>'), special: svg('<path d="m13 2-8 12h6l-1 8 9-13h-6z" fill="currentColor"/>', 2), eye: svg('<path d="M2 12s3.700-6.500 10-6.500S22 12 22 12s-3.700 6.500-10 6.500S2 12 2 12z"/><circle cx="12" cy="12" r="2.800" fill="currentColor"/>', 2.3), map: svg('<path d="m3 6 6-2.500 6 2.500 6-2.500V18l-6 2.500L9 18l-6 2.500zM9 3.500V18M15 6v14.500"/>', 2.3), menu: svg('<path d="M4 7h16M4 12h16M4 17h16"/>'), home: svg('<path d="M4 11.500 12 4l8 7.500V20h-5.500v-5h-5v5H4z"/>', 2.3),
};
const LABEL = words(() => ({ fire: T('اصبغ'), dive: T('انزل بالصبغ'), jump: T('اقفز'), bomb: T('قنبلة صبغ'), special: T('الضربة الخاصة') }));

export function createInput({ canvas, layer }) {
  // bomb: held, the way of the throw is shown; bombTap: let go, it flies
  // cx, cy: how far the pointer moved while the map is open on a computer; pick: a press on the map; num: 1..6 pressed
  const st = { mx: 0, mz: 0, dyaw: 0, dpitch: 0, jump: false, fire: false, dive: false, jumpTap: false, fireTap: false, bombTap: false, specialTap: false, mapTap: false, bomb: false, num: 0, cx: 0, cy: 0, pick: false, map: false,
    touch: !!window.QaquoApp || matchMedia('(pointer:coarse)').matches, playing: false, looking: false, scale: 1 };
  const keys = new Set(), offs = [], on = (t, k, f, o) => { t.addEventListener(k, f, o); offs.push(() => t.removeEventListener(k, f, o)); };
  let enabled = false, menu = false, everLocked = false, free = false, mouseFire = false, fireFinger = false, diveFinger = false, order = 0, fireAt = 0, diveAt = 0, onState = () => {};
  const stick = document.createElement('div'), nub = document.createElement('i'), pad = document.createElement('div'); stick.className = 'wb-stick'; stick.append(nub); pad.className = 'wb-pad';
  const btn = {}; for (const k in LABEL) { const b = btn[k] = document.createElement('div'); b.className = `wb-b pw-b-${k}`; b.setAttribute('role', 'button'); b.setAttribute('aria-label', LABEL[k]); b.innerHTML = ICONS[k]; }
  pad.append(stick, ...Object.values(btn)); layer.append(pad);

  const locked = () => document.pointerLockElement === canvas;
  function sync() { const was = st.playing; st.playing = enabled && !menu && (st.touch || free || locked()); if (was && !st.playing) clear(); layer.classList.toggle('touch', st.touch); pad.hidden = !(st.touch && enabled); onState(!enabled ? '' : menu ? 'menu' : st.playing ? '' : 'play'); }
  function clear() { keys.clear(); drops.forEach(f => f()); fingers.clear(); mouseFire = false; Object.assign(st, { mx: 0, mz: 0, dyaw: 0, dpitch: 0, jump: false, fire: false, dive: false, jumpTap: false, fireTap: false, bomb: false, looking: false }); }
  function play() { // must run inside a press
    menu = false; if (!st.touch && !locked() && !free) { if (!canvas.requestPointerLock) free = true; else { try { canvas.requestPointerLock()?.catch?.(() => sync()); } catch { free = true; } } } sync();
  }
  function openMenu() { if (!enabled) return; menu = true; if (locked()) document.exitPointerLock(); sync(); }
  // Fire and dive held together: the one pressed last counts.
  function hold() { const f = mouseFire || fireFinger, d = diveFinger || keys.has('ShiftLeft') || keys.has('ShiftRight'); st.dive = d && !(f && fireAt > diveAt); st.fire = f && !st.dive; }
  const throwBomb = () => { if (st.bomb) { st.bomb = false; st.bombTap = st.playing && !st.map; } };
  const pressFire = () => { fireAt = ++order; st.fireTap = true; }, pressDive = () => { diveAt = ++order; };

  // keyboard and mouse
  const typing = e => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName) && e.target.type !== 'range' && e.target.type !== 'checkbox';
  const MOVE = { KeyW: 1, KeyA: 1, KeyS: 1, KeyD: 1, ArrowUp: 1, ArrowDown: 1, ArrowLeft: 1, ArrowRight: 1, ShiftLeft: 1, ShiftRight: 1, Space: 1 };
  const move = () => { const k = (a, b) => (keys.has(a) || keys.has(b) ? 1 : 0); let x = k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft'), z = k('KeyW', 'ArrowUp') - k('KeyS', 'ArrowDown'); if (x && z) { x *= Math.SQRT1_2; z *= Math.SQRT1_2; } st.mx = x; st.mz = z; st.jump = keys.has('Space'); hold(); };
  on(window, 'keydown', e => {
    if (!enabled || typing(e)) return;
    if (e.code === 'Escape' && !e.repeat) { if (st.map && !locked()) st.mapTap = true; else menu ? play() : openMenu(); return; } // while the mouse is locked the browser takes Esc itself, see pointerlockchange
    if (e.code === 'Tab' && !menu) { e.preventDefault(); if (!e.repeat && st.playing) st.mapTap = true; return; }
    if (!st.playing || e.ctrlKey && !MOVE[e.code] || e.metaKey || e.altKey) return;
    if (st.touch && MOVE[e.code]) { st.touch = false; sync(); return; } // a keyboard on a tablet
    if (MOVE[e.code]) { e.preventDefault(); if (e.repeat) return; keys.add(e.code); if (e.code === 'Space') st.jumpTap = true; if (e.code.startsWith('Shift')) pressDive(); move(); return; }
    if (e.repeat) return; const d = e.code.match(/^(?:Digit|Numpad)([1-6])$/);
    if (e.code === 'KeyQ') st.bomb = true; else if (e.code === 'KeyE' || e.code === 'KeyF') st.specialTap = true; else if (e.code === 'KeyM') st.mapTap = true; else if (d) st.num = Number(d[1]);
  });
  on(window, 'keyup', e => { if (e.code === 'KeyQ') throwBomb(); if (keys.delete(e.code)) move(); });
  on(window, 'blur', () => { if (enabled) clear(); });
  on(document, 'mousemove', e => { if (!st.playing || st.touch || Math.abs(e.movementX) > 400 || Math.abs(e.movementY) > 400) return; if (st.map) { st.cx += e.movementX; st.cy += e.movementY; } else look(e.movementX * MOUSE, e.movementY * MOUSE); });
  on(document, 'mousedown', e => { if (!st.playing || st.touch) return; if (st.map) { if (e.button === 0) st.pick = true; return; } if (e.button === 0) { mouseFire = true; pressFire(); } if (e.button === 2) st.bomb = true; hold(); });
  on(document, 'mouseup', e => { if (e.button === 0) mouseFire = false; if (e.button === 2) throwBomb(); if (st.playing) hold(); });
  on(document, 'pointerlockchange', () => { if (locked()) { everLocked = true; menu = false; } else if (enabled && everLocked && !st.touch && !menu) menu = document.hasFocus() && !document.hidden; /* Esc opens the menu; leaving the window only asks to press */ sync(); });
  on(document, 'pointerlockerror', () => sync());
  function look(x, y) { st.dyaw -= x * settings.sens * st.scale; st.dpitch -= y * settings.sens * st.scale * (settings.invert ? -1 : 1); }

  // touch: every finger has one job from the moment it lands
  const fingers = new Map(), drops = new Set(); let stickId = -1, sx = 0, sy = 0;
  const swipe = f => e => { const dx = e.clientX - f.x, dy = e.clientY - f.y; f.x = e.clientX; f.y = e.clientY; const v = Math.hypot(dx, dy); st.looking = true; look(dx * TOUCH * Math.min(1.5, 0.8 + v / 45), dy * TOUCH * 0.8 * Math.min(1.5, 0.8 + v / 45)); }; // a quick swipe turns further
  // The base stays where it is; only the knob moves, never past the edge, and it steers while the finger is down, wherever the finger goes.
  function onStick(e) { const r = stick.getBoundingClientRect(); sx = r.left + r.width / 2; sy = r.top + r.height / 2; return Math.hypot(e.clientX - sx, e.clientY - sy) < STICK * 2.6; }
  function stickMove(e) { const x = e.clientX - sx, y = e.clientY - sy, d = Math.hypot(x, y), m = Math.min(1, d / STICK), n = d || 1, g = m < 0.14 ? 0 : (m - 0.14) / 0.86; st.mx = x / n * g; st.mz = -y / n * g; const s = Math.min(d, STICK) / n; nub.style.translate = `${x * s}px ${y * s}px`; }
  function dropStick() { stickId = -1; st.mx = st.mz = 0; stick.classList.remove('on'); nub.style.translate = ''; }
  drops.add(dropStick).add(() => { fireFinger = diveFinger = false; for (const b of Object.values(btn)) b.classList.remove('dn'); });
  on(pad, 'pointerdown', e => {
    e.preventDefault(); if (e.pointerType === 'mouse' && e.button) return; try { pad.setPointerCapture(e.pointerId); } catch { /* already gone */ }
    if (!st.playing) return; const name = Object.keys(btn).find(k => btn[k].contains(e.target)), f = { x: e.clientX, y: e.clientY, name, move: null };
    if (name) { btn[name].classList.add('dn'); navigator.vibrate?.(8); if (name === 'fire') { fireFinger = true; pressFire(); hold(); } if (name === 'dive') { diveFinger = true; pressDive(); hold(); } if (name === 'jump') { st.jump = true; st.jumpTap = true; } if (name === 'bomb') st.bomb = true; if (name === 'special') st.specialTap = true; f.move = swipe(f); }
    else if (stickId < 0 && onStick(e)) { stickId = e.pointerId; stick.classList.add('on'); f.move = stickMove; stickMove(e); f.move = stickMove; f.stick = true; }
    else f.move = swipe(f);
    fingers.set(e.pointerId, f);
  });
  on(pad, 'pointermove', e => fingers.get(e.pointerId)?.move(e));
  const up = e => { const f = fingers.get(e.pointerId); if (!f) return; fingers.delete(e.pointerId); if (f.stick) dropStick(); if (f.name) { btn[f.name].classList.remove('dn'); if (f.name === 'fire') fireFinger = false; if (f.name === 'dive') diveFinger = false; hold(); if (f.name === 'jump') st.jump = false; if (f.name === 'bomb') { if (e.type === 'pointerup') throwBomb(); else st.bomb = false; } } st.looking = [...fingers.values()].some(g => !g.stick); };
  on(pad, 'pointerup', up); on(pad, 'pointercancel', up);
  on(window, 'pointerdown', e => { if (!enabled) return; const t = e.pointerType === 'touch'; if (t !== st.touch && e.pointerType !== 'pen') { st.touch = t; if (t && locked()) document.exitPointerLock(); sync(); } }, { capture: true });
  // the page itself must not zoom, scroll, select or open a menu during a match
  const stop = e => { if (enabled && e.cancelable && !e.target.closest?.('.wb-menu,.qq')) e.preventDefault(); };
  for (const k of ['touchmove', 'gesturestart', 'gesturechange', 'dblclick', 'contextmenu', 'selectstart']) on(document, k, stop, { passive: false });
  on(document, 'touchstart', e => { if (!e.target.closest?.('button')) stop(e); }, { passive: false });

  return { st, btn, play, openMenu, locked,
    get menu() { return menu; }, set onState(f) { onState = f; sync(); },
    enable(v) { enabled = v; menu = false; if (!v) { clear(); if (locked()) document.exitPointerLock(); } sync(); },
    map(v) { st.map = v; st.pick = false; st.cx = st.cy = 0; if (v) { mouseFire = fireFinger = st.bomb = false; hold(); } },
    endFrame() { st.dyaw = st.dpitch = st.cx = st.cy = 0; st.jumpTap = st.fireTap = st.bombTap = st.specialTap = st.mapTap = st.pick = false; st.num = 0; },
    dispose() { enabled = false; if (locked()) document.exitPointerLock(); offs.forEach(f => f()); pad.remove(); } };
}
