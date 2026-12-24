// All pictures of the race UI, drawn for this game. Strings of inline SVG.
const INK = '#1b2140', WHITE = '#fffaf0';
const svg = (box, body, extra = '') => `<svg viewBox="${box}" aria-hidden="true" focusable="false" ${extra}>${body}</svg>`;

// Eight-pointed star (two crossed squares), the mark of this HUD.
export const starPath = (c = 50, R = 46) => {
  const p = [];
  for (let i = 0; i < 16; i++) {
    const r = i % 2 ? R * 0.7654 : R, a = (i * Math.PI) / 8;
    p.push(`${(c + r * Math.sin(a)).toFixed(2)} ${(c - r * Math.cos(a)).toFixed(2)}`);
  }
  return `M${p.join('L')}Z`;
};
export const star = (cls = '') => svg('0 0 100 100', `<path d="${starPath()}" fill="currentColor" stroke="currentColor" stroke-width="7" stroke-linejoin="round"/>`, `class="${cls}"`);

const S = `stroke="${INK}" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round"`;
export const ITEM = {
  // fat arrow thrown forward by its own flame
  boost: svg('0 0 48 48', `<path d="M24 45c-6-4-8-8-6.500-13h13C32 37 30 41 24 45Z" fill="#ffc21a" ${S}/>
    <path d="M24 3 43 22c1 1 .4 3-1.200 3H33v7.500H15V25H6.200C4.600 25 4 23 5 22Z" fill="#ff7a1a" ${S}/>
    <path d="M24 9.500 33 18.500" stroke="${WHITE}" stroke-width="3.400" stroke-linecap="round" fill="none"/>`),
  // snail
  slow: svg('0 0 48 48', `<path d="M4 41c-1.500-3 1-5 4-5 3 0 3-3 3-9 0-3 1-6 4-6s4.500 3 4.500 6v3L42 34c2.500 1.500 3 5 1.500 7Z" fill="#7fd12b" ${S}/>
    <path d="M11.500 22 8 14M16.500 21 18 13.500" ${S} fill="none"/><circle cx="7.600" cy="12" r="2.600" fill="${INK}"/><circle cx="18.400" cy="11.500" r="2.600" fill="${INK}"/>
    <circle cx="30.500" cy="23.500" r="13.200" fill="#8b4dff" ${S}/>
    <path d="M30.500 24.500c1.500-2.500 5-.5 4 2.500-1.300 4-8.500 3.500-9-1.500-.5-6 7-9 11.500-5" fill="none" stroke="${WHITE}" stroke-width="3.200" stroke-linecap="round"/>`),
  shield: svg('0 0 48 48', `<path d="M24 3.500c5 3.500 11 5 17.500 5C42 26 37 38 24 45 11 38 6 26 6.500 8.500 13 8.500 19 7 24 3.500Z" fill="#28b4ff" ${S}/>
    <path d="M24 9c-3.500 2-7.500 3.300-12 3.700C12.300 25 15.500 33.500 24 39Z" fill="#fffaf0" opacity=".35"/>
    <path transform="translate(24 23.500) scale(.23) translate(-50 -50)" d="${starPath()}" fill="${WHITE}"/>`),
  // the pomegranate bomb, as render/itemViews.js models it: gold crown, split skin, seeds, burning cord
  bomb: svg('0 0 48 48', `<path d="M22 12c1-7 6-9 12-7" fill="none" ${S}/>
    <path d="m38.500 0 1.700 4 4.300.6-3.200 3 .8 4.400-3.600-2.200-3.700 2.200.8-4.400-3.200-3 4.300-.6Z" fill="#ffc21a" stroke="#ff7a1a" stroke-width="1.900" stroke-linejoin="round"/>
    <path d="m13 8 6 4 4-5 4 5 6-1-4 10H17Z" fill="#ffc21a" ${S}/>
    <path d="M23 17c-11 0-18 6-18 14.500S12.500 46 23 46s18-6 18-14.500S34 17 23 17Z" fill="#e0183f" ${S}/>
    <path d="M27 21.500c7 2 9.500 7 8.500 12.500-1 4.500-4.500 7.500-8.500 7.500-5 0-8-4.500-8-10 0-5 3-9 8-10Z" fill="${WHITE}" stroke="${INK}" stroke-width="2.200" stroke-linejoin="round"/>
    <g fill="#ff2f62"><circle cx="27.500" cy="26.500" r="2.700"/><circle cx="23.800" cy="31.500" r="2.700"/><circle cx="30.800" cy="32" r="2.700"/><circle cx="27" cy="37" r="2.700"/></g>
    <path d="M10 31c0-4 2-6.500 5-8" stroke="${WHITE}" stroke-width="3" stroke-linecap="round" fill="none"/>`),
};

