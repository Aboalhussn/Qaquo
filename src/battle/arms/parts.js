// Small toy-shop toolbox: painted low-poly parts merged into one mesh. Forward is -Z.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const _c = new THREE.Color(), _d = new THREE.Color();
// o: x y z, rx ry rz, s (number or [x,y,z]), rough, metal, low (darker colour at the bottom), by(cx, cy, cz, i) -> colour per triangle
export function P(g, color, o = {}) {
  const by = o.by || g.userData.by; if (by && g.index) g = g.toNonIndexed();
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  if (!g.attributes.normal) g.computeVertexNormals();
  const p = g.attributes.position, n = p.count, col = new Float32Array(n * 3), mat = new Float32Array(n * 2);
  g.computeBoundingBox(); const lo = g.boundingBox.min.y, hi = Math.max(lo + 1e-6, g.boundingBox.max.y); _c.set(color); if (o.low !== undefined) _d.set(o.low);
  for (let i = 0; i < n; i++) {
    if (by && i % 3 === 0) _c.set(by((p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3, i / 3));
    const t = o.low === undefined ? 1 : (p.getY(i) - lo) / (hi - lo);
    col[i * 3] = _d.r + (_c.r - _d.r) * t; col[i * 3 + 1] = _d.g + (_c.g - _d.g) * t; col[i * 3 + 2] = _d.b + (_c.b - _d.b) * t;
    if (o.low === undefined) { col[i * 3] = _c.r; col[i * 3 + 1] = _c.g; col[i * 3 + 2] = _c.b; }
    mat[i * 2] = o.rough ?? 0.5; mat[i * 2 + 1] = o.metal ?? 0;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aMat', new THREE.BufferAttribute(mat, 2));
  if (!g.index) { const a = new Uint16Array(n); for (let i = 0; i < n; i++) a[i] = i; g.setIndex(new THREE.BufferAttribute(a, 1)); }
  const s = o.s ?? 1; g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(o.x || 0, o.y || 0, o.z || 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ')), Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s)));
  g.morphAttributes = {}; return g;
}
export const merge = list => { const g = mergeGeometries(list); g.computeBoundingSphere(); return g; };
export const tris = g => (g.index ? g.index.count : g.attributes.position.count) / 3;
// Box with soft cut edges: 44 triangles, normals of the big faces, so light rolls over the edge.
export function chunk(w, h, d, c = 0.015) {
  const H = [w / 2, h / 2, d / 2], pos = [], nor = [], idx = [], id = (sx, sy, sz, a) => ((sx > 0) * 4 + (sy > 0) * 2 + (sz > 0)) * 3 + a, S = [-1, 1];
  for (const sx of S) for (const sy of S) for (const sz of S) for (let a = 0; a < 3; a++) { const s = [sx, sy, sz]; for (let k = 0; k < 3; k++) { pos.push(s[k] * (H[k] - (k === a ? 0 : c))); nor.push(k === a ? s[k] : 0); } }
  const tri = (a, b, e) => { const v = i => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]], A = v(a), B = v(b), E = v(e), u = B.map((q, i) => q - A[i]), t = E.map((q, i) => q - A[i]), n = [u[1] * t[2] - u[2] * t[1], u[2] * t[0] - u[0] * t[2], u[0] * t[1] - u[1] * t[0]], out = n[0] * nor[a * 3] + n[1] * nor[a * 3 + 1] + n[2] * nor[a * 3 + 2] + n[0] * nor[b * 3] + n[1] * nor[b * 3 + 1] + n[2] * nor[b * 3 + 2] + n[0] * nor[e * 3] + n[1] * nor[e * 3 + 1] + n[2] * nor[e * 3 + 2]; out > 0 ? idx.push(a, b, e) : idx.push(a, e, b); };
  const quad = (a, b, e, f) => { tri(a, b, e); tri(a, e, f); };
  for (let a = 0; a < 3; a++) { const b = (a + 1) % 3, e = (a + 2) % 3, at = (i, j, k, ax) => { const s = []; s[a] = i; s[b] = j; s[e] = k; return id(...s, ax); };
    for (const s of S) { quad(at(s, -1, -1, a), at(s, 1, -1, a), at(s, 1, 1, a), at(s, -1, 1, a)); for (const t of S) quad(at(-1, s, t, b), at(1, s, t, b), at(1, s, t, e), at(-1, s, t, e)); } }
  for (const x of S) for (const y of S) for (const z of S) tri(id(x, y, z, 0), id(x, y, z, 1), id(x, y, z, 2));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return g;
}
const V2 = pts => pts.map(p => new THREE.Vector2(p[0], p[1]));
export const turn = (pts, seg = 12) => new THREE.LatheGeometry(V2(pts), seg);                             // [radius, up]
export const pipe = (pts, seg = 12) => new THREE.LatheGeometry(V2(pts), seg).rotateX(-Math.PI / 2);       // [radius, forward]; listed back to front
export const rod = (r, a, b, seg = 8) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), g = new THREE.CylinderGeometry(r, r, d.length(), seg, 1); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); return g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); };
export const hose = (pts, r, n = 14, seg = 6) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), n, r, seg);
export const ball = (r, w = 10, h = 7) => new THREE.SphereGeometry(r, w, h);
export const donut = (R, r, a = 6, b = 14) => new THREE.TorusGeometry(R, r, a, b);
// Side view cut out of a board: pts = [forward, up], thickness along x.
export const board = (pts, thick, bevel = 0.012) => { const s = new THREE.Shape(V2(pts)); return new THREE.ExtrudeGeometry(s, { depth: thick - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1, curveSegments: 5 }).translate(0, 0, -thick / 2 + bevel).rotateY(Math.PI / 2); };
// Pillow with stripes: rings along x, each ring one colour. rows = stripes, seg = around.
export function cushion(w, h, d, rows = 9, seg = 8, colors = [0xfffdf6, 0x8a6cff]) { const pos = [], idx = [], n = rows, f = (v, k) => Math.sign(v) * Math.abs(v) ** k;
  for (let i = 0; i <= n; i++) { const x = (i / n) * 2 - 1, q = Math.max(0.0, 1 - Math.abs(x) ** 3.4) ** 0.5 * 0.93 + 0.07, flat = Math.max(0, 1 - Math.abs(x) ** 2.4) ** 0.7 * 0.8 + 0.2; const end = i % n ? 1 : 0; for (let k = 0; k <= seg; k++) { const a = (k / seg) * Math.PI * 2; pos.push(x * w / 2, end * f(Math.sin(a), 0.85) * h / 2 * Math.min(q, flat), end * f(Math.cos(a), 0.6) * d / 2 * (0.25 + 0.75 * q)); } }
  const M = seg + 1; for (let i = 0; i < n; i++) for (let k = 0; k < seg; k++) { const a = i * M + k, b = a + M; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); { const N = g.attributes.normal; for (let i = 0; i <= n; i++) { const a = i * M, b = a + seg, y = N.getY(a) + N.getY(b), x = N.getX(a) + N.getX(b), z = N.getZ(a) + N.getZ(b), l = Math.hypot(x, y, z) || 1; for (const v of [a, b]) N.setXYZ(v, x / l, y / l, z / l); } }
  g.userData.by = (x, y, z, i) => colors[Math.floor(i / (seg * 2)) % colors.length]; return g; }
