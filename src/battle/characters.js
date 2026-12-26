// createCharacter(charId, { teamColor, quality, skin }) -> { root, update(dt, s), hand, height, kick(strength), dispose() }
// s = { speed, forward, side, air, aim, fire, reload, out, safe, pitch, hurt, cheer }. forward/side give the direction only. hurt: raise the number (or false -> true) for a flinch.
// parts and act(state) are for what a skin does to somebody who is out (src/skins/ko.js): the state is played instead of the one of update(), { hold: true } stands still, null ends it.
// hand.userData.fore = [x, y, z] may say where the left hand holds the weapon (default [0, 0, -0.21] in front of the grip).
import * as THREE from 'three';
import { Clay } from './chars/build.js';
import { BONES } from './chars/body.js';
import { PEOPLE, ACCENT, SCALE } from './chars/people.js';
import { Mover } from './chars/anim.js';
import { SKINS } from './chars/skins.js';
import { clothMaterial, clock } from './chars/cloth.js';
const IDX = Object.fromEntries(BONES.map((b, i) => [b[0], i])), geos = new Map(), mats = new Map(), rings = new Map(); let ringGeo, starGeo, starMat, made = 0;
const geometry = (id, low, team, dens, skin) => { const k = `${id}|${low}|${dens}|${team}|${skin}`; if (!geos.has(k)) { const c = new Clay(low, IDX, team, dens); c.rich = !!skin; (skin ? SKINS[id][skin - 1][0] : PEOPLE[id])(c); geos.set(k, c.geometry()); } return geos.get(k); };
// people.value > 0: a place whose light swallows people gives them a little light of their own, most at the outline
export const people = { value: 0 };
const LIT = ' { float q = 1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0); totalEmissiveRadiance += uLit * (diffuseColor.rgb * 0.34 + vec3(0.045, 0.04, 0.05) + vec3(1.0, 0.86, 0.8) * q * q * 0.42); }';
function material(low, fresh) {
  if (!fresh && mats.has(low)) return mats.get(low); const m = low ? new THREE.MeshLambertMaterial({ vertexColors: true }) : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0 });
  m.onBeforeCompile = s => { s.uniforms.uLit = people; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float gloss; varying float vGloss;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGloss = gloss;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGloss; uniform float uLit;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(0.95, 0.24, clamp(vGloss, 0.0, 1.0));').replace('#include <emissivemap_fragment>', low ? 'totalEmissiveRadiance += diffuseColor.rgb * (0.13 + step(1.5, vGloss) * 0.7);' + LIT : 'float rimK = 1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0); totalEmissiveRadiance += diffuseColor.rgb * (0.13 + rimK * rimK * rimK * 0.42 * (0.55 + 0.45 * normal.y) + step(1.5, vGloss) * 0.9);' + LIT); };
  m.customProgramCacheKey = () => 'qaquo-person' + low; if (!fresh) mats.set(low, m); return m;
}
function ringMesh(color) {
  if (!ringGeo) { const N = 40, P = [], A = [], I = []; for (const [r, a] of [[0, 0.3], [0.36, 0.22], [0.43, 0.2], [0.445, 1], [0.52, 1], [0.545, 0]]) for (let i = 0; i < N; i++) { const h = (i / N) * Math.PI * 2; P.push(Math.sin(h) * r, 0, Math.cos(h) * r); A.push(1, 1, 1, a); } for (let r = 0; r < 5; r++) for (let i = 0; i < N; i++) { const a = r * N + i, b = r * N + (i + 1) % N; I.push(a, a + N, b, b, a + N, b + N); } ringGeo = new THREE.BufferGeometry(); ringGeo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); ringGeo.setAttribute('color', new THREE.Float32BufferAttribute(A, 4)); ringGeo.setIndex(I); }
  if (!rings.has(color)) rings.set(color, new THREE.MeshBasicMaterial({ color, vertexColors: true, transparent: true, opacity: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, side: THREE.DoubleSide })); const m = new THREE.Mesh(ringGeo, rings.get(color)); m.position.y = 0.035; m.renderOrder = 1; return m;
}
function starMesh() {
  if (!starGeo) { const P = [], C = [], I = [], a = new THREE.Color(0xffd23f), b = new THREE.Color(0xff9a2e); for (let s = 0; s < 5; s++) { const h = (s / 5) * Math.PI * 2, k = s % 2 ? 0.045 : 0.058, cx = Math.sin(h) * 0.27, cz = Math.cos(h) * 0.27, o = P.length / 3; for (const f of [1, -1]) { P.push(cx + Math.sin(h) * 0.018 * f, 0, cz + Math.cos(h) * 0.018 * f); C.push(1, 0.93, 0.55); } for (let i = 0; i < 10; i++) { const q = (i / 10) * Math.PI * 2, r = i % 2 ? k * 0.48 : k, x = Math.sin(q) * r; P.push(cx + Math.cos(h) * x, Math.cos(q) * r, cz - Math.sin(h) * x); const c = i % 2 ? b : a; C.push(c.r, c.g, c.b); } for (let i = 0; i < 10; i++) { const m = o + 2 + i, n = o + 2 + (i + 1) % 10; I.push(o, m, n, o + 1, n, m); } } starGeo = new THREE.BufferGeometry(); starGeo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); starGeo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); starGeo.setIndex(I); starMat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }); }
  const m = new THREE.Mesh(starGeo, starMat); m.visible = false; return m;
}
export function createCharacter(charId = 0, { teamColor = null, quality = 'high', skin = 0 } = {}) {
  const id = ((charId | 0) % PEOPLE.length + PEOPLE.length) % PEOPLE.length, n = SKINS[id][skin - 1] ? skin : 0, low = quality === 'low', geo = geometry(id, low, teamColor ?? ACCENT[id], quality === 'high' ? 0.74 : 0.64, n), root = new THREE.Group(), body = new THREE.Group(), hand = new THREE.Group(), b = {}, list = [];
  for (const [n, par, x, y, z] of BONES) { const o = new THREE.Bone(); o.name = n; o.userData.w = [x, y, z]; if (par) { const q = b[par].userData.w; o.position.set(x - q[0], y - q[1], z - q[2]); b[par].add(o); } else o.position.set(x, y, z); b[n] = o; list.push(o); }
  const mesh = new THREE.SkinnedMesh(geo, n ? clothMaterial(low, id * 10 + n, SKINS[id][n - 1][1], () => material(low, true)) : material(low)); mesh.add(b.hips); mesh.updateMatrixWorld(true); mesh.bind(new THREE.Skeleton(list)); mesh.boundingSphere = geo.boundingSphere.clone(); mesh.boundingBox = geo.boundingBox.clone(); mesh.castShadow = true; mesh.receiveShadow = !low;
  body.scale.setScalar(SCALE[id]); body.add(mesh, hand); root.add(body); const stars = starMesh(); body.add(stars); let ring = null; if (teamColor !== null) { ring = ringMesh(teamColor); root.add(ring); }
  let over = null; const mover = new Mover(b, { root, body, hand, stars, ring, fist: id === 1 ? 1.24 : 1 }, 0.37 * ++made % 5), still = {}; mover.update(0, still);
  return { root, hand, dancer: { mover, id }, height: 1.75 * SCALE[id], update: (dt, s) => { if (n) clock.value = (performance.now() / 1000) % 1000; if (!over?.hold) mover.update(dt, over || s || still); }, parts: { mesh, body, ring, stars, scale: SCALE[id] }, act: o => { over = o; }, kick: k => mover.bump(k), triangles: geo.index.count / 3, dispose() { root.removeFromParent(); mesh.skeleton.dispose(); } };
}
