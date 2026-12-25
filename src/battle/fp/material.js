// The material of everything held in front of the eye: colour, roughness, metal, light and skin all come from the vertices, so arms and guns share it.
// It is drawn in its own thin slice at the front of the depth range and with its own angle of view: it can never sink into a wall, is never cut
// by the near plane of the camera, and does not swell when the camera zooms. The camera itself stays as it is.
import * as THREE from 'three';
export const lens = { value: 1 }, NEAR = 0.012, SLICE = 0.05; // lens = tan(half angle of the camera) / tan(half angle for the arms)
let mat;
export const glare = { value: new THREE.Vector4(0, 0, -1, 0), color: { value: new THREE.Color(0xffc070) } }; // light of the own shot on hands and weapon: place in front of the eye, strength
export function closeMaterial() {
  if (mat) return mat;
  mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, envMapIntensity: 1.5 });
  mat.onBeforeCompile = s => {
    s.uniforms.uLens = lens; s.uniforms.uGlare = glare; s.uniforms.uGlareC = glare.color;
    s.vertexShader = 'attribute vec2 aMat;varying vec2 vMat;uniform float uLens;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvMat=aMat;')
      .replace('#include <project_vertex>', `#include <project_vertex>\ngl_Position.xy*=uLens; gl_Position.z=-gl_Position.w+${SLICE.toFixed(3)}*(gl_Position.w-${NEAR.toFixed(3)});`);
    s.fragmentShader = 'varying vec2 vMat;uniform vec4 uGlare;uniform vec3 uGlareC;\n' + s.fragmentShader.replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vMat.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=clamp(vMat.y,0.,1.)*step(vMat.y,1.5);')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{ float f=1.-saturate(dot(normalize(vNormal),normalize(vViewPosition))),rim=f*f*f,skin=step(vMat.y,-.5);
  totalEmissiveRadiance+=diffuseColor.rgb*(.10+.35*rim+step(1.5,vMat.y)*1.6)*(1.-skin)+skin*diffuseColor.rgb*(vec3(.13,.105,.095)+vec3(.34,.17,.13)*f*f);
  if(uGlare.w>.001){ vec3 g=uGlare.xyz+vViewPosition; float d=dot(g,g); totalEmissiveRadiance+=diffuseColor.rgb*uGlareC*uGlare.w*1.5*(.35+.65*saturate(dot(normalize(vNormal),normalize(g))))/(1.+d*9.); } }`);
  };
  mat.customProgramCacheKey = () => 'qclose'; return mat;
}
