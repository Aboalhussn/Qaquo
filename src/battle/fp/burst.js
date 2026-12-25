// The burst of light at the end of the barrel, seen by the one who shoots: a soft heart, uneven spikes, gone after three frames. One flat square, only drawn while it burns.
import * as THREE from 'three';
import { lens, NEAR, SLICE } from './material.js';
export const BURN = 0.06;
export function createBurst() {
  const u = { uLens: lens, uC: { value: new THREE.Color() }, uT: { value: 1 }, uSeed: { value: 0 }, uSize: { value: 0.1 } };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    vertexShader: `uniform float uLens,uSize;varying vec2 v;void main(){v=position.xy;vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);p.xy+=position.xy*uSize;gl_Position=projectionMatrix*p;gl_Position.xy*=uLens;gl_Position.z=-gl_Position.w+${SLICE.toFixed(3)}*(gl_Position.w-${NEAR.toFixed(3)});}`,
    fragmentShader: `uniform vec3 uC;uniform float uT,uSeed;varying vec2 v;
void main(){ float r=length(v),a=atan(v.y,v.x)+uSeed,k=1.-uT; float s=pow(abs(cos(a*2.5+sin(uSeed*7.)*.4)),9.)*(.72+.28*sin(a*3.+uSeed*5.))+.35*pow(abs(sin(a*4.+uSeed)),12.);
  float reach=mix(.34,1.,s)*(.78+.22*k),body=smoothstep(reach,reach*.25,r),heart=smoothstep(.30,.02,r),halo=pow(max(0.,1.-r),3.)*.35;
  float e=(body*.8+halo)*k; vec3 c=uC*(e+.2*halo)+vec3(1.,.97,.9)*heart*k; gl_FragColor=vec4(c,1.); #include <colorspace_fragment>
}`.replace('; #include', ';\n#include') }));
  m.frustumCulled = false; m.visible = false; m.name = 'fp-burst'; m.renderOrder = 5; let left = 0;
  return { mesh: m,
    light(size, tint) { if (!(size > 0)) return; left = BURN; u.uSize.value = size; u.uC.value.set(tint); u.uSeed.value = Math.random() * 6.28; },
    // at = the end of the barrel, in the space of the parent
    update(dt, at, share) { m.visible = left > 0 && share > 0; if (!m.visible) return; m.position.copy(at); u.uT.value = 1 - left / BURN; m.scale.setScalar(1); left -= dt; },
    out() { left = 0; m.visible = false; }, dispose() { m.geometry.dispose(); m.material.dispose(); } };
}
