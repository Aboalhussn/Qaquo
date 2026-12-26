// The one material of everything that is held in front of the eye (hands, arms, legs, the own bomb): colour, gloss, metal and kind of surface come from the vertices,
// so one toy is one draw call. Drawn in a thin slice at the front of the depth range: nothing can sink into a wall or be cut by the near plane. The arms have an angle
// of view of their own and don't swell when the camera's widens at speed; legs keep the camera's, so that shoes stand on the real ground.
// aMat = (rough, metal, kind, own angle of view 1 / the camera's 0). Metal above 1.5 = glows. Kinds: see KIND.
import * as THREE from 'three';
export const NEAR = 0.012, SLICE = 0.05;
export const KIND = { none: 0, hammered: 1, wood: 2, string: 3, plush: 4, tin: 5, knit: 6, rubber: 7, leather: 8, paper: 9, glass: 10 };
export const createLight = () => ({ uLens: { value: 1 }, uGlow: { value: new THREE.Vector4(0, 0, -1, 0) }, uGlowC: { value: new THREE.Color(0xffa040) }, uSun: { value: 1 }, uSky: { value: new THREE.Color(0xbfe0ff) }, uGround: { value: new THREE.Color(0x8a7a60) }, uSunDir: { value: new THREE.Vector3(0.4, 0.8, 0.3) }, uSunC: { value: new THREE.Color(0xffffff) }, uSecond: { value: new THREE.Color(0x3fb59c) } });
// Puts what a vertex shader has worked out into the slice. lens: GLSL for the factor on xy
export const slice = (lens = 'uLens') => `gl_Position.xy*=${lens}; gl_Position.z=-gl_Position.w+${SLICE.toFixed(3)}*(gl_Position.w-${NEAR.toFixed(3)});`;

const DETAIL = `
float dh(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float dn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(dh(i),dh(i+vec3(1,0,0)),f.x),mix(dh(i+vec3(0,1,0)),dh(i+vec3(1,1,0)),f.x),f.y),mix(mix(dh(i+vec3(0,0,1)),dh(i+vec3(1,0,1)),f.x),mix(dh(i+vec3(0,1,1)),dh(i+vec3(1,1,1)),f.x),f.y),f.z);}
// middle of the nearest dent (seen from p) and how much further the second one is
vec4 dents(vec3 p){vec3 i=floor(p-.5),w=vec3(0.);float a=9.,b=9.;for(int k=0;k<8;k++){vec3 c=i+vec3(k&1,(k>>1)&1,k>>2);vec3 o=p-(c+.2+.6*vec3(dh(c),dh(c+3.7),dh(c+8.1)));float d=dot(o,o);if(d<a){b=a;a=d;w=o;}else b=min(b,d);}a=sqrt(a);return vec4(w,sqrt(b)-a);}
// what the surface does: returns a height in metres for the fine grain, g = slope of the larger shapes; c = the colour, r = roughness
float relief(float k,vec3 p,inout vec3 c,inout float r,out vec3 g){
  g=vec3(0.);
  if(k<1.5){vec4 q=dents(p*78.);float d=length(q.xyz),e=smoothstep(.0,.28,q.w),n=dn(p*31.);float u=clamp((d-.05)/.75,0.,1.);g=q.xyz/max(d,.02)*(6.*u*(1.-u))*.155*(.35+.65*e);float t=(1.-e)*(.25+.75*smoothstep(.35,.7,n))*.85+smoothstep(.62,.85,n)*.35;c=mix(c*(.80+.26*e),uSecond,clamp(t,0.,.75));r=mix(r,.7,clamp(t*1.2,0.,1.));return 0.;}
  if(k<2.5){float w=dn(vec3(p.xy*55.,p.z*9.)),l=sin((p.x*.8+p.y*1.7+w*.012+dn(p*vec3(30.,30.,8.))*.011)*900.);float f=dn(vec3(p.xy*420.,p.z*26.));c*=.84+.13*l*.6+.2*f;r+=.12*f;return .00010*f;}
  if(k<3.5){float w=dn(p*45.);float a=(p.z+p.x*.24+w*.002)/.0046*6.28318;float s=cos(a);float t=sin((p.x-p.y)*1700.+a*.5);g=vec3(-.24,0.,-1.)*sin(a)*.62;c*=.80+.20*s+.045*t;return 0.;}
  if(k<4.5){float a=dn(p*vec3(420.)),b=dn(p*vec3(190.)+4.),d=dn(p*42.);float h=a*.55+b*.45;c*=.66+.52*h+.18*d;return .0014*h;}
  if(k<5.5){float n=dn(p*30.),m=dn(p*150.);float x=n*.66+m*.34,chip=smoothstep(.795,.805,x),lip=smoothstep(.77,.795,x)-chip;c=mix(c,vec3(.50,.47,.44),chip);c*=1.-.25*lip;r=mix(r,.45,chip);r+=.10*m*n;return -.0003*chip;}
  if(k<6.5){float a=(p.x+p.y)*760.,b=p.z*560.;float s=sin(a)*sin(b);g=vec3(cos(a)*sin(b),cos(a)*sin(b),sin(a)*cos(b))*.30;c*=.88+.16*s;return 0.;}
  if(k<7.5){float n=dn(p*52.);r+=.08*n;return 0.;}
  if(k<8.5){float n=dn(p*230.),m=dn(p*40.);c*=.86+.14*n+.10*m;r+=.12*n;return .0003*n;}
  if(k<9.5){float n=dn(p*vec3(90.,90.,40.)),m=dn(p*vec3(700.,700.,160.));c*=.90+.12*n+.07*m;return .0002*n;}
  return 0.;
}
vec3 bumped(vec3 q,vec3 n,float h,vec3 g,vec3 p){vec3 a=dFdx(q),b=dFdy(q),r1=cross(b,n),r2=cross(n,a);float d=dot(a,r1);return normalize(abs(d)*n-sign(d)*((dFdx(h)+dot(g,dFdx(p)))*r1+(dFdy(h)+dot(g,dFdy(p)))*r2));}`;

