import { T } from '../lang/index.js';
// Everything the player does, from a keyboard and mouse or from two thumbs, as one state object. No three.js here.
const KEY = 'qaquo-war-look';
export const settings = { sens: 1, invert: false, mute: false, music: true };
try { const s = JSON.parse(localStorage.getItem(KEY) || '{}'); settings.sens = Math.min(3, Math.max(0.2, Number(s.sens) || 1)); settings.invert = !!s.invert; settings.mute = !!s.mute; settings.music = s.music !== false; } catch { /* private mode */ }
export const saveSettings = () => { try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch { /* private mode */ } };

const MOUSE = 0.0021, TOUCH = 0.0062, STICK = 52, PUSH = 1.25; // radians per pixel, stick radius in pixels, sprint past this share of it
const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
export const ICONS = {
  fire: svg('<circle cx="12" cy="12" r="6.5"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5"/>'), jump: svg('<path d="M5 13l7-7 7 7M5 20l7-7 7 7"/>'), aim: svg('<path d="M3 8V5a2 2 0 0 1 2-2h3M16 3h3a2 2 0 0 1 2 2v3M21 16v3a2 2 0 0 1-2 2h-3M8 21H5a2 2 0 0 1-2-2v-3"/><circle cx="12" cy="12" r="2.2" fill="currentColor"/>'),
  reload: svg('<path d="M20 12a8 8 0 1 1-2.6-5.9M20 3v5h-5"/>'), balloon: svg('<path d="M9.500 7h5l3.500 3.500H6zM6 16.500h12L14.500 21h-5z" fill="currentColor"/><path d="M4.800 13.500h14.400M10.500 6.500V3h3.500l5 4"/>'), slide: svg('<circle cx="7.200" cy="5.200" r="2.500" fill="currentColor"/><path d="M7.200 10.500l3.300 6.300 10 .7M10.500 16.800l4-4.600 3.300 1.800M7.200 10.500l-4.200 4M4 21.500h17"/>'), menu: svg('<path d="M4 7h16M4 12h16M4 17h16"/>'), list: svg('<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>'),
};

