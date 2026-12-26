// Everything that takes paint, in one mesh and one material: stone, crates and containers are drawn by the shader from lines and noise, the paint comes from the sheet.
import * as THREE from 'three';
import { CELL } from '../../../shared/paint/grid.js';
import { topAt } from '../../../shared/paint/map.js';
import { TEAMS } from '../../../shared/paint/config.js';
import { PLAN } from './textures.js';
// look by tag: colour, slab size, kind (0 floor with the ground plan, 1 cast wall, 2 container, 3 crate, 4 tiles, 5 ramp, from 6 on: drawn by the place's own `bare`), then the same for its walls if they differ
const LOOK = {
  mid: [0xe4dccd, 2, 2, 0], field: [0xe0d8c9, 2, 2, 0], flank: [0xddd5c6, 2, 2, 0], plaza: [0xe7dfd0, 1.5, 1.5, 0], landing: [0xe4dccd, 1.5, 1.5, 0], balcony: [0xe6dece, 1.5, 1.5, 0], balconyFoot: [0xe6dece, 1.5, 1.5, 0], ramp: [0xe0d7c5, 9, 0.5, 5],
  block: [0xdcd3c3, 2, 1.2, 1], wall: [0xdfd6c6, 2.5, 1.1, 1], crate: [0xc9d3d6, 0.5, 9, 3], container: [0x62aeb2, 0.36, 9, 2], tower: [0xe3e9ea, 0.625, 0.625, 4],
};
export function floorGeometry(grid, sheet, own = {}) {
  const looks = { ...LOOK, ...own };
  const map = grid.map, P = [], N = [], C = [], uv = [], rect = [], look = [], eu = [], idx = [], c = new THREE.Color();
  for (const p of grid.patches) {
    const s = map.solids[p.solid], wall = p.type === 'wall', L = looks[s.tag] || looks[s.kind] || looks.wall, other = wall && L.length > 4, [hex, pw, ph, kind] = other ? L.slice(4) : L, [sx, sy] = sheet.place[p.id], base = P.length / 3, deep = wall ? Math.min(0, s.y0 - p.o[1]) : 0, h = (a) => s.ramp && wall ? Math.max(0, topAt(s, p.o[0] + p.u[0] * a, p.o[2] + p.u[2] * a) - p.o[1]) : p.lv;
    const quad = [[0, deep], [p.lu, deep], [p.lu, h(p.lu)], [0, h(0)]], kindHere = wall && (kind === 0 || kind === 5) ? 1 : kind;
    c.set(hex); if (wall && kind === 0) c.set(0xd9d3c8); if (!wall && kind === 2) c.set(0x9fd0d1); if (!wall && kind === 3) c.set(0xd8dfe1);
    for (const [a, b] of quad) { P.push(p.o[0] + p.u[0] * a + p.v[0] * b, p.o[1] + p.u[1] * a + p.v[1] * b, p.o[2] + p.u[2] * a + p.v[2] * b); N.push(...p.n); C.push(c.r, c.g, c.b); uv.push(a, b); rect.push(sx, sy, p.lu, p.lv); look.push(kindHere === 1 && kind === 0 ? 4 : pw, kindHere === 1 && kind === 0 ? 1.5 : ph, wall ? 1 : 0, kindHere); eu.push(...p.u); }
    const x = p.u[1] * p.v[2] - p.u[2] * p.v[1], y = p.u[2] * p.v[0] - p.u[0] * p.v[2], z = p.u[0] * p.v[1] - p.u[1] * p.v[0]; x * p.n[0] + y * p.n[1] + z * p.n[2] > 0 ? idx.push(base, base + 1, base + 2, base, base + 2, base + 3) : idx.push(base, base + 2, base + 1, base, base + 3, base + 2);
  }
  // the way "up the patch" for the slope of the paint
  const ev = []; for (const p of grid.patches) for (let k = 0; k < 4; k++) ev.push(...p.v);
  const g = new THREE.BufferGeometry(), set = (n, a, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k)); set('position', P, 3); set('normal', N, 3); set('color', C, 3); set('aUv', uv, 2); set('aRect', rect, 4); set('aLook', look, 4); set('aU', eu, 3); set('aV', ev, 3); g.setIndex(idx); g.computeBoundingSphere(); return g;
}
const VERT = 'attribute vec2 aUv;attribute vec4 aRect;attribute vec4 aLook;attribute vec3 aU;attribute vec3 aV;varying vec2 vUvM;flat varying vec4 vRect;flat varying vec4 vLook;flat varying vec3 vU;flat varying vec3 vV;flat varying vec3 vN;varying vec3 vW;\n';
const HEAD = `varying vec2 vUvM;flat varying vec4 vRect;flat varying vec4 vLook;flat varying vec3 vU;flat varying vec3 vV;flat varying vec3 vN;varying vec3 vW;
uniform sampler2D uSheet,uNoise,uPlan;uniform vec2 uSize;uniform float uTop;uniform vec3 uA,uB,uAd,uBd,uAl,uBl;uniform mat3 normalMatrix;
// smooth value of the sheet at a place in cells (cubic B-spline out of four linear reads)
vec4 sheetAt(vec2 c){vec2 t=c-.5,f=fract(t),i=t-f,o=1.-f;vec2 w0=o*o*o/6.,w3=f*f*f/6.,w1=(4.-6.*f*f+3.*f*f*f)/6.,g0=w0+w1,g1=1.-g0;vec2 a=(i-.5+w1/g0)/uSize,b=(i+1.5+w3/g1)/uSize;
return (texture2D(uSheet,a)*g0.x+texture2D(uSheet,vec2(b.x,a.y))*g1.x)*g0.y+(texture2D(uSheet,vec2(a.x,b.y))*g0.x+texture2D(uSheet,b)*g1.x)*g1.y;}
// amount and who: x = how much paint with a wavy edge, y = team 0 minus team 1
vec2 paintOf(vec4 s,vec2 q){vec4 n=texture2D(uNoise,q*.16),m=texture2D(uNoise,q*.47+.31);float t=s.r+s.g;t+=(n.r-.5)*.5*(1.-.4*t)+(m.g-.5)*.22+smoothstep(.12,.42,s.r+s.g)*m.a*.34;return vec2(t,s.r-s.g+(n.g-.5)*.5+(m.r-.5)*.2);}
float thick(vec2 p,vec2 q){float h=smoothstep(.42,.86,p.x);h*=.45+.55*smoothstep(0.,.42,abs(p.y));return h+(texture2D(uNoise,q*.21+.6).r-.5)*.34*h;}
// what wet paint mirrors: the bright clouds, bent by the waves in the paint
float sheen(vec3 n,vec3 eye,float soft){vec3 r=reflect(-eye,n);vec2 u=r.xz/(abs(r.y)+.35);vec4 a=texture2D(uNoise,u*.21+.37+vW.xz*.004);return smoothstep(.55,.55+soft,a.r*.75+a.g*.25)*smoothstep(-.1,.3,r.y);}
float lineAt(float x,float per,float hw){float w=fwidth(x)+1e-5,d=abs(fract(x/per+.5)-.5)*per;return clamp((hw+w*.5-d)/w,0.,1.)*min(1.,hw*2./w+.12);}
`;
const body = (low, wet, bare, line, second) => `#include <color_fragment>
vec2 q=vW.xz+vW.y*vec2(.8,.83);vec2 lim=clamp(vUvM,vec2(0.),vRect.zw),cell=vRect.xy+lim/${CELL.toFixed(2)};
vec4 sh=sheetAt(cell);vec4 nz=texture2D(uNoise,q*.07),fine=texture2D(uNoise,q*.9);float kind=vLook.w;
// ---- the bare surface
vec3 base=diffuseColor.rgb;float rough=.86,lines=0.;vec2 g=vUvM;
float wear=1.;float tone=fract(sin(dot(floor(g/vLook.xy)+vRect.xy*.37,vec2(12.9898,78.233)))*43758.5);
if(kind>5.5){bool up=vLook.z>.5;vec2 w=up?g:vW.xz,c=floor(w/vLook.xy);${bare}
 if(!up){vec4 pl=texture2D(uPlan,vec2(vW.x/${PLAN.w.toFixed(1)}+.5,vW.z/${PLAN.h.toFixed(1)}+.5));float f=fwidth(pl.r)*.7+.02;base=mix(base,base*${second},smoothstep(.45,.55,pl.b));base=mix(base,${line},smoothstep(.5-f,.5+f,pl.r)*.62);}base*=1.-.3*lines;}
else if(kind<.5||(kind>.5&&kind<1.5)||kind>4.5){lines=max(lineAt(g.x,vLook.x,.012),lineAt(g.y,vLook.y,.012));base*=.965+.05*tone;base*=.94+.12*nz.r;base*=.97+.06*fine.b;
 if(kind<.5){vec4 pl=texture2D(uPlan,vec2(vW.x/${PLAN.w.toFixed(1)}+.5,vW.z/${PLAN.h.toFixed(1)}+.5));float w=fwidth(pl.r)*.7+.02;base=mix(base,base*vec3(.9,.945,.955),smoothstep(.45,.55,pl.b));base=mix(base,vec3(.40,.55,.57),smoothstep(.5-w,.5+w,pl.r)*.62);}
 if(kind>4.5)lines=lineAt(g.y+.25,.5,.03)*.9;
 if(kind>.5&&kind<1.5){float run=texture2D(uNoise,vec2((q.x-q.y)*.35,vW.y*.03)).g;base*=.93+.1*run;vec2 h=abs(fract(g/vLook.xy)-.5)*vLook.xy;h=vLook.xy*.5-h;float hole=length(h-vec2(.3,.25));base*=1.-.35*(1.-smoothstep(.035,.035+fwidth(hole)+.004,hole));}
 base*=1.-.3*lines;}
else if(kind<2.5){float r=sin(g.x/vLook.x*6.2832),k=1.-smoothstep(.25,.7,fwidth(g.x/vLook.x));if(vLook.z>.5)base*=1.+.2*k*smoothstep(-.35,.35,r)-.12*k;else base*=1.-.12*lineAt(g.x,.36,.02);base*=.9+.18*nz.r;rough=.5;}
else if(kind<3.5){lines=lineAt(g.y+g.x*0.,.5,.014);base*=.94+.1*fract(sin(floor(g.y/.5)*37.7+vRect.x)*917.3);base*=.93+.12*texture2D(uNoise,vec2(g.x*.12,g.y*1.4)+vRect.xy*.013).r;base*=1.-.4*lines;}
else{lines=max(lineAt(g.x,vLook.x,.012),lineAt(g.y,vLook.y,.012));base=mix(base,vec3(.10,.42,.46),step(.5,fract((floor(g.x/vLook.x)+floor(g.y/vLook.y))*.5))*.75);base*=1.-.25*lines;rough=.35;}
// free edges are worn and light, corners against something solid are dark
float e=sh.b,worn=smoothstep(1.,.55,e);if(kind<1.5||kind>4.5)base=mix(base,mix(base*.8,vec3(.93,.91,.87),step(.42,fine.r*.6+worn*.55)),worn*.7*wear);
base*=mix(vec3(.60,.62,.70),vec3(1.),smoothstep(.2,1.,sh.a));${wet > -50 ? '' : '//'}if(vLook.z>.5){base*=mix(1.,.5,smoothstep(${wet.toFixed(2)},${(wet - 0.7).toFixed(2)},vW.y+nz.r*.35));base=mix(base,base*vec3(.75,.95,.8),smoothstep(${(wet + 0.35).toFixed(2)},${(wet - 0.35).toFixed(2)},vW.y+nz.g*.4)*.7);}
// ---- the paint
vec4 s=sh;s.rg*=smoothstep(-.12,.05,vUvM.y+(vLook.z>.5?0.:9.));vec2 p=paintOf(s,q);float aw=max(fwidth(p.x)*.75,.004),cover=smoothstep(.5-aw,.5+aw,p.x);if(s.r+s.g<.02)cover=0.;
float tw=max(fwidth(p.y)*.75,.004),who=smoothstep(-tw,tw,p.y),seam=1.-smoothstep(.0,.30,abs(p.y));seam*=smoothstep(.02,.2,min(s.r,s.g));
base*=1.-.34*smoothstep(.22,.5,p.x)*(1.-cover);
vec3 dark=mix(uBd,uAd,who),ink=mix(uB*.95,uA*vec3(.78,.76,.35),who),wetCol=mix(uBl,uAl,who);float rim=1.-smoothstep(.5,.74,p.x);ink=mix(ink,dark,seam*.5);ink*=.95+.12*nz.g;ink=mix(ink,min(ink*1.25+.06,vec3(1.)),rim*.55*(1.-seam));ink=mix(ink,dark,(1.-smoothstep(.5,.56,p.x))*.35);
ink*=mix(vec3(.72,.72,.8),vec3(1.),smoothstep(.15,.9,sh.a));
diffuseColor.rgb=mix(base,ink,cover);
${low ? '' : `vec3 slope=vec3(0.);if(cover>.001){float E=.42;vec3 du=vU*E*${CELL.toFixed(2)},dv=vV*E*${CELL.toFixed(2)};vec2 qu=q+du.xz+du.y*vec2(.8,.83),qv=q+dv.xz+dv.y*vec2(.8,.83);float h0=thick(p,q),h1=thick(paintOf(sheetAt(cell+vec2(E,0.)),qu),qu),h2=thick(paintOf(sheetAt(cell+vec2(0.,E)),qv),qv);slope=(vU*(h1-h0)+vV*(h2-h0))*cover*.085/(E*${CELL.toFixed(2)});}
if(kind>1.5&&kind<2.5&&vLook.z>.5)slope-=vU*cos(g.x/vLook.x*6.2832)*.55*(1.-cover*.35);`}`;

