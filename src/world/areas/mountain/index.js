import { makeSigns } from '../../core/signs.js';
import { makeSurf, buildSurf } from './surf.js';
import { buildTunnel, buildArch } from './tunnel.js';
import { buildFall } from './water.js';
import { buildBarriers, buildPlants } from './roadside.js';
import { buildPlaces, KEEP } from './places.js';
export default async function (k) {
  const P = k.PAL, S = makeSurf(k);
  const sign = await makeSigns(k, [
    { id: 'tunnel', text: 'نفق الجبل', bg: P.navy, fg: P.lamp, stripe: P.yellow }, { id: 'cable', text: 'تلفريك قاقو', bg: P.coral, fg: P.white, stripe: P.yellow },
    { id: 'view', text: 'المطل', bg: P.wood, fg: P.white, stripe: P.woodDark }, { id: 'hut', text: 'كوخ الجبل', bg: P.woodDark, fg: P.lamp, stripe: P.wood },
    { id: 'peak', text: 'محطة القمة', bg: P.blue, fg: P.white, stripe: P.yellow }, { id: 'fall', text: 'الشلال', bg: P.teal, fg: P.white, stripe: P.white },
    { id: 'arch', text: 'قوس الصخر', bg: P.wood, fg: P.white, stripe: P.woodDark }, { id: 'slow', text: 'هدي السرعة', bg: P.yellow, fg: P.navy, stripe: P.navy },
  ]);
  buildSurf(k, S); buildTunnel(k, sign); buildArch(k, S, 1462); buildFall(k); buildBarriers(k, S); buildPlaces(k, S, sign); buildPlants(k, S, KEEP);
  // Fewer, larger pieces: join the 90 m cells two by two.
  const m = new Map(); for (const [key, l] of k.bins) { const [a, i, j] = key.split('|'), q = `${a}|${Math.floor(i / 2)}|${Math.floor(j / 2)}|1`; m.set(q, [...(m.get(q) || []), ...l]); } k.bins = m;
}
