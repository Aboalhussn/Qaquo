// The painters: young animals of the Tigris and the marshes. createPainter(id, { teamColor, quality }) -> { root, update(dt, s), hand, height, kick(strength), toss() (a bomb with the free hand), grab() (after arm.update: the left hand follows the shaft), mood(n), wear(tank), triangles, dispose() }, the same members as createCharacter of the war mode.
// s = { speed, forward, side, air, aim, fire, out, safe, pitch, hurt, cheer } and for paint: roll (the drum is on the floor), charge 0..1 (wind-up). How a weapon is held comes from its name ('paintarm:roller').
// painterFace(id) -> a small drawn head for the HUD and the menus.
// Shapes are sculpted and baked by scripts/people (npm-free, node only); here they are only unpacked and moved.
import * as THREE from 'three';
import { PAINTERS } from '../../shared/paint/config.js';
import { CAST } from './people/cast.js';
import { unpack } from './people/unpack.js';
import { clock, material, shadowOnly } from './people/look.js';
import { Visage } from './people/visage.js';
import { Mover } from './people/anim.js';
import { DRESS, sewn } from './people/dress/index.js';
export { painterFace } from './people/faces.js';
const geos = new Map(), idOf = c => ((c | 0) % PAINTERS.length + PAINTERS.length) % PAINTERS.length, LOD_AT = 8; let made = 0;
const shape = (key, low, n = 0) => { if (n) return sewn(key, low, n, CAST[key].data); const k = key + low; if (!geos.has(k)) { const C = CAST[key], q = low ? C.data.low : C.data.high, D = C.mats ? { ...C.data, mats: { ...C.data.mats, ...C.mats } } : C.data; geos.set(k, [unpack(D, q, false), unpack(D, q.slice(2), true)]); } return geos.get(k); };
let ringGeo = null; const rings = new Map();
function ringMesh(color) { if (!ringGeo) { ringGeo = new THREE.RingGeometry(0.41, 0.52, 40, 2).rotateX(-Math.PI / 2); const p = ringGeo.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) c.fill(Math.hypot(p.getX(i), p.getZ(i)) > 0.44 ? 0.22 : 1.5, i * 3, i * 3 + 3); ringGeo.setAttribute('color', new THREE.BufferAttribute(c, 3)); } // light inside, dark outside: seen on any paint
  if (!rings.has(color)) rings.set(color, new THREE.MeshBasicMaterial({ color, vertexColors: true, transparent: true, opacity: 0.8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); const m = new THREE.Mesh(ringGeo, rings.get(color)); m.position.y = 0.035; m.renderOrder = 1; return m; }
export function createPainter(charId = 0, { teamColor = null, quality = 'high', skin: dress = 0, ring: wantRing = true, seed = ++made } = {}) {
  const id = idOf(charId), key = PAINTERS[id].key, C = CAST[key], D = C.data, R = D.rig, n = DRESS[key]?.[dress] ? dress : 0, low = quality === 'low', team = teamColor ?? C.accent, root = new THREE.Group(), body = new THREE.Group(), hand = new THREE.Group(), b = {}, list = []; root.name = 'painter:' + key;
  for (const [n, par, x, y, z] of R.bones) { const o = new THREE.Bone(); o.name = n; o.userData.w = [x, y, z]; if (par) { const q = b[par].userData.w; o.position.set(x - q[0], y - q[1], z - q[2]); b[par].add(o); } else o.position.set(x, y, z); b[n] = o; list.push(o); }
  // sculpted with the arms held out: the bones take that pose once, for the binding
  b.armR.rotation.z = D.arm; b.armL.rotation.z = -D.arm; b.hips.updateMatrixWorld(true); const skel = new THREE.Skeleton(list), mat = material(team, low, null, n ? R.SH : null), hm = material(team, low, { iris: DRESS[key]?.[n]?.iris || C.iris || D.iris, yaw: D.eye.yaw }), one = new THREE.Matrix4(), skin = [], heads = [], shapes = low ? [shape(key, true, n)] : [shape(key, false, n), shape(key, true, n)];
  for (const [g, h] of shapes) { const m = new THREE.SkinnedMesh(g, mat), q = new THREE.Mesh(h, hm); m.bind(skel, one); m.boundingSphere = g.boundingSphere.clone(); m.boundingBox = g.boundingBox.clone(); for (const e of [m, q]) { e.castShadow = true; e.receiveShadow = !low; } q.customDepthMaterial = shadowOnly(); skin.push(m); heads.push(q); }
  const near = l => { if (l.length === 1) return l[0]; const o = new THREE.LOD(); o.addLevel(l[0], 0); o.addLevel(l[1], LOD_AT, 0.1); return o; }; body.add(b.hips, near(skin), hand); b.head.add(near(heads)); root.add(body); let ring = null; if (teamColor !== null && wantRing) { ring = ringMesh(team); root.add(ring); }
  const vis = new Visage(heads, hm.userData.u.uLook.value), mover = new Mover(b, { root, body, hand, ring, face: e => vis.set(e), fist: R.fist, key }, 0.37 * seed % 5, R, D.sway), still = {}; mover.update(0, still); vis.update(0);
  return { root, hand, dancer: { mover, vis }, height: R.tall + 0.14, update: (dt, s) => { mover.update(dt, s || still); if (n) { clock.value = performance.now() / 1000 % 3600; mat.userData.u.uWind.value = Math.min(1, mover.sp / 7); } vis.update(Math.min(0.1, dt || 0)); }, kick: k => mover.bump(k), toss: () => mover.toss(), grab: () => mover.grab(), mood(e) { vis.set(e); for (let i = 0; i < 20; i++) vis.update(0.05); }, triangles: (shapes[0][0].index.count + shapes[0][1].index.count) / 3, light: (shapes.at(-1)[0].index.count + shapes.at(-1)[1].index.count) / 3,
    wear(tank) { b.chest.add(tank.root); tank.root.scale.setScalar(R.tank.s); tank.root.position.set(0, R.tank.y - R.CH, R.tank.z); return true; }, dispose() { root.removeFromParent(); skel.dispose(); mat.dispose(); hm.dispose(); } };
}
