// Where the cup is handed over: a square in the evening behind three brick arches, with string lights, flags, palms and the town far away. All our own.
// createSetting({ quality }) -> { root, update(dt), dispose() }. Everything stands still but the leaves, the flags and the lights, so it is a handful of meshes.
import * as THREE from 'three';
import { COLORS } from '../../../shared/config.js';
import { Build, stuffMaterial, PLAIN, BRICK, GLOW } from '../../paint/arena/build.js';
import { noiseTexture } from '../../paint/arena/textures.js';
import { starTips } from './trophy.js';
const TAU = Math.PI * 2, V = (x, y, z) => new THREE.Vector3(x, y, z), WALL = -4.6, DEEP = 0.9, BRICKS = 0xd9a066, DARK = 0xb87d4c, CREAM = 0xf6e2bd, TEAL = 0x16a79b, NAVY = 0x33408f, GOLD = 0xf2b53a;
const rng = s => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
// The way of a pointed arch, from the left foot over the tip to the right foot
const arch = (w, spring, h, n = 9) => { const c = new THREE.CubicBezierCurve(new THREE.Vector2(-w, spring), new THREE.Vector2(-w, spring + (h - spring) * 0.62), new THREE.Vector2(-w * 0.42, h - (h - spring) * 0.16), new THREE.Vector2(0, h)), l = c.getPoints(n), r = l.slice(0, -1).reverse().map(p => new THREE.Vector2(-p.x, p.y)); return [new THREE.Vector2(-w, 0), ...l, ...r, new THREE.Vector2(w, 0)]; };
const star = r => new THREE.Shape(starTips(r).map(p => new THREE.Vector2(...p)));
const slab = (shape, depth, steps = 8) => new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: steps });

export function starPlate(b, x, y, z, r, color, depth = 0.05, o = {}) { const g = slab(star(r), depth); b.geo(g, color, x, y, z, o); g.dispose(); }

