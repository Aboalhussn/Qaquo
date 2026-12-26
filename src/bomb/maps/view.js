// Dev page bomb-map.html: ?layout=a|b &q=high|low &cam=x,y,z,tx,ty,tz &fov=75 &left=ms before the bang &solids=1 &live=1 (turn it with the mouse)
import '../../net/lobby.css';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { getYard } from '../../../shared/bomb/map.js';
import { shape } from '../../../shared/bomb/config.js';
import { createPlace } from './index.js';
import { createStar, createBox } from '../props.js';
const Q = new URLSearchParams(location.search), quality = Q.get('q') || 'high', r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setPixelRatio(Number(Q.get('pr') || 1)); r.setSize(innerWidth, innerHeight); r.toneMapping = THREE.NeutralToneMapping; r.shadowMap.enabled = true; document.body.append(r.domElement);
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(Number(Q.get('fov') || 75), innerWidth / innerHeight, 0.05, 1200), yard = getYard(Q.get('map') || 'garage', Q.get('layout') || 'a');
try {
  await document.fonts.load('900 60px Cairo', 'كراج').catch(() => {}); const t0 = performance.now(), place = await createPlace(yard, { quality, renderer: r }), built = performance.now() - t0; place.enter(scene); await new Promise(f => setTimeout(f, 50));
  const props = []; if (!Q.has('bare')) for (const [k, make] of [['stars', createStar], ['boxes', createBox]]) for (const s of yard[k]) { const o = make({ quality }); o.root.position.set(s.x, s.y, s.z); scene.add(o.root); props.push(Object.assign(o, { wave: s.wave })); }
  if (Q.get('solids')) for (const b of yard.solids) { const m = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(b.hx * 2, b.y1 - b.y0, b.hz * 2)), new THREE.LineBasicMaterial({ color: 0xff00ff })); m.position.set(b.x, (b.y0 + b.y1) / 2, b.z); m.rotation.y = b.rot; scene.add(m); }
  let left = Q.has('left') ? Number(Q.get('left')) : null; const step = (dt, l = left) => { left = l; const sh = l === null ? null : shape(l, yard.r); place.update(dt, { t: 0, left: l, shape: sh, camera: cam }); for (const o of props) { o.update(dt); o.root.visible = !(sh && o.wave && o.wave <= sh.fallen); } }, look = a => { cam.position.set(a[0], a[1], a[2]); cam.lookAt(a[3], a[4], a[5]); cam.fov = a[6] || 75; cam.updateProjectionMatrix(); };
  const draw = () => { r.shadowMap.needsUpdate = true; r.info.autoReset = false; r.info.reset(); r.render(scene, cam); return { triangles: r.info.render.triangles, calls: r.info.render.calls }; };
  Object.assign(window, { step, draw, look, shot: (a, l) => { look(a); step(0.03, l === undefined ? left : l); return draw(); }, scene, cam, r, place, yard, THREE, built, props });
  look((Q.get('cam') || '14,14,22,0,2,0').split(',').map(Number)); step(0.03); draw(); if (Q.get('live')) { const c = new OrbitControls(cam, r.domElement); let was = 0; r.setAnimationLoop(t => { c.update(); step(Math.min(0.1, (t - was) / 1000), left === null ? null : left > 0 ? left - (t - was) : 21000); was = t; draw(); }); } window.ready = true;
} catch (e) { console.error(e); window.failed = String(e.stack || e); }
