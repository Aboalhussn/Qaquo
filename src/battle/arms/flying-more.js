// The shots of launchers 5 to 9: falafel, syrup, football, flip-flop, soap bubble. Forward is -Z, one mesh each.
import * as THREE from 'three';
import { PAL } from '../../world/core/palette.js';
import { P, merge, turn, hose, ball, bands } from './parts.js';
import { rng } from '../../world/core/kit.js';
// Crisp golden ball: bumpy, with darker crust and a few green herbs.
export function falafelGeo(r = 0.13) {
  const g = ball(r, 10, 7), p = g.attributes.position, R = rng(17), C = [0xd08434, 0xc4772a, 0xdc9444, 0xb76a22, 0xd08434, 0xc97d30, 0xe2a052, 0xc4772a, 0xd08434, 0xa85c1c, 0xdc9444, 0xcb7f30, 0x8ea23a], at = new Map();
  for (let i = 0; i < p.count; i++) { const id = [p.getX(i), p.getY(i), p.getZ(i)].map(v => Math.round(v * 1e3)).join(); let k = at.get(id); if (!k) at.set(id, k = R(0.88, 1.1)); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.94, p.getZ(i) * k); } g.computeVertexNormals();
  return P(g, 0xb8702c, { rough: 0.85, by: () => C[(R() * C.length * 0.999) | 0] });
}
// A fat glossy drop, head forward.
export function syrupGeo(r = 0.18) {
  const g = turn([[0, -1], [0.5, -0.87], [0.87, -0.5], [1, 0], [0.9, 0.44], [0.62, 0.86], [0.3, 1.18], [0.1, 1.42], [0, 1.46]].map(q => [q[0] * r, q[1] * r]), 10).rotateX(Math.PI / 2);
  // two painted shines on each side, so it reads as wet from anywhere, and an amber edge where light comes through
  const shine = (a, b, s, z) => P(ball(r * 0.2, 6, 4), 0xffe6bd, { x: a * r * 0.72, y: b * r * 0.62, z: z * r, rz: -a * 0.8, s: [s * 0.55, s * 0.3, s * 1.9], rough: 0.2 });
  return merge([P(g, 0x7a2f0a, { rough: 0.04, by: bands([0xa84f12, 0x8a390c, 0x742a08, 0x6a2506, 0x7a2f0a, 0x93420e, 0xb8641a, 0xd98a30]) }), shine(1, 1, 1, -0.22), shine(-1, 1, 1, -0.22), P(ball(r * 0.26, 7, 5), 0x8a390c, { z: r * 1.85, y: -r * 0.1, rough: 0.04 })]);
}
// Football: every face of an icosahedron cut in nine, so its corners make the twelve patches.
export function footballGeo(r = 0.25) {
  const c = new THREE.IcosahedronGeometry(1, 0).attributes.position, v = [], inks = [PAL.coral, 0x2d6df6, 0x8a4dff, 0x12a86b, 0xff9130, 0x2d6df6];
  for (let i = 0; i < c.count; i++) { const q = new THREE.Vector3().fromBufferAttribute(c, i); if (!v.some(w => w.distanceTo(q) < 0.01)) v.push(q); }
  const q = new THREE.Vector3(); return P(new THREE.IcosahedronGeometry(r, 2), 0xffffff, { rough: 0.35, by: (x, y, z) => { q.set(x, y, z).normalize(); const i = v.findIndex(w => w.dot(q) > 0.945); return i < 0 ? 0xfffdf6 : inks[v[i].y < -1e-3 || (Math.abs(v[i].y) < 1e-3 && v[i].x < 0) ? (i * 5 + 1) % 6 : i % 6]; } });
}
// Flip-flop lying flat, toe forward, in the colours of the one on the slingshot.
export function slipperGeo(s = 1) {
  const half = [[0, 0.3], [0.07, 0.285], [0.118, 0.22], [0.122, 0.12], [0.092, -0.02], [0.092, -0.16], [0.07, -0.25], [0, -0.28]], out = half.concat(half.slice(1, -1).reverse().map(([x, y]) => [-x, y]));
  const slab = (k, h, y, c, o) => P(new THREE.ExtrudeGeometry(new THREE.Shape(out.map(q => new THREE.Vector2(q[0] * k, q[1] * (1 - (1 - k) * 0.5)))), { depth: h, bevelEnabled: false }).rotateX(-Math.PI / 2), c, { y, ...o });
  const g = merge([slab(1, 0.036, -0.036, 0x2d7ff9, { rough: 0.6 }), slab(0.93, 0.02, 0, 0xff6b57, { rough: 0.7 }),
    ...[-1, 1].map(d => P(hose([[0, 0.02, -0.19], [d * 0.035, 0.085, -0.13], [d * 0.085, 0.085, -0.03], [d * 0.1, 0.0, 0.07]], 0.024, 7, 5), 0xffc531, { rough: 0.4 })), P(ball(0.03, 6, 4), PAL.white, { y: 0.045, z: -0.185, rough: 0.4 })]);
  return g.scale(s, s, s);
}
// A bubble is one card that always faces the camera and draws a thin shiny ball. Column 0 of the instance holds [size, phase].
export const bubbleGeo = () => new THREE.PlaneGeometry(2, 2);
export const bubbleMaterial = time => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: time },
  vertexShader: `uniform float t; varying vec2 u; varying float h;
    void main(){ h=instanceMatrix[0].y; float s=instanceMatrix[0].x; vec4 q=viewMatrix*vec4(instanceMatrix[3].xyz,1.); float w=sin(t*7.+h*3.)*.055,v=sin(t*5.3+h*5.)*.05; u=position.xy*1.04;
    q.xy+=vec2(position.x*(1.+w)+position.y*v,position.y*(1.-w)+position.x*v)*s*1.04; gl_Position=projectionMatrix*q; }`,
  fragmentShader: `uniform float t; varying vec2 u; varying float h;
    void main(){ float r=length(u); if(r>1.) discard; float e=smoothstep(1.,.965,r),z=sqrt(max(0.,1.-r*r)),f=pow(1.-z,1.45);
    float a=atan(u.y,u.x),k=z*2.2+.35*sin(a*2.+t*1.3+h)+.25*sin(u.y*5.-t*1.7+h*2.); vec3 c=.62+.38*cos(6.2832*(k+vec3(0.,.36,.68))); c=mix(c,vec3(1.),.12);
    float al=.15+.85*f; float w1=smoothstep(.055,.0,abs(r-.80))*smoothstep(.62,.35,abs(a-2.25)),w2=smoothstep(.17,.09,length(u-vec2(.40,-.52))*1.4),w3=smoothstep(.12,.06,length(u-vec2(-.34,.40)));
    float w=max(max(w1,w3),w2*.65); c=mix(c,vec3(1.),w); al=max(al,w*.95); gl_FragColor=vec4(c,al*e);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }` });
let list; export const flyingMore = () => { if (!list) { list = [falafelGeo(), syrupGeo(), footballGeo(), slipperGeo(1.3), bubbleGeo()]; list.forEach(g => g.computeBoundingSphere()); } return list; };
