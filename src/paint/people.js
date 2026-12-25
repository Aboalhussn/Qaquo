// The four painters. createPainter(id, { teamColor, quality }) -> { root, update(dt, s), hand, height, kick(strength), toss() (a bomb with the free hand), grab() (after arm.update: the left hand follows the shaft), wear(tank), triangles, dispose() }, the same members as createCharacter of the war mode.
// s = { speed, forward, side, air, aim, fire, out, safe, pitch, hurt, cheer } and for paint: roll (the drum is on the floor), charge 0..1 (wind-up). How a weapon is held comes from its name ('paintarm:roller').
// createHands(id, { teamColor, quality }) -> { root, hold(arm), update(dt, { fire, roll, charge, speed, air }), dispose() }: both forearms for the first person view; the grip is the origin of root, forward -Z.
// painterFace(id) -> a small drawn head for the HUD and the menus.
import * as THREE from 'three';
import { PAINTERS } from '../../shared/paint/config.js';
import { Clay } from './people/clay.js';
import { CAST, rigs, heads } from './people/cast.js';
import { occluders, GRIP } from './people/wear.js';
import { material } from './people/look.js';
import { headGeometry, Visage } from './people/visage.js';
import { PERSON } from './people/persons.js';
import { Mover, HOLD } from './people/anim.js';
export { painterFace } from './people/faces.js';
const geos = new Map(), atlases = new Map(), css = n => '#' + n.toString(16).padStart(6, '0'), idOf = c => ((c | 0) % PAINTERS.length + PAINTERS.length) % PAINTERS.length; let made = 0; const LOD_AT = 7;
const geometry = (id, low, team) => { const k = `${id}|${low}|${team}`; if (!geos.has(k)) { const R = rigs[id], M = new Clay({ low, bones: R.idx, team, occ: occluders(R) }); CAST[id].build(M, R, heads[id]); geos.set(k, M.geometry()); } return geos.get(k); };
// the badge on the clothes. Clear pixels keep its light colour, so edges stay clean when it is small.
function atlas(id, team, low, N = low ? 128 : 256) {
  const k = `${id}|${team}|${N}`; if (atlases.has(k)) return atlases.get(k); const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d', { willReadFrequently: true }), data = new Uint8Array(N * N * 4); CAST[id].badge(g, N, css(team)); const px = g.getImageData(0, 0, N, N).data;
  for (let r = 0; r < N; r++) for (let q = 0; q < N; q++) { const s = (r * N + q) * 4, d = ((N - 1 - r) * N + q) * 4, a = px[s + 3]; if (a < 6) data.set([0xf6, 0xf2, 0xea, 0], d); else data.set([px[s], px[s + 1], px[s + 2], a], d); }
  const t = new THREE.DataTexture(data, N, N); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = low ? 1 : 4; t.needsUpdate = true; atlases.set(k, t); return t;
}
let ringGeo = null; const rings = new Map();
function ringMesh(color) { ringGeo ||= new THREE.RingGeometry(0.44, 0.52, 40).rotateX(-Math.PI / 2); if (!rings.has(color)) rings.set(color, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); const m = new THREE.Mesh(ringGeo, rings.get(color)); m.position.y = 0.035; m.renderOrder = 1; return m; }
export function createPainter(charId = 0, { teamColor = null, quality = 'high', ring: wantRing = true } = {}) {
  const id = idOf(charId), C = CAST[id], R = rigs[id], low = quality === 'low', team = teamColor ?? C.accent, geo = geometry(id, low, team), mat = material(atlas(id, team, low), team, low, id), root = new THREE.Group(), body = new THREE.Group(), hand = new THREE.Group(), b = {}, list = []; root.name = 'painter:' + PAINTERS[id].key;
  for (const [n, par, x, y, z] of R.bones) { const o = new THREE.Bone(); o.name = n; o.userData.w = [x, y, z]; if (par) { const q = b[par].userData.w; o.position.set(x - q[0], y - q[1], z - q[2]); b[par].add(o); } else o.position.set(x, y, z); b[n] = o; list.push(o); }
  const mesh = new THREE.SkinnedMesh(geo, mat); mesh.add(b.hips); mesh.updateMatrixWorld(true); mesh.bind(new THREE.Skeleton(list)); mesh.boundingSphere = geo.boundingSphere.clone(); mesh.boundingBox = geo.boundingBox.clone(); mesh.castShadow = true; mesh.receiveShadow = !low;
  // the head: a fine one near the camera, a light one far away
  const key = PAINTERS[id].key, who = PERSON[key], hg = low ? [headGeometry(key, heads[id], true, team)] : [headGeometry(key, heads[id], false, team), headGeometry(key, heads[id], true, team)], hm = material(null, team, low, id, { ...hg[0].userData.eye, iris: who.iris, root: who.root === 'T' ? new THREE.Color(team).multiplyScalar(0.28) : who.root ?? 0x2c2026, irisR: who.irisR, pupil: who.pupil }), hs = hg.map(g => { const m = new THREE.Mesh(g, hm); m.castShadow = true; m.receiveShadow = !low; return m; }), vis = new Visage(hs, hm.userData.u.uLook.value); if (low) b.head.add(hs[0]); else { const lod = new THREE.LOD(); lod.addLevel(hs[0], 0); lod.addLevel(hs[1], LOD_AT, 0.1); b.head.add(lod); }
  body.scale.setScalar(R.scale); body.add(mesh, hand); root.add(body); let ring = null; if (teamColor !== null && wantRing) { ring = ringMesh(team); root.add(ring); }
  const face = e => vis.set(e);
  const mover = new Mover(b, { root, body, hand, ring, face, fist: C.fist || 1.08 }, 0.37 * ++made % 5, R), still = {}; mover.update(0, still); vis.update(0);
  return { root, hand, height: 1.78 * R.scale, update: (dt, s) => { mover.update(dt, s || still); vis.update(Math.min(0.1, dt || 0)); }, kick: k => mover.bump(k), toss: () => mover.toss(), grab: () => mover.grab(), mood(e) { vis.set(e); for (let i = 0; i < 20; i++) vis.update(0.05); }, triangles: (geo.index.count + hg[0].index.count) / 3, head: hg.map(g => g.index.count / 3),
    wear(tank) { b.chest.add(tank.root); tank.root.position.set(0, R.SH[1] - 0.115 - R.CH, C.back ?? 0.158); return true; }, dispose() { root.removeFromParent(); mesh.skeleton.dispose(); mat.dispose(); hm.dispose(); } };
}

