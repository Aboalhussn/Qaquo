// Light, sky, ground and materials for a war map that is a place of its own. Each map brings a `mood`: its colours and its hour of the day.
import * as THREE from 'three';
import { detail, wind } from '../../world/core/materials.js';
import { noise } from '../../../shared/battle/maps/plan.js';
const col = h => new THREE.Color(h);

// ---------- light of the lamps, worked out once into a small picture: two layers, near the ground and up high
// The two long sums are generators: the menu's tour takes them in small bites (index.js)
export function* bakeLamps(lamps, size, low) {
  const n = low ? 96 : 160, d = new Uint8Array(n * n * 2 * 4); // side by side: left low, right high
  for (let layer = 0; layer < 2; layer++) for (let j = 0; j < n; yield, j++) for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) / n - 0.5) * size, z = ((j + 0.5) / n - 0.5) * size, y = layer ? 5.5 : 0.8; let r = 0, g = 0, b = 0;
    for (const l of lamps) { const q = Math.hypot(x - l.x, z - l.z, (y - l.y) * 0.8), f = 1 - q / l.r; if (f <= 0) continue; const k = f * f * (l.k ?? 1); r += l.c.r * k; g += l.c.g * k; b += l.c.b * k; }
    const o = (j * n * 2 + i + layer * n) * 4; d[o] = Math.min(255, Math.sqrt(Math.min(1, r / 2)) * 255); d[o + 1] = Math.min(255, Math.sqrt(Math.min(1, g / 2)) * 255); d[o + 2] = Math.min(255, Math.sqrt(Math.min(1, b / 2)) * 255); d[o + 3] = 255;
  }
  const t = new THREE.DataTexture(d, n * 2, n); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
const LAMP = `vec3 lampAt(vec3 p){vec2 q=clamp(p.xz/uSize+.5,.01,.99);q.x*=.5;vec3 a=texture2D(uLamp,q).rgb,b=texture2D(uLamp,q+vec2(.5,0.)).rgb;a=mix(a,b,smoothstep(1.2,5.,p.y));return a*a*2.;}`;

