// Small DOM helpers shared by the HUD, the screens and the touch buttons.
export function el(tag, cls = '', html = '', parent = null) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html !== '') e.innerHTML = html;
  if (tag === 'button') e.type = 'button';
  parent?.append(e);
  return e;
}
// Write only when the value is new.
export const setText = (e, v) => { if (e._t !== v) { e._t = v; e.textContent = v; } };
export const setClass = (e, c, on) => { on = !!on; const m = e._c ??= {}; if (m[c] !== on) { m[c] = on; e.classList.toggle(c, on); } };
export const setStyle = (e, p, v) => { const m = e._s ??= {}; if (m[p] !== v) { m[p] = v; e.style.setProperty(p, v); } };

export const css = c => (typeof c === 'number' ? '#' + c.toString(16).padStart(6, '0') : c || '#28b4ff');
export function inkOn(c) { // readable text colour on a kart colour
  const n = parseInt(css(c).slice(1), 16), f = v => (v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  const L = 0.2126 * f(n >> 16) + 0.7152 * f((n >> 8) & 255) + 0.0722 * f(n & 255);
  return 1.05 / (L + 0.05) > 3.6 ? '#fffaf0' : '#1b2140';
}

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
// Plays keyframes once; restarts if already playing. Uses only transform and opacity.
export function play(e, frames, opts) {
  e._a?.cancel();
  if (calm()) frames = frames.map(({ transform, ...f }) => f);
  if (!e.animate) return null;
  return (e._a = e.animate(frames, opts));
}
// In, hold, out. The element is invisible outside the animation.
export function flash(e, ms, from = 'scale(.4)', to = 'translateY(-30%)') {
  const a = Math.min(0.3, 170 / ms), b = Math.min(0.5, 300 / ms), c = Math.max(b, 1 - 220 / ms);
  return play(e, [
    { opacity: 0, transform: from, easing: 'cubic-bezier(.2,.8,.3,1)' }, { opacity: 1, transform: 'scale(1.12)', offset: a, easing: 'ease-out' },
    { opacity: 1, transform: 'none', offset: b }, { opacity: 1, transform: 'none', offset: c, easing: 'ease-in' }, { opacity: 0, transform: to },
  ], { duration: ms });
}

export function touchDevice() {
  const m = q => matchMedia(q).matches;
  return !!globalThis.window?.QaquoApp || navigator.maxTouchPoints > 0 && (m('(pointer: coarse)') || (m('(any-pointer: coarse)') && !m('(hover: hover) and (pointer: fine)')));
}