const line = (d, w = 5) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
export const UI = {
  left: svg('0 0 48 48', '<path d="M31.500 8.500v31c0 2.600-2.600 4-4.700 2.500L7.500 27c-2-1.500-2-4.500 0-6L26.800 6c2.100-1.500 4.700-.1 4.700 2.500Z" fill="currentColor"/>'),
  right: svg('0 0 48 48', '<path d="M16.500 8.500v31c0 2.600 2.600 4 4.700 2.500L40.500 27c2-1.500 2-4.500 0-6L21.200 6c-2.100-1.500-4.700-.1-4.700 2.500Z" fill="currentColor"/>'),
  // pedal with grip bars
  gas: svg('0 0 48 48', '<path d="M17 4h14a5 5 0 0 1 5 5l2 27a6 6 0 0 1-6 7H16a6 6 0 0 1-6-7l2-27a5 5 0 0 1 5-5Z" fill="currentColor"/><path d="M18 14h12M17.500 23.500h13M17 33h14" stroke="var(--hole,#7fd12b)" stroke-width="4" stroke-linecap="round"/>'),
  brake: svg('0 0 48 48', '<rect x="5" y="11" width="38" height="26" rx="7" fill="currentColor"/><path d="M15 18v12M24 18v12M33 18v12" stroke="var(--hole,#f0202c)" stroke-width="4" stroke-linecap="round"/>'),
  // two curved tyre marks
  drift: svg('0 0 48 48', line('M8 42C8 24 16 11 33 6M21 42c0-12 5-20 19-24', 6.500) + line('M6 8l5 5M4 19h5M16 4l1 5', 4)),
  pause: svg('0 0 48 48', '<rect x="11" y="9" width="9" height="30" rx="3" fill="currentColor"/><rect x="28" y="9" width="9" height="30" rx="3" fill="currentColor"/>'),
  // where the button takes you: behind the wheel, or behind the kart
  first: svg('0 0 48 48', '<circle cx="24" cy="24" r="17" fill="none" stroke="currentColor" stroke-width="5"/><circle cx="24" cy="25" r="5" fill="currentColor"/>' + line('M8 22.500h11M29 22.500h11M24 30v10', 4.500)),
  third: svg('0 0 48 48', '<path d="M14 13a4 4 0 0 1 3.800-3h12.400A4 4 0 0 1 34 13l2.500 9H40a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V25a3 3 0 0 1 3-3h3.500ZM17 22h14l-1.800-7H18.800Z" fill="currentColor" fill-rule="evenodd"/><rect x="7" y="36" width="8" height="7" rx="2" fill="currentColor"/><rect x="33" y="36" width="8" height="7" rx="2" fill="currentColor"/>'),
  uturn: svg('0 0 48 48', line('M36 42V19a11 11 0 0 0-22 0v12', 7) + line('m5 24 9 9 9-9', 7)),
  phone: svg('0 0 120 120', `<g class="qr-phone"><rect x="38" y="14" width="44" height="84" rx="9" fill="#fffaf0" stroke="${INK}" stroke-width="6"/><rect x="46" y="25" width="28" height="56" rx="2" fill="#28b4ff"/><path d="M46 81V62l28-14v33Z" fill="${INK}"/><path d="m59 78 1-9M61 63l1-6" stroke="#ffc21a" stroke-width="3" stroke-linecap="round"/><circle cx="60" cy="89.500" r="3.200" fill="${INK}"/></g>`),
};
// Stand-in until real kart pictures are supplied.
export const kartPicture = color => svg('0 0 120 76', `<ellipse cx="60" cy="69" rx="50" ry="5" fill="${INK}" opacity=".18"/>
  <path d="M12 52c0-9 6-13 16-14l12-2 8 8h24l6-16h12l4 10c8 1 14 5 14 14v4H12Z" fill="${color}" ${S}/>
  <path d="M44 43c0-10 4-16 13-16 8 0 13 6 13 17Z" fill="#28b4ff" ${S}/><circle cx="58" cy="17" r="12.500" fill="${WHITE}" ${S}/>
  <path d="M50 17h-5c0-4 2-6 4-7h9v7Z" fill="${INK}"/><path d="M87 26 84 14h22" fill="none" ${S} stroke-width="6"/>
  <g ${S}><circle cx="28" cy="55" r="14" fill="#2a3052"/><circle cx="92" cy="54" r="16" fill="#2a3052"/><circle cx="28" cy="55" r="5" fill="${WHITE}"/><circle cx="92" cy="54" r="6" fill="${WHITE}"/></g>`);
