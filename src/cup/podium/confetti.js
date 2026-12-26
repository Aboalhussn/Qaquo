// Paper in the air, moved by the graphics card alone, around the middle of the stage: some rains down all the time, the rest is shot up from both sides when the winner stands.
import * as THREE from 'three';
import { COLORS } from '../../../shared/config.js';
export function createConfetti({ quality = 'high' } = {}) {
  const low = quality === 'low', shot = low ? 90 : 220, rain = low ? 50 : 120, n = shot + rain, g = new THREE.InstancedBufferGeometry(), a = new Float32Array(n * 4), v = new Float32Array(n * 4), c = new Float32Array(n * 3), q = new THREE.Color(), r = Math.random; g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -0.6, 0, 1, -0.6, 0, 1, 0.6, 0, -1, 0.6, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  for (let i = 0; i < n; i++) {
    const s = i % 2 ? 1 : -1; q.set(i % 7 === 6 ? 0xfff3d0 : COLORS[i % 6]); q.toArray(c, i * 3);
    if (i < shot) { a.set([s * 3.6, 0.3, 0.4 - r() * 0.8, r()], i * 4); const t = 0.28 + r() * 0.62, f = 9 + r() * 8; v.set([-s * Math.sin(t) * f * (0.55 + r() * 0.5), Math.cos(t) * f, (r() - 0.55) * 6, 0], i * 4); }
    else { a.set([(r() - 0.5) * 11, r() * 7, 1.6 - r() * 5, r()], i * 4); v.set([0, 0, 0, 1], i * 4); }
  }
  g.setAttribute('aFrom', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('aGo', new THREE.InstancedBufferAttribute(v, 4)); g.setAttribute('aColor', new THREE.InstancedBufferAttribute(c, 3)); g.instanceCount = n;
  const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uT: { value: -1 }, uTime: { value: 0 }, uRain: { value: 1 } }, vertexShader: `attribute vec4 aFrom,aGo;attribute vec3 aColor;uniform float uT,uTime,uRain;varying vec3 vC;
    mat3 rx(float a){float s=sin(a),c=cos(a);return mat3(1.,0.,0.,0.,c,s,0.,-s,c);}mat3 ry(float a){float s=sin(a),c=cos(a);return mat3(c,0.,-s,0.,1.,0.,s,0.,c);}
    void main(){float id=aFrom.w,t=max(uT-id*.18,0.),spin=uTime*(3.+id*5.)+id*40.,size=.032+.02*fract(id*7.);vec3 p=aFrom.xyz;float lie=0.,on=1.;
    if(aGo.w<.5){on=step(.001,t);float d=1.35,e=(1.-exp(-d*t))/d;p+=aGo.xyz*e;p.y-=(1.05+id*.5)*max(t-.25,0.);p.x+=sin(uTime*1.7+id*30.)*.12*min(t,1.);}
    else{on=uRain*step(id,clamp(uT*.4,0.,1.));p.y=mod(aFrom.y-uTime*(.55+id*.4),7.);p.x+=sin(uTime*1.3+id*30.)*.25;size*=smoothstep(0.,.4,p.y);}
    float disc=step(length(p.xz),3.4);if(p.y<.215*disc){p.y=.215+id*.004;lie=1.;on*=disc;}
    vec3 q=position*size;q=mix(ry(spin)*rx(spin*1.3)*q,ry(id*6.3)*rx(1.5708)*q,lie);float k=mix(.72+.38*abs(sin(spin*1.3)),.9,lie);vC=aColor*k;gl_Position=projectionMatrix*modelViewMatrix*vec4(p+q*on,1.);if(on<.5)gl_Position=vec4(9.,9.,9.,1.);}`,
    fragmentShader: 'varying vec3 vC;void main(){gl_FragColor=vec4(vC,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.name = 'confetti'; return { mesh, count: n, set(t, time, calm) { m.uniforms.uT.value = t; m.uniforms.uTime.value = time; m.uniforms.uRain.value = calm ? 0 : 1; }, free() { g.dispose(); m.dispose(); } };
}
