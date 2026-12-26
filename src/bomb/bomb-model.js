// The bomb: a tin ball of the toy bazaar with a grumpy face in relief, a brass band with twelve lamps, a clock on top whose coloured arc shrinks, and a fuse that
// burns down. createBombModel({ n, quality, close }) -> { root, update(dt, left, { held }), dispose(), tip, glow }. About 0.34 m across, origin in the middle, up +Y, face
// towards -Z. left = ms to the bang (null = not lit). tip = Vector3 of the burning end in the space of root, glow = 0..1.6 light of it now. Two draw calls.
// close = the uniforms of view/skin.js createLight(): the same bomb in the own hands, in the slice in front of the eye.
import * as THREE from 'three';
import { M, loft, lathe, ball, ring, dome, cord, patch, badge, coarse, corners } from './view/kit.js';
import { near } from './near.js';
import { slice } from './view/skin.js';
const R = 0.17, PI = Math.PI, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const WHOLE = 60000, CLOCK = { y: 0.139, r: 0.099 };
const LOOK = [
  { body: 0x34364a, band: 0xe8ab3c, paint: 0xe8452f, paint2: 0xffd9a0, eye: 0xfff6e2, iris: 0xffb21e, brow: 0x14141d, mouth: 0x1a0d12, tooth: 0xfff6e2, rope: 0xe8d3a2, enamel: 0xfff3da },
  { body: 0x7a36d8, band: 0xd8dfe8, paint: 0x35d6b4, paint2: 0xffe26a, eye: 0xf4fff8, iris: 0x18c29a, brow: 0x2a0d55, mouth: 0x25083f, tooth: 0xf4fff8, rope: 0xffe26a, enamel: 0xf1ecff },
];
const FUSE = [[0, 0.160, 0], [0.002, 0.187, 0], [0.012, 0.211, 0.002], [0.029, 0.229, 0.005], [0.049, 0.240, 0.007], [0.069, 0.241, 0.006], [0.086, 0.232, 0.003]], BURNS = 1; // the fuse stands up at first
// geometry collector: aMat = rough, metal ; aKind = what the shader does with it (0 nothing, 1 arc of the clock, 2 lamp, 3 hand of the clock, 4 fuse, 5 glowing end, 6 hot iron), aV = its place on that
class Parts {
  constructor() { this.pos = []; this.nor = []; this.col = []; this.mat = []; this.kind = []; this.idx = []; }
  add(g, at, color, rough = 0.5, metal = 0, kind = 0, val = 0) { const c = new THREE.Color(color), v = new THREE.Vector3(), n = new THREE.Vector3(), m = new THREE.Matrix3(), k = this.pos.length / 3; if (at) m.getNormalMatrix(at);
    for (let i = 0; i < g.pos.length / 3; i++) { v.fromArray(g.pos, i * 3); n.fromArray(g.nor, i * 3); if (at) { v.applyMatrix4(at); n.applyMatrix3(m).normalize(); } this.pos.push(v.x, v.y, v.z); this.nor.push(n.x, n.y, n.z); this.col.push(c.r, c.g, c.b); this.mat.push(rough, metal); this.kind.push(kind, typeof val === 'function' ? val(i, v) : val); }
    for (const i of g.idx) this.idx.push(k + i); return this; }
  build() { const g = new THREE.BufferGeometry(), F = (a, k) => new THREE.Float32BufferAttribute(a, k); g.setAttribute('position', F(this.pos, 3)); g.setAttribute('normal', F(this.nor, 3)); g.setAttribute('color', F(this.col, 3)); g.setAttribute('aMat', F(this.mat, 2)); g.setAttribute('aKind', F(this.kind, 2)); g.setIndex(this.idx); g.computeBoundingSphere(); g.boundingSphere.radius = 0.34; return g; }
}
const cache = new Map(); // the shape of each bomb is made once
function shape(n, how) { // 'high', 'medium', 'low'
  const low = how === 'low', key = n + how; let e = cache.get(key); if (e) { e.used++; return e; } if (how === 'medium') return coarse(0.68, () => cast(n, low, key)); return cast(n, low, key);
}
function cast(n, low, key) {
  const L = LOOK[n], P = new Parts(), s = low ? 11 : 24, sph = (x, y, z) => Math.hypot(x, y, z) - R, UP = M(0, 0, 0, PI / 2, 0, 0); // lathe axis up: -Z becomes +Y
  // two pressed halves with a seam
  const half = Array.from({ length: low ? 7 : 12 }, (_, i, k = low ? 6 : 11) => { const a = i / k * (PI - 0.62), r = R * (1 + (Math.abs(a - 1.72) < 0.02 ? 0 : 0)); return [Math.sin(a) * r, Math.cos(a) * r]; }); P.add(lathe(half, s, { open: true }), UP, L.body, 0.32, 0.25, 6);
  // printed petals from below, in relief
  const petals = low ? 0 : 7; for (let i = 0; i < petals; i++) { const a = (i + 0.5) / petals * PI * 2, w = [-Math.cos(a) * 0.72, 0.95, -Math.sin(a) * 0.72], o = [Math.cos(a) * 0.17, -0.225, Math.sin(a) * 0.17]; P.add(patch(sph, o, [-Math.sin(a), 0, Math.cos(a)], w, 0.026, 0.044, 0.0022, { n: 1.7, rows: 1, seg: 8 }), null, i & 1 ? L.paint2 : L.paint, 0.35, 0.1, 6); }
  // the band with its lamps
  const by = -0.082, br = Math.sqrt(R * R - by * by); P.add(lathe([[br - 0.006, by - 0.016], [br + (low ? 0.004 : 0.001), by - 0.0155], [br + 0.0055, by - 0.012], [br + 0.0085, by - 0.002], [br + 0.0105, by + 0.008], [br + 0.0105, by + 0.0125], [br + 0.002, by + 0.0145]].map(([r, y]) => [r, -y]).reverse(), s, { open: true }), UP, L.band, 0.28, 1);
  for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2 + 0.26; P.add(ball(0.0098, low ? 4 : 5, low ? 2 : 3), M(Math.sin(a) * (br + 0.0065), by, -Math.cos(a) * (br + 0.0065), 0, 0, 0), 0xffffff, 0.2, 0, 2, (i + 0.5) / 12); }
  // clock: a brass rim, enamel, the arc, twelve marks, a hand
  const { y: cy, r: cr } = CLOCK, H = low ? 12 : 36; P.add(lathe([[cr - 0.004, cy - 0.022], [cr + 0.008, cy - 0.016], [cr + 0.0105, cy - 0.004], [cr + 0.0075, cy + 0.0045], [cr + 0.001, cy + 0.006], [cr - 0.004, cy + 0.001]].map(([r, y]) => [r, -y]), s, { open: true }), UP, L.band, 0.26, 1);
  P.add(lathe([[cr - 0.002, -cy], [0.05, -cy - 0.004], [0.03, -cy - 0.006]], s, { open: true }), UP, L.enamel, 0.25, 0);
  { const pos = [], idx = [], r0 = 0.058, r1 = 0.091; for (let i = 0; i <= H; i++) { const a = i / H * PI * 2, c = Math.cos(a), q = Math.sin(a); for (const r of [r0, r1]) pos.push(q * r, cy + 0.0062 - (r - r0) * 0.05, -c * r); } for (let i = 0; i < H; i++) { const a = i * 2; idx.push(a, a + 3, a + 1, a, a + 2, a + 3); } const nor = pos.map((_, i) => (i % 3 === 1 ? 1 : 0)); P.add({ pos, nor, idx }, null, 0xffffff, 0.3, 0, 1, i => (i >> 1) / H); }
  for (let i = 0; i < 12; i++) if (!low || i % 3 === 0) { const a = i / 12 * PI * 2, big = i % 3 === 0; P.add(cord([[Math.sin(a) * (big ? 0.079 : 0.084), cy + 0.0058, Math.cos(a) * (big ? 0.079 : 0.084)], [Math.sin(a) * 0.094, cy + 0.0052, Math.cos(a) * 0.094]], big ? 0.0026 : 0.0016, 4), null, L.brow, 0.4); }
  P.add(cord([[0, cy + 0.0095, -0.03], [0, cy + 0.0095, -0.07], [0, cy + 0.009, -0.092]], 0.0036, 5, { taper: 0.4 }), null, L.paint, 0.35, 0, 3);
  // neck and fuse
  P.add(lathe([[0.040, -cy - 0.004], [0.040, -cy - 0.012], [0.034, -cy - 0.016], [0.034, -cy - 0.028], [0.037, -cy - 0.031], [0.035, -cy - 0.036], [0.013, -cy - 0.036]], low ? 8 : 14, { open: true }), UP, L.band, 0.3, 1);
  const fs = corners(low ? 4 : 7, 4), f = cord(FUSE, 0.0105, low ? 4 : 7), rows = f.pos.length / 3 / fs - 1; P.add(f, null, L.rope, 0.95, 0, 4, i => Math.floor(i / fs) / rows); P.add(ball(0.0145, low ? 5 : 8, low ? 3 : 5), null, 0xffc25a, 0.9, 0, 5);
  // the face, on the front (-Z): bulging eyes, brows, a mouth full of teeth
  const face = (x, y, z = 1) => { const p = new THREE.Vector3(x, y, -Math.sqrt(R * R - x * x - y * y) * z), m = new THREE.Matrix4().lookAt(new THREE.Vector3(), p, new THREE.Vector3(0, 1, 0)); return m.setPosition(p); }, on = (x, y, m) => face(x, y).multiply(m), q = low ? 7 : 13; // -Z of this frame looks out of the ball
  const eyes = n ? [[-0.052, 0.034, 0.041], [0.055, 0.040, 0.030]] : [[-0.047, 0.032, 0.035], [0.049, 0.032, 0.035]];
  for (const [x, y, r] of eyes) { P.add(ball(r, q, low ? 4 : 7), on(x, y, M(0, 0, 0.004, 0, 0, 0, [1, 1, 0.45])), L.eye, 0.12); P.add(ring(r * 1.02, 0.0036, q, low ? 3 : 4), on(x, y, M(0, 0, 0.0035)), L.band, 0.3, 1); P.add(dome(r * 0.52, 0.0052, q), on(x, y, M(x > 0 ? 0.006 : -0.006, -0.003, -r * 0.34)), L.iris, 0.15); P.add(dome(r * 0.30, 0.0042, low ? 6 : 10), on(x, y, M(x > 0 ? 0.0065 : -0.0065, -0.003, -r * 0.42)), 0x08070c, 0.1); if (!low) P.add(dome(r * 0.10, 0.002, 6), on(x, y, M(x > 0 ? 0.0005 : -0.0125, 0.004, -r * 0.50)), 0xffffff, 0.1); }
  const brow = (pts, r) => P.add(cord(pts.map(([x, y, h]) => { const z = -Math.sqrt(R * R - x * x - y * y) - h; return [x, y, z]; }), r, low ? 4 : 6, { soft: low ? 0 : 6 }), null, L.brow, 0.5);
  if (n) { brow([[-0.103, 0.076, 0.004], [-0.06, 0.092, 0.012], [-0.012, 0.079, 0.012]], 0.0098); brow([[0.020, 0.075, 0.012], [0.06, 0.080, 0.012], [0.094, 0.066, 0.004]], 0.0082); } else { brow([[-0.100, 0.083, 0.003], [-0.058, 0.070, 0.016], [-0.012, 0.044, 0.019]], 0.0112); brow([[0.012, 0.044, 0.019], [0.060, 0.070, 0.016], [0.102, 0.083, 0.003]], 0.0112); }
  const my = -0.036; P.add(patch(sph, [0, my, -0.3], [1, 0, 0], [0, 0, 1], n ? 0.066 : 0.054, n ? 0.026 : 0.019, 0.0026, { n: n ? 2.2 : 3, rows: low ? 1 : 2, seg: low ? 8 : 14 }), null, L.mouth, 0.6); const teeth = n ? 6 : 5, w = n ? 0.0175 : 0.0185; for (let i = 0; i < teeth; i++) { const x = (i - (teeth - 1) / 2) * w, edge = Math.abs(i - (teeth - 1) / 2) / ((teeth - 1) / 2), h = (n ? 0.0185 : 0.0135) * (1 - 0.38 * edge * edge); if (n && i === 4) continue; P.add(loft([{ z: 0.002, rx: w * 0.46, ry: h }, { z: -0.0052, rx: w * 0.45, ry: h * 0.97 }, { z: -0.0078, rx: w * 0.34, ry: h * 0.82 }].map(k => ({ ...k, n: 4 })), low ? 4 : 8), on(x, my + (n ? Math.abs(edge) * 0.006 : 0), M(0, 0, 0)), L.tooth, 0.2); }
  P.add(cord((n ? [[-0.076, -0.018, 0.003], [-0.05, -0.052, 0.004], [0, -0.066, 0.004], [0.05, -0.052, 0.004], [0.076, -0.018, 0.003]] : [[-0.064, -0.062, 0.002], [-0.045, -0.020, 0.004], [0, -0.013, 0.005], [0.045, -0.020, 0.004], [0.064, -0.062, 0.002]]).map(([x, y, h]) => [x, y, -Math.sqrt(R * R - x * x - y * y) - h]), 0.0046, low ? 3 : 5, { soft: low ? 0 : 8 }), null, L.brow, 0.5);
  if (!low) for (const x of [-0.105, 0.105]) P.add(patch(sph, [x, -0.012, -0.3], [1, 0, 0], [0, 0, 1], 0.017, 0.013, 0.0014, { rows: 2, seg: 12 }), null, L.paint, 0.5);
  const e = { key, geo: P.build(), used: 1 }; cache.set(key, e); return e;
}
// colour of the time that is left: green, yellow, orange, red
const ARC = 'vec3 arc(float s){return s>.5?mix(vec3(1.,.72,.05),vec3(.16,.86,.32),smoothstep(.5,.72,s)):s>.17?mix(vec3(1.,.27,.04),vec3(1.,.72,.05),smoothstep(.17,.42,s)):vec3(1.,.09,.05);}';
export function createBombModel({ n = 0, quality = 'high', close = null } = {}) {
  const low = quality === 'low', L = LOOK[n % 2], S = shape(n % 2, quality === 'medium' || low ? quality : 'high'), S2 = close || low ? null : shape(n % 2, 'low'), U = { uShare: { value: 1 }, uHeat: { value: 0 }, uPulse: { value: 0 }, uTip: { value: new THREE.Vector3() }, uLit: { value: 0 }, uTime: { value: 0 }, uSize: { value: 1 }, uSwell: { value: 0 } };
  const mat = low ? new THREE.MeshLambertMaterial({ vertexColors: true }) : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, envMapIntensity: 1.2 });
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, close || {});
    s.vertexShader = `attribute vec2 aMat,aKind;varying vec2 vMat,vKind;uniform float uShare,uPulse,uSwell;uniform vec3 uTip;${close ? 'uniform float uLens;' : ''}\n` + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
