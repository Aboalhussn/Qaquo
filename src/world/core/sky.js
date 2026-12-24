import * as THREE from 'three';
import { PAL } from './palette.js';
import { rng } from './kit.js';
import { TRACK } from '../../../shared/layout.js';
export const SUN_DIR = new THREE.Vector3(-0.52, 0.66, 0.54).normalize();
export function buildSky(group) {
  const c = h => new THREE.Color(h);
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: c(PAL.skyTop) }, b: { value: c(PAL.skyMid) }, l: { value: c(PAL.skyLow) }, s: { value: SUN_DIR }, sc: { value: c(PAL.sun) }, t: { value: 0 } },
    vertexShader: 'varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position.z=gl_Position.w*.99999; }',
    fragmentShader: `varying vec3 d; uniform vec3 a,b,l,s,sc; uniform float t;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      float f(vec2 p){return n(p)*.5+n(p*2.1)*.27+n(p*4.3)*.15+n(p*8.7)*.08;}
      void main(){ vec3 v=normalize(d); float y=max(v.y,0.); vec3 k=mix(l,b,smoothstep(0.,.22,y)); k=mix(k,a,smoothstep(.15,.85,y)); float su=max(dot(v,s),0.); k+=sc*(pow(su,900.)*3.+pow(su,24.)*.22);
      vec2 p=v.xz/(y+.16)*1.15+t*.004; float c0=smoothstep(.5,.74,f(p)),c1=smoothstep(.5,.74,f(p+s.xz*.09)); vec3 cl=mix(vec3(1.),vec3(.72,.82,.96),c1*.75); k=mix(k,cl,c0*smoothstep(.1,.45,y)*.3);
      gl_FragColor=vec4(k,1.); #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`.replace('vec4(k,1.); #include', 'vec4(k,1.);\n#include') });
  const s = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), m); s.frustumCulled = false; s.renderOrder = -10; s.name = 'sky'; group.add(s); s.onBeforeRender = (r, sc, cam) => { if (cam.isPerspectiveCamera) group.userData.camera = cam; }; // whoever looks at the world
  return dt => { m.uniforms.t.value += dt; };
}
// Big soft puffs that sit around the island and drift slowly.
export function buildClouds(group, quality) {
  const r = rng(77), top = new THREE.Color(0xffffff), low = new THREE.Color(0xa9c6ee), c = new THREE.Color();
  const puff = detail => { const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position, col = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const l = Math.hypot(p.getX(i), p.getY(i), p.getZ(i)), n = new THREE.Vector3(p.getX(i) / l, p.getY(i) / l, p.getZ(i) / l); c.copy(low).lerp(top, THREE.MathUtils.smoothstep(n.y * 0.8 + n.dot(SUN_DIR) * 0.45, -0.75, 0.5)); col.set([c.r, c.g, c.b], i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g; };
  const items = [], N = 22;
  for (let k = 0; k < N; k++) {
    const a = (k / N) * 6.283 + r(-0.1, 0.1), R = r(560, 1150), S = r(20, 34) * (R / 700), y = r(105, 215) * (R / 750), X = 40 + Math.cos(a) * R, Z = Math.sin(a) * R, n = 5 + Math.floor(r(0, 4)), tx = -Math.sin(a), tz = Math.cos(a);
    for (let j = 0; j < n; j++) { const u = (j / (n - 1)) * 2 - 1, s = S * (1.1 - Math.abs(u) * 0.62) * r(0.85, 1.12); items.push([X + tx * u * S * 1.9, y + s * 0.42 + r(-2, 2), Z + tz * u * S * 1.9, s]); }
    items.push([X, y + S * 1.0, Z, S * 0.8]);
  }
  const m = new THREE.InstancedMesh(puff(quality === 'low' ? 1 : 2), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }), items.length), M = new THREE.Matrix4();
  items.forEach((t, i) => m.setMatrixAt(i, M.makeScale(t[3] * 1.12, t[3] * 0.78, t[3] * 1.12).setPosition(t[0], t[1], t[2]))); m.frustumCulled = false; m.name = 'clouds'; m.userData.lighter = () => puff(1); group.add(m);
  return dt => { m.rotation.y += dt * 0.0012; };
}
export function buildLights(group, quality) {
  const sun = new THREE.DirectionalLight(0xffe7c2, 3.1), hemi = new THREE.HemisphereLight(0xb9ddff, 0x9a8f6a, 1.25), R = quality === 'low' ? 50 : 80;
  sun.castShadow = true; sun.shadow.mapSize.setScalar(quality === 'low' ? 1024 : 2048); Object.assign(sun.shadow.camera, { left: -R, right: R, top: R, bottom: -R, near: 10, far: 420 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.35; sun.shadow.intensity = 0.86;
  group.add(sun, sun.target, hemi);
  const tx = (R * 2) / sun.shadow.mapSize.x * 4, f = new THREE.Vector3();
  const focus = p => { f.copy(p); f.x = Math.round(f.x / tx) * tx; f.z = Math.round(f.z / tx) * tx; f.y = Math.round(f.y / 4) * 4; sun.target.position.copy(f); sun.position.copy(f).addScaledVector(SUN_DIR, 200); };
  focus(new THREE.Vector3(-240, 0, 60));
  // On low the shadow picture is not drawn every frame. In a race only standing things throw shadows there (karts have a painted one),
  // so it is enough to draw it again every few metres; on foot it is every second frame.
  const last = new THREE.Vector3(1e9, 0, 0), was = new THREE.Vector3(); let n = 0, speed = 0;
  const follow = (p, dt, shadowMap) => {
    if (quality !== 'low' || !shadowMap) return focus(p);
    const v = Math.hypot(p.x - was.x, p.z - was.z) / Math.max(dt, 1e-3); was.set(p.x, p.y, p.z); if (dt > 0) speed += (Math.min(v, 60) - speed) * Math.min(1, dt * 4);
    shadowMap.autoUpdate = false; if (speed > 12 ? last.distanceTo(was) < 4 : last.distanceTo(was) < 8 && ++n % 2) return; last.copy(was); focus(p); shadowMap.needsUpdate = true;
  };
  // One shadow picture for the whole track, for a divided screen: drawn once, sharp enough for small views. The next follow() goes back.
  const cam = sun.shadow.camera, usual = { left: cam.left, right: cam.right, top: cam.top, bottom: cam.bottom, near: cam.near, far: cam.far, bias: sun.shadow.bias, size: sun.shadow.mapSize.x };
  const whole = (on, shadowMap, most = 4096) => {
    last.set(1e9, 0, 0); if (shadowMap) shadowMap.autoUpdate = !on;
    if (!on) { const { size, bias, ...c } = usual; Object.assign(cam, c); sun.shadow.bias = bias; sun.shadow.mapSize.setScalar(size); cam.updateProjectionMatrix(); return; }
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < TRACK.N; i += 4) { x0 = Math.min(x0, TRACK.x[i]); x1 = Math.max(x1, TRACK.x[i]); z0 = Math.min(z0, TRACK.z[i]); z1 = Math.max(z1, TRACK.z[i]); }
    f.set((x0 + x1) / 2, 10, (z0 + z1) / 2); sun.target.position.copy(f); sun.position.copy(f).addScaledVector(SUN_DIR, 600);
    const m = new THREE.Matrix4().lookAt(sun.position, f, sun.up).setPosition(sun.position).invert(), v = new THREE.Vector3(), b = new THREE.Box3(), pad = 55; for (const x of [x0 - pad, x1 + pad]) for (const z of [z0 - pad, z1 + pad]) for (const y of [-4, 40]) b.expandByPoint(v.set(x, y, z).applyMatrix4(m));
    Object.assign(cam, { left: b.min.x, right: b.max.x, bottom: b.min.y, top: b.max.y, near: Math.max(1, -b.max.z - 60), far: -b.min.z + 10 }); cam.updateProjectionMatrix();
    const w = Math.min(4096, most); sun.shadow.mapSize.set(w, w / 2); sun.shadow.bias = usual.bias * (usual.far - usual.near) / (cam.far - cam.near);
  };
  return { sun, hemi, focus, follow, whole };
}
// Soft reflections for shiny things, baked once from the sky colours.
export function skyEnv(renderer) {
  const s = new THREE.Scene(); buildSky(s); const f = new THREE.Mesh(new THREE.CircleGeometry(40, 24).rotateX(-Math.PI / 2).translate(0, -2, 0), new THREE.MeshBasicMaterial({ color: 0x7d9a5c })); s.add(f);
  const p = new THREE.PMREMGenerator(renderer), t = p.fromScene(s, 0.02, 0.1, 100).texture; p.dispose(); return t;
}
