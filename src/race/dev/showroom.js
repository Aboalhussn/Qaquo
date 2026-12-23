// Studio used to judge cars. window.shot(id, view) draws one frame; no loop runs.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const modules = import.meta.glob('../karts/*.js');
const VIEWS = { front34: [-2.7, 1.7, -3.5], back34: [2.7, 1.9, 3.5], side: [4.6, 0.9, 0.0], front: [0, 1.0, -4.6], back: [0, 1.2, 4.6], top: [0.01, 5, 0.3], chase: [0, 2.1, 5.0], face: [-0.75, 1.25, -1.6], hero: [-0.12, 1.12, -1.75], tail: [0.9, 1.35, 2.2] };
export function showroom() {
  const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setPixelRatio(1); r.setSize(innerWidth, innerHeight);
  r.toneMapping = THREE.NeutralToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; document.body.append(r.domElement);
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0xbfe3f7);
  scene.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.55;
  const sun = new THREE.DirectionalLight(0xfff0d8, 2.6); sun.position.set(-4, 7, -3.5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 4; sun.shadow.normalBias = 0.03; sun.shadow.bias = -0.0004;
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, far: 25 }); scene.add(sun, new THREE.HemisphereLight(0xcfeaff, 0xb9a88a, 0.8));
  const floor = new THREE.Mesh(new THREE.CircleGeometry(40, 48), new THREE.MeshStandardMaterial({ color: 0xa9cfe2, roughness: 0.95 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const cam = new THREE.PerspectiveCamera(34, innerWidth / innerHeight, 0.1, 100); let car = null;
  window.shot = async (id, view = 'front34', { quality = 'high', steer = 0, brake = true, aim = null } = {}) => {
    const m = await modules[`../karts/${id}.js`](); if (car) { scene.remove(car.group); car.dispose(); }
    car = m.build({ quality }); car.setSteer(steer); car.setBrake(brake); scene.add(car.group);
    const v = Array.isArray(view) ? view : VIEWS[view]; cam.position.set(...v); cam.lookAt(0, aim ?? (['face', 'hero'].includes(view) ? 1.02 : 0.66), 0); r.render(scene, cam);
    const b = new THREE.Box3().setFromObject(car.group), s = b.getSize(new THREE.Vector3()); let tris = 0, meshes = 0;
    car.group.traverse(o => { if (o.isMesh) { meshes++; tris += o.geometry.index.count / 3; } });
    return { tris, meshes, size: s.toArray().map(x => +x.toFixed(2)), minY: +b.min.y.toFixed(3) };
  };
  window.ready = true;
}