vMat=aMat;vKind=aKind;
if(aKind.x>2.5&&aKind.x<3.5){float a=uShare*6.28318,c=cos(a),d=sin(a);transformed.xz=mat2(c,d,-d,c)*transformed.xz;}
if(aKind.x>3.5&&aKind.x<4.5&&aKind.y>uShare)transformed=uTip;
if(aKind.x>4.5&&aKind.x<5.5)transformed=transformed*(1.+.3*uPulse)+uTip;
transformed*=1.+uSwell;`).replace('#include <project_vertex>', `#include <project_vertex>\n${close ? slice() : ''}`);
    s.fragmentShader = `varying vec2 vMat,vKind;uniform float uShare,uHeat,uPulse,uLit;${close ? 'uniform vec4 uGlow;uniform vec3 uGlowC;uniform float uSun;' : ''}${ARC}\n` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
vec3 glow=vec3(0.);float k=floor(vKind.x+.5);
if(k==1.){float on=uLit*step(vKind.y,uShare+.0001),gap=smoothstep(.0,.05,abs(fract(vKind.y*12.+.5)-.5));vec3 a=arc(uShare);diffuseColor.rgb=mix(vec3(.10,.09,.13),a,on)*mix(.35,1.,gap)*.55;glow=a*on*(.36+.25*uPulse)*gap;}
else if(k==2.){float on=uLit*step(vKind.y,uShare+.0417);vec3 a=arc(uShare);diffuseColor.rgb=mix(vec3(.13,.07,.08),a,on);glow=a*a*on*(.45+.9*uPulse);}
else if(k==4.){diffuseColor.rgb*=.75+.3*sin(vKind.y*150.);if(uLit>.5){float b=smoothstep(uShare-.14,uShare,vKind.y);diffuseColor.rgb*=1.-.85*b;glow=vec3(1.,.3,.05)*b*b*.8;}}
else if(k==5.){glow=uLit*mix(vec3(1.,.55,.12),vec3(1.,.95,.7),uPulse)*2.2;}
else if(k==6.){diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.75,.05,.03),uHeat*.8);glow=vec3(1.,.13,.03)*uHeat*(.16+.6*uPulse);}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vMat.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vMat.y;')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n${close ? 'reflectedLight.directDiffuse*=uSun;' + (low ? '' : 'reflectedLight.directSpecular*=uSun;') : ''}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{vec3 V=normalize(vViewPosition),N=normalize(vNormal);float e=1.-saturate(dot(N,V));totalEmissiveRadiance+=glow+diffuseColor.rgb*(.05+.35*e*e*e);${low ? 'float sp=pow(saturate(dot(N,normalize(vec3(.25,.9,.45)))),24.);totalEmissiveRadiance+=vec3(.5)*sp*(1.-vMat.x)+diffuseColor.rgb*vMat.y*(.25+sp);' : ''}
${close ? 'if(uGlow.w>.001&&k!=1.&&k!=2.){vec3 g=uGlow.xyz+vViewPosition;float d=dot(g,g);totalEmissiveRadiance+=diffuseColor.rgb*uGlowC*uGlow.w*(.15+.85*saturate(dot(N,normalize(g))))/(.4+d*30.);}' : ''}}`);
  }; mat.customProgramCacheKey = () => `bomb${low}${!!close}`;
  const root = new THREE.Group(), inner = new THREE.Group(), mesh = new THREE.Mesh(S.geo, mat); root.name = 'bomb'; root.add(inner); mesh.castShadow = !close && !low; if (S2) { const m = new THREE.Mesh(S2.geo, mat); m.castShadow = true; inner.add(near([[mesh, 0], [m, 6]])); } else inner.add(mesh);
  // sparks and the light around the burning end: little squares that always face the eye, moved by the graphics card alone
  const count = low ? 9 : 26, sg = new THREE.InstancedBufferGeometry(), seed = new Float32Array(count * 4); sg.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); sg.setIndex([0, 1, 2, 0, 2, 3]); for (let i = 0; i < count; i++) { const k = i * 2.399963, y = 1 - ((i + 0.5) / count) * 1.5; seed.set([Math.cos(k), y, Math.sin(k), i ? (i * 0.618) % 1 : -1], i * 4); } sg.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seed, 4)); sg.instanceCount = count;
  const spark = new THREE.ShaderMaterial({ uniforms: { ...U, ...(close || {}) }, side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: `attribute vec4 aSeed;uniform vec3 uTip;uniform float uTime,uSize,uSwell,uPulse,uHeat,uLit;varying vec2 vU;varying vec3 vC;${close ? 'uniform float uLens;' : ''}
