// locals: these get the big dot (the shared map of a divided screen). Road line plus one dot per kart. track needs x, z, N, tx, tz (track.data).
import { el, setStyle } from './dom.js';

export function createMinimap(parent, track, maxW = 120, maxH = 90, locals = []) {
  const root = el('div', 'qr-map', '', parent), dots = new Map();
  const { x, z, N, tx, tz } = track;
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (let i = 0; i < N; i++) { x0 = Math.min(x0, x[i]); x1 = Math.max(x1, x[i]); z0 = Math.min(z0, z[i]); z1 = Math.max(z1, z[i]); }
  const pad = 7, k = Math.min((maxW - 2 * pad) / (x1 - x0), (maxH - 2 * pad) / (z1 - z0));
  const w = (x1 - x0) * k + 2 * pad, h = (z1 - z0) * k + 2 * pad;
  const X = v => (v - x0) * k + pad, Y = v => (v - z0) * k + pad;
  let d = '';
  for (let i = 0; i < N; i += 3) d += `${d ? 'L' : 'M'}${X(x[i]).toFixed(1)} ${Y(z[i]).toFixed(1)}`;
  d += 'Z';
  const sx = X(x[0]), sy = Y(z[0]), nx = -tz[0] * 5.5, ny = tx[0] * 5.5;
  root.innerHTML = `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true"><g fill="none" stroke-linejoin="round"><path d="${d}" stroke="#1b2140" stroke-width="9" opacity=".82"/><path d="${d}" stroke="#fffaf0" stroke-width="4"/>
    <path d="M${sx - nx} ${sy - ny}L${sx + nx} ${sy + ny}" stroke="#1b2140" stroke-width="5.500"/><path d="M${sx - nx} ${sy - ny}L${sx + nx} ${sy + ny}" stroke="#ffc21a" stroke-width="3"/></g></svg>`;
  root.style.cssText = `width:calc(var(--qu)*${w.toFixed(1)});height:calc(var(--qu)*${h.toFixed(1)})`;
  return {
    update(karts, localId, colorOf) {
      if (dots.size > karts.length) for (const [id, e] of dots) if (!karts.some(q => q.id === id)) { e.remove(); dots.delete(id); }
      for (const q of karts) {
        let e = dots.get(q.id);
        if (!e) { e = el('i', 'qr-dot', '', root); dots.set(q.id, e); }
        setStyle(e, 'background-color', colorOf(q.kart));
        const me = q.id === localId || locals.includes(q.id); if (e._me !== me) { e._me = me; e.classList.toggle('is-me', e._me); }
        // steps of 0.25 units: no work while a kart hardly moves
        const px = Math.round(X(q.position.x) * 4) / 4, py = Math.round(Y(q.position.z) * 4) / 4;
        setStyle(e, 'transform', `translate(calc(var(--qu)*${px}),calc(var(--qu)*${py}))`);
      }
    },
  };
}
