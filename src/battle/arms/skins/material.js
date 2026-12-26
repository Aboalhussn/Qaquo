// The one material of all gun skins: the toy material plus a painted pattern and moving light. One shader program; a skin only brings its own small
// pictures (layers of one array texture, so every picture repeats without seams). Per vertex:
//   aPat  = u, v, layer (-1 = plain colour), strength of the painted light (alpha of the picture)
//   aWave = phase, waves per second, how much the light follows the wave (0..1), how narrow the wave is      aRoll = pictures per second that the pattern moves
import * as THREE from 'three';
export const TIME = { value: 0 }; // rates have two decimals at most, so 600 s is a whole number of waves and nothing jumps
export const tick = () => { TIME.value = (performance.now() / 1000) % 600; };
export function skinMaterial(tex) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, envMapIntensity: 1.6 });
  m.onBeforeCompile = s => {
    s.uniforms.uTex = { value: tex }; s.uniforms.uTime = TIME;
    s.vertexShader = 'attribute vec2 aMat,aRoll;attribute vec4 aPat,aWave;uniform float uTime;varying vec2 vMat;varying vec3 vPat;varying vec4 vWave;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvMat=aMat;vPat=vec3(aPat.xy+aRoll*uTime,aPat.z);vWave=vec4(aWave.x-aWave.y*uTime,aWave.zw,aPat.w);');
    s.fragmentShader = 'precision mediump sampler2DArray;uniform sampler2DArray uTex;varying vec2 vMat;varying vec3 vPat;varying vec4 vWave;float gLight;\n' + s.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
{ vec4 q=texture(uTex,vec3(vPat.xy,max(0.,floor(vPat.z+.5)))); float on=step(-.5,vPat.z); diffuseColor.rgb*=mix(vec3(1.),q.rgb,on);
  float w=mix(1.,.12+1.3*pow(1.-abs(2.*fract(vWave.x)-1.),vWave.z),vWave.y); gLight=(step(1.5,vMat.y)*1.6+q.a*on*vWave.w)*w; }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vMat.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=min(vMat.y,1.)*step(vMat.y,1.5);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{ float rim=pow(1.-saturate(dot(normalize(vNormal),normalize(vViewPosition))),3.); totalEmissiveRadiance+=diffuseColor.rgb*(.10+.35*rim+gLight); }');
  };
  m.customProgramCacheKey = () => 'qskin'; return m;
}
