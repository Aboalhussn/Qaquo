// Dev page paint-view.html: ?map=marsa &q=high|low &cam=x,y,z,tx,ty,tz &paint=0|1 &top=0..1 &own=0|1 &fov=70 &live=1 (keeps running and painting)
import * as THREE from 'three';
import '../../net/lobby.css';
import { createArena, loadPlace } from '../arena.js';
import { mapOf } from '../../../shared/paint/map.js';
import { roundDrop, packDrop, DROP } from '../../../shared/paint/grid.js';
import { topAt } from '../../../shared/paint/map.js';
import { rng } from './textures.js';
const u = new URLSearchParams(location.search), low = u.get('q') === 'low', num = (k, d) => u.has(k) ? +u.get(k) : d;
// A match that looks played: both teams walk their ways, spray to the sides, leave gaps, and meet in the middle.
const WAYS = [[[0, 38], [0, 30], [0, 20], [-1, 12], [-7, 6], [-9, -2]], [[-10, 42], [-14, 36], [-10, 26], [-9, 20], [-16, 18], [-17, 8], [-15, 1]], [[-22, 44], [-22, 38], [-22, 30], [-20, 20], [-23, 15], [-22, 7], [-16, -3]], [[8, 42], [14, 38], [14, 30], [15, 22], [15, 14], [15, 9], [16, 5]], [[4, 34], [8, 27], [3, 26], [2, 17], [6, 14], [9, 8], [6, 5]], [[-4, 36], [-14, 31], [-5, 27], [-3, 13], [2, 11], [0, 6]], [[12, 45], [4, 37], [-6, 45], [-16, 45], [-16, 26]], [[-12, 14], [-6, 17], [0, 14], [10, 15], [10, 22]]];
export function pretend(map, paint, share = 1) {
  const r = rng(31), top = (x, z) => { let y = -9; for (const s of map.solids) if (s.paint && x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1) y = Math.max(y, topAt(s, x, z)); return y; }, put = (x, z, R, team, dy = 0.05) => { const y = top(x, z); if (y > -3) paint(roundDrop({ x, y: y + dy, z, r: R, team, seed: r() * 128 | 0 })); };
  const steps = []; for (const team of [0, 1]) for (const way of WAYS) for (let i = 1; i < way.length; i++) { const [ax, az] = way[i - 1], [bx, bz] = way[i], l = Math.hypot(bx - ax, bz - az); for (let d = 0; d < l; d += 0.55) steps.push([ax + (bx - ax) * d / l, az + (bz - az) * d / l, team, (i + d / l) / way.length, (bx - ax) / l, (bz - az) / l]); }
  steps.sort((a, b) => a[3] - b[3]); for (const [x, z, team, t, ux, uz] of steps) { if (t > share) break; const k = team ? -1 : 1, o = (r() + r() - 1) * 3.4, a = r() * 1.2 - 0.6, R = 0.7 + r() * 0.65; put((x - uz * o + ux * a) * k, (z + ux * o + uz * a) * k, R, team); if (r() < 0.04) put((x + (r() - 0.5) * 7) * k, (z + (r() - 0.5) * 7) * k, 1.7 + r() * 1.1, team); }
  // splashes on walls and a few raids into the other half
  for (const s of map.solids) if (s.paint && s.kind !== 'floor' && s.kind !== 'ramp') for (let i = 0; i < 5; i++) { const team = Math.abs(s.z0 + s.z1) < 6 ? (r() < 0.5 ? 0 : 1) : (s.z0 + s.z1 > 0) === (r() < 0.8) ? 0 : 1, side = r() * 4 | 0, y = s.y0 + (s.y1 - s.y0) * (0.2 + r() * 0.9), x = side < 2 ? s.x0 + r() * (s.x1 - s.x0) : side === 2 ? s.x0 - 0.05 : s.x1 + 0.05, z = side > 1 ? s.z0 + r() * (s.z1 - s.z0) : side ? s.z1 + 0.05 : s.z0 - 0.05; paint(roundDrop({ x, y, z, r: 0.75 + r() * 0.6, team, seed: r() * 128 | 0 })); }
  for (const [x, z, team, n] of [[-20, 17, 1, 14], [6, 12.8, 1, 12], [20, -17, 0, 14], [-7, -14, 0, 14], [13, -3, 1, 12], [-12, 9, 1, 9], [12, -9, 0, 9]]) for (let i = 0; i < n; i++) put(x + (r() - 0.5) * 6, z + (r() - 0.5) * 6, 0.8 + r() * 0.8, team);
}
if (location.pathname.includes('paint-view')) {
  const R = new THREE.WebGLRenderer({ antialias: !low, preserveDrawingBuffer: true }); R.setPixelRatio(1); R.toneMapping = THREE.NeutralToneMapping; R.shadowMap.enabled = true; document.body.prepend(R.domElement); R.debug.checkShaderErrors = true;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(70, 1, 0.2, 2600), map = mapOf(u.get('map')), look = await loadPlace(map.id), t0 = performance.now(), A = createArena({ quality: low ? 'low' : 'high', renderer: R, map, look }), built = performance.now() - t0; scene.add(A.root); A.apply(scene); A.setOwn(num('own', 0));
  const size = () => { R.setSize(innerWidth, innerHeight); cam.aspect = innerWidth / innerHeight; }; addEventListener('resize', size); size();
  const paint = d => { const b = new Uint8Array(DROP); packDrop(new DataView(b.buffer), 0, d); A.addDrops(b); };
  if (u.get('paint') !== '0') pretend(A.map, paint, num('share', 1)); 
  const draw = (c = u.get('cam'), top = num('top', 0), dt = 0.2) => { const v = (c || '0,5.6,46.4,0,3.2,20').split(',').map(Number); cam.fov = num('fov', 70); cam.position.set(v[0], v[1], v[2]); cam.lookAt(v[3], v[4], v[5]); cam.updateProjectionMatrix(); if (top) A.overview(cam, top); A.update(dt, cam); R.render(scene, cam); return { calls: R.info.render.calls, tris: R.info.render.triangles }; };
  window.arena = A; window.view = { draw, paint, R, scene, cam, built, THREE, A }; document.fonts.ready.then(() => { draw(); draw(); window.ready = true; if (u.has('live')) R.setAnimationLoop(() => draw(undefined, undefined, 1 / 60)); });
}
