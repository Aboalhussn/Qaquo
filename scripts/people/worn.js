// The page behind worn.mjs: window.worn('hero' | 'painter' | 'racer', of, n) -> PNG data address. The people come from portraits.js; the karts stand as in src/race/karts/pics (index.js there: renderThumbs).
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import './portraits.js';
import { makeModel } from '../../src/skins/model.js';
const W = 880, H = 840, r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setPixelRatio(1); r.setSize(W, H, false); r.toneMapping = THREE.NeutralToneMapping;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, W / H, 0.1, 40), sun = new THREE.DirectionalLight(0xfff0d8, 2.4); sun.position.set(-3, 6, -4); scene.add(sun, new THREE.HemisphereLight(0xcfeaff, 0xb9a88a, 0.8)); { const p = new THREE.PMREMGenerator(r); scene.environment = p.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.55; p.dispose(); }
const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d', { willReadFrequently: true });
async function racer(of, n) {
  const m = await makeModel('racer', of, n), box = new THREE.Box3(), c = new THREE.Vector3(), q = new THREE.Vector3(); m.kart.setSteer(0.35); m.kart.setBrake?.(false); scene.add(m.root); box.setFromObject(m.root); box.getCenter(c); box.getSize(q);
  const shot = v => { scene.background = new THREE.Color(v, v, v); r.render(scene, cam); g.drawImage(r.domElement, 0, 0); return g.getImageData(0, 0, W, H); };
  let far = Math.max(q.y * 1.02, (q.x * 0.72 + q.z * 0.6) * H / W * 0.98) / (2 * Math.tan(13 * Math.PI / 180)) + 0.45, A; const dir = new THREE.Vector3(-0.58, 0.27, -0.77), up = new THREE.Vector3(), side = new THREE.Vector3();
  for (let pass = 0; pass < 4; pass++) { // the wide shot first, then nothing is cut off and the kart fills the same share of the picture as the ordinary one
    cam.position.copy(c).addScaledVector(dir, far); cam.lookAt(c); const B0 = shot(1); A = shot(0); const D = A.data, E = B0.data; let x0 = W, x1 = 0, y0 = H, y1 = 0;
    for (let i = 0; i < D.length; i += 4) { const a = Math.min(1, Math.max(0, 1 - (E[i + 1] - D[i + 1]) / 255)); if (a > 0.1) { const X = (i >> 2) % W, Y = (i >> 2) / W | 0; x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); } if (a > 0) for (let j = 0; j < 3; j++) D[i + j] = Math.min(255, D[i + j] / a); D[i + 3] = a * 255; }
    if (pass === 3) break; const k = 2 * far * Math.tan(13 * Math.PI / 180) / H; cam.updateMatrixWorld(); side.setFromMatrixColumn(cam.matrixWorld, 0); up.setFromMatrixColumn(cam.matrixWorld, 1); c.addScaledVector(side, ((x0 + x1) / 2 - W / 2) * k).addScaledVector(up, -((y0 + y1) / 2 - H * 0.52) * k); far *= Math.max((x1 - x0) / (W * 0.84), (y1 - y0) / (H * 0.92));
  }
  g.putImageData(A, 0, 0); m.root.removeFromParent(); m.dispose(); return cv.toDataURL('image/png');
}
window.worn = async (kind, of, n) => (kind === 'racer' ? racer(of, n) : window.portrait(kind === 'hero' ? 'war' : 'paint', of, undefined, undefined, n)); window.wornReady = true;
