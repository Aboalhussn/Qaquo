// The page behind pictures.mjs: window.picture(kind, of, n) -> a WebP data address with a clear background, cut to the model and under `most` bytes.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { makeModel } from '../../src/skins/model.js';
const SIZE = { gun: [224, 168], arm: [224, 168], hero: [168, 224], painter: [168, 224], racer: [168, 224] }, YAW = { gun: 1.92, arm: 1.92, hero: Math.PI + 0.42, painter: Math.PI + 0.42, racer: Math.PI + 0.6 }, S = 3;
const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setPixelRatio(1); r.toneMapping = THREE.NeutralToneMapping; r.setClearColor(0, 0);
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(20, 1, 0.01, 200), key = new THREE.DirectionalLight(0xfff0d8, 2.9), rim = new THREE.DirectionalLight(0xcfe0ff, 2); key.position.set(-2.6, 4.2, 5); rim.position.set(3.4, 3.2, -4.5); scene.add(key, rim, new THREE.HemisphereLight(0xe8ecff, 0xb09a90, 1.35)); { const p = new THREE.PMREMGenerator(r); scene.environment = p.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.55; p.dispose(); }
const cv = document.createElement('canvas'), x = cv.getContext('2d', { willReadFrequently: true }), out = document.createElement('canvas'), o = out.getContext('2d');
window.picture = async (kind, of, n, most = 7000) => {
  const m = await makeModel(kind, of, n, { quality: 'high' }), g = new THREE.Group(), [w, h] = SIZE[kind], W = w * S, H = h * S, tall = kind === 'racer' ? 1.55 : 1; g.add(m.root); g.rotation.y = YAW[kind]; scene.add(g); for (let i = 0; i < 70; i++) m.update(1 / 60, {}); g.updateMatrixWorld(true);
  r.setSize(W, H, false); cv.width = W; cv.height = H; cam.aspect = W / H; const mid = new THREE.Vector3(...m.mid).applyAxisAngle(new THREE.Vector3(0, 1, 0), g.rotation.y); let cx = mid.x, cy = mid.y, d = m.span * 6.5, box; const pitch = kind === 'racer' ? 0.3 : 0.1; void tall;
  // as close as it goes, by the picture itself
  for (let pass = 0; pass < 4; pass++) { cam.position.set(cx, cy + Math.sin(pitch) * d, mid.z + Math.cos(pitch) * d); cam.lookAt(cx, cy, mid.z); cam.near = d / 50; cam.far = d * 4; cam.updateProjectionMatrix(); r.render(scene, cam); x.clearRect(0, 0, W, H); x.drawImage(r.domElement, 0, 0); const D = x.getImageData(0, 0, W, H).data; let x0 = W, x1 = 0, y0 = H, y1 = 0; for (let i = 3; i < D.length; i += 4) if (D[i] > 40) { const X = (i >> 2) % W, Y = ((i >> 2) / W) | 0; if (X < x0) x0 = X; if (X > x1) x1 = X; if (Y < y0) y0 = Y; if (Y > y1) y1 = Y; } box = [x0, y0, x1, y1]; if (pass === 3) break;
    const q = (2 * d * Math.tan(10 * Math.PI / 180)) / H; cx += ((x0 + x1) / 2 - W / 2) * q; cy -= ((y0 + y1) / 2 - H / 2) * q; d *= Math.max((x1 - x0) / W, (y1 - y0) / H) / 0.95; }
  out.width = w; out.height = h; o.imageSmoothingQuality = 'high'; o.clearRect(0, 0, w, h); o.drawImage(cv, 0, 0, w, h); g.removeFromParent(); m.dispose(); let url = '', q = 0.86; do { url = out.toDataURL('image/webp', q); q -= 0.06; } while (url.length * 0.75 > most && q > 0.2); return { url, size: Math.round(url.length * 0.75), box };
};
window.ready = true;
