// The small drawings of the skin shop: the bead (the money: a turquoise glazed bead with seven holes), the three chests, the marks of the tiers and the signs on the buttons.
// present(id) -> { name, svg, beads }: how to show a chest ('reed'), a skin (1003) or beads (anything else) in a notice; beads = the drawing of the bead.
import { T } from '../lang/index.js';
import { chest, skin, tierOf } from '../../shared/skins/index.js';
let no = 0; // ids of gradients must differ between copies on one page
const svg = (box, body, cls = '') => `<svg viewBox="${box}" aria-hidden="true"${cls && ` class="${cls}"`}>${body}</svg>`, r1 = v => Math.round(v * 10) / 10;
export function beadIcon() {
  const g = 'bd' + ++no; let holes = ''; for (let i = 0; i < 7; i++) { const a = i / 6 * Math.PI * 2 + 0.52, d = i < 6 ? 19.5 : 0, x = r1(48 + Math.cos(a) * d), y = r1(51 + Math.sin(a) * d); holes += `<circle cx="${x}" cy="${y}" r="6.200" fill="#06505f"/><path d="M${r1(x - 5.6)} ${r1(y + 2.6)}a6.200 6.200 0 0 0 11.200 0" fill="none" stroke="#a9fff0" stroke-width="2" stroke-linecap="round"/>`; }
  return svg('0 0 100 100', `<radialGradient id="${g}" cx=".36" cy=".28" r=".85"><stop offset="0" stop-color="#7ff5e6"/><stop offset=".45" stop-color="#17c3c0"/><stop offset="1" stop-color="#067892"/></radialGradient><circle cx="50" cy="50" r="45" fill="url(#${g})" stroke="#1c2352" stroke-width="8"/>${holes}<path d="M21 36c4-10 11-16 20-18" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".92"/>`, 'bead');
}
const INK = '#1c2352', chestBox = '0 0 128 112';
// All three stand the same way: the front with the lid a little open, so one sees at once that they are chests
const DRAW = {
  reed() {
    let lid = '', front = ''; for (let i = 0; i < 6; i++) { const y = 15 + i * 5.6, w = [38, 45, 49, 52, 54, 55][i]; lid += `<rect x="${64 - w}" y="${r1(y)}" width="${w * 2}" height="7" rx="3.500" fill="${['#f3d784', '#e6bf62', '#f0d078', '#dcb254', '#ecc96e', '#d3a648'][i]}"/>`; }
    for (let i = 0; i < 12; i++) front += `<rect x="${r1(12 + i * 8.7)}" y="56" width="8.200" height="44" rx="4" fill="${['#e2bb5e', '#f0d17c', '#d3a648', '#e9c66b'][i % 4]}"/>`;
    const rope = (x, y0, h) => { let s = `<rect x="${x}" y="${y0}" width="10" height="${h}" rx="3" fill="#a35d2b" stroke="${INK}" stroke-width="3"/>`; for (let y = y0 + 6; y < y0 + h - 2; y += 6) s += `<path d="M${x + 1.5} ${y + 2}l7-4" stroke="#e0a065" stroke-width="2.200"/>`; return s; };
    return `<path d="M10 52C10 22 28 10 64 10s54 12 54 42v50q0 5-5 5H15q-5 0-5-5z" fill="#8a5a22" stroke="${INK}" stroke-width="8" stroke-linejoin="round"/>${lid}${front}<rect x="10" y="49" width="108" height="9" fill="#5b3514"/>${rope(27, 13, 91)}${rope(91, 13, 91)}<path d="M52 47h24v17q0 8-12 11-12-3-12-11z" fill="#18b7a6" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><circle cx="64" cy="58" r="4.500" fill="${INK}"/>`;
  },
  copper() {
    const g = 'cp' + ++no; let nails = '', dents = ''; for (const y of [61, 98]) for (let x = 19; x < 112; x += 10) nails += `<circle cx="${x}" cy="${y}" r="2.300" fill="#ffe2b0"/>`; for (let i = 0; i < 26; i++) { const x = i < 12 ? 30 + (i * 37) % 68 : 18 + (i * 37) % 92, y = i < 12 ? 20 + (i * 17) % 24 : 67 + (i * 13) % 26; dents += `<ellipse cx="${x}" cy="${y}" rx="4.200" ry="3.200" fill="${i % 2 ? '#ffcf9b' : '#7d3115'}" opacity=".34"/>`; }
    return `<linearGradient id="${g}" x1="0" y1="0" x2=".3" y2="1"><stop offset="0" stop-color="#ffc08a"/><stop offset=".4" stop-color="#e07a3f"/><stop offset="1" stop-color="#9c401c"/></linearGradient><path d="M10 52C10 24 24 11 48 11h32c24 0 38 13 38 41v50q0 5-5 5H15q-5 0-5-5z" fill="url(#${g})" stroke="${INK}" stroke-width="8" stroke-linejoin="round"/>${dents}<rect x="10" y="48" width="108" height="8" fill="#5a2210"/><path d="M12 61h104M12 98h104" stroke="#ffb06e" stroke-width="7"/>${nails}<path d="M64.0 15.5L67.4 22.7L75.0 20.0L72.3 27.6L79.5 31.0L72.3 34.4L75.0 42.0L67.4 39.3L64.0 46.5L60.6 39.3L53.0 42.0L55.7 34.4L48.5 31.0L55.7 27.6L53.0 20.0L60.6 22.7z" fill="#ffe2b0" opacity=".9"/><circle cx="64" cy="66" r="15" fill="#ffc531" stroke="${INK}" stroke-width="5"/><circle cx="64" cy="72" r="11" fill="none" stroke="${INK}" stroke-width="8"/><circle cx="64" cy="72" r="11" fill="none" stroke="#fff0c9" stroke-width="3.500"/><circle cx="64" cy="59" r="4" fill="${INK}"/>`;
  },
  babil() {
    let bricks = '', petals = ''; for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) { const y = j < 4 ? 20 + j * 7.4 : 59 + (j - 4) * 7.6; bricks += `<rect x="${r1(8 + i * 13.4 - (j % 2) * 6.7)}" y="${r1(y)}" width="12" height="6.300" rx="1.500" fill="${['#2456d6', '#1a3fae', '#2f74ea', '#1f4cc4', '#17378f'][(i * 7 + j * 3) % 5]}"/>`; }
    const flower = (x, y, r) => { let s = `<circle cx="${x}" cy="${y}" r="${r * 1.12}" fill="${INK}"/>`; for (let i = 0; i < 8; i++) s += `<ellipse cx="${x}" cy="${r1(y - r * 0.6)}" rx="${r1(r * 0.23)}" ry="${r1(r * 0.42)}" fill="#fff3d0" transform="rotate(${i * 45} ${x} ${y})"/>`; return s + `<circle cx="${x}" cy="${y}" r="${r1(r * 0.3)}" fill="#ffb81f"/>`; }; petals = flower(33, 79, 13) + flower(95, 79, 13);
    let steps = ''; for (let i = 0; i < 6; i++) { const x = 13 + i * 17.4; steps += `<path d="M${x} 21v-7h4.400V9h6.200v5H${x + 15}v7z" fill="#ffc531" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`; }
    return `<path d="M9 22h110v80q0 5-5 5H14q-5 0-5-5z" fill="${INK}" stroke="${INK}" stroke-width="8" stroke-linejoin="round"/><svg x="9" y="18" width="110" height="87" viewBox="9 18 110 87">${bricks}</svg>${steps}<path d="M9 50h110M9 101h110" stroke="#ffc531" stroke-width="7"/><path d="M9 56h110" stroke="${INK}" stroke-width="5"/><path d="M12.500 24v78M115.500 24v78" stroke="#ffc531" stroke-width="6"/>${petals}<path d="M50 44h28v20q0 9-14 13-14-4-14-13z" fill="#ffc531" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="m64 48 3 6.500h6.500l-4.500 5 2 7-7-3.500-7 3.500 2-7-4.500-5H61z" fill="#c03a1c"/>`;
  },
};
export const chestIcon = id => (DRAW[id] ? svg(chestBox, DRAW[id](), 'chest-pic') : '');
// The tiers have a shape beside the colour and the word: one diamond, two, or a crown
export const TIER_MARK = {
  rare: svg('0 0 24 24', '<path d="M12 2.500 21 12l-9 9.500L3 12z" fill="currentColor"/>'), royal: svg('0 0 24 24', '<path d="M8 4l6.500 8L8 20l-6.500-8zM16 4l6.500 8L16 20l-3.300-4 3.300-4-3.300-4z" fill="currentColor"/>'),
  legend: svg('0 0 24 24', '<path d="M2 7l5 4.500L12 3l5 8.500L22 7l-2 13H4z" fill="currentColor" stroke="currentColor" stroke-width="1.500" stroke-linejoin="round"/>'),
};
const line = d => svg('0 0 24 24', `<path d="${d}" fill="none" stroke="currentColor" stroke-width="3.600" stroke-linecap="round" stroke-linejoin="round"/>`), full = d => svg('0 0 24 24', `<path d="${d}" fill="currentColor" fill-rule="evenodd"/>`);
export const SIGN = {
  all: full('M3 4.500A1.500 1.500 0 0 1 4.500 3H10v7H3zM14 3h5.500A1.500 1.500 0 0 1 21 4.500V10h-7zM3 14h7v7H4.500A1.500 1.500 0 0 1 3 19.500zM14 14h7v5.500a1.500 1.500 0 0 1-1.500 1.500H14z'), car: full('M9 4h5.500l3 5.500H20A2 2 0 0 1 22 11.500V17h-2.200a3 3 0 0 1-5.600 0H9.800a3 3 0 0 1-5.600 0H2v-4.500L4 9.500h3.500zM10.300 6l-1 3.500h5.200L12.900 6z'),
  star: full('M12 1.500 15.200 8.200 22.500 9.200 17.200 14.300 18.500 21.500 12 18 5.500 21.500 6.800 14.300 1.500 9.200 8.800 8.200z'), burst: full('M12 1l2.600 5.700L20.500 4l-2.300 6L23 13l-5.300 1.600L18.500 21l-5-3.400L9.500 23l-1-5.700-6 1.200L5.300 13 1 9.500l5.700-.9L6.500 3l4 3.200z'), flame: full('M13 1c1 4.500 6.500 6.800 6.500 13A7.500 7.500 0 0 1 12 22a7.500 7.500 0 0 1-7.500-8c0-3 1.500-5 3-6.500.300 2 1 3 2 3.500C9.500 7 11 4 13 1zM12 13c-1.500 1.500-2.600 2.500-2.600 4.200a2.600 2.600 0 0 0 5.200 0C14.600 15.500 13.300 14.500 12 13z'), play: full('M6 3.500v17a1.200 1.200 0 0 0 1.800 1L21 13a1.200 1.200 0 0 0 0-2L7.800 2.500A1.200 1.200 0 0 0 6 3.500z'),
  back: line('M9 4.500 16.500 12 9 19.500'), tick: line('m4.500 12.500 5 5 10-11'), chest: full('M3 10C3 5.500 5.500 3 9 3h6c3.500 0 6 2.500 6 7v1h-6.500V9.500h-5V11H3zM3 13h6.500v2.500h5V13H21v6.500a1.500 1.500 0 0 1-1.500 1.500h-15A1.500 1.500 0 0 1 3 19.500z'),
  arm: full('M2 6.500h2V5h3v1.500h13.500A1.500 1.500 0 0 1 22 8v3h-4.500l-1 2.500h-3.700l-.9 6.500H6.500l1.300-7.500H5L2 11z'), who: full('M12 2a5 5 0 1 1 0 10 5 5 0 0 1 0-10zM3 21.500c0-5 3.700-8 9-8s9 3 9 8z'),
  lock: full('M7 10V7.500a5 5 0 0 1 10 0V10h1.500A1.500 1.500 0 0 1 20 11.500v8a1.500 1.500 0 0 1-1.500 1.500h-13A1.500 1.500 0 0 1 4 19.500v-8A1.500 1.500 0 0 1 5.500 10zm3 0h4V7.500a2 2 0 0 0-4 0z'), info: full('M10 3h4v4h-4zM8.500 9.500H14V18h2v3H8v-3h2v-5.500H8.500z'), fast: full('M3 5l8 7-8 7zM12.500 5l8 7-8 7z'), turn: line('M20 12a8 8 0 1 1-2.500-5.800M20 3v4.500h-4.500'),
};
// The sign of the inventory (the bag with one's own skins): a rucksack
export const bagIcon = () => svg('0 0 24 24', '<path d="M8 5V4.300a4 4 0 0 1 8 0V5h-2.300v-.700a1.700 1.700 0 0 0-3.400 0V5zM2.900 11.500h.600V19h-.600a1.900 1.900 0 0 1-1.900-1.900v-3.700a1.900 1.900 0 0 1 1.900-1.900zM21.100 11.500h-.600V19h.600a1.900 1.900 0 0 0 1.900-1.900v-3.700a1.900 1.900 0 0 0-1.900-1.900zM10 5.200h4a5.500 5.500 0 0 1 5.500 5.500v8.500a2.500 2.500 0 0 1-2.500 2.500H7a2.500 2.500 0 0 1-2.500-2.500v-8.500A5.500 5.500 0 0 1 10 5.200zM8.800 8.800v2h6.400v-2zM7 13.200v6.100h10v-6.100zM8.900 15.100h2.200v1.300h1.800v-1.300h2.200v2.300H8.900z" fill="currentColor" fill-rule="evenodd"/>');
export const tierName = t => T(t.name);
export function present(id) {
  const c = chest(id), s = skin(id), beads = beadIcon(); if (c) return { name: T(c.name), svg: chestIcon(c.id), beads };
  if (s) return { name: T(s.name), svg: `<span style="color:#${tierOf(s).color.toString(16).padStart(6, '0')}">${TIER_MARK[s.tier]}</span>`, beads }; return { name: T('خرز'), svg: beads, beads };
}
