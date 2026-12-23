// Shared entry point. Only touched when the parts are joined.
import * as THREE from 'three';
import { createWorld } from './world/index.js';
const r = new THREE.WebGLRenderer({ antialias: true }); r.setPixelRatio(Math.min(devicePixelRatio, 2)); document.body.append(r.domElement);
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(65, 1, 0.3, 2600);
const size = () => { r.setSize(innerWidth, innerHeight); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); }; addEventListener('resize', size); size();
const world = await createWorld(scene), T = world.track.data; let s = -20, last = performance.now();
r.setAnimationLoop(now => { const dt = Math.min(0.05, (now - last) / 1000); last = now; s += dt * 25; const a = T.at(s), b = T.at(s + 18); cam.position.set(a.x, a.y + 4, a.z); cam.lookAt(b.x, b.y + 1, b.z); world.update(dt, cam.position); r.render(scene, cam); });
