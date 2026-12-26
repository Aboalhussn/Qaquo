// The picture of the random choice, one per mode: four of its places in slanted stripes, and a die on top.
// node scripts/places/random.mjs   (needs sharp, which is not one of the game's packages)
import sharp from 'sharp';
import { PLACES } from '../../shared/places/index.js';
const W = 640, H = 360, dir = new URL('../../src/app/places/', import.meta.url).pathname, SHOW = { race: ['desert', 'fair', 'snow', 'marsh'], war: ['ziggurat', 'funfair', 'meadow', 'station'], paint: ['ahwar', 'alaab', 'sutooh', 'thalj'] };
const pip = (m, u, v) => `<circle cx="${u}" cy="${v}" r="12" transform="${m}"/>`, top = 'matrix(.866 .5 -.866 .5 0 -100)', left = 'matrix(.866 .5 0 1 -86.600 -50)', right = 'matrix(.866 -.5 0 1 0 0)', face = (m, c) => `<rect width="100" height="100" rx="17" transform="${m}" fill="${c}"/>`;
const die = `<g transform="translate(320 148) rotate(-9) scale(1.12)"><path d="M0-104 92-51V53L0 106-92 53V-51Z" fill="#1c2352" stroke="#1c2352" stroke-width="22" stroke-linejoin="round"/>${face(top, '#fffdf6')}${face(left, '#ffc531')}${face(right, '#f08a1d')}
<g fill="#2a3160">${pip(top, 50, 50)}${[[24, 24], [76, 76], [24, 76], [76, 24], [50, 50]].map(p => pip(left, ...p)).join('')}${[[24, 24], [50, 50], [76, 76]].map(p => pip(right, ...p)).join('')}</g></g>`;
for (const kind of Object.keys(PLACES)) {
  const layers = [], w = W / 4, tilt = 46; for (const [i, id] of SHOW[kind].entries()) {
    const x0 = i ? i * w + tilt / 2 : -99, x1 = i < 3 ? (i + 1) * w + tilt / 2 : W + 99, mask = Buffer.from(`<svg width="${W}" height="${H}"><path d="M${x0} 0H${x1}L${x1 - tilt} ${H}H${x0 - tilt}Z"/></svg>`);
    const wide = await sharp(`${dir}${kind}/${id}.webp`).extend({ left: W, right: W, extendWith: 'mirror' }).png().toBuffer(), pic = await sharp(wide).extract({ left: Math.round(W + W / 2 - (i + 0.5) * w), top: 0, width: W, height: H }).png().toBuffer();
    layers.push({ input: await sharp(pic).composite([{ input: mask, blend: 'dest-in' }]).png().toBuffer() });
  }
  const lines = [1, 2, 3].map(i => `<path d="M${i * w + tilt / 2} -5 ${i * w - tilt / 2} ${H + 5}" stroke="#fffdf6" stroke-width="7"/>`).join('');
  layers.push({ input: Buffer.from(`<svg width="${W}" height="${H}">${lines}${die}</svg>`) });
  await sharp({ create: { width: W, height: H, channels: 3, background: '#2a3160' } }).composite(layers).webp({ quality: 82 }).toFile(`${dir}${kind}/random.webp`);
}
