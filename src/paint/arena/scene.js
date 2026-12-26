// Sky, river, far banks and the light everything stands in. Only scenery: nothing here can be reached.
import * as THREE from 'three';
import { Build } from './build.js';
import { PLAN, rng } from './textures.js';
export const SUN = new THREE.Vector3(-0.66, 0.74, 0.14).normalize(), FOG = 0xd9e6ea;
const v = c => { const k = new THREE.Color(c); return `vec3(${k.r.toFixed(3)},${k.g.toFixed(3)},${k.b.toFixed(3)})`; };
// The sky of a place as GLSL: vec3 skyAt(vec3 d, float clouds). Colours from the horizon up; glow = around the sun; cover: how much is clouded, lower = more; extra: more GLSL that may change c.
export const skyOf = ({ low = 0xe8f0f2, mid = 0xa2d2f1, high = 0x5aa2de, warm = 0xffefce, glow = 1, lit = 0xfffcf6, shade = 0xe9eff6, cover = 0.555, extra = '' } = {}) => `vec3 skyAt(vec3 d,float clouds){float h=max(d.y,0.);vec3 c=mix(${v(low)},${v(mid)},smoothstep(.0,.26,h));c=mix(c,${v(high)},smoothstep(.18,.9,h));float s=max(dot(d,uSun),0.);c=mix(c,${v(warm)},pow(max(0.,1.-h*2.6),3.)*(.22+.5*pow(s*.5+.5,3.))*${glow.toFixed(2)});c+=${v(warm)}*vec3(1.,.93,.81)*(pow(s,9.)*.16+pow(s,90.)*.35)*${glow.toFixed(2)};
${extra}
if(clouds>0.&&d.y>.01){vec2 u=d.xz/(d.y+.16);vec4 a=texture2D(uNoise,u*.05+uTime*.0004),b=texture2D(uNoise,u*.17+.4-uTime*.0006),e=texture2D(uNoise,u*.6+.1);float k=a.r*.62+b.g*.28+e.r*.12;float m=smoothstep(${cover.toFixed(3)},${(cover + 0.07).toFixed(3)},k)*smoothstep(.02,.16,d.y),t=smoothstep(${(cover + 0.025).toFixed(3)},.80,k);c=mix(c,mix(${v(lit)},${v(shade)},t*.55)*1.02,m*.9*clouds);}
return c;}`;
export const SKY = `vec3 skyAt(vec3 d,float clouds){float h=max(d.y,0.);vec3 c=mix(vec3(.80,.87,.90),vec3(.36,.64,.88),smoothstep(.0,.26,h));c=mix(c,vec3(.10,.36,.74),smoothstep(.18,.9,h));float s=max(dot(d,uSun),0.);c=mix(c,vec3(1.,.86,.62),pow(max(0.,1.-h*2.6),3.)*(.22+.5*pow(s*.5+.5,3.)));c+=vec3(1.,.8,.5)*(pow(s,9.)*.16+pow(s,90.)*.35);
if(clouds>0.&&d.y>.01){vec2 u=d.xz/(d.y+.16);vec4 a=texture2D(uNoise,u*.05+uTime*.0004),b=texture2D(uNoise,u*.17+.4-uTime*.0006),e=texture2D(uNoise,u*.6+.1);float k=a.r*.62+b.g*.28+e.r*.12;float m=smoothstep(.555,.625,k)*smoothstep(.02,.16,d.y),t=smoothstep(.58,.80,k);c=mix(c,mix(vec3(1.,.97,.92),vec3(.82,.86,.92),t*.55)*1.02,m*.9*clouds);}
return c;}`;
export function createSky(U, sky = SKY, disc = 0xffeecc) {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uSun: U.uSun, uNoise: U.uNoise, uTime: U.uTime, uDisc: { value: 1 } }, vertexShader: 'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}', fragmentShader: `varying vec3 vD;uniform vec3 uSun;uniform sampler2D uNoise;uniform float uTime,uDisc;${sky}\nvoid main(){vec3 d=normalize(vD);vec3 c=skyAt(d,1.);c+=${v(disc)}*smoothstep(.9988,.9994,dot(d,uSun))*uDisc;gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
  const s = new THREE.Mesh(new THREE.SphereGeometry(100, 24, 16), m); s.frustumCulled = false; s.renderOrder = -5; s.name = 'sky'; return s;
}
// light from all sides, taken once from the sky and a warm floor
export function environment(renderer, U, look = {}) {
  const sc = new THREE.Scene(), sky = createSky(U, look.sky), g = new THREE.Mesh(new THREE.CircleGeometry(90, 24), new THREE.MeshBasicMaterial({ color: look.under ?? 0xb9aa94 })); sky.scale.setScalar(1); sky.material.uniforms.uDisc = { value: 0 }; g.rotation.x = -Math.PI / 2; g.position.y = -4; sc.add(sky, g);
  const p = new THREE.PMREMGenerator(renderer), t = p.fromScene(sc, 0.03, 0.1, 200); p.dispose(); sky.geometry.dispose(); sky.material.dispose(); g.geometry.dispose(); g.material.dispose(); return t;
}
export function createRiver(U, low, level, { deep = 'vec3(.035,.22,.25)', shallow = 'vec3(.075,.36,.36)', mirror = 'vec3(.42,.63,.70)', shore = 'vec3(.12,.47,.45)', foam = 'vec3(.86,.95,.94)', froth = 1 } = {}) {
  const m = low ? new THREE.MeshLambertMaterial({ color: 0xffffff }) : new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.16, metalness: 0 });
  m.onBeforeCompile = s => {
    for (const k of ['uNoise', 'uPlan', 'uTime', 'uSun']) s.uniforms[k] = U[k];
    s.vertexShader = 'varying vec3 vW;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
    let f = `varying vec3 vW;uniform sampler2D uNoise,uPlan;uniform float uTime;uniform vec3 uSun;\n\n` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec2 q=vW.xz;float t=uTime;vec4 a=texture2D(uNoise,q*.034+vec2(.011,.02)*t),b=texture2D(uNoise,q*.11+vec2(-.03,.035)*t),c=texture2D(uNoise,q*.019-vec2(.004,.009)*t);
      vec2 rip=vec2(a.r+b.g-1.,a.g+b.r-1.);vec3 wn=normalize(vec3(rip.x*.34,1.,rip.y*.34));vec3 eye=normalize(cameraPosition-vW);float fr=pow(1.-max(dot(wn,eye),0.),4.);
      vec3 w=mix(${deep},${shallow},smoothstep(.3,.75,c.r+rip.x*.22));w=mix(w,${mirror},fr*.75);
      vec2 u=vec2(q.x/${PLAN.w.toFixed(1)}+.5,q.y/${PLAN.h.toFixed(1)}+.5);float near=u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.?texture2D(uPlan,u).g:0.;float wave=.5+.5*sin(near*16.-t*1.6+a.r*7.);
      w=mix(w,${shore},smoothstep(0.,.5,near)*.6);float foam=smoothstep(.40,.47,near+(b.r-.5)*.3)*.75+smoothstep(.72,.86,wave+(b.g-.5)*.8)*smoothstep(.06,.3,near)*.4;foam*=${froth.toFixed(2)};w=mix(w,${foam},clamp(foam,0.,.8));
      diffuseColor.rgb=w${low ? '*.72' : ''};`);
    if (low) f = f.replace('#include <opaque_fragment>', 'outgoingLight+=vec3(1.,.93,.78)*smoothstep(.93,.99,dot(reflect(-uSun,normalize(vec3(rip.x*.3,1.,rip.y*.3))),eye))*.8;\n#include <opaque_fragment>');
    else f = f.replace('#include <normal_fragment_maps>', 'normal=normalize((viewMatrix*vec4(wn,0.)).xyz);').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.14,.7,clamp(foam,0.,1.));');
    s.fragmentShader = f;
  };
  m.customProgramCacheKey = () => 'paint-river' + deep; const g = new THREE.CircleGeometry(620, 40); g.rotateX(-Math.PI / 2); const r = new THREE.Mesh(g, m); r.position.y = level; r.receiveShadow = true; r.name = 'river'; return r;
}
// Land around a map that has no water: flat, from the edge of the box outwards
export function apron(box, y, color, low) {
  const m = new THREE.MeshLambertMaterial({ color }), g = new THREE.BufferGeometry(), F = 700, { x0, x1, z0, z1 } = box, p = [], q = (a, b, c, d) => p.push(a, y, c, a, y, d, b, y, d, a, y, c, b, y, d, b, y, c); q(-F, F, z1, F); q(-F, F, -F, z0); q(-F, x0, z0, z1); q(x1, F, z0, z1);
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); const r = new THREE.Mesh(g, m); r.receiveShadow = !low; r.name = 'land'; return r;
}
// The city far away: three rows of low houses, domes, slender towers, palms and a bridge, paler with distance through the fog
export function skyline(low) {
  const b = new Build(), rnd = rng(4242), pick = a => a[Math.floor(rnd() * a.length)], TAU = Math.PI * 2, warm = [0xd8c3a0, 0xcbb491, 0xe2d2b4, 0xc7ac88, 0xbfa684, 0xd9cdb8], sph = new THREE.SphereGeometry(1, 14, 8, 0, TAU, 0, Math.PI / 2), cyl = new THREE.CylinderGeometry(1, 1, 1, 10), cone = new THREE.ConeGeometry(1, 1, 10), ball = new THREE.IcosahedronGeometry(1, 1);
  const place = (r, a) => [Math.sin(a) * r, Math.cos(a) * r], block = (r, a, w, h, d, col) => { const [x, z] = place(r, a); b.geo(new THREE.BoxGeometry(w, h, d), col, x, h / 2 - 1.5, z, { ry: a }); return [x, z]; };
  for (const [r0, n, hmax] of low ? [[128, 60, 11], [190, 46, 22]] : [[128, 78, 11], [165, 70, 16], [215, 60, 27]]) for (let i = 0; i < n; i++) {
    const a = (i + rnd() * 0.6) / n * TAU, r = r0 + rnd() * 16, w = 7 + rnd() * 8, h = 4 + rnd() * rnd() * hmax + hmax * 0.15, col = pick(warm); if (Math.abs(Math.sin(a)) > 0.985 && r0 < 150) continue; const [x, z] = block(r, a, w, h, 8, col);
    if (r0 < 150 && !low) { const nx = -Math.sin(a), nz = -Math.cos(a), tx = Math.cos(a), tz = -Math.sin(a); for (let f = 0; f < Math.floor(h / 3); f++) for (let k = -1; k <= 1; k++) if (rnd() > 0.25) b.geo(new THREE.PlaneGeometry(1.3, 1.5), 0x7b7f86, x + nx * 4.05 + tx * k * w * 0.29, f * 2.8 + 0.6, z + nz * 4.05 + tz * k * w * 0.29, { ry: a + Math.PI }); }
    if (rnd() > 0.55) b.geo(new THREE.BoxGeometry(w * 0.45, 2.2, 5), pick(warm), x, h - 0.6, z, { ry: a }); if (rnd() > 0.72) b.geo(cyl, 0xe9e4da, x + 1, h - 0.4, z, { sx: 0.9, sy: 1.6, sz: 0.9 });
  }
  const mosque = (r, a, s, col, dome) => { const [x, z] = place(r, a), T = [Math.cos(a), -Math.sin(a)]; b.geo(new THREE.BoxGeometry(22 * s, 9 * s, 14 * s), col, x, 3 * s, z, { ry: a }); b.geo(cyl, col, x, 9 * s, z, { sx: 5 * s, sy: 4 * s, sz: 5 * s }); b.geo(sph, dome, x, 11 * s, z, { sx: 5.4 * s, sy: 6.6 * s, sz: 5.4 * s }); b.geo(cone, dome, x, 18.6 * s, z, { sx: 0.4 * s, sy: 2.4 * s, sz: 0.4 * s });
    for (const k of [-1, 1]) { const mx = x + T[0] * 13 * s * k, mz = z + T[1] * 13 * s * k; b.geo(cyl, col, mx, 12 * s, mz, { sx: 1.2 * s, sy: 27 * s, sz: 1.2 * s }); b.geo(cyl, dome, mx, 21 * s, mz, { sx: 1.9 * s, sy: 1.1 * s, sz: 1.9 * s }); b.geo(sph, dome, mx, 25.4 * s, mz, { sx: 1.3 * s, sy: 2.4 * s, sz: 1.3 * s }); } };
  mosque(150, 1.12, 1.15, 0xe6d3ae, 0x3aa4a6); mosque(178, -1.9, 1.35, 0xdcc8a4, 0x4c9fb4); mosque(160, -0.62, 1, 0xe2d0ad, 0x3f9aa0); mosque(165, 2.62, 1.05, 0xe6d3ae, 0x4aa6a0);
  // green edge of the banks
  const palms = low ? 60 : 130; for (let i = 0; i < palms; i++) { const a = rnd() * TAU, [x, z] = place(119 + rnd() * 5, a), h = 6 + rnd() * 5; b.geo(cyl, 0x9a7a55, x, h / 2 - 1, z, { sx: 0.22, sy: h, sz: 0.22 }); for (let k = 0; k < 7; k++) { const t = k / 7 * TAU, dx = Math.cos(t), dz = Math.sin(t); b.poly([[x, h - 1, z], [x + dx * 1.6 - dz * 0.4, h, z + dz * 1.6 + dx * 0.4], [x + dx * 3.1, h - 1.4, z + dz * 3.1], [x + dx * 1.6 + dz * 0.4, h, z + dz * 1.6 - dx * 0.4]], k % 2 ? 0x5f9450 : 0x4d8447, [dx * 0.3, 0.95, dz * 0.3]); } }
  for (let i = 0; i < (low ? 40 : 90); i++) { const [x, z] = place(118 + rnd() * 4, rnd() * TAU); b.geo(ball, pick([0x6fa35a, 0x5d9150, 0x86b266]), x, -0.6, z, { sx: 3 + rnd() * 4, sy: 1.6 + rnd() * 2, sz: 2.6 }); }
  const ring = new THREE.RingGeometry(116, 420, 48, 1); ring.rotateX(-Math.PI / 2); b.geo(ring, 0xbdb48f, 0, -1.2, 0); b.geo(new THREE.CylinderGeometry(116, 117.5, 1.4, 64, 1, true), 0xcfc3a6, 0, -1.8, 0, { sx: 1, sz: -1 });
  // a plain bridge with two pylons over the water, seen from the middle
  const X = 78, col = 0xdfe2e0; b.box(X - 3, X + 3, 5, 6.1, -98, 98, col); for (const z of [-34, 34]) { for (const k of [-2.6, 2.6]) b.box(X + k - 0.6, X + k + 0.6, -3, 25, z - 1, z + 1, col); b.box(X - 3, X + 3, 20, 21.2, z - 0.8, z + 0.8, col); for (let i = 1; i < 8; i++) for (const s of [-1, 1]) for (const k of [-2.6, 2.6]) b.bar([X + k, 24.5 - i * 0.4, z], [X + k, 6, z + s * i * 4.2], 0.09, 0xeef0ee, 0, 3); }
  for (let z = -90; z <= 90; z += 20) if (Math.abs(Math.abs(z) - 34) > 9) b.box(X - 2, X + 2, -3, 5, z - 0.9, z + 0.9, 0xcfd2cf);
  return b;
}