function wall(b, low) {
  // [middle, half width of the opening, where the curve begins, tip, half width of the pier block, height of the wall]
  for (const [x, w, s, h, W, H] of [[0, 1.75, 2.5, 4.35, 2.5, 5.35], [-4.35, 1.2, 1.95, 3.3, 1.85, 4.15], [4.35, 1.2, 1.95, 3.3, 1.85, 4.15], [-8.05, 1.2, 1.95, 3.3, 1.85, 4.15], [8.05, 1.2, 1.95, 3.3, 1.85, 4.15]]) {
    const sh = new THREE.Shape([[-W, 0], [-w, 0], ...arch(w, s, h, low ? 6 : 10).slice(1, -1).map(p => [p.x, p.y]), [w, 0], [W, 0], [W, H], [-W, H]].map(p => new THREE.Vector2(...p))), front = WALL + DEEP / 2, main = !x;
    b.geo(slab(sh, DEEP), BRICKS, x, 0, WALL - DEEP / 2, { stuff: BRICK });
    // the coloured band around the opening, a gold line inside it
    for (const [a, c, col, d] of [[0.03, 0.27, TEAL, 0.09], [0.27, 0.35, CREAM, 0.06]]) { const o = arch(w + c, s, h + c * 1.25, low ? 6 : 10), i = arch(w + a, s, h + a * 1.25, low ? 6 : 10).reverse(); b.geo(slab(new THREE.Shape([...o, ...i]), d), col, x, 0, front); }
    // frame, cornice and stepped battlements
    b.box(x - W, x + W, H - 0.5, H - 0.4, front, front + 0.07, CREAM); b.box(x - W - 0.06, x + W + 0.06, H, H + 0.17, WALL - DEEP / 2 - 0.1, front + 0.14, CREAM, PLAIN, 0.03); b.box(x - W, x + W, H - 0.32, H - 0.08, front, front + 0.05, NAVY);
    const n = main ? 6 : 4, step = W * 2 / n; for (let i = 0; i < n; i++) { const m = x - W + step * (i + 0.5); b.box(m - step * 0.36, m + step * 0.36, H + 0.17, H + 0.36, WALL - 0.22, WALL + 0.22, BRICKS, BRICK); b.box(m - step * 0.18, m + step * 0.18, H + 0.36, H + 0.56, WALL - 0.22, WALL + 0.22, BRICKS, BRICK); }
    for (const k of [-1, 1]) { starPlate(b, x + k * (w + (W - w) * 0.62), h - 0.12, front, main ? 0.27 : 0.2, TEAL); starPlate(b, x + k * (w + (W - w) * 0.62), h - 0.12, front + 0.03, main ? 0.15 : 0.11, GOLD); if (main) { b.box(k * 2.5 - 0.2, k * 2.5 + 0.2, 0, H + 0.62, WALL - 0.6, front + 0.2, DARK, BRICK); b.geo(new THREE.ConeGeometry(0.24, 0.5, 8), TEAL, k * 2.5, H + 0.87, WALL + 0.05); } }
    // a lamp in every opening
    const ly = h - (main ? 0.95 : 0.8), lz = WALL + 0.1, k = main ? 1.25 : 1; if (!main) { b.bar([x, h - 0.05, lz], [x, ly, lz], 0.012, 0x4a3426, PLAIN, 4); b.geo(new THREE.ConeGeometry(0.15 * k, 0.14 * k, 8), GOLD, x, ly, lz); b.geo(new THREE.CylinderGeometry(0.13 * k, 0.09 * k, 0.28 * k, 8), 0xffcf73, x, ly - 0.2 * k, lz, { stuff: GLOW }); b.geo(new THREE.ConeGeometry(0.09 * k, 0.1 * k, 8), GOLD, x, ly - 0.39 * k, lz, { rx: Math.PI }); }
  }
}
function palm(b, leaf, x, z, h, turn, low) {
  const lean = 0.35 * Math.sin(turn * 3), n = low ? 3 : 6; for (let i = 0; i < n; i++) { const a = i / n, c = (i + 1) / n; b.bar([x + lean * a * a, h * a, z], [x + lean * c * c, h * c, z], 0.17 - a * 0.05, i % 2 ? 0x8a6242 : 0x7b5538, PLAIN, 6, 0.12 - a * 0.03); } const cx = x + lean, count = low ? 9 : 13, L = low ? 6 : 10;
  for (let f = 0; f < count; f++) { const a = f / count * TAU + turn, up = f % 3 === 0 ? 1.15 : f % 3 === 1 ? 0.6 : 0.2, len = 1.75 + 0.35 * Math.sin(f * 5 + turn), dx = Math.cos(a), dz = Math.sin(a), at = t => [cx + dx * len * t * (1 - 0.12 * t), h + up * t * 1.5 - 1.75 * t * t, z + dz * len * t * (1 - 0.12 * t)], col = [0x4d8f47, 0x3f7d43, 0x5f9f4a][f % 3];
    for (let i = 0; i < L; i++) { const p = at(i / L), q = at((i + 0.55) / L), t = (i + 0.6) / L, e = at(Math.min(1, t + 0.2)), wide = 0.42 * Math.sin(Math.min(1, t * 1.25 + 0.12) * Math.PI) ** 0.7 + 0.03; for (const s of [-1, 1]) leaf.poly([p, [e[0] - dz * wide * s, e[1] - wide * 0.45, e[2] + dx * wide * s], q], col, [dx * 0.3, 0.9, dz * 0.3], 0.35 + t * 0.4); } }
  for (let i = 0; i < 5; i++) b.geo(new THREE.IcosahedronGeometry(0.11, 0), 0xc97b2d, cx + Math.cos(i * 1.3 + turn) * 0.2, h - 0.18 - (i % 2) * 0.12, z + Math.sin(i * 1.3 + turn) * 0.2);
}
// Lights and flags on a rope between two points
function rope(b, leaf, bulbs, A, B, sag, every, flags) {
  const at = t => V().lerpVectors(A, B, t).setY(A.y + (B.y - A.y) * t - Math.sin(Math.PI * t) * sag), n = Math.round(A.distanceTo(B) / every); let was = at(0);
  for (let i = 1; i <= n; i++) { const p = at(i / n), m = at((i - 0.5) / n); b.bar(was.toArray(), p.toArray(), 0.012, 0x3a2c3f, PLAIN, 3); if (flags) { const c = COLORS[(i * 5 + flags) % 6], d = p.clone().sub(was), l = d.length(), q = was.clone().addScaledVector(d, 0.12), w = was.clone().addScaledVector(d, 0.88); leaf.poly([q.toArray(), [m.x, m.y - l * 0.95, m.z], w.toArray()], c, [0, 0.2, 1], 0.12); } else { b.geo(new THREE.CylinderGeometry(0.02, 0.026, 0.05, 5), 0x3a2c3f, m.x, m.y - 0.02, m.z); bulbs.push(m.x, m.y - 0.085, m.z); } was = p; }
}
function town(b, low) { // far away and in the haze: no light on it, only colours
  const r = rng(77), box = new THREE.BoxGeometry(1, 1, 1), dome = new THREE.SphereGeometry(1, 10, 5, 0, TAU, 0, Math.PI / 2), cyl = new THREE.CylinderGeometry(1, 1, 1, 8); for (const [z, n, col, hi] of [[-34, low ? 24 : 34, 0xc47a78, 3.1], [-26, low ? 22 : 30, 0x8c5478, 1.7]]) for (let i = 0; i < n; i++) {
    const x = (i / (n - 1) - 0.5) * 92 + r() * 1.4, w = 2.2 + r() * 2.6, h = 1.4 + r() * hi, c = new THREE.Color(col).offsetHSL(0, 0, (r() - 0.5) * 0.05); b.geo(box, c, x, h / 2, z, { sx: w, sy: h, sz: 2 }); if (r() > 0.72) b.geo(dome, c, x, h, z, { s: w * 0.36, sy: w * 0.42 }); else if (r() > 0.7) { b.geo(cyl, c, x + w * 0.3, h + 1, z, { sx: 0.2, sy: 2.6, sz: 0.2 }); b.geo(dome, c, x + w * 0.3, h + 2.3, z, { s: 0.28, sy: 0.5 }); } else b.geo(box, c, x - w * 0.2, h + 0.25, z, { sx: w * 0.4, sy: 0.5, sz: 1 });
    for (let k = 0; k < 5; k++) if (r() > 0.45) b.geo(new THREE.PlaneGeometry(0.17, 0.24), r() > 0.3 ? 0xffc56b : 0xffe3a6, x + (r() - 0.5) * w * 0.8, 0.5 + r() * (h - 0.8), z + 1.03); }
}
// The ground: stone tiles with stars in a grid, painted once
function tiles(low) {
  const N = low ? 256 : 512, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), k = N / 100, path = (r, x = 50, y = 50, t = 0) => { g.beginPath(); for (const [a, b] of starTips(r, t)) g.lineTo((x + a) * k, (y + b) * k); g.closePath(); };
  g.fillStyle = '#e2b98a'; g.fillRect(0, 0, N, N); const r = rng(5); for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${r() > 0.5 ? '255,235,200' : '120,70,50'},${0.05 + r() * 0.07})`; g.fillRect(r() * N, r() * N, (4 + r() * 20) * k, (1 + r() * 4) * k); }
  g.lineWidth = 1.5 * k; g.strokeStyle = 'rgba(122,74,58,.55)'; for (const [x, y] of [[0, 0], [100, 0], [0, 100], [100, 100]]) { path(30, x, y); g.fillStyle = '#d6a273'; g.fill(); g.stroke(); path(15, x, y); g.fillStyle = '#c98a5e'; g.fill(); } path(40); g.fillStyle = '#f0cf9f'; g.fill(); g.stroke(); path(27); g.fillStyle = '#2f9f98'; g.fill(); path(21); g.fillStyle = '#f0cf9f'; g.fill(); path(12); g.fillStyle = '#3b4796'; g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = low ? 4 : 8; return t;
}
const SKY = `varying vec3 vD;uniform sampler2D uNoise;uniform float uTime;
void main(){vec3 d=normalize(vD);float h=d.y;vec3 s=normalize(vec3(-.03,.11,-1.));float k=max(dot(d,s),0.);vec3 c=mix(vec3(.96,.36,.24),vec3(1.,.60,.24),pow(k,7.));c=mix(c,vec3(.90,.32,.34),smoothstep(.02,.13,h));c=mix(c,vec3(.50,.20,.46),smoothstep(.09,.25,h));c=mix(c,vec3(.15,.11,.36),smoothstep(.2,.5,h));
c+=vec3(1.,.55,.2)*(pow(k,14.)*.16+pow(k,70.)*.34);c=mix(c,vec3(1.,.93,.72),smoothstep(.9950,.9958,k));
vec2 u=vec2(d.x*1.3+uTime*.0015,h*8.5);float n=texture2D(uNoise,u*.35).r*.65+texture2D(uNoise,u*.9+.3).g*.35;float cl=smoothstep(.50,.68,n)*smoothstep(.02,.1,h)*smoothstep(.75,.3,h);c=mix(c,mix(vec3(1.,.62,.45),vec3(.60,.28,.48),smoothstep(.1,.4,h)),cl*.7);
vec2 q=d.xy*46.;vec2 f=fract(q)-.5;float id=fract(sin(dot(floor(q),vec2(12.99,78.23)))*4375.5);c+=vec3(1.,.95,.85)*smoothstep(.09,.0,length(f))*step(.86,id)*smoothstep(.22,.5,h)*(.6+.4*sin(uTime*2.+id*60.));
gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;

export function createSetting({ quality = 'high' } = {}) {
  const low = quality === 'low', root = new THREE.Group(), noise = noiseTexture(), U = { uNoise: { value: noise }, uTime: { value: 0 } }, b = new Build(), leaf = new Build(), far = new Build(), bulbs = [], mats = []; root.name = 'cup-square'; const mat = m => (mats.push(m), m), add = o => { o.matrixAutoUpdate = false; o.updateMatrix(); root.add(o); return o; };
  wall(b, low); for (const [x, z, h, t] of [[-6.3, -6.6, 6.1, 0.4], [-9.3, -7.4, 7, 2], [2.9, -7.8, 6.3, 1.2], [6.5, -6.8, 6.6, 3], [9.8, -7.2, 5.7, 4.4], ...(low ? [] : [[-3.1, -8.4, 5.9, 5.2], [-12, -5, 6.2, 0.9], [12.4, -5.2, 6.6, 2.7]])]) palm(b, leaf, x, z, h, t, low);
  // masts at the front, far apart, and ropes from the wall to them
  for (const s of [-1, 1]) { rope(b, leaf, bulbs, V(s * 2.5, 5.5, -4.1), V(s * 8.6, 4.5, 1.6), 0.9, 0.42, 0); rope(b, leaf, bulbs, V(s * 6.2, 4.35, -4.1), V(s * 8.6, 4.4, 1.6), 0.6, 0.5, 0); rope(b, leaf, bulbs, V(s * 2.5, 4.95, -4.05), V(s * 9.9, 4.2, -3.9), 0.75, 0.46, s > 0 ? 2 : 5); b.bar([s * 8.6, 0, 1.6], [s * 8.6, 4.7, 1.6], 0.07, 0x5b3d57, PLAIN, 7); }
  rope(b, leaf, bulbs, V(-2.45, 5.45, -4), V(2.45, 5.45, -4), 0.75, 0.38, 0);
  // the round stage: a star of stone with a lit edge
  { const flat = { rx: -Math.PI / 2 }; b.geo(slab(star(4.7), 0.1), 0xd79a63, 0, 0, 0, flat); b.geo(slab(star(4.5), 0.03), 0xffc873, 0, 0.1, 0, { ...flat, stuff: GLOW }); b.geo(slab(star(4.42), 0.05), 0x8d3f5f, 0, 0.1, 0, flat); b.geo(slab(star(3.95), 0.012), GOLD, 0, 0.15, 0, flat); b.geo(slab(star(3.85), 0.014), 0xa44a63, 0, 0.15, 0, flat); }
  // clay pots with bushes
  const rnd = rng(9); for (const [x, z] of [[-3.05, -3.6], [3.05, -3.6], [-6.15, -3.55], [6.15, -3.55]]) { b.geo(new THREE.LatheGeometry([[0.2, 0], [0.32, 0.22], [0.3, 0.45], [0.24, 0.52], [0.3, 0.6]].map(p => new THREE.Vector2(...p)), low ? 8 : 12), 0xb9583f, x, 0, z); for (let i = 0; i < 6; i++) b.geo(new THREE.IcosahedronGeometry(0.2 + rnd() * 0.1, low ? 0 : 1), [0x3f7d43, 0x5f9f4a, 0x4d8f47][i % 3], x + (rnd() - 0.5) * 0.45, 0.72 + rnd() * 0.3, z + (rnd() - 0.5) * 0.35); }
  town(far, low);
  add(b.mesh(mat(stuffMaterial(U, low)), { cast: true, name: 'square' })); const green = add(leaf.mesh(mat(stuffMaterial(U, low, { sway: true, side: THREE.DoubleSide })), { cast: !low, receive: false, name: 'leaves' })); green.frustumCulled = false;
  add(far.mesh(mat(new THREE.MeshBasicMaterial({ vertexColors: true })), { receive: false, name: 'town' }));
  const tile = tiles(low); tile.repeat.set(14, 14); const ground = add(new THREE.Mesh(new THREE.PlaneGeometry(30, 30).rotateX(-Math.PI / 2).translate(0, 0, -3), mat(new THREE.MeshLambertMaterial({ map: tile })))); ground.receiveShadow = true; const land = add(new THREE.Mesh(new THREE.PlaneGeometry(90, 40).rotateX(-Math.PI / 2).translate(0, -0.05, -30), mat(new THREE.MeshBasicMaterial({ color: 0x7a4a62 })))); land.name = 'land';
  const sky = add(new THREE.Mesh(new THREE.SphereGeometry(60, 20, 12), mat(new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { uNoise: U.uNoise, uTime: U.uTime }, vertexShader: 'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}', fragmentShader: SKY })))); sky.frustumCulled = false; sky.renderOrder = -5;
  // the bulbs glow: one picture of light for each, always facing the camera
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(bulbs, 3)); const lights = add(new THREE.Points(pg, mat(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: U.uTime, uSize: { value: 300 } }, vertexShader: 'uniform float uTime,uSize;varying float vK;void main(){vec4 p=modelViewMatrix*vec4(position,1.);vK=.85+.15*sin(uTime*2.3+position.x*4.+position.z*3.);gl_Position=projectionMatrix*p;gl_PointSize=clamp(uSize/-p.z,3.,90.);}', fragmentShader: 'varying float vK;void main(){float r=length(gl_PointCoord-.5)*2.;float core=smoothstep(.30,.18,r),halo=pow(max(0.,1.-r),2.6);gl_FragColor=vec4((vec3(1.,.93,.72)*core*1.3+vec3(1.,.55,.18)*halo*.75)*vK,1.);\n#include <colorspace_fragment>\n}' })))); lights.frustumCulled = false; lights.renderOrder = 3;
  // a low warm sun behind, a big soft lamp in front, violet from the sky
  const key = new THREE.DirectionalLight(0xffe4c0, low ? 2.5 : 2.9), rim = new THREE.DirectionalLight(0xff8b45, 2.1), hemi = new THREE.HemisphereLight(0xa99be8, 0xd98a5a, low ? 1.5 : 1.35); key.position.set(-4.2, 7, 7.5); key.target.position.set(0, 0.6, -0.8); rim.position.set(3, 5, -8); key.castShadow = true; key.shadow.mapSize.setScalar(low ? 1024 : 2048); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.03; key.shadow.intensity = 0.8; Object.assign(key.shadow.camera, { left: -7, right: 7, top: 5.5, bottom: -5, near: 1, far: 24 }); root.add(key, key.target, rim, hemi);
  return { root, key, U, size(h) { lights.material.uniforms.uSize.value = h * 0.62; }, update(dt) { U.uTime.value += dt; },
    free() { root.traverse(o => o.geometry?.dispose()); for (const m of mats) m.dispose(); noise.dispose(); tile.dispose(); key.shadow.dispose(); key.shadow.map = null; } }; // what the graphics card holds; three.js sends it again when it is drawn again
}
