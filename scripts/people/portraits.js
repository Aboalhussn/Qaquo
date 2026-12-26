// Dev page portraits.html: the people of the war, the paint and the bomb mode as cut-out pictures for the choosing pages (src/app/people/<kind>/<key>.webp, 480 x 600).
// window.portrait('war' | 'paint' | 'bomb', index) -> PNG data address. Save them as WebP, quality 86. window.face(index): the head of a toy, 96 x 96, for lists (people/bomb-face).
import * as THREE from 'three';
import { createCharacter } from '../../src/battle/characters.js';
import { createWeapon } from '../../src/battle/weapons.js';
import { createPainter } from '../../src/paint/people.js';
import { createArm, createTank } from '../../src/paint/arms.js';
import { createToy } from '../../src/bomb/cast/index.js';
import { TOYS } from '../../shared/bomb/cast.js';
import { CHARACTERS } from '../../shared/battle/config.js';
import { PAINTERS, TEAMS } from '../../shared/paint/config.js';
const W = 480, H = 600, r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setPixelRatio(2); r.setSize(W, H, false); r.toneMapping = THREE.NeutralToneMapping; r.shadowMap.enabled = true;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(20, W / H, 0.05, 60), sun = new THREE.DirectionalLight(0xfff0d8, 3); sun.position.set(-3.5, 5, 4.5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = 0.02; Object.assign(sun.shadow.camera, { left: -2, right: 2, top: 2.6, bottom: -1, near: 0.5, far: 20 });
const rim = new THREE.DirectionalLight(0xcfe0ff, 1.5); rim.position.set(3, 3, -4); scene.add(sun, rim, new THREE.HemisphereLight(0xe3edff, 0xc0a890, 1.25));
const ARMED = { war: [5, 1, 6, 3, 2, 9], paint: [0, 2, 3, 5] };
const POSE = Array.from({ length: 6 }, () => [165, {}, 60]), FACE = [[0.5, 0.2, 0.5], [0.5, 0.2, 0.5], [0.5, 0.2, 0.5], [0.5, 0.2, 0.6], [0.5, 0.2, 0.5], [0.5, 0.2, 0.5]]; // a toy's turn, what it does and after how many frames; the middle of the head in its picture and the size of the square, in widths
window.portrait = (kind, i, yaw = 155, pose = POSE[i], skin = 0) => { // skin: 1 to 3 = dressed, for people/worn (worn.mjs)
  const toy = kind === 'bomb', c = toy ? createToy(i, { quality: 'high', seed: 2 }) : kind === 'war' ? createCharacter(i, { quality: 'high', skin }) : createPainter(i, { teamColor: TEAMS[0].color, quality: 'high', ring: false, seed: i + 1, skin }), w = ARMED[kind]?.[i], g = new THREE.Group(); let arm;
  if (toy) yaw = pose[0]; else if (kind === 'war') c.hand.add(createWeapon(w).root); else { arm = createArm(w, TEAMS[0].color, { quality: 'high' }); c.hand.add(arm.root); c.hand.userData.fore = arm.fore; const t = createTank(TEAMS[0].color, { quality: 'high' }); t.level(0.75); c.wear(t); }
  g.add(c.root); g.rotation.y = yaw * Math.PI / 180; scene.add(g); for (let k = 0; k < (toy ? pose[2] : 80); k++) c.update(1 / 60, toy ? pose[1] : {}); g.updateMatrixWorld(true); arm?.update(1 / 60, { fire: false, tank: 0.75, ground: 0, yaw: 0 });
  // fit by the picture itself: a wide shot first, then as close as it goes
  const cv = document.createElement('canvas'); cv.width = W * 2; cv.height = H * 2; const x = cv.getContext('2d', { willReadFrequently: true }), snap = v => { scene.background = new THREE.Color(v, v, v); r.render(scene, cam); x.drawImage(r.domElement, 0, 0); return x.getImageData(0, 0, W * 2, H * 2); };
  let cx = 0, cy = 0.95, d = 11, out; for (let pass = 0; pass < 3; pass++) {
    cam.position.set(cx, cy + 0.3, d); cam.lookAt(cx, cy, 0); const A = snap(0), B = snap(1), D = A.data, E = B.data; let x0 = 1e9, x1 = 0, y0 = 1e9, y1 = 0; out = A;
    for (let q = 0; q < D.length; q += 4) { const a = Math.min(1, Math.max(0, 1 - (E[q + 1] - D[q + 1]) / 255)); if (a > 0.1) { const X = q / 4 % (W * 2), Y = q / 4 / (W * 2) | 0; x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); } if (a > 0) for (let j = 0; j < 3; j++) D[q + j] = Math.min(255, D[q + j] / a); D[q + 3] = a * 255; }
    if (pass === 2) break; const m = 2 * d * Math.tan(10 * Math.PI / 180) / (H * 2); cx += ((x0 + x1) / 2 - W) * m; cy -= ((y0 + y1) / 2 - H) * m; d *= Math.max((x1 - x0) / (W * 2), (y1 - y0) / (H * 2)) / 0.97;
  }
  x.putImageData(out, 0, 0); g.removeFromParent(); c.dispose(); return cv.toDataURL('image/png');
};
window.face = async i => { const p = new Image(); p.src = window.portrait('bomb', i); await p.decode(); const [x, y, s] = FACE[i], a = p.width, c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(p, (x - s / 2) * a, y * p.height - s * a / 2, s * a, s * a, 0, 0, 96, 96); return c.toDataURL('image/png'); };
window.lost = i => window.portrait('bomb', i, 0, [165, { lost: true }, 120]); // for the results: people/bomb-out, 240 x 300
window.KEYS = { bomb: TOYS.map(c => c.key), war: CHARACTERS.map(c => c.key), paint: PAINTERS.map(c => c.key) }; window.ready = true;
