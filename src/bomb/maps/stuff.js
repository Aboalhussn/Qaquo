// What a bomb map is made of: one material that draws every surface (bricks, tiles, boards, worn paint, cloth ...) from its place in the world,
// a volume of baked light, and pieces that can move although everything is merged into a few meshes (`part`: a number per corner, one matrix each).
import * as THREE from 'three';
import { Shapes } from '../../battle/maps/shapes.js';
import { paint } from '../../world/core/kit.js';
export const PARTS = 40, SWAY = 39; // SWAY: corners with this part move in the wind
// + 32 on a pattern: no dirt at its foot
export const PAT = { plain: 0, brick: 1, boardsX: 2, boardsZ: 3, slats: 4, tin: 5, glaze: 6, paving: 7, paint: 8, edge: 9, clothX: 10, clothZ: 11, plaster: 12, roof: 13, hazard: 14, kilim: 15, glow: 16, glass: 17, steel: 18, rubber: 19, melon: 20, leaf: 21, slide: 22, net: 23, wicker: 24, baklava: 28, copper: 29, tile: 30, gloss: 31 };
const RELIEF = `
float bh(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float bn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(bh(i),bh(i+vec2(1,0)),f.x),mix(bh(i+vec2(0,1)),bh(i+vec2(1,1)),f.x),f.y);}
float bump=0.,rough=.86,metal=0.,lit=0.;
vec3 cells(vec3 c,vec2 q,vec2 sz,float gap,float k,float tone,float shift,float aw,vec2 w){
  float near=1.-smoothstep(.2,.7,max(w.x/sz.x,w.y/sz.y)),row=floor(q.y/sz.y);q.x+=sz.x*shift*(shift>.45?mod(row,2.):bh(vec2(row,3.))*2.7);vec2 id=vec2(floor(q.x/sz.x),row),f=abs(fract(q/sz)-.5)*sz;float e=min(sz.x*.5-f.x,sz.y*.5-f.y);
  float ln=1.-smoothstep(gap-aw*.5,gap+aw*.8+.006,e);c*=mix(1.,1.-tone+2.*tone*bh(id+7.),near);bump+=smoothstep(gap*.4,gap+.014,e)*.011*near;return mix(c,c*k,ln*near);}
// paint that came off in little islands, more of it where the surface turns
vec3 worn(vec3 c,vec3 under,vec2 q,float amount,float aw){float f=1.-smoothstep(.02,.12,aw),n=bn(q*9.)*.55+bn(q*23.)*.3+bn(q*51.)*.15;float a=smoothstep(amount,amount-.05-aw,n)*f;bump-=a*.004;rough=mix(rough,.8,a);float rim=smoothstep(amount+.045,amount,n)*(1.-a)*f;return mix(c*(1.+rim*.22),under,a);}
vec3 surface(vec3 c,float t,vec3 p,vec3 n){
  float up=step(.7,abs(n.y));vec2 q=up>.5?p.xz:vec2(dot(p.xz,normalize(vec2(n.z,-n.x)+1e-5)),p.y);vec2 w=fwidth(q);float aw=max(w.x,w.y),near=1.-smoothstep(.02,.1,aw);
  if(t<.5)return c;
  if(t<1.5){vec3 o=cells(c,q,up>.5?vec2(.5,.25):vec2(.26,.095),.009,.72,.13,.5,aw,w);return o*(1.-.12*bn(q*40.)*near);}
  if(t<3.5){if(t>2.5)q=q.yx;w=fwidth(q);vec3 o=cells(c,q,vec2(2.4,.2),.008,.5,.13,.37,aw,w);float g=bn(vec2(q.x*2.5,q.y*70.))*.6+bn(vec2(q.x*7.,q.y*160.))*.4;bump+=g*.002*near;o*=1.+(g-.5)*.34*near;vec2 k=vec2(fract(q.x/2.4+bh(vec2(floor(q.y/.2),3.))*.37*2.7)*2.4,fract(q.y/.2)*.2);return o;}
  if(t<4.5){float s=sin(q.y*39.);bump+=s*.012*near;rough=.5;return worn(c*(1.+s*.13*near),vec3(.32,.2,.13),q+3.,.21,aw);}
  if(t<5.5){float s=sin(q.x*42.);bump+=s*.012*near;rough=.55;return c*(1.+s*.12*near)*(1.-.14*bn(vec2(q.x*8.,q.y*.8))*near);}
  if(t<6.5){vec3 o=cells(c,q,vec2(.2),.006,1.45,.1,0.,aw,w);rough=.2;return o;}
  if(t<7.5){vec3 o=cells(c,q,vec2(.5),.009,.62,.09,0.,aw,w);return o*(1.-.12*bn(q*30.)*near);}
  if(t<8.5){rough=.34;metal=.12;float s=bn(q*vec2(1.2,.4)+3.);c*=.95+.1*s;float dirt=(1.-up)*smoothstep(1.1,.2,p.y)*(.35+.65*bn(q*vec2(9.,3.)));c=mix(c,vec3(.36,.25,.16),dirt*.5);rough+=dirt*.4;return worn(c,vec3(.3,.17,.1),q,.17,aw);}
  if(t<9.5){rough=.6;return worn(c,vec3(.5,.42,.33),q*1.3,.3,aw);}
  if(t<11.5){float u=t<10.5?p.x:p.z,f=fract(u/.7),b=smoothstep(.25-aw,.25+aw,abs(f-.5));c=mix(c,vec3(.93,.86,.72),b);float g=sin(q.x*260.)*sin(q.y*260.);bump+=sin(u*18.)*.003*near;return c*(1.+g*.06*(1.-smoothstep(.002,.012,aw)))*(.95+.1*bn(q*3.));}
  if(t<12.5){float a=bn(q*1.7)*.5+bn(q*6.)*.3+bn(q*19.)*.2;bump+=(bn(q*24.)+bn(q*60.)*.5)*.0035*near;c*=.93+.14*a;float cr=abs(bn(q*1.3+7.)-.5);c*=1.-.28*smoothstep(.008,.0,cr)*smoothstep(.6,.72,bn(q*.7))*near*(1.-up);return mix(c,c*vec3(.78,.7,.6),(1.-up)*smoothstep(.5,.0,p.y)*.6);}
  if(t<13.5){float g=bn(q*70.)*.6+bn(q*150.)*.4;bump+=g*.004*near;c*=.86+.28*mix(.5,g,near);vec2 s=abs(fract(q/vec2(1.05,4.))-.5)*vec2(1.05,4.);float e=min(.525-s.x,2.-s.y);c*=1.-.25*(1.-smoothstep(.012,.02+aw,e));return mix(c,c*1.18,smoothstep(.55,.8,bn(q*.9)));}
  if(t<14.5){float f=fract((q.x+q.y)/.5),b=smoothstep(.25-aw,.25+aw,abs(f-.5));rough=.5;return worn(mix(c,vec3(.95),b),vec3(.45),q,.2,aw);}
  if(t<15.5){vec2 u=abs(fract(q/vec2(.6,.9))-.5);float d=u.x*2.+u.y*2.,k=floor(d*5.);vec3 a=k<1.?vec3(.95,.78,.35):k<2.?vec3(.09,.16,.32):k<3.?c:k<4.?vec3(.93,.85,.7):vec3(.12,.36,.36);bump+=sin(q.y*200.)*.002*(1.-smoothstep(.002,.012,aw));return mix(c,a,1.-smoothstep(.04,.2,aw));}
  if(t<16.5){lit=1.;return c;}
  if(t<17.5){rough=.06;metal=.25;return c*(.9+.35*smoothstep(.45,.5,fract((q.x+q.y*.7)*.42))*smoothstep(.75,.7,fract((q.x+q.y*.7)*.42)));}
  if(t<18.5){rough=.3;metal=.55;float s=bn(vec2(q.x*4.,q.y*180.));return c*(.92+.16*s*near)*(1.-.1*bn(q*5.));}
  if(t<19.5){rough=.92;float s=bn(q*60.);return c*(.8+.4*s*near);}
  if(t<20.5){float a=sin(q.x*46.+bn(q*22.)*5.);rough=.25;return mix(c,vec3(.03,.13,.05),smoothstep(-.1,.35,a)*(1.-smoothstep(.03,.2,aw))*.85);}
  if(t<21.5){return c*(.85+.3*bn(q*12.));}
  if(t<22.5){rough=.24;metal=.3;float s=bn(vec2(q.x*9.,q.y*1.2));return c*(.93+.12*s);}
  if(t<23.5){return c;}
  if(t>27.5&&t<28.5){if(up<.5){float s=sin(p.y*120.);bump+=s*.002*near;return c*(.8+.12*s*near);}vec2 g=vec2(p.x/.62+p.z/.38,p.x/.62-p.z/.38),f=abs(fract(g)-.5);float ln=smoothstep(.40,.47,max(f.x,f.y)),nut=smoothstep(.2,.1,length(f)+.12*bn(p.xz*40.));bump+=(1.-ln)*.02;rough=.32;c*=.9+.2*bh(floor(g))+.12*(bn(q*30.)-.5);c=mix(c,vec3(.33,.52,.12)*(.75+.5*bn(p.xz*60.)),nut*.9);return mix(c,vec3(.36,.15,.04),ln*.8);}
  if(t>28.5&&t<29.5){rough=.3;metal=.42;float a=bn(p.xy*11.+p.z*3.)*bn(p.zy*11.+p.x*3.);bump+=a*.012*near;return c*(.88+.34*a)*(1.-.16*(1.-up)*smoothstep(.9,.0,p.y));}
  if(t>29.5&&t<30.5){vec3 o=cells(c,q,vec2(.3),.007,.74,.045,0.,aw,w);rough=.22;return o;}
  if(t>30.5){rough=.25;metal=.12;return c;} // smooth and shining, also on something round
  vec3 o=c;float a=sin(q.x*70.),b=sin(q.y*70.);bump+=a*b*.006*near;return o*(1.+.2*a*b*near);
}
vec3 turnBump(vec3 pos,vec3 N,float h){vec3 sx=dFdx(pos),sy=dFdy(pos),r1=cross(sy,N),r2=cross(N,sx);float d=dot(sx,r1);vec3 g=sign(d)*(dFdx(h)*r1+dFdy(h)*r2);return normalize(abs(d)*N-g);}
`;
const MOVE = `attribute float part;uniform mat4 uParts[${PARTS}];uniform float uTime;\nvec3 moved(vec3 p){int i=int(part+.5);if(i==${SWAY}){float a=uTime*2.1+p.x*.9+p.z*.7;return p+vec3(sin(a)*.07,abs(cos(a*1.3))*.02,cos(a*.8)*.08);}return i==0?p:(uParts[i]*vec4(p,1.)).xyz;}\n`;
export function uniforms(size) { return { uParts: { value: Array.from({ length: PARTS }, () => new THREE.Matrix4()) }, uTime: { value: 0 }, uVol: { value: null }, uBox: { value: new THREE.Vector4(size, 12, 0, 0) }, uRing: { value: 999 }, uMap: { value: null }, uDust: { value: new THREE.Color(0xd9b98c) } }; }
function dress(m, U, kind, low, floor = '') { // kind: 'stuff' | 'sign' | 'ground' | 'far'
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U); const pat = kind === 'stuff' || kind === 'far';
    s.vertexShader = `${pat ? 'attribute float pat;varying float vPat;' : ''}varying vec3 vRp;varying vec3 vRn;varying vec3 vWp;\n${kind === 'ground' ? '' : MOVE}` + s.vertexShader
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\nvRn=objectNormal;${kind === 'ground' ? '' : `{int i=int(part+.5);if(i>0&&i<${SWAY})objectNormal=normalize(mat3(uParts[i])*objectNormal+1e-6);}`}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${pat ? 'vPat=pat;' : ''}vRp=position;${kind === 'ground' ? '' : 'transformed=moved(position);'}vWp=transformed;`);
    s.fragmentShader = `precision highp sampler3D;${pat ? 'varying float vPat;' : ''}varying vec3 vRp;varying vec3 vRn;varying vec3 vWp;uniform sampler3D uVol;uniform vec4 uBox;uniform float uRing;uniform vec3 uDust;${kind === 'ground' ? 'uniform sampler2D uMap;' : ''}\n${RELIEF}\n` + s.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>\nvec3 rn=normalize(vRn);${pat ? 'float pt=floor(vPat+.5),clean=step(31.5,pt);pt-=clean*32.;diffuseColor.rgb=surface(diffuseColor.rgb,pt,vRp,rn);' : ''}
        ${kind === 'sign' ? 'rough=.5;' : ''}
        ${kind === 'ground' ? floor || `{vec2 q=vRp.xz;float aw=max(fwidth(q.x),fwidth(q.y)),near=1.-smoothstep(.01,.07,aw);vec3 g=texture2D(uMap,q/uBox.x+.5).rgb;float s=bn(q*42.)*.5+bn(q*95.)*.5,m=bn(q*3.1)*.6+bn(q*.7)*.4;g*=1.+(s-.5)*.42*near;g*=.94+.12*m;float st=smoothstep(.8,.86,bn(q*33.+9.))*near;g=mix(g,g*1.35+.02,st*.5);bump+=(s*.5+st*.6)*.0045*near;float cr=abs(bn(q*.85+3.+bn(q*3.)*.35)-.5)+abs(bn(q*7.)-.5)*.05,cw=smoothstep(.016+aw*.3,.004,cr)*smoothstep(.6,.7,bn(q*.33+1.));g*=1.-.4*cw*(1.-smoothstep(.05,.3,aw));bump-=cw*.012*near;diffuseColor.rgb=g;rough=.93;}` : ''}
        float far0=length(vWp.xz)-uRing;if(far0>0.&&lit<.5){float k=smoothstep(0.,.5,far0)*.55;float l=dot(diffuseColor.rgb,vec3(.3,.59,.11));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(l)*vec3(.62,.5,.62),k);}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=rough;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=metal;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${low ? '' : 'normal=turnBump(-vViewPosition,normal,bump*(1.-smoothstep(.003,.013,length(fwidth(vRp))*.7)));'}`)
      .replace('#include <aomap_fragment>', `${kind === 'far' ? '' : `{vec3 vp=vWp+normalize(vRn)*.42;vec3 vq=vec3(vp.x/uBox.x+.5,vp.y/uBox.y,vp.z/uBox.x+.5);vec2 lv=vq.y>=1.?vec2(1.,0.):texture(uVol,vq).rg;float ao=lv.r;vec3 sky=mix(vec3(ao*ao*.62+ao*.34+.04)*vec3(1.05,1.,.96),vec3(1.),ao);reflectedLight.indirectDiffuse*=sky;reflectedLight.indirectDiffuse+=diffuseColor.rgb*lv.g*vec3(1.,.83,.58)*.75;${low ? '' : 'reflectedLight.indirectSpecular*=ao*.8+.2;'}}`}if(lit>.5){reflectedLight.indirectDiffuse=diffuseColor.rgb;reflectedLight.directDiffuse=vec3(0.);${low ? '' : 'reflectedLight.indirectSpecular=reflectedLight.directSpecular=vec3(0.);'}}`);
  };
  m.customProgramCacheKey = () => `bombmap-${kind}-${low}${floor}`; return m;
}
export function materials(U, low, map, floor) {
  const M = o => (low ? new THREE.MeshLambertMaterial(o) : new THREE.MeshStandardMaterial(o)), depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  depth.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = MOVE + s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed=moved(position);'); }; depth.customProgramCacheKey = () => 'bombmap-depth';
  return { stuff: dress(M({ vertexColors: true }), U, 'stuff', low), sign: dress(M({ vertexColors: true, map, alphaTest: 0.5 }), U, 'sign', low), far: dress(M({ vertexColors: true }), U, 'far', low), ground: dress(M({}), U, 'ground', low, floor), depth };
}
// A box with cut edges whose light runs round them: 24 corners, 44 triangles. Base at y = 0.
const CUT = (() => { const F = [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]], v = [], id = {}, ix = []; for (const [a, s] of F) for (const p of [-1, 1]) for (const q of [-1, 1]) { const c = [0, 0, 0]; c[a] = s; c[(a + 1) % 3] = p; c[(a + 2) % 3] = q; id[a + ':' + c.join()] = v.length; v.push([a, c]); }
  const tri = (a, b, c) => { const P = i => v[i][1].map((q, k) => q * (k === v[i][0] ? 1 : 0.8)), A = P(a), B = P(b), D = P(c), u = B.map((q, i) => q - A[i]), w = D.map((q, i) => q - A[i]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; n[0] * (A[0] + B[0] + D[0]) + n[1] * (A[1] + B[1] + D[1]) + n[2] * (A[2] + B[2] + D[2]) > 0 ? ix.push(a, b, c) : ix.push(a, c, b); };
  for (let f = 0; f < 6; f++) { const o = f * 4; tri(o, o + 1, o + 3); tri(o, o + 3, o + 2); } for (const [a, b, c] of [[0, 1, 2], [1, 2, 0], [2, 0, 1]]) for (const s of [-1, 1]) for (const t of [-1, 1]) { const at = q => { const k = [0, 0, 0]; k[a] = s; k[b] = t; k[c] = q; return k.join(); }, q = [id[a + ':' + at(-1)], id[a + ':' + at(1)], id[b + ':' + at(1)], id[b + ':' + at(-1)]]; tri(q[0], q[1], q[2]); tri(q[0], q[2], q[3]); } for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) { const k = [x, y, z].join(); tri(id['0:' + k], id['1:' + k], id['2:' + k]); } return { v, ix }; })();