// Colour each band of a turned shape: list has one colour per step of its profile.
export const bands = list => (x, y, z, i) => list[Math.floor(i / 2) % list.length];
export function tomatoParts(r, o = {}, seg = 8, rows = 5) { const g = ball(r, seg, rows), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + 0.05 * Math.cos(a * 5), y = p.getY(i); p.setXYZ(i, p.getX(i) * k, y * 0.86 - (y > r * 0.8 ? r * 0.12 : 0), p.getZ(i) * k); } g.computeVertexNormals();
  const rx = o.rx || 0, rz = o.rz || 0, up = new THREE.Vector3(0, r * 0.82, 0).applyEuler(new THREE.Euler(rx, 0, rz, 'YXZ')), at = { x: (o.x || 0) + up.x, y: (o.y || 0) + up.y, z: (o.z || 0) + up.z, rx, rz };
  return [P(g, 0xff4a30, { ...o, low: 0xd9301f, rough: 0.28 }), P(star3(r * 0.72, r * 0.26, r * 0.05), 0x4fae3a, { ...at, rough: 0.7 }), P(new THREE.CylinderGeometry(r * 0.07, r * 0.1, r * 0.34, 4, 1, true), 0x3f8f35, { x: at.x + up.x * 0.15, y: at.y + up.y * 0.15, z: at.z + up.z * 0.15, rx, rz, rough: 0.7 })]; }