// L = createLight() of this view; low = the cheap version: no relief, reflections of an invented sky
export function createSkin(L, low) {
  const mat = low ? new THREE.MeshLambertMaterial({ vertexColors: true }) : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, envMapIntensity: 1.25 });
  mat.onBeforeCompile = s => {
    for (const k in L) s.uniforms[k] = L[k];
    s.vertexShader = 'attribute vec4 aMat;attribute vec3 aRest;varying vec4 vMat;varying vec3 vRest;uniform float uLens;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvMat=aMat;vRest=aRest;').replace('#include <project_vertex>', `#include <project_vertex>\n${slice('mix(1.,uLens,aMat.w)')}`);
    let f = `varying vec4 vMat;varying vec3 vRest;uniform vec4 uGlow;uniform vec3 uGlowC,uSecond,uSky,uGround,uSunDir,uSunC;uniform float uSun;\nfloat rgh,mtl;\n${low ? '' : DETAIL}\n` + s.fragmentShader;
    f = f.replace('#include <color_fragment>', `#include <color_fragment>\nrgh=vMat.x;mtl=clamp(vMat.y,0.,1.)*step(vMat.y,1.5);${low ? 'if(vMat.z>2.5&&vMat.z<3.5)diffuseColor.rgb*=.84+.16*cos((vRest.z+vRest.x*.24)*1366.);else if(vMat.z>1.5&&vMat.z<2.5)diffuseColor.rgb*=.94+.07*sin((vRest.x+vRest.y*1.7)*800.);' : 'float knd=floor(vMat.z+.5),hgt=0.;vec3 slp=vec3(0.);if(knd>.5)hgt=relief(knd,vRest,diffuseColor.rgb,rgh,slp);'}`);
    if (!low) f = f.replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(rgh,.06,1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=mtl;').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif(knd>.5)normal=bumped(-vViewPosition,normal,hgt,slp,vRest);');
    f = f.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directDiffuse*=uSun;' + (low ? '' : 'reflectedLight.directSpecular*=uSun;'));
    f = f.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{ vec3 N=normalize(${low ? 'vNormal' : 'normal'}),V=normalize(vViewPosition);float nv=saturate(dot(N,V)),e=1.-nv,rim=e*e*e;bool fz=vMat.z>3.5&&vMat.z<4.5;
  vec3 Nw=inverseTransformDirection(N,viewMatrix);
  totalEmissiveRadiance+=diffuseColor.rgb*step(1.5,vMat.y)*1.5;
  totalEmissiveRadiance+=mix(uGround,uSky,Nw.y*.5+.5)*diffuseColor.rgb*(fz?.10+.75*e*e:.08+.42*rim);
  ${low ? `vec3 R=inverseTransformDirection(reflect(-V,N),viewMatrix);float sh=1.-rgh;vec3 env=mix(uGround*.6,uSky,smoothstep(-.15,.3,R.y));
  totalEmissiveRadiance+=env*(mtl*diffuseColor.rgb*.75+(1.-mtl)*sh*sh*(.05+.5*rim))+uSunC*uSun*pow(saturate(dot(R,uSunDir)),4.+120.*sh*sh)*sh*sh*(mtl>.5?diffuseColor.rgb*1.6:vec3(.7));
  diffuseColor.rgb*=1.-.55*mtl;` : ''}
  if(uGlow.w>.001){vec3 g=uGlow.xyz+vViewPosition;float d=dot(g,g);totalEmissiveRadiance+=diffuseColor.rgb*uGlowC*uGlow.w*(.25+.75*saturate(dot(N,normalize(g))))/(.35+d*26.);}
}`);
    s.fragmentShader = f;
  };
  mat.customProgramCacheKey = () => 'bomb-skin' + low; return mat;
}