// ---------- materials
const PATTERN = `
float bh(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
vec3 pattern(vec3 c,float t,vec3 p,vec3 n){
  if(t<.5)return c; float up=step(.7,abs(n.y)); vec2 q=up>.5?p.xz:vec2(dot(p.xz,normalize(vec2(n.z,-n.x)+1e-5)),p.y); vec2 w=fwidth(q); float aw=max(w.x,w.y);
  vec2 sz; float gap=.018,k=.72,tone=.12,shift=0.;
  if(t<1.5){sz=up>.5?vec2(.8,.5):vec2(.62,.21);gap=.016;k=.74;tone=.16;shift=.5;}
  else if(t<2.5){sz=vec2(2.6,.24);gap=.012;k=.6;tone=.13;shift=.37;}
  else if(t<3.5){q=q.yx;sz=vec2(2.6,.24);gap=.012;k=.6;tone=.13;shift=.37;}
  else if(t<4.5){float s=up>.5?q.x:q.x;float f=1.-smoothstep(.1,.3,aw);return c*(1.+.16*sin(s*18.)*f);}
  else if(t<5.5){float f=1.-smoothstep(.02,.09,aw);vec2 r=up>.5?q:q;float a=sin(r.x*62.)*.5+sin(r.x*39.+1.3+sin(r.y*3.)*.6)*.5;c*=1.+.2*a*f;return c*(1.-.28*(1.-smoothstep(.03,.05+aw,abs(fract(r.y/1.15)-.5)*1.15))*(1.-up));}
  else if(t<6.5){sz=vec2(.6,.6);gap=.012;k=.8;tone=.1;}
  else if(t<7.5){sz=vec2(1.3,.62);gap=.026;k=.62;tone=.12;shift=.5;}
  else if(t>8.5&&t<10.5){float a=t<9.5?p.z:p.x,l=t<9.5?p.x:p.z;float f=1.-smoothstep(.02,.1,aw);vec2 g=vec2((up>.5?a:p.y)*34.,l*1.1);float s=bh(floor(g))*.5+bh(floor(g*vec2(.5,1.7)))*.5;return c*(1.+(s-.5)*.42*f);}
  else return c;
  float near=1.-smoothstep(.2,.7,max(w.x/sz.x,w.y/sz.y)); float row=floor(q.y/sz.y); q.x+=sz.x*shift*(shift>.45?mod(row,2.):bh(vec2(row,3.))*2.7); vec2 id=vec2(floor(q.x/sz.x),row),f=abs(fract(q/sz)-.5)*sz; float e=min(sz.x*.5-f.x,sz.y*.5-f.y);
  float ln=1.-smoothstep(gap-aw*.5,gap+aw*.8+.006,e); c*=mix(1.,1.-tone+2.*tone*bh(id+7.),near); return mix(c,c*k,ln*near);
}`;
export function makeMaterials(U, mood, low) {
  const S = ({ roughness = 0.86, ...o }) => (low ? new THREE.MeshLambertMaterial({ vertexColors: true, ...o }) : new THREE.MeshStandardMaterial({ vertexColors: true, roughness, metalness: 0, ...o }));
  const top = mood.top; // what lies on everything that looks up: { color, amount } (snow, sand)
  const dress = (m, key, { ground = false, sway = 0 } = {}) => {
    detail(m, { scale: ground ? 0.13 : 0.22, amount: ground ? mood.grain ?? 0.26 : 0.18, sway, low }); const base = m.onBeforeCompile;
    m.onBeforeCompile = s => {
      base(s); s.uniforms.uLamp = U.uLamp; s.uniforms.uSize = U.uSize; s.uniforms.uTop = { value: col(top?.color ?? 0xffffff) };
      s.vertexShader = 'attribute float pat;varying float vPat;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvPat=pat;');
      let f = `varying float vPat;uniform sampler2D uLamp;uniform float uSize;uniform vec3 uTop;\n${LAMP}\n${ground ? '' : PATTERN}\n` + s.fragmentShader;
      if (ground) { s.uniforms.uPlan = U.uPlan; f = 'uniform sampler2D uPlan;\n' + f.replace('#include <color_fragment>', 'diffuseColor.rgb=texture2D(uPlan,vWp.xz/uSize+.5).rgb;\n#include <color_fragment>'); }
      else f = f.replace('#include <color_fragment>', `#include <color_fragment>\nfloat pt=floor(vPat+.5),shel=step(19.5,pt);pt-=shel*20.;diffuseColor.rgb=pattern(diffuseColor.rgb,pt,vWp,normalize(vWn));${top ? `{float up=normalize(vWn).y;float g=texture2D(uGrain,vWp.xz*.31).r;diffuseColor.rgb=mix(diffuseColor.rgb,uTop,smoothstep(.45,.75,up+(g-.5)*.5)*(1.-shel)*${top.amount.toFixed(2)});}` : ''}`);
      s.fragmentShader = f.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*lampAt(vWp);');
    }; m.customProgramCacheKey = () => `map-${key}${low}${sway}${top ? top.amount : ''}${mood.grain ?? ''}`; return m;
  };
  return {
    stuff: dress(S({}), 'stuff'), leaf: dress(S({ side: THREE.DoubleSide }), 'leaf', { sway: 0.02 }), leafcard: dress(S({ side: THREE.DoubleSide }), 'card', { sway: 0.05 }), cloth: dress(S({ side: THREE.DoubleSide }), 'cloth'), ground: dress(S({ roughness: mood.wet ?? 0.96 }), 'ground', { ground: true }),
    shiny: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25, metalness: 0.2 }), glow: new THREE.MeshBasicMaterial({ vertexColors: true }),
    pane: new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide }),
    glass: new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide }),
  };
}