export function cut(w, h, d, r, color, bottom = null) { const H = [w / 2, h / 2, d / 2], p = [], n = []; for (const [a, c] of CUT.v) { p.push(...c.map((q, k) => q * (H[k] - (k === a ? 0 : r)) + (k === 1 ? h / 2 : 0))); n.push(...c.map((q, k) => (k === a ? q : 0))); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setIndex(CUT.ix); return paint(g, color, bottom); }
export class Bag extends Shapes {
  constructor(low, mid = false) { super(low); this.mid = mid; // mid: thin rounded edges become plain ones
    this.part = 0; this.clean = false; }
  add(geo, o = {}) { super.add(geo, this.clean && !o.pat ? { ...o, pat: 32 } : o); const p = o.part ?? this.part; for (const b of this.bins.values()) { const n = b.p.length / 3; b.g ||= []; while (b.g.length < n) b.g.push(p); } return this; }
  box(cx, y, cz, w, h, d, color, o = {}) { const r = Math.min(o.bevel ?? 0, w / 3, d / 3, h / 3), f = o.in; if (this.low || r <= (this.mid ? 0.024 : 0.01)) return super.box(cx, y, cz, w, h, d, color, { ...o, bevel: 0 }); let x = cx, z = cz, ry = o.ry || 0; if (f) { const c = Math.cos(f.rot), s = Math.sin(f.rot); x = f.x + c * cx + s * cz; z = f.z - s * cx + c * cz; ry += f.rot; } return this.add(cut(w, h, d, r, color, o.foot ?? null), { ...o, x, y, z, ry }); }
  build(mats, group, U) {
    for (const [key, b] of this.bins) {
      const [mat, cast] = key.split('|'), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(b.p), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(b.n.map(v => Math.round(v * 127))), 3, true)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(b.c), 3)); g.setAttribute('pat', new THREE.BufferAttribute(new Uint8Array(b.t), 1)); g.setAttribute('part', new THREE.BufferAttribute(new Uint8Array(b.g), 1)); if (b.uv.length) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(b.uv), 2));
      g.setIndex(new THREE.BufferAttribute(b.p.length / 3 > 65535 ? new Uint32Array(b.i) : new Uint16Array(b.i), 1)); g.computeBoundingSphere(); if (b.g.some(v => v)) g.boundingSphere.radius += 12;
      const m = new THREE.Mesh(g, mats[mat]); m.name = 'map:' + mat; m.castShadow = cast === '1' && mat !== 'far'; m.receiveShadow = mat !== 'far'; m.customDepthMaterial = mats.depth; m.matrixAutoUpdate = false; group.add(m);
    }
    this.bins.clear(); return this;
  }
}
// Only some sides of a shape (keep(nx, ny, nz)), for what is far away and never seen from behind
export function sides(g, keep) { const P = g.attributes.position, N = g.attributes.normal, C = g.attributes.color, at = new Map(), p = [], n = [], c = [], ix = []; for (let k = 0; k < g.index.count; k++) { const i = g.index.getX(k); if (!keep(N.getX(i), N.getY(i), N.getZ(i))) continue; let j = at.get(i); if (j === undefined) { at.set(i, j = p.length / 3); p.push(P.getX(i), P.getY(i), P.getZ(i)); n.push(N.getX(i), N.getY(i), N.getZ(i)); if (C) c.push(C.getX(i), C.getY(i), C.getZ(i)); } ix.push(j); } const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); if (C) o.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); o.setIndex(ix); return o; }
// ---------- light: how much sky reaches every half metre of the yard (red), and the lamps under the roofs (green)
export function createVolume(plan, size, low) {
  const cell = low ? 0.8 : 0.5, n = Math.ceil(size / cell), H = 12, m = Math.ceil(H / (low ? 0.6 : 0.4)), ch = H / m, N = n * n * m, solid = new Uint8Array(N), sky = new Float32Array(N), lampL = new Float32Array(N), data = new Uint8Array(N * 2), at = (i, k, j) => (j * m + k) * n + i;
  const tex = new THREE.Data3DTexture(data, n, m, n); tex.format = THREE.RGFormat; tex.type = THREE.UnsignedByteType; tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.unpackAlignment = 1;
  const box = size, spread = (L, keep, rounds) => { for (let q = 0; q < rounds; q++) { const back = q & 1; for (let a = 0; a < N; a++) { const o = back ? N - 1 - a : a; if (solid[o]) continue; const i = o % n, k = ((o / n) | 0) % m, j = (o / (n * m)) | 0; let v = L[o]; if (i) v = Math.max(v, L[o - 1] * keep); if (i < n - 1) v = Math.max(v, L[o + 1] * keep); if (k) v = Math.max(v, L[o - n] * keep); if (k < m - 1) v = Math.max(v, L[o + n] * keep); if (j) v = Math.max(v, L[o - n * m] * keep); if (j < n - 1) v = Math.max(v, L[o + n * m] * keep); L[o] = v; } } };
  return { tex, size: box, H, bake(items, lamps = []) {
    solid.fill(0); sky.fill(0); lampL.fill(0); const to = v => (v / size + 0.5) * n;
    for (const b of items) { if (b.solid === false || Math.min(b.hx, b.hz) < 0.15 && b.y1 - b.y0 < 1) continue; const e = Math.hypot(b.hx, b.hz), c = Math.cos(b.rot), s = Math.sin(b.rot); for (let j = Math.max(0, Math.floor(to(b.z - e))); j <= Math.min(n - 1, to(b.z + e)); j++) for (let i = Math.max(0, Math.floor(to(b.x - e))); i <= Math.min(n - 1, to(b.x + e)); i++) { const dx = (i + 0.5) / n * size - size / 2 - b.x, dz = (j + 0.5) / n * size - size / 2 - b.z, u = c * dx - s * dz, v = s * dx + c * dz; if (Math.abs(u) > b.hx + cell * 0.35 || Math.abs(v) > b.hz + cell * 0.35) continue; const t = b.tilt ? b.tilt * b.sign * (b.along === 'x' ? u / b.hx : v / b.hz) : 0, y1 = b.y1 + t, y0 = b.tilt ? y1 - (b.y1 - b.y0) + b.tilt : b.y0; for (let k = Math.max(0, Math.round(y0 / ch - 0.3)); k < Math.min(m, Math.max(Math.round(y0 / ch) + 1, Math.round(y1 / ch))); k++) solid[at(i, k, j)] = 1; } }
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) for (let k = m - 1; k >= 0 && !solid[at(i, k, j)]; k--) sky[at(i, k, j)] = 1;
    for (const l of lamps) { const i = Math.floor(to(l[0])), j = Math.floor(to(l[2])), k = Math.min(m - 1, Math.floor(l[1] / ch)); if (!solid[at(i, k, j)]) lampL[at(i, k, j)] = l[3] ?? 1; }
    spread(sky, low ? 0.7 : 0.8, low ? 3 : 5); if (lamps.length) spread(lampL, low ? 0.74 : 0.83, low ? 3 : 5);
    // solids take the light of what is beside them, so that walls don't get dark; then once smoothed
    const soft = (L, c) => { for (let o = 0; o < N; o++) { const i = o % n, k = ((o / n) | 0) % m, j = (o / (n * m)) | 0; let a = 0, w = 0; for (const [d, ok] of [[0, 1], [-1, i], [1, i < n - 1], [-n, k], [n, k < m - 1], [-n * m, j], [n * m, j < n - 1]]) if (ok && !solid[o + d]) { const g = d ? 1 : 2; a += L[o + d] * g; w += g; } data[o * 2 + c] = w ? Math.min(255, a / w * 255) : 0; } }; soft(sky, 0); soft(lampL, 1); tex.needsUpdate = true;
  } };
}
