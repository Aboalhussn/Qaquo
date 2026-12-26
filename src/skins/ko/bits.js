// The small things of all knock-out effects in one draw call: feathers, notes, drops, sparks, puffs of dust ... Every one is a card that the graphics card moves by
// itself; add = 1 gives light, 0 paint. They fall and slow down, or (whirl) go round the middle of the effect, or lie flat on the ground.
import * as THREE from 'three';
export const BIT = { dot: 0, spark: 1, feather: 2, rose: 3, chip: 4, puff: 5, flake: 6, note: 7, drop: 8, hex: 9, bee: 10, moon: 11, strip: 12, curl: 13, ring: 14, tuft: 15 };
let sheet;
function draw() { // 4 x 4 pictures of 128
  if (sheet) return sheet; const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), P = (pts, f) => { g.beginPath(); pts.forEach(p => g.lineTo(...p)); g.closePath(); g.fillStyle = f; g.fill(); }, D = (x, y, r, f, ry = r, a = 0) => { g.beginPath(); g.ellipse(x, y, r, ry, a, 0, 7); g.fillStyle = f; g.fill(); }, L = (pts, w, f) => { g.beginPath(); pts.forEach(p => g.lineTo(...p)); g.lineWidth = w; g.strokeStyle = f; g.stroke(); };
  const list = [
    () => { const q = g.createRadialGradient(0, 0, 0, 0, 0, 60); q.addColorStop(0, '#fff'); q.addColorStop(0.28, 'rgba(255,255,255,.75)'); q.addColorStop(1, 'rgba(255,255,255,0)'); D(0, 0, 60, q); },
    () => { const q = []; for (let i = 0; i < 8; i++) { const r = i % 2 ? 11 : 58; q.push([Math.cos(i * Math.PI / 4) * r, Math.sin(i * Math.PI / 4) * r]); } P(q, '#fff'); },
    () => { g.beginPath(); g.moveTo(0, 58); g.bezierCurveTo(-34, 24, -30, -30, 6, -58); g.bezierCurveTo(34, -24, 30, 26, 0, 58); g.fillStyle = '#fff'; g.fill(); g.beginPath(); g.moveTo(0, 58); g.bezierCurveTo(-34, 24, -30, -30, 6, -58); g.lineTo(0, 58); g.fillStyle = '#c9c9c9'; g.fill(); L([[0, 62], [1, 10], [5, -50]], 3.5, '#8d8d8d'); for (const [y, s] of [[-8, 1], [18, -1], [30, 1]]) P([[0, y + 8], [s * 34, y - 12], [s * 34, y - 4]], '#0000'); },
    () => { for (let i = 0; i < 10; i++) { g.rotate(Math.PI / 5); D(0, -36, 11, '#fff', 20); L([[0, -20], [0, -50]], 2, '#d8d2c0'); } D(0, 0, 17, '#ffc232'); D(-3, -3, 9, '#ffe08a'); },
    () => { P([[-40, -18], [-8, -46], [38, -30], [46, 14], [10, 44], [-36, 30]], '#cfcfcf'); P([[-40, -18], [-8, -46], [38, -30], [4, -8]], '#fff'); P([[4, -8], [46, 14], [10, 44], [-36, 30]], '#9a9a9a'); },
    () => { for (const [x, y, r] of [[-22, 12, 32], [20, 14, 34], [0, -14, 36], [26, -14, 24], [-28, -14, 22]]) D(x, y, r, '#dcdcdc'); for (const [x, y, r] of [[-22, 4, 24], [16, 4, 26], [-2, -20, 26]]) D(x, y, r, '#fff'); },
    () => { for (let i = 0; i < 6; i++) { g.rotate(Math.PI / 3); L([[0, 0], [0, -56]], 7, '#fff'); L([[-15, -48], [0, -34], [15, -48]], 6, '#fff'); L([[-10, -28], [0, -18], [10, -28]], 5, '#fff'); } },
    () => { D(-24, 36, 19, '#fff', 14, -0.4); D(28, 26, 19, '#fff', 14, -0.4); L([[-8, 34], [-8, -40], [44, -50], [44, 24]], 8, '#fff'); L([[-8, -36], [44, -46]], 17, '#fff'); },
    () => { g.beginPath(); g.moveTo(0, -56); g.bezierCurveTo(10, -20, 38, 0, 36, 24); g.arc(0, 24, 36, 0, Math.PI); g.bezierCurveTo(-38, 0, -10, -20, 0, -56); g.fillStyle = '#e6e6e6'; g.fill(); D(-12, 22, 9, '#fff', 16, 0.3); D(12, 40, 14, '#c8c8c8', 7, -0.4); },
    () => { const h = r => Array.from({ length: 6 }, (_, i) => [Math.cos(i * Math.PI / 3) * r, Math.sin(i * Math.PI / 3) * r]); P(h(56), '#fff'); P(h(42), '#b0701a'); P(h(34), '#ffd257'); },
    () => { D(-16, -30, 26, '#e8f8ff', 13, 0.7); D(14, -32, 26, '#ffffff', 13, -0.7); D(0, 8, 42, '#ffc21f', 27); g.save(); g.beginPath(); g.ellipse(0, 8, 42, 27, 0, 0, 7); g.clip(); g.fillStyle = '#2a1608'; for (const x of [-12, 8, 28]) g.fillRect(x, -30, 10, 80); g.restore(); D(-34, 4, 15, '#2a1608'); D(-39, 0, 4, '#fff'); P([[40, 2], [56, 8], [40, 15]], '#2a1608'); },
    () => { g.beginPath(); g.arc(0, 0, 54, 0.6, 5.7); g.arc(26, 0, 42, 5.15, 1.13, true); g.fillStyle = '#fff'; g.fill(); },
    () => { g.beginPath(); for (let i = 0; i <= 20; i++) g.lineTo(-56 + i * 5.6, Math.sin(i * 0.7) * 20 - 9); for (let i = 20; i >= 0; i--) g.lineTo(-56 + i * 5.6, Math.sin(i * 0.7) * 20 + 9); g.fillStyle = '#fff'; g.fill(); L(Array.from({ length: 21 }, (_, i) => [-56 + i * 5.6, Math.sin(i * 0.7) * 20 - 4]), 2.5, '#bbb'); },
    () => { const q = []; for (let i = 0; i < 40; i++) { const a = i * 0.27, r = 5 + i * 0.95; q.push([Math.cos(a) * r - 8, Math.sin(a) * r - 6]); } for (let i = 1; i < q.length; i++) L([q[i - 1], q[i]], 4 + i * 0.24, '#fff'); D(38, 36, 9, '#fff'); D(-42, -40, 7, '#fff'); },
    () => { g.beginPath(); g.arc(0, 0, 53, 0, 7); g.lineWidth = 8; g.strokeStyle = '#fff'; g.stroke(); g.beginPath(); g.arc(0, 0, 44, 0, 7); g.lineWidth = 10; g.strokeStyle = 'rgba(255,255,255,.28)'; g.stroke(); },
    () => { P([[0, 58], [-24, 6], [-34, -46], [-14, -18], [-4, -58], [8, -20], [28, -50], [24, 8]], '#fff'); P([[0, 58], [-24, 6], [-34, -46], [-14, -18], [-6, 20]], '#cfcfcf'); }];
  list.forEach((f, i) => { g.save(); g.beginPath(); g.rect((i % 4) * 128, (i >> 2) * 128, 128, 128); g.clip(); g.translate((i % 4) * 128 + 64, (i >> 2) * 128 + 64); g.lineCap = g.lineJoin = 'round'; f(); g.restore(); });
  sheet = new THREE.CanvasTexture(c); sheet.colorSpace = THREE.SRGBColorSpace; return sheet;
}
const F = 20, col = new THREE.Color(), tones = new Map(), tone = c => { let q = tones.get(c); if (!q) tones.set(c, q = new THREE.Color(c)); return q; };
export function createBits(N) {
  const g = new THREE.InstancedBufferGeometry(), a = new Float32Array(N * F).fill(-99), b = new THREE.InstancedInterleavedBuffer(a, F), time = { value: 0 }; b.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); ['aA', 'aB', 'aC', 'aD', 'aE'].forEach((k, i) => g.setAttribute(k, new THREE.InterleavedBufferAttribute(b, 4, i * 4))); g.instanceCount = N;
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { t: time, map: { value: draw() } },
    // aA place, start · aB speed, life (whirl: radius, how fast it grows, turns, life) · aC colour, size · aD fall, drag, turn, spin · aE picture, add, kind (0 faces the eye, 1 flutters, 2 lies flat, 3 whirls, 4 whirls and flutters), climb or growth
    vertexShader: `attribute vec4 aA, aB, aC, aD, aE; uniform float t; varying vec2 u; varying vec4 c; varying float add;
      void main() { float age = t - aA.w, f = age / aB.w, k = aE.z; if (aA.w < -50. || age < 0. || f >= 1.) { gl_Position = vec4(2., 2., 2., 1.); return; } vec3 p = aA.xyz; float d = max(.05, aD.y), h = (1. - exp(-d * age)) / d, s = aC.w * min(1., age * 12. + .3) * (1. - smoothstep(.72, 1., f) * .7), w = aD.z + aD.w * age;
      if (k > 2.5) { float a = aD.z + aB.z * age, r = aB.x + aB.y * age; p += vec3(sin(a) * r, aE.w * age - aD.x * age * age * .5, cos(a) * r); w = aD.z + aD.w * age; } else p += aB.xyz * h - vec3(0., aD.x / d * (age - h), 0.);
      vec2 q = position.xy; if (k > .5 && k < 1.5 || k > 3.5) q.x *= .25 + .75 * abs(cos(aD.z + age * 5.3)); q = vec2(q.x * cos(w) - q.y * sin(w), q.x * sin(w) + q.y * cos(w));
      if (k > 1.5 && k < 2.5) { s = aC.w * mix(1., aE.w, 1. - (1. - f) * (1. - f)); gl_Position = projectionMatrix * modelViewMatrix * vec4(p + vec3(q.x, 0., q.y) * s, 1.); } else { vec4 e = modelViewMatrix * vec4(p, 1.); s *= length(modelMatrix[0].xyz) * smoothstep(.3, 1.6, -e.z); e.xy += q * s; gl_Position = projectionMatrix * e; }
      c = vec4(aC.rgb, 1. - smoothstep(.7, 1., f)); add = aE.y; float i = aE.x; u = (vec2(mod(i, 4.), 3. - floor(i / 4.)) + position.xy * .49 + .5) / 4.; }`,
    fragmentShader: `uniform sampler2D map; varying vec2 u; varying vec4 c; varying float add; void main() { vec4 m = texture2D(map, u); float a = m.a * c.a; if (a < .01) discard; gl_FragColor = vec4(m.rgb * c.rgb, 1.);
      #include <colorspace_fragment>
      gl_FragColor = vec4(gl_FragColor.rgb * a, a * (1. - add * .75)); }` });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 7; mesh.visible = false; mesh.name = 'ko-bits'; let i = 0, end = 0, lo = N, hi = -1; mesh.onAfterRender = () => { lo = N; hi = -1; }; // what was written stays marked until a picture has taken it over
  return { mesh,
    put(cell, x, y, z, bx, by, bz, size, c, life, fall, drag, turn, spin, add, kind, extra, late = 0) { const o = i * F, q = typeof c === 'number' ? tone(c) : col.copy(c); a[o] = x; a[o + 1] = y; a[o + 2] = z; a[o + 3] = time.value + late; a[o + 4] = bx; a[o + 5] = by; a[o + 6] = bz; a[o + 7] = life; a[o + 8] = q.r; a[o + 9] = q.g; a[o + 10] = q.b; a[o + 11] = size; a[o + 12] = fall; a[o + 13] = drag; a[o + 14] = turn; a[o + 15] = spin; a[o + 16] = cell; a[o + 17] = add; a[o + 18] = kind; a[o + 19] = extra; lo = Math.min(lo, i); hi = Math.max(hi, i); i = (i + 1) % N; end = Math.max(end, time.value + late + life); mesh.visible = true; },
    tick(dt) { time.value += dt; if (mesh.visible && time.value > end) { mesh.visible = false; if (time.value > 500) { time.value = 0; end = 0; a.fill(-99); lo = 0; hi = N - 1; } } if (hi >= lo) { b.clearUpdateRanges(); b.addUpdateRange(lo * F, (hi - lo + 1) * F); b.needsUpdate = true; } },
    clear() { a.fill(-99); lo = 0; hi = N - 1; end = 0; mesh.visible = false; }, dispose() { g.dispose(); m.dispose(); } };
}