// ---------- ground: the very squares the rules walk on, with a painted picture on top
export function groundMesh(plan, mat) {
  if (plan.h.every(v => v === 0)) { const g = new THREE.CircleGeometry(plan.r + 1, 64).rotateX(-Math.PI / 2), k = g.attributes.position.count; g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(k * 3).fill(1), 3)); g.setAttribute('pat', new THREE.BufferAttribute(new Uint8Array(k), 1)); const m = new THREE.Mesh(g, mat); m.name = 'map:ground'; m.receiveShadow = true; m.matrixAutoUpdate = false; return m; } // all flat: one round piece
  const n = plan.n, w = 2 * n + 1, p = new Float32Array(w * w * 3), idx = new Uint32Array(4 * n * n * 6); let k = 0;
  for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) { const o = (j * w + i) * 3; p[o] = i - n; p[o + 1] = plan.h[j * w + i]; p[o + 2] = j - n; if (i && j) { const d = j * w + i, a = d - w - 1, b = d - w, c = d - 1; idx[k++] = a; idx[k++] = d; idx[k++] = b; idx[k++] = a; idx[k++] = c; idx[k++] = d; } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(w * w * 3).fill(1), 3)); g.setAttribute('pat', new THREE.BufferAttribute(new Uint8Array(w * w), 1)); g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat); m.name = 'map:ground'; m.receiveShadow = true; m.castShadow = !!plan.extra.deep; m.matrixAutoUpdate = false; return m;
}
// colour(x, z, y, out) writes the ground's own colour (0..1, as on a screen) into out; the shade at the foot of solids is added here.
export function* paintGround(plan, colour, low) {
  const size = (plan.n) * 2, n = low ? 512 : 1024, d = new Uint8Array(n * n * 4), ao = new Float32Array(n * n).fill(1), px = size / n, out = [0, 0, 0], at = v => (v / size + 0.5) * n;
  let c0 = 0; for (const b of plan.items) { if (++c0 % 8 === 0) yield;
    if (b.solid === false || b.noShade) continue; const g = plan.ground(b.x, b.z).y, up = b.y0 - g; if (up > 2.4 || b.y1 < g + 0.1) continue; const R = 1.1, dark = up > 0.6 ? 0.8 : 0.6, e = Math.hypot(b.hx, b.hz) + R, c = Math.cos(b.rot), s = Math.sin(b.rot);
    for (let j = Math.max(0, Math.floor(at(b.z - e))); j <= Math.min(n - 1, at(b.z + e)); j++) for (let i = Math.max(0, Math.floor(at(b.x - e))); i <= Math.min(n - 1, at(b.x + e)); i++) { const dx = (i + 0.5) * px - size / 2 - b.x, dz = (j + 0.5) * px - size / 2 - b.z, q = Math.hypot(Math.max(0, Math.abs(c * dx - s * dz) - b.hx), Math.max(0, Math.abs(s * dx + c * dz) - b.hz)); if (q < R) { const t = q / R, v = dark + (1 - dark) * Math.sqrt(t), o = j * n + i; if (v < ao[o]) ao[o] = v; } }
  }
  for (let j = 0; j < n; yield, j++) for (let i = 0; i < n; i++) { const x = (i + 0.5) * px - size / 2, z = (j + 0.5) * px - size / 2, o = j * n + i, k = o * 4, a = ao[o]; colour(x, z, plan.ground(x, z).y, out); d[k] = Math.max(0, Math.min(255, out[0] * a * 255)); d[k + 1] = Math.max(0, Math.min(255, out[1] * (0.03 + a * 0.97) * 255)); d[k + 2] = Math.max(0, Math.min(255, out[2] * (0.1 + a * 0.9) * 255)); d[k + 3] = 255; }
  const t = new THREE.DataTexture(d, n, n); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = low ? 2 : 8; t.needsUpdate = true; return t;
}
export const tint = (out, hex, k = 1) => { out[0] = (hex >> 16 & 255) / 255 * k; out[1] = (hex >> 8 & 255) / 255 * k; out[2] = (hex & 255) / 255 * k; };
export const blend = (out, hex, t, k = 1) => { if (t <= 0) return; t = Math.min(1, t); out[0] += ((hex >> 16 & 255) / 255 * k - out[0]) * t; out[1] += ((hex >> 8 & 255) / 255 * k - out[1]) * t; out[2] += ((hex & 255) / 255 * k - out[2]) * t; };
export { noise };