export function createInput({ canvas, layer }) {
  const st = { mx: 0, mz: 0, dyaw: 0, dpitch: 0, sprint: false, jump: false, slide: false, fire: false, aim: false, jumpTap: false, slideTap: false, fireTap: false, reloadTap: false, balloonTap: false, slot: -1, swap: 0, scores: false,
    touch: !!window.QaquoApp || matchMedia('(pointer:coarse)').matches, /* some phones with a pen say they have a mouse */ playing: false, looking: false, scale: 1 };
  const keys = new Set(), offs = [], on = (t, k, f, o) => { t.addEventListener(k, f, o); offs.push(() => t.removeEventListener(k, f, o)); };
  let enabled = false, menu = false, shop = false, onShop = () => {}, everLocked = false, free = false, mouseFire = false, mouseAim = false, touchAim = false, onState = () => {};
  const stick = document.createElement('div'), nub = document.createElement('i'), pad = document.createElement('div'); stick.className = 'wb-stick'; stick.append(nub); pad.className = 'wb-pad';
  const btn = {}; for (const [k, label] of [['fire', T('ارمي')], ['jump', T('اقفز')], ['slide', T('ازحلق')], ['aim', T('صوّب')], ['balloon', T('رمانة')], ['reload', T('عبّي')], ['swap', T('بدّل السلاح')]]) { const b = btn[k] = document.createElement('div'); b.className = `wb-b wb-b-${k}`; b.setAttribute('role', 'button'); b.setAttribute('aria-label', label); b.innerHTML = (ICONS[k] || '') + '<b></b>'; }
  pad.append(stick, ...Object.values(btn)); layer.append(pad);

  const locked = () => document.pointerLockElement === canvas;
  // why: 'play' = shows "press to play", 'menu' = the pause menu, '' = in the game
  function sync() { const was = st.playing; st.playing = enabled && !menu && !shop && (st.touch || free || locked()); if (was && !st.playing) clear(); layer.classList.toggle('touch', st.touch); pad.hidden = !(st.touch && enabled); onState(!enabled ? '' : menu ? 'menu' : shop ? 'shop' : st.playing ? '' : 'play'); }
  function clear() { keys.clear(); drops.forEach(f => f()); fingers.clear(); mouseFire = mouseAim = touchAim = false; btn.aim.classList.remove('on'); Object.assign(st, { mx: 0, mz: 0, dyaw: 0, dpitch: 0, sprint: false, jump: false, slide: false, fire: false, aim: false, jumpTap: false, slideTap: false, fireTap: false, scores: false, looking: false }); }
  function play() { // must run inside a press
    menu = false; if (!st.touch && !shop && !locked() && !free) { /* the shop needs the mouse to itself */ if (!canvas.requestPointerLock) free = true; else { try { canvas.requestPointerLock()?.catch?.(() => sync()); } catch { free = true; } } } sync();
  }
  function openMenu() { if (!enabled) return; menu = true; if (locked()) document.exitPointerLock(); sync(); }

  // keyboard and mouse
  const typing = e => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName) && e.target.type !== 'range' && e.target.type !== 'checkbox';
  const MOVE = { KeyW: 1, KeyA: 1, KeyS: 1, KeyD: 1, ArrowUp: 1, ArrowDown: 1, ArrowLeft: 1, ArrowRight: 1, ShiftLeft: 1, ShiftRight: 1, KeyC: 1, Space: 1 }; // the slide is C and never Ctrl: Ctrl + W closes the page
  const move = () => { const k = (a, b) => (keys.has(a) || keys.has(b) ? 1 : 0); let x = k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft'), z = k('KeyW', 'ArrowUp') - k('KeyS', 'ArrowDown'); if (x && z) { x *= Math.SQRT1_2; z *= Math.SQRT1_2; } st.mx = x; st.mz = z; st.sprint = k('ShiftLeft', 'ShiftRight') === 1; st.jump = keys.has('Space'); st.slide = keys.has('KeyC'); };
  on(window, 'keydown', e => {
    if (!enabled || typing(e)) return;
    if (e.code === 'KeyB' && !e.repeat && !menu && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); onShop(!shop); return; }
    if (shop) { if (e.code === 'Escape' && !e.repeat) { e.preventDefault(); onShop(false); } return; }
    if (e.code === 'Escape' && !e.repeat) { menu ? play() : openMenu(); return; } // while the mouse is locked the browser takes Esc itself, see pointerlockchange
    if (e.code === 'Tab') { e.preventDefault(); st.scores = true; return; }
    if (!st.playing || e.ctrlKey || e.metaKey || e.altKey) return;
    if (st.touch && MOVE[e.code]) { st.touch = false; sync(); return; } // a keyboard on a tablet
    if (MOVE[e.code]) { e.preventDefault(); if (e.repeat) return; keys.add(e.code); if (e.code === 'Space') st.jumpTap = true; if (e.code === 'KeyC') st.slideTap = true; move(); return; }
    if (e.repeat) return;
    if (e.code === 'KeyR') st.reloadTap = true; else if (e.code === 'KeyQ' || e.code === 'KeyG') st.balloonTap = true; else if (e.code === 'Digit1' || e.code === 'Numpad1') st.slot = 0; else if (e.code === 'Digit2' || e.code === 'Numpad2') st.slot = 1;
  });
  on(window, 'keyup', e => { if (e.code === 'Tab') st.scores = false; if (keys.delete(e.code)) move(); });
  on(window, 'blur', () => { if (enabled) { clear(); st.scores = false; } });
  on(document, 'mousemove', e => { if (!st.playing || st.touch || Math.abs(e.movementX) > 400 || Math.abs(e.movementY) > 400) return; look(e.movementX * MOUSE, e.movementY * MOUSE); });
  on(document, 'mousedown', e => { if (!st.playing || st.touch) return; if (e.button === 0) { mouseFire = true; st.fireTap = true; } if (e.button === 2) mouseAim = true; hold(); });
  on(document, 'mouseup', e => { if (e.button === 0) mouseFire = false; if (e.button === 2) mouseAim = false; if (st.playing) hold(); });
  on(document, 'wheel', e => { if (enabled && st.playing && !e.ctrlKey && Math.abs(e.deltaY) > 3) st.swap = Math.sign(e.deltaY); }, { passive: true });
  on(document, 'pointerlockchange', () => { if (locked()) { everLocked = true; menu = false; if (shop) document.exitPointerLock(); /* it opened while the lock was on its way */ } else if (enabled && everLocked && !st.touch && !menu && !shop) menu = document.hasFocus() && !document.hidden; /* Esc opens the menu; leaving the window only asks to press */ sync(); });
  on(document, 'pointerlockerror', () => sync());
  function look(x, y) { st.dyaw -= x * settings.sens * st.scale; st.dpitch -= y * settings.sens * st.scale * (settings.invert ? -1 : 1); }
  function hold() { st.fire = mouseFire || fireFinger; st.aim = mouseAim || touchAim; }

  // touch: every finger has one job from the moment it lands
  const fingers = new Map(), drops = new Set(); let fireFinger = false, stickId = -1, sx = 0, sy = 0;
  const swipe = f => e => { const dx = e.clientX - f.x, dy = e.clientY - f.y; f.x = e.clientX; f.y = e.clientY; const v = Math.hypot(dx, dy); st.looking = true; look(dx * TOUCH * Math.min(1.5, 0.8 + v / 45), dy * TOUCH * 0.8 * Math.min(1.5, 0.8 + v / 45)); }; // a quick swipe turns further
  function stickMove(e) { const x = e.clientX - sx, y = e.clientY - sy, d = Math.hypot(x, y), m = Math.min(1, d / STICK), n = d || 1, g = m < 0.14 ? 0 : (m - 0.14) / 0.86; st.mx = x / n * g; st.mz = -y / n * g; st.sprint = d > STICK * PUSH && st.mz > 0.5; stick.classList.toggle('run', st.sprint); const s = Math.min(d, STICK) / n; nub.style.translate = `${x * s}px ${y * s}px`; }
  // the stick never leaves its place: a thumb that lands on it or close by moves the knob, and keeps doing so wherever it slides to
  function onStick(e) { const r = stick.getBoundingClientRect(); sx = r.left + r.width / 2; sy = r.top + r.height / 2; return e.clientX < innerWidth * 0.5 && Math.hypot(e.clientX - sx, e.clientY - sy) < STICK * 2.1; }
  function dropStick() { stickId = -1; st.mx = st.mz = 0; st.sprint = false; stick.classList.remove('on', 'run'); nub.style.translate = ''; }
  drops.add(dropStick).add(() => { fireFinger = false; for (const b of Object.values(btn)) b.classList.remove('dn'); });
  on(pad, 'pointerdown', e => {
    e.preventDefault(); if (e.pointerType === 'mouse' && e.button) return; try { pad.setPointerCapture(e.pointerId); } catch { /* already gone */ }
    if (!st.playing) return; const name = Object.keys(btn).find(k => btn[k].contains(e.target)), f = { x: e.clientX, y: e.clientY, name, move: null };
    if (name) { btn[name].classList.add('dn'); navigator.vibrate?.(8); if (name === 'fire') { fireFinger = true; st.fireTap = true; hold(); } if (name === 'jump') { st.jump = true; st.jumpTap = true; } if (name === 'slide') { st.slide = true; st.slideTap = true; } if (name === 'aim') { touchAim = !touchAim; btn.aim.classList.toggle('on', touchAim); hold(); } if (name === 'balloon') st.balloonTap = true; if (name === 'reload') st.reloadTap = true; if (name === 'swap') st.swap = 1; f.move = swipe(f); }
    else if (stickId < 0 && onStick(e)) { stickId = e.pointerId; stick.classList.add('on'); f.move = stickMove; f.stick = true; stickMove(e); }
    else f.move = swipe(f);
    fingers.set(e.pointerId, f);
  });
  on(pad, 'pointermove', e => fingers.get(e.pointerId)?.move(e));
  const up = e => { const f = fingers.get(e.pointerId); if (!f) return; fingers.delete(e.pointerId); if (f.stick) dropStick(); if (f.name) { btn[f.name].classList.remove('dn'); if (f.name === 'fire') { fireFinger = false; hold(); } if (f.name === 'jump') st.jump = false; if (f.name === 'slide') st.slide = false; } st.looking = [...fingers.values()].some(g => !g.stick); };
  on(pad, 'pointerup', up); on(pad, 'pointercancel', up);
  on(window, 'pointerdown', e => { if (!enabled) return; const t = e.pointerType === 'touch'; if (t !== st.touch && e.pointerType !== 'pen') { st.touch = t; if (t && locked()) document.exitPointerLock(); sync(); } }, { capture: true });
  // the page itself must not zoom, scroll, select or open a menu during a match
  const stop = e => { if (enabled && e.cancelable && !e.target.closest?.('.wb-menu,.wb-shop,.qq,button') /* a prevented touch would never become a click */) e.preventDefault(); };
  for (const k of ['touchstart', 'touchmove', 'gesturestart', 'gesturechange', 'dblclick', 'contextmenu', 'selectstart']) on(document, k, stop, { passive: false });

  return { st, btn, play, openMenu, locked,
    // the shop frees the mouse and takes the keys; the match goes on behind it
    shop(v) { shop = v; if (v) { menu = false; if (locked()) document.exitPointerLock(); clear(); sync(); } else play(); }, set onShop(f) { onShop = f; },
    get menu() { return menu; }, set onState(f) { onState = f; sync(); },
    enable(v) { enabled = v; menu = shop = false; if (!v) { clear(); if (locked()) document.exitPointerLock(); } sync(); },
    aimOff() { touchAim = false; btn.aim.classList.remove('on'); hold(); },
    endFrame() { st.dyaw = st.dpitch = 0; st.jumpTap = st.fireTap = st.reloadTap = st.balloonTap = false; st.slot = -1; st.swap = 0; }, // slideTap stays until a step of the walker has seen it
    dispose() { enabled = false; if (locked()) document.exitPointerLock(); offs.forEach(f => f()); pad.remove(); } };
}
