// One picture over the whole view: streaks at the edge when it is fast, the soft white of the bang, a warm edge in the last seconds. Drawn only while something shows.
import * as THREE from 'three';
export function createOverlay() {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); const u = { uFast: { value: 0 }, uWhite: { value: 0 }, uHot: { value: 0 }, uT: { value: 0 }, uAspect: { value: 1.78 }, uTint: { value: new THREE.Color(0xfff2dc) } };
  const mat = new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: u, vertexShader: 'varying vec2 vU;void main(){vU=position.xy;gl_Position=vec4(position.xy,-1.,1.);}', fragmentShader: `varying vec2 vU;uniform float uFast,uWhite,uHot,uT,uAspect;uniform vec3 uTint;float h(float n){return fract(sin(n*127.1)*43758.5453);}
void main(){vec2 p=vec2(vU.x*min(uAspect,2.)/1.78,vU.y);float d=length(p),a=atan(p.y,p.x)*22.;float s=0.;for(int k=0;k<2;k++){float q=a*(k==0?1.:1.73)+float(k)*9.;float i=floor(q),f=abs(fract(q)-.5),r=h(i+float(k)*31.),t=fract(uT*(1.5+r)+r*7.);float from=.86+.3*r+.55*t;s+=step(.62,r)*smoothstep(.5,.05,f*(2.6-1.2*d))*smoothstep(from,from+.35,d)*(1.-t);}
float low=smoothstep(-1.,-.55,vU.y)*.6+.4;s*=uFast*.42*low;float hot=uHot*smoothstep(.75,1.5,d);vec3 c=mix(vec3(1.),vec3(1.,.30,.08),hot/(hot+s+.001));float al=max(s,hot*.55);c=mix(c,uTint,uWhite);gl_FragColor=vec4(c,max(al,uWhite));}` });
  const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.renderOrder = 999; mesh.visible = false;
  return { mesh, u, update(dt, fast, white, hot, aspect) { mesh.visible = fast > 0.02 || white > 0.004 || hot > 0.01; u.uFast.value = fast; u.uWhite.value = white; u.uHot.value = hot; u.uAspect.value = aspect; u.uT.value = (u.uT.value + dt) % 100; }, dispose() { mesh.removeFromParent(); g.dispose(); mat.dispose(); } };
}
