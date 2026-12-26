// Light on the water, mist, sun shafts and the far edge of the marsh. A few cheap see-through surfaces, no picture files.
import * as THREE from 'three';
import { C, G, join, raw, rgb } from './shapes.js';
import { rng } from '../../core/kit.js';
const add = (k, geo, mat, name, order) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.renderOrder = order; m.frustumCulled = false; m.userData.bystander = true; k.group.add(m); return m; };
export function glitter(k, dir) { // the path of the sun: a warm band toward the sun, broken into sparks near the eye
  const W = k.L.WORLD, w = W.maxX - W.minX + 2400, h = W.maxZ - W.minZ + 2400, t = { value: 0 }, low = k.quality === 'low', s = new THREE.Vector2(dir.x, dir.z).normalize();
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -40, blending: THREE.AdditiveBlending, uniforms: { t, s: { value: s } }, vertexShader: 'varying vec3 w; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
    fragmentShader: `varying vec3 w; uniform float t; uniform vec2 s; float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){ vec2 d=w.xz-cameraPosition.xz; float l=length(d),a=dot(d/l,s); if(a<.55)discard; float side=abs(dot(d,vec2(-s.y,s.x))),band=exp(-pow(side/(5.+l*.17),2.)),wide=smoothstep(.55,1.,a);
        vec2 q=vec2(dot(w.xz,s)*.3,dot(w.xz,vec2(-s.y,s.x))*.62); float v=n(q*1.7+vec2(t*.9,t*.3))${low ? '' : '*.6+n(q*3.9-vec2(t*1.3,-t*.6))*.4'}; float far=smoothstep(70.,420.,l),sp=mix(smoothstep(.56,.74,v),.42+v*.3,far);
        float e=sp*(band*1.15+wide*wide*.22)*smoothstep(4.,26.,l)*(1.-smoothstep(900.,1500.,l))*(1.-smoothstep(45.,160.,cameraPosition.y)*.93); gl_FragColor=vec4(vec3(1.,.8,.5)*e,1.);
        #include <colorspace_fragment>
      }` });
  add(k, new THREE.PlaneGeometry(w, h).rotateX(-Math.PI / 2).translate((W.minX + W.maxX) / 2, 0.05, (W.minZ + W.maxZ) / 2), m, 'water:glitter', 3); k.animate((dt, time) => { t.value = time; });
}
export function mist(k, spots, color = 0xfff1df) { // soft sheets that always face you; they fade when you come close. [x, y, z, width, height, strength]
  const g = new THREE.PlaneGeometry(1, 1), n = spots.length, a = new Float32Array(n * 4), s = new Float32Array(n * 2), ig = new THREE.InstancedBufferGeometry(); ig.index = g.index; ig.setAttribute('position', g.attributes.position); spots.forEach((p, i) => { a.set([p[0], p[1], p[2], p[5]], i * 4); s.set([p[3], p[4]], i * 2); }); ig.setAttribute('at', new THREE.InstancedBufferAttribute(a, 4)); ig.setAttribute('sz', new THREE.InstancedBufferAttribute(s, 2)); ig.instanceCount = n; const t = { value: 0 };
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { c: { value: new THREE.Color(color) }, t }, vertexShader: 'attribute vec4 at; attribute vec2 sz; varying vec2 u; varying float o; uniform float t; void main(){ u=position.xy*2.; vec3 p=at.xyz; p.x+=sin(t*.05+at.z)*6.; vec3 f=cameraPosition-p; f.y=0.; float l=length(f); f/=max(l,.01); vec3 r=vec3(f.z,0.,-f.x); p+=r*position.x*sz.x; p.y+=(position.y+.5)*sz.y; o=at.w*smoothstep(45.,130.,l)*(1.-smoothstep(480.,700.,l)*.5)*(1.-smoothstep(50.,140.,cameraPosition.y)); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }',
    fragmentShader: 'varying vec2 u; varying float o; uniform vec3 c; void main(){ float a=(1.-u.x*u.x); a*=a*smoothstep(1.,-.7,u.y)*smoothstep(-1.,-.75,u.y); gl_FragColor=vec4(c,a*o);\n#include <colorspace_fragment>\n}' });
  add(k, ig, m, 'water:mist', 4); k.animate((dt, time) => { t.value = time; });
}
export function shafts(k, list, dir) { // slanting beams between the palms: [x, y, z, length, width]. y = where they meet the ground
  const pos = [], col = [], c = rgb(0xffe9bd), d = dir.clone().normalize(), r = rng(9); for (const [x, y, z, L, w] of list) for (let i = 0; i < 2; i++) { const a = i * 1.5 + r(0, 0.6), px = Math.cos(a) * w / 2, pz = Math.sin(a) * w / 2, T = [x + d.x * L, y + d.y * L, z + d.z * L], k0 = 0.07 * r(0.7, 1.2), Y = [x, y, z], M = Y.map((v, q) => v + (T[q] - v) * 0.55); for (const [P0, P1, q0, q1] of [[Y, M, 0.5, 1], [M, T, 1, 0]]) for (const e of [1, -1]) { const A = P0, B = P1, A1 = [A[0] + px * e, A[1], A[2] + pz * e], B1 = [B[0] + px * e, B[1], B[2] + pz * e]; for (const [p, q] of [[A, q0], [A1, 0], [B, q1], [A1, 0], [B1, 0], [B, q1]]) { pos.push(p[0], p[1], p[2]); col.push(...c.map(v => v * q * k0)); } } }
  add(k, raw(pos, col), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }), 'water:shafts', 5);
}
export function horizon(k) { // rings of reeds and palms in the haze, and pale hills behind them, so the map has no edge
  const r = rng(31), W = k.L.WORLD, cx = (W.minX + W.maxX) / 2, cz = (W.minZ + W.maxZ) / 2, ring = (R, base, amp, c0, c1, n, step) => { const pos = [], col = [], a = rgb(c0), b = rgb(c1); let h = base; for (let i = 0; i < n; i++) { const t0 = (i / n) * 6.283, t1 = ((i + 1) / n) * 6.283, h1 = i === n - 1 ? base : Math.max(base * 0.35, base + amp * (Math.sin(i * 0.37 * step) * 0.6 + Math.sin(i * 0.91 * step + 2) * 0.4) + r(-amp, amp) * 0.25), P = (t, y) => [cx + Math.cos(t) * R * 1.12, y, cz + Math.sin(t) * R * 0.9]; for (const [p, c] of [[P(t0, -1), a], [P(t0, h), b], [P(t1, -1), a], [P(t1, -1), a], [P(t0, h), b], [P(t1, h1), b]]) { pos.push(...p); col.push(...c); } h = h1; } return raw(pos, col); };
  const far = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide }); add(k, join([ring(1250, 46, 34, 0xf4dccb, 0xc3cfe4, 90, 1), ring(980, 22, 16, 0xf0dcc6, 0xaac7d2, 110, 1.6)]), far, 'sky:hills', -5);
  const near = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }); add(k, join([ring(640, 4.4, 2.6, 0x5f9f80, 0x8fc09a, 260, 2.6), ring(520, 3.2, 2.4, 0x4f9a6a, 0x9acb74, 260, 3.4)]), near, 'water:reeds', 0);
}
