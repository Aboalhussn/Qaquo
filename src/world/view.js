// Viewer for building the world. ?track=marsh (a race track instead of the island) ?only=forest&q=high&cam=x,y,z,tx,ty,tz | &s=metres&d=0&up=4&back=9 (chase view along the road) | &top=x,z,height
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createWorld } from './index.js';
const Q = new URLSearchParams(location.search), quality = Q.get('q') || 'high';
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setPixelRatio(Number(Q.get('pr') || Math.min(devicePixelRatio, 2))); r.setSize(innerWidth, innerHeight); document.body.append(r.domElement);
r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.0; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(Number(Q.get('fov') || 60), innerWidth / innerHeight, 0.3, 2600);
try {
  const w = await createWorld(scene, { quality, renderer: r, only: Q.get('only')?.split(',') || null, track: Q.get('track') || undefined }), look = new THREE.Vector3();
  const place = str => { const p = new URLSearchParams(str); if (p.get('cam')) { const a = p.get('cam').split(',').map(Number); cam.position.set(a[0], a[1], a[2]); look.set(a[3], a[4], a[5]); } else if (p.get('top')) { const [x, z, h] = p.get('top').split(',').map(Number); cam.position.set(x, h, z + h * 0.45); look.set(x, 0, z); } else { const s = Number(p.get('s') || -20), d = Number(p.get('d') || 0), T = w.track.data, a = T.at(s - Number(p.get('back') || 9), d), b = T.at(s + 14, d); cam.position.set(a.x, a.y + Number(p.get('up') || 4), a.z); look.set(b.x, b.y + 1.4, b.z); } cam.lookAt(look); if (scene.fog) { const f = scene.fog; f.was ??= [f.near, f.far]; [f.near, f.far] = p.get('top') || p.has('clear') ? [5000, 9000] : f.was; } };
  const draw = () => { const f = cam.position.clone().lerp(look, Math.min(1, 45 / cam.position.distanceTo(look))); w.update(0.016, f); r.render(scene, cam); return { triangles: r.info.render.triangles, calls: r.info.render.calls }; };
  window.shot = str => { const t = new URLSearchParams(str).get('t'); if (t) window.moversAt?.(Number(t)); place(str); draw(); return draw(); };
  window.stats = () => { const o = {}; const count = g => { let t = 0, m = 0; g.traverse(n => { if (n.geometry) { m++; const k = (n.geometry.index ? n.geometry.index.count : n.geometry.attributes.position.count) / 3; t += k * (n.isInstancedMesh ? n.count : 1); } }); return { triangles: Math.round(t), meshes: m }; }; for (const [id, g] of Object.entries(w.areas)) o[id] = { ...count(g), walls: w.walls.length, spots: w.spots.length }; o.all = count(w.root); return o; };
  place(location.search); draw(); window.ready = true; window.world = w;
  if (w.moverModel) { const { createMoverViews } = await import('../race/render/moverViews.js'); const mv = createMoverViews({ scene, env: { movers: w.movers }, world: w, quality }); window.moversAt = t => mv.update(t, 0.016); mv.update(Number(Q.get('t') || 4), 0.016); draw(); }
  if (!Q.get('still')) { const c = new OrbitControls(cam, r.domElement); c.target.copy(look); r.setAnimationLoop(() => { c.update(); draw(); }); }
} catch (e) { console.error(e); window.failed = String(e.stack || e); }
addEventListener('resize', () => { r.setSize(innerWidth, innerHeight); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); });
