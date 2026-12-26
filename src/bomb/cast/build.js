// From (toy, skin, quality) to one geometry, one mouth and two drawn pictures. Kept while somebody wears them, shared by all who look the same.
import * as THREE from 'three';
import { Clay, Sheet } from './kit.js';
import { Ink, swatches } from './ink.js';
import { RIG, bonesOf, mouth } from './parts.js';
import { paletteOf } from './table.js';
import * as z0 from './toys/zumbalak.js'; import * as z1 from './toys/dabula.js'; import * as z2 from './toys/tayara.js'; import * as z3 from './toys/safar.js'; import * as z4 from './toys/musraa.js'; import * as z5 from './toys/dabdub.js';
export const TOY = [z0, z1, z2, z3, z4, z5];
const kept = new Map(), SIZE = 1024;
// how much: 'high' (also a mid and a far version), 'medium' (mid and far), 'low' (one, light). All versions share bones, pictures and colours.
export function shapeOf(char, look, how) {
  const low = how === 'low', high = how === 'high';
  const key = `${char}|${how}|${look ? JSON.stringify([look.colors || 0, look.pieces || 0]) : ''}`; let s = kept.get(key); if (s) { s.used++; clearTimeout(s.bye); return s; }
  const t0 = performance.now(), Z = TOY[char], P = paletteOf(char, look), R = { ...RIG, ...Z.rig }, list = bonesOf(R, Z.E, Z.B, Z.extra), ids = {}; list.forEach((b, i) => (ids[b[0]] = i));
  const make = o => { const K = new Clay({ ...o, bones: ids, occ: Z.occ }); Z.build(K, R, P); return K; }, K = make({ low, mid: !low && !high }), more = low ? [] : [...(high ? [make({ mid: true })] : []), make({ low: true })]; const sheet = new Sheet(SIZE); swatches(sheet, Z.swatch); Z.sheet(sheet, P); const tiles = sheet.pack(), geometry = K.geometry(tiles), others = more.map(k => k.geometry(tiles)), t1 = performance.now();
  const { map, bump } = sheet.paint(Ink, low ? 0.5 : 1, !low), w = tiles.white, lips = l => { const M = mouth({ z: Z.H.z, org: R.HD }, Z.mouth(P), l), uv = M.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, w[0] + w[2] / 2, w[1] + w[3] / 2); return M; }, M = lips(low), M2 = low ? null : lips(true);
  s = { key, Z, P, R, list, ids, geometry, others, mouth: M, mouth2: M2, map, bump, used: 1, bye: 0, triangles: geometry.index.count / 3 + M.index.count / 3, ms: [t1 - t0, performance.now() - t1], full: sheet.used }; kept.set(key, s); return s;
}
// a moment of grace: the next round often wants the same toys again
export function letGo(s) { if (--s.used > 0) return; s.bye = setTimeout(() => { if (s.used > 0) return; kept.delete(s.key); s.geometry.dispose(); s.others.forEach(g => g.dispose()); s.mouth.dispose(); s.mouth2?.dispose(); s.map.dispose(); s.bump?.dispose(); }, 4000); }
// bones as they rest. An eye's lids live in the eye's own stretched space, so they turn round without scraping the ball
export function skeletonOf(s) {
  const at = {}, bones = []; for (const [n, p, x, y, z, o] of s.list) { const b = new THREE.Bone(); b.name = n; const q = p ? at[p] : null; if (o?.in) b.position.set(0, 0, 0); else if (q) b.position.set(x - q.x, y - q.y, z - q.z); else b.position.set(x, y, z); if (o?.s) { b.rotation.set(o.rx, o.ry, 0, 'YXZ'); b.scale.set(...o.s); } q?.b.add(b); at[n] = { b, x, y, z }; bones.push(b); }
  bones[0].updateMatrixWorld(true); const by = {}; bones.forEach(b => (by[b.name] = b)); return { by, skeleton: new THREE.Skeleton(bones) };
}