// Five pointed flat star lying on y = 0, tips drooping.
export function star3(R, r, h, n = 5) { const pos = [0, h, 0], idx = []; for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * Math.PI * 2, q = i % 2 ? r : R; pos.push(Math.cos(a) * q, i % 2 ? h * 0.6 : -h * 1.4, Math.sin(a) * q); idx.push(0, 1 + ((i + 1) % (n * 2)), 1 + i); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; }

// One material for every solid toy: colour, roughness and metal come from the vertices.
let toy;
export function toyMaterial() {
  if (toy) return toy;
  toy = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, envMapIntensity: 1.6 });
  toy.onBeforeCompile = s => {
    s.vertexShader = 'attribute vec2 aMat;varying vec2 vMat;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvMat=aMat;');
    s.fragmentShader = 'varying vec2 vMat;\n' + s.fragmentShader.replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vMat.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=min(vMat.y,1.)*step(vMat.y,1.5);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{ float rim=pow(1.-saturate(dot(normalize(vNormal),normalize(vViewPosition))),3.); totalEmissiveRadiance+=diffuseColor.rgb*(.10+.35*rim+step(1.5,vMat.y)*1.6); }'); // soft lift so the toy never goes black in the shade
  };
  toy.customProgramCacheKey = () => 'qtoy'; return toy;
}
// Clear plastic with water inside. lvl = height of the surface, tilt = slope of the surface in x and z.
export function tankMaterial() {
  const m = new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false, uniforms: { lvl: { value: 1 }, lo: { value: 0 }, hi: { value: 1 }, tilt: { value: new THREE.Vector2() }, tm: { value: 0 } },
    vertexShader: 'varying vec3 p,n,v; void main(){ p=position; n=normalMatrix*normal; vec4 q=modelViewMatrix*vec4(position,1.); v=-q.xyz; gl_Position=projectionMatrix*q; }',
    fragmentShader: `varying vec3 p,n,v; uniform float lvl,lo,hi,tm; uniform vec2 tilt;
      void main(){ vec3 N=normalize(n),W=normalize(v); float f=1.-abs(dot(N,W)); float y=mix(lo,hi,lvl)+dot(tilt,p.xz)+.004*sin(p.x*60.+tm*9.);
      float w=step(p.y,y)*step(.001,lvl); vec3 c=mix(vec3(.80,.95,1.),mix(vec3(.02,.42,.86),vec3(.12,.72,.95),smoothstep(lo,hi,p.y)),w); float a=mix(.20+.5*f*f,.86,w);
      float foam=w*smoothstep(.022,.008,y-p.y); c=mix(c,vec3(.93,1.,1.),foam); vec2 g=vec2(atan(p.x,p.z)*1.91,p.y*15.-tm*.6),I=floor(g); float hh=fract(sin(dot(vec2(mod(I.x+6.,12.),I.y),vec2(12.9,78.2)))*437.5); vec2 b=fract(g)-.5+vec2(hh-.5,fract(hh*7.)-.5)*.55; c=mix(c,vec3(.78,.96,1.),w*step(.55,hh)*step(length(b),.07+.09*fract(hh*13.))*.6);
      float s=pow(max(dot(N,normalize(W+vec3(-.3,.9,.5))),0.),40.); c+=s; a=max(a,s); if(!gl_FrontFacing) a*=.5;
      gl_FragColor=vec4(c,a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` });
  return m;
}
