// A place to stand in for the workbench: a studio, or a small yard with walls and steps, lit like the maps.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
let env = null;
export function stage(R, kind = 'yard') {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(74, R.domElement.width / R.domElement.height, 0.08, 220); env ||= new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(), 0.04).texture; scene.environment = env; scene.environmentIntensity = 0.45;
  scene.background = new THREE.Color(kind === 'studio' ? 0xb9c6cf : 0x8fd0f2); const sun = new THREE.DirectionalLight(0xfff0d8, 2.6); sun.position.set(18, 30, 12); scene.add(sun, new THREE.HemisphereLight(0xcfe8ff, 0xb09870, 1.0));
  if (kind === 'studio') return { scene, camera, sun, solids: [] };
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 90 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
  const solids = [], cols = [0xd9b98a, 0xc98f62, 0x8fb7a8, 0xe0c9a0, 0xb86f50], box = (x, y0, z, w, h, d, c, rot = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color: c, roughness: 0.9 })); m.position.set(x, y0 + h / 2, z); m.rotation.y = rot; m.castShadow = m.receiveShadow = true; scene.add(m); solids.push({ x, z, hx: w / 2, hz: d / 2, y0, y1: y0 + h, rot, wave: 0, t: 'box' }); };
  const cv = document.createElement('canvas'); cv.width = cv.height = 256; const g = cv.getContext('2d'); g.fillStyle = '#d8b88a'; g.fillRect(0, 0, 256, 256); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { g.fillStyle = ['#cfae80', '#dec094', '#d3b284', '#e2c79d'][(i * 3 + j * 5) % 4]; g.fillRect(i * 64 + 2, j * 64 + 2, 60, 60); } const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(20, 20); t.anisotropy = 8;
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(80, 80).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 })); fl.receiveShadow = true; scene.add(fl);
  box(0, 0, -14, 6, 2.2, 3, cols[0]); box(-5, 0, -9, 3, 1.1, 3, cols[1]); box(5.5, 0, -8, 2.4, 1.2, 5, cols[2]); box(9, 0, -16, 6, 5, 6, cols[3]); box(-11, 0, -16, 6, 6.5, 8, cols[4]); box(0, 0, -30, 40, 8, 3, cols[3]); box(-14, 0, 2, 3, 5, 20, cols[0]); box(14, 0, 2, 3, 4, 20, cols[1]); box(0, 0, 15, 30, 4, 3, cols[2]);
  return { scene, camera, sun, solids };
}
export const yardOf = solids => ({ id: 'stage', r: 40, solids, pads: [], stars: [], boxes: [], spawns: [] });
