// The skins of the painters: who wears what. A skin = { mats: other colours and patterns for the baked parts, remat(m, x, y, z): another material at a place, hide(m, x, y, z), press(p, m): moves points (hair under a hat), iris, build(table, rig): what is sewn on }.
// Everything goes into the body mesh, so a dressed person costs no draw call more. Shapes are made once for (who, skin, quality).
import { unpack } from '../unpack.js';
import { Table, sew } from './sew.js';
import zain from './zain.js';
import sama from './sama.js';
import jad from './jad.js';
import dima from './dima.js';
export const DRESS = { zain, sama, jad, dima };
const made = new Map();
export function sewn(key, low, n, data) {
  const id = key + n + (low ? 'l' : 'h'); let g = made.get(id); if (g) return g; const S = DRESS[key][n], q = low ? data.low : data.high, D = { ...data, mats: { ...data.mats, ...S.mats }, remat: S.remat, dress: true }, T = new Table(data.rig, low); S.R = data.rig; S.build?.(T, data.rig);
  made.set(id, g = [sew(unpack(D, q, false), T, S), unpack(D, q.slice(2), true)]); return g;
}
