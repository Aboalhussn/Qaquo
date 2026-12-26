// A quick double tap must not press what a new page brought under the finger. hush(): the page changes now; a second press on the same spot within 0.4 s of the one that changed it does nothing.
let last = null, held = null;
export const hush = () => { held = last; };
addEventListener('click', e => {
  if (!e.detail) return; // Enter, or a press by a script
  const t = performance.now(), h = held; if (h && t - h.t < 400 && Math.hypot(e.clientX - h.x, e.clientY - h.y) < 40) { e.preventDefault(); e.stopImmediatePropagation(); return; }
  held = null; last = { t, x: e.clientX, y: e.clientY };
}, true);