void main(){vU=position.xy;float big=step(aSeed.w,-.5),a=fract(uTime*(1.7+aSeed.w*1.9)+aSeed.w*7.3),r=fract(sin(floor(uTime*(1.7+aSeed.w*1.9)+aSeed.w*7.3)*12.9+aSeed.w*78.)*43758.5);
vec3 d=normalize(aSeed.xyz+vec3(r-.5,.5,.5-r)*.9)*(.04+.10*r)*(1.+.7*uHeat);vec3 p=uTip*(1.+uSwell)+(big>.5?vec3(0.):d*(1.-(1.-a)*(1.-a))*1.25-vec3(0.,.09,0.)*a*a);
vec4 q=modelViewMatrix*vec4(p,1.);float s=big>.5?(.046+.03*uPulse+.008*sin(uTime*37.)):(.0046*(1.-a)+.0012)*(.6+r);vec4 v=modelViewMatrix*vec4(p+d*.001*1.5,1.);vec2 along=normalize(v.xy-q.xy+vec2(1e-5,0.));vec2 c=position.xy;if(big<.5)c=along*c.y*4.*(1.-a*.6)+vec2(-along.y,along.x)*c.x;
q.xy+=c*s*uSize;q.z+=.03*uSize;gl_Position=projectionMatrix*q;${close ? slice() : ''}vC=(big>.5?vec3(1.,.36,.07)*.36:mix(vec3(1.,.72,.28),vec3(1.,.24,.02),a)*1.5)*uLit;}`,
    fragmentShader: `varying vec2 vU;varying vec3 vC;void main(){float d=1.-length(vU);if(d<=0.)discard;gl_FragColor=vec4(vC*d*d,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
  spark.toneMapped = false; const sparks = new THREE.Mesh(sg, spark); sparks.frustumCulled = false; sparks.renderOrder = 6; inner.add(sparks);
  const tip = U.uTip.value; let time = n * 3.1, burn = 1, shook = 0; const api = {
    root, mesh, sparks, tip, glow: 0, pulse: 0,
    update(dt, left, { held = false, size = 1 } = {}) {
      const lit = left !== null && left !== undefined, ms = lit ? Math.max(0, left) : WHOLE, share = clamp(ms / WHOLE, 0, 1); time += dt; U.uLit.value = lit ? 1 : 0; U.uShare.value = share; U.uTime.value = time; U.uSize.value = size;
      burn = share; const k = burn * (FUSE.length - 1), i = Math.min(FUSE.length - 2, Math.floor(k)), f = k - i, a = FUSE[i], b = FUSE[i + 1]; tip.set(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f);
      // beats faster and faster: once a second, twice from 20 s on, four times from 10, eight in the last three
      const beat = ms > 20000 ? 1000 : ms > 10000 ? 500 : ms > 3000 ? 250 : 125, u = 1 - (ms % beat) / beat, pulse = lit ? Math.exp(-u * (beat > 400 ? 7 : 3.2)) * (0.45 + 0.55 * sm(30000, 6000, ms) || 0.45) : 0; api.pulse = U.uPulse.value = pulse;
      const heat = lit ? 0.9 * (1 - sm(1500, 24000, ms)) : 0; U.uHeat.value = heat; U.uSwell.value = 0.12 * heat * heat + pulse * (0.012 + 0.05 * heat);
      shook = lit ? 1 - sm(2000, 15000, ms) : 0; const j = shook * (held ? 0.0035 : 0.007); inner.position.set(Math.sin(time * 71) * j, Math.sin(time * 83 + 1) * j, Math.sin(time * 77 + 2) * j); inner.rotation.set(Math.sin(time * 61) * j * 6, 0, Math.sin(time * 67) * j * 6);
      api.glow = lit ? (0.55 + 0.18 * Math.sin(time * 31) + 0.14 * Math.sin(time * 53 + 1) + pulse * 0.7) * (1 + heat * 0.5) : 0;
    },
    dispose() { root.removeFromParent(); mat.dispose(); spark.dispose(); sg.dispose(); for (const e of S2 ? [S, S2] : [S]) if (!--e.used) { e.geo.dispose(); cache.delete(e.key); } },
  }; api.update(0, null); return api;
}