// ---------- sky and light
export function createSky(mood) {
  const s = mood.sky, m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: col(s.top) }, b: { value: col(s.mid) }, l: { value: col(s.low) }, sd: { value: new THREE.Vector3(...mood.sun.dir).normalize() }, sc: { value: col(s.glow) }, cl: { value: col(s.cloud) }, cs: { value: col(s.cloudShade) }, kk: { value: new THREE.Vector4(s.clouds ?? 0.5, s.stars ?? 0, s.disc ?? 1, s.haze ?? 0.25) }, t: { value: 0 } },
    vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position.z=gl_Position.w*.99999;}',
    fragmentShader: `varying vec3 d;uniform vec3 a,b,l,sd,sc,cl,cs;uniform vec4 kk;uniform float t;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float f(vec2 p){return n(p)*.5+n(p*2.1)*.27+n(p*4.3)*.15+n(p*8.7)*.08;}
void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 k=mix(l,b,smoothstep(0.,kk.w,y));k=mix(k,a,smoothstep(kk.w*.7,.8,y));float su=max(dot(v,sd),0.);
if(kk.y>0.){vec2 q=v.xz/(abs(v.y)+.35)*46.;vec2 i=floor(q);float r=h(i);vec2 c=fract(q)-.5-(vec2(h(i+3.),h(i+7.))-.5)*.6;k+=vec3(1.,.95,.85)*step(.94,r)*smoothstep(.13,.0,length(c))*kk.y*smoothstep(.04,.3,y)*(.6+.4*sin(t*2.+r*90.));}
k+=sc*(pow(su,700.)*3.*kk.z+pow(su,40.)*.35*kk.z+pow(su,5.)*.28);vec2 p=v.xz/(y+.17)*1.1+t*.005;float c0=smoothstep(.62-kk.x*.24,.86-kk.x*.2,f(p)),c1=smoothstep(.5,.8,f(p+sd.xz*.12));k=mix(k,mix(cl,cs,c1*.8)+sc*pow(su,6.)*.35,c0*smoothstep(.03,.2,y)*.85);
gl_FragColor=vec4(k,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
  const o = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), m); o.frustumCulled = false; o.renderOrder = -10; o.name = 'map:sky'; return o;
}
export function createLight(mood, r, low) {
  const s = mood.sun, sun = new THREE.DirectionalLight(s.color, s.power), hemi = new THREE.HemisphereLight(mood.fill.sky, mood.fill.ground, mood.fill.power), R = r + 5;
  const dir = new THREE.Vector3(...s.dir).normalize(); sun.position.copy(dir).multiplyScalar(140); sun.castShadow = true; sun.shadow.mapSize.setScalar(low ? 1024 : 2048); Object.assign(sun.shadow.camera, { left: -R, right: R, top: R, bottom: -R, near: 30, far: 270 }); sun.shadow.bias = -0.0005; sun.shadow.normalBias = low ? 0.09 : 0.05; sun.shadow.intensity = s.shade ?? 0.85; if (low) sun.shadow.radius = 1.5;
  return { sun, hemi, list: [sun, sun.target, hemi] };
}
export function environment(renderer, mood) {
  const sc = new THREE.Scene(), sky = createSky(mood), g = new THREE.Mesh(new THREE.CircleGeometry(40, 24).rotateX(-Math.PI / 2).translate(0, -2, 0), new THREE.MeshBasicMaterial({ color: mood.fill.ground })); sky.material.uniforms.kk.value.z = 0; sc.add(sky, g);
  const p = new THREE.PMREMGenerator(renderer), t = p.fromScene(sc, 0.03, 0.1, 100); p.dispose(); for (const o of [sky, g]) { o.geometry.dispose(); o.material.dispose(); } return t;
}
// Little things in the air (snow, sparks of dust, fireflies): one draw, moved by the graphics card, always around the camera.
export function createMotes({ count, color, size, box = [40, 16, 40], fall = 1, drift = 0.6, blink = 0, soft = 1, floor = 0, roofs = null }) {
  const p = new Float32Array(count * 3); for (let i = 0; i < count * 3; i++) p[i] = Math.random(); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: blink ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: { t: { value: 0 }, c: { value: col(color) }, b: { value: new THREE.Vector3(...box) }, k: { value: new THREE.Vector4(fall, drift, blink, size) }, h: { value: 700 }, fl: { value: floor }, rf: { value: roofs?.texture || null }, rs: { value: roofs?.size || 0 }, sf: { value: soft } },
    vertexShader: `uniform sampler2D rf;uniform float rs;uniform float t,h,fl;uniform vec3 b;uniform vec4 k;varying float o;void main(){vec3 q=position*b;q.y-=t*k.x*(.7+.6*position.x);q.x+=sin(t*.7+position.z*40.)*k.y+t*k.y*.6;q.z+=cos(t*.6+position.x*40.)*k.y;q=mod(q-cameraPosition,b)-b*.5+cameraPosition;vec4 v=viewMatrix*vec4(q,1.);gl_Position=projectionMatrix*v;gl_PointSize=min(14.,k.w*(.6+.8*position.y)*h/max(.4,-v.z));o=smoothstep(.5,2.5,-v.z)*(1.-smoothstep(b.x*.35,b.x*.5,length(q.xz-cameraPosition.xz)))*step(fl,q.y);if(rs>0.){vec2 u=q.xz/rs+.5;if(all(lessThan(abs(u-.5),vec2(.5)))&&texture2D(rf,u).r*16.>q.y)o=0.;}if(k.z>0.)o*=pow(.5+.5*sin(t*(1.+position.x*2.)+position.y*60.),3.);}`,
    fragmentShader: `uniform vec3 c;uniform float sf;varying float o;void main(){float r=length(gl_PointCoord-.5)*2.;float a=(1.-smoothstep(1.-sf*.9,1.,r))*o;if(a<.02)discard;gl_FragColor=vec4(c,a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
  const o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 6; o.name = 'map:motes'; o.onBeforeRender = r => { m.uniforms.h.value = r.domElement.height * 0.7; }; return o;
}
// What is under a roof: nothing falls there. A small picture of how high the roofs are.
export function roofPlan(plan) {
  const n = 192, size = plan.n * 2, d = new Uint8Array(n * n * 4), at = v => (v / size + 0.5) * n - 0.5, no = (a, lo) => Math.max(0, Math.min(n - 1, lo ? Math.floor(a) : Math.ceil(a)));
  for (const b of plan.items) if (b.y0 > 2.2) {
    const c = Math.cos(b.rot), s = Math.sin(b.rot), hx = b.hx + 0.1, hz = b.hz + 0.1, ex = Math.abs(c) * hx + Math.abs(s) * hz, ez = Math.abs(s) * hx + Math.abs(c) * hz, h = Math.min(255, b.y1 * 16);
    for (let j = no(at(b.z - ez), true); j <= no(at(b.z + ez)); j++) for (let i = no(at(b.x - ex), true); i <= no(at(b.x + ex)); i++) { const dx = ((i + 0.5) / n - 0.5) * size - b.x, dz = ((j + 0.5) / n - 0.5) * size - b.z, k = (j * n + i) * 4; if (d[k] < h && Math.abs(c * dx - s * dz) <= hx && Math.abs(s * dx + c * dz) <= hz) d[k] = h; }
  }
  const t = new THREE.DataTexture(d, n, n); t.needsUpdate = true; return { texture: t, size }; }
export { wind };
