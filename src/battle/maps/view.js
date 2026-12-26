// Dev page map-view.html: ?map=ziggurat &q=high|low &cam=x,y,z,tx,ty,tz &fov=70 &solids=1 (shows the solids of the plan as wire) &live=1 (turn it with the mouse)
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { getArena } from '../../../shared/battle/arenas.js';
import { createPlace } from './index.js';
import * as sim from '../../../shared/battle/sim.js';
const Q = new URLSearchParams(location.search), quality = Q.get('q') || 'high';
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setPixelRatio(Number(Q.get('pr') || 1)); r.setSize(innerWidth, innerHeight); r.toneMapping = THREE.NeutralToneMapping; r.shadowMap.enabled = true; document.body.append(r.domElement);
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(Number(Q.get('fov') || 70), innerWidth / innerHeight, 0.12, 2600), arena = getArena(Q.get('map') || 'ziggurat');
try {
  const t0 = performance.now(), place = await createPlace(arena, { quality, renderer: r }), built = performance.now() - t0; place.enter(scene);
  if (Q.get('solids')) for (const b of arena.walls) { const m = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(b.hx * 2, b.y1 - b.y0, b.hz * 2)), new THREE.LineBasicMaterial({ color: 0xff00ff })); m.position.set(b.x, (b.y0 + b.y1) / 2, b.z); m.rotation.y = b.rot; scene.add(m); }
  const look = a => { cam.position.set(a[0], a[1], a[2]); cam.lookAt(a[3], a[4], a[5]); if (a[6]) { cam.fov = a[6]; cam.updateProjectionMatrix(); } }, draw = () => { place.update(0.03); r.shadowMap.needsUpdate = true; r.render(scene, cam); return { triangles: r.info.render.triangles, calls: r.info.render.calls }; };
  Object.assign(window, { shot: a => { look(a); draw(); return draw(); }, scene, cam, r, place, arena, sim, THREE, built, draw });
  look((Q.get('cam') || '0,45,45,0,0,0').split(',').map(Number)); draw(); if (Q.get('live')) { const c = new OrbitControls(cam, r.domElement); r.setAnimationLoop(() => { c.update(); draw(); }); } window.ready = true;
} catch (e) { console.error(e); window.failed = String(e.stack || e); }
