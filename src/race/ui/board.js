// The spare cell of a divided screen (3 or 5 people): a big map and who is where right now.
import { css, el, setClass, setStyle, setText } from './dom.js';
import { onLang, pick, t, time } from './i18n.js';
import { createMinimap } from './minimap.js';

export function createBoard({ root, track, karts, locals }) {
  const box = el('div', 'qr qr-board', '', root), lap = el('h2', '', '', box), body = el('div', 'qr-board-body', '', box), map = createMinimap(el('div', 'qr-board-map', '', body), track, 250, 190, locals), list = el('ol', '', '', body), rows = [];
  let turn = 0; const colorOf = id => css(karts[id]?.color), words = () => { turn = 0; }, off = onLang(words);
  return {
    place(q, W, H) { const w = q.w * W, h = q.h * H, tall = h > w * 1.15; box.classList.toggle('is-tall', tall); box.style.cssText = `left:${q.x * 100}%;top:${q.y * 100}%;width:${q.w * 100}%;height:${q.h * 100}%;--qu:${(tall ? Math.min(2, w / 285, h / 510) : Math.min(2, w / 520, h / 300)).toFixed(3)}px`; },
    update(st) {
      map.update(st.karts, null, colorOf); if (turn++ % 6) return; // the list ten times a second
      setText(lap, `${t('lap')} ${Math.min(st.laps, Math.max(1, ...st.karts.map(k => k.lap + 1)))}/${st.laps}`);
      const order = [...st.karts].sort((a, b) => a.place - b.place); while (rows.length < order.length) { const e = el('li', '', '<b class="num"></b><i></i><span></span><em class="num"></em>', list); rows.push([e, ...e.children]); }
      order.forEach((k, i) => { const [e, n, dot, name, end] = rows[i]; setText(n, String(k.place)); setStyle(dot, 'background-color', colorOf(k.kart)); setText(name, pick(k.name) || pick(karts[k.kart]?.name)); setText(end, k.finishTime != null ? time(k.finishTime, 1) : ''); setClass(e, 'is-one', locals.includes(k.id)); });
    },
    dispose() { off(); box.remove(); },
  };
}
