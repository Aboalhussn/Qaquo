// The area's one extra material: brick courses on walls and stone flags on level faces, drawn in the shader from world position.
// It fades out with distance so it never shimmers. 'wear' (paving only) turns flags at the edge of town back into dirt, stone by stone.
import * as THREE from 'three';
import { detail } from '../../core/materials.js';
import { DIRT } from '../oldtown.terrain.js';
export function brickMaterial(low = false) {
  const m = detail(low ? new THREE.MeshLambertMaterial({ vertexColors: true }) : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0 }), { scale: 0.22, amount: 0.24, low }), base = m.onBeforeCompile;
  m.onBeforeCompile = s => {
    base(s); s.uniforms.uDirt = { value: new THREE.Color(DIRT) };
    s.vertexShader = 'attribute float wear;varying float vWear;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvWear=wear;');
    s.fragmentShader = `varying float vWear;uniform vec3 uDirt;float bh(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}\n` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 bn=normalize(vWn); vec2 q,sz; float up=step(.7,abs(bn.y)),gap;
        if(up>.5){ q=mat2(.966,.259,-.259,.966)*vWp.xz; sz=vec2(.86,.54); gap=.024; } else { vec2 t=normalize(vec2(bn.z,-bn.x)+1e-5); q=vec2(dot(vWp.xz,t),vWp.y); sz=vec2(.56,.19); gap=.02; }
        vec2 w=fwidth(q); float near=1.-smoothstep(.22,.75,max(w.x/sz.x,w.y/sz.y));
        float row=floor(q.y/sz.y); q.x+=sz.x*(.5*mod(row,2.)+up*.35*bh(vec2(row,3.))); vec2 id=vec2(floor(q.x/sz.x),row),f=abs(fract(q/sz)-.5)*sz; float e=min(sz.x*.5-f.x,sz.y*.5-f.y),aw=max(w.x,w.y);
        float ln=1.-smoothstep(gap-aw*.5,gap+aw*.8+.006,e),r=bh(id); float gone=vWear>0.?step(r*.85+.12,vWear):0.;
        vec3 c=diffuseColor.rgb*mix(1.,mix(.76,1.2,bh(id+7.)),near*mix(.75,.8,up)); c=mix(c,c*mix(.66,.68,up),ln*near);
        diffuseColor.rgb=mix(c,uDirt,max(gone,smoothstep(.9,1.,vWear))); }`);
  };
  m.customProgramCacheKey = () => 'oldtown-brick' + low; return m;
}