// wet: height at which walls turn dark and green near the water; bare: the place's own GLSL for kinds from 6 on: sets base, may set rough, lines, wear (up: a wall; w: metres; c: number of the slab); line, second: colours of the ground plan there; glow: how much paint shines by itself
export function floorMaterial(U, low, { wet = -99, bare = '', line = 'vec3(.40,.55,.57)', second = 'vec3(.9,.945,.955)', glow = 0.2, key = '' } = {}) {
  const m = low ? new THREE.MeshLambertMaterial({ vertexColors: true }) : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, metalness: 0 });
  m.onBeforeCompile = s => {
    for (const k of ['uSheet', 'uNoise', 'uPlan', 'uSize', 'uA', 'uB', 'uAd', 'uBd', 'uAl', 'uBl', 'uTop', 'uSun']) s.uniforms[k] = U[k];
    s.vertexShader = VERT + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvUvM=aUv;vRect=aRect;vLook=aLook;vU=aU;vV=aV;vN=normal;vW=position;');
    let f = 'uniform vec3 uSun;\n' + HEAD + s.fragmentShader.replace('#include <color_fragment>', body(low, wet, bare, line, second));
    if (low) f = f.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance+=ink*cover*${glow.toFixed(2)};`).replace('#include <opaque_fragment>', `vec3 toEye=normalize(cameraPosition-vW),bump=normalize(vN+vec3(nz.r-.5,.0,nz.g-.5)*.22+vec3(fine.r-.5,0.,fine.g-.5)*.1);float wet=pow(max(0.,dot(reflect(-uSun,bump),toEye)),60.);outgoingLight=mix(outgoingLight,wetCol,cover*.26*sheen(bump,toEye,.16))+cover*(wet*.35+rim*.06);\n#include <opaque_fragment>`);
    else f = f.replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(rough,.27+.5*uTop,cover);').replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\nmaterial.specularF90=mix(.35,.22,cover);').replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>\ntotalEmissiveRadiance+=ink*cover*${glow.toFixed(2)};`).replace('#include <normal_fragment_maps>', 'vec3 nW=normalize(vN-slope);normal=normalize(normalMatrix*nW);vec3 eyeW=normalize(cameraPosition-vW);float mirror=cover*.30*sheen(normalize(nW+(vec3(nz.r,.5,nz.g)-.5)*.5),eyeW,.16),shine=cover*(.05*mirror+.6*rim*pow(max(0.,dot(nW,normalize(uSun+eyeW))),14.));');
    if (!low) f = f.replace('#include <opaque_fragment>', 'float lit=(1.-uTop)*(.35+.65*min(1.,dot(reflectedLight.directDiffuse,vec3(1.))*.9));outgoingLight=mix(outgoingLight,wetCol,mirror*lit)+shine*lit;\n#include <opaque_fragment>');
    s.fragmentShader = f;
  };
  m.customProgramCacheKey = () => 'paint-floor' + key; return m;
}
export const paintUniforms = () => { const k = h => ({ value: new THREE.Color(h) }); return { uA: k(TEAMS[0].color), uB: k(TEAMS[1].color), uAd: k(0xc24e00), uBd: k(0x2a0fa0), uAl: k(0xffcf3a), uBl: k(0x9c8aff) }; };