// ---- first person: the same sleeves and hands, on two free arms
const hands = new Map(), H1 = new THREE.Euler(), M0 = new THREE.Matrix4(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), P = new THREE.Vector3(), W = new THREE.Vector3(), ELBOW = [new THREE.Vector3(0.13, -0.2, 0.3), new THREE.Vector3(-0.2, -0.2, 0.2)];
const qR = new THREE.Quaternion().setFromEuler(H1.set(1.25, 0, 0)), qL = new THREE.Quaternion().setFromEuler(H1.set(0, 0, 1.15)).multiply(new THREE.Quaternion().setFromEuler(H1.set(1.4, 0, 0)));
function handGeometry(id, low, team) {
  const k = `${id}|${low}|${team}`; if (hands.has(k)) return hands.get(k); const R = rigs[id], M = new Clay({ low, bones: R.idx, team, occ: [] }), top = R.elbow + 0.16;
  M.dense = true; M.only = (pos, tri, o) => (/^arm[RL]/.test(o.part || '') ? tri.filter(t => pos[t[0] * 3 + 1] < top && pos[t[1] * 3 + 1] < top && pos[t[2] * 3 + 1] < top) : null); CAST[id].build(M, R, heads[id]); const g = M.geometry(); hands.set(k, g); return g;
}
export function createHands(charId = 0, { teamColor = null, quality = 'high' } = {}) {
  const id = idOf(charId), C = CAST[id], R = rigs[id], low = quality === 'low', team = teamColor ?? C.accent, geo = handGeometry(id, low, team), mat = material(atlas(id, team, low), team, low, id), root = new THREE.Group(), rig = new THREE.Group(), b = {}, list = []; root.name = 'hands:' + PAINTERS[id].key; root.add(rig);
  for (const [n, , x, y, z] of R.bones) { const o = new THREE.Bone(); o.position.set(x, y, z); b[n] = o; list.push(o); } const mesh = new THREE.SkinnedMesh(geo, mat); for (const o of list) mesh.add(o); mesh.updateMatrixWorld(true); mesh.bind(new THREE.Skeleton(list)); mesh.frustumCulled = false; mesh.receiveShadow = !low; rig.add(mesh);
  let arm = null, t = 0, kick = 0, kv = 0, was = false, step = 0, sp = 0, air = 0, roll = 0, wind = 0, throwT = 9; const K = C.fist || 1.08, up = R.ELB;
  const place = (S, i, q, grip, side) => { // hand closed round `grip`, forearm towards the elbow outside the picture
    const h = b['hand' + S], f = b['fore' + S], a = b['arm' + S]; h.quaternion.copy(q); P.set(-side * GRIP[0] * K, GRIP[1] * K, 0).applyQuaternion(q); h.position.copy(grip).sub(P); Y.copy(ELBOW[i]); if (i && arm && HOLD[arm.root.name.slice(9)] === 1) Y.set(-0.17, -0.3, 0.42); Y.normalize(); X.set(1, 0, 0).applyQuaternion(q); Z.crossVectors(X, Y).normalize(); X.crossVectors(Y, Z); M0.makeBasis(X, Y, Z); f.quaternion.setFromRotationMatrix(M0); const long = i && arm && HOLD[arm.root.name.slice(9)] === 1 ? 2.3 : 1; f.scale.y = a.scale.y = long; /* the far hand on a shaft: the sleeve goes on until it leaves the picture */ f.position.copy(h.position).addScaledVector(Y, R.WR * long); a.quaternion.copy(f.quaternion); a.position.copy(f.position).addScaledVector(Y, up * long); };
  const api = { root, rig, triangles: geo.index.count / 3, hold(a) { if (arm && arm !== a && arm.root.parent === rig) arm.root.removeFromParent(); arm = a; if (a) { rig.add(a.root); a.root.visible = true; a.root.position.set(0, 0, 0); a.root.quaternion.identity(); } api.update(0, {}); },
    update(dt, s = {}) {
      dt = Math.min(0.1, dt || 0); t += dt; const k = r => 1 - Math.exp(-r * dt), kind = arm ? HOLD[arm.root.name.slice(9)] ?? 0 : 0; if (s.fire && !was) { kv += 5; throwT = 0; } else if (s.fire && !kind) kv += dt * 16; was = !!s.fire; throwT += dt; for (let n = Math.ceil(dt * 70), h = dt / n; n > 0; n--) { kv += (-kick * 380 - kv * 24) * h; kick += kv * h; } sp += ((s.air ? 0 : s.speed || 0) - sp) * k(10); air += ((s.air ? 1 : 0) - air) * k(9); roll += ((s.roll ? 1 : 0) - roll) * k(12); wind += ((kind ? s.charge || 0 : 0) - wind) * k(18); step += dt * (4 + sp * 1.25);
      const run = Math.min(1, sp / 6), fling = kind && throwT < 0.42 ? Math.sin((throwT / 0.42) * Math.PI) : 0; rig.position.set(Math.cos(step) * 0.004 * run, -Math.abs(Math.sin(step)) * 0.005 * run + Math.sin(t * 1.7) * 0.0025 * (1 - run) + air * 0.018 - roll * 0.05 + wind * 0.07, kick * 0.04 + roll * -0.03 - fling * 0.1); rig.rotation.set(kick * 0.06 - air * 0.05 + (kind === 2 ? wind * -0.3 + fling * 0.35 : 0), Math.cos(step) * 0.012 * run, Math.cos(step) * 0.02 * run);
      W.set(0, 0, 0); place('R', 0, qR, W, 1); const f = arm?.fore; W.set(f ? f[0] : 0, f ? f[1] : -0.005, f ? f[2] : -0.21); place('L', 1, qL, W, -1);
    },
    dispose() { root.removeFromParent(); mesh.skeleton.dispose(); mat.dispose(); } };
  api.update(0); return api;
}
