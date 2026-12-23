import * as THREE from 'three';
// A handful of shared materials for the whole world: fewer materials means fewer draw calls.
function grain() {
  const n = 128, d = new Uint8Array(n * n * 4), g = [];
  const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  for (const c of [8, 16, 32, 64]) { const a = Float32Array.from({ length: c * c }, rnd); g.push([c, a]); }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let v = 0, w = 0.5; for (const [c, a] of g) { const u = (x / n) * c, t = (y / n) * c, i = Math.floor(u), j = Math.floor(t), fu = u - i, ft = t - j, q = (p, r) => a[(r % c) * c + (p % c)], s = fu * fu * (3 - 2 * fu), k = ft * ft * (3 - 2 * ft); v += w * ((q(i, j) * (1 - s) + q(i + 1, j) * s) * (1 - k) + (q(i, j + 1) * (1 - s) + q(i + 1, j + 1) * s) * k); w *= 0.62; }
    const o = (y * n + x) * 4; d[o] = d[o + 1] = d[o + 2] = Math.min(255, (v / 1.12) * 255); d[o + 3] = 255;
  }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
export const wind = { value: 0 };
let tex;
// low: the grain is looked up from one side only, picked per vertex, so a pixel costs two texture reads instead of four.
export function detail(mat, { scale = 0.16, amount = 0.34, sway = 0, low = false } = {}) {
  tex ||= grain();
  mat.onBeforeCompile = s => {
    s.uniforms.uGrain = { value: tex }; s.uniforms.uWind = wind;
    s.vertexShader = `varying vec3 vWp;varying vec3 vWn;${low ? 'varying vec2 vGr;' : ''}uniform float uWind;\n` + s.vertexShader
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        ${sway ? `{ vec3 o=vec3(0.); 
        #ifdef USE_INSTANCING
          o=instanceMatrix[3].xyz;
        #endif
        float a=max(0.,position.y)*${sway.toFixed(4)}; transformed.x+=sin(uWind*1.7+o.x*.31+o.z*.17+position.y*.6)*a; transformed.z+=cos(uWind*1.3+o.z*.27+position.x*.8)*a*.7; }` : ''}`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        vec4 wpq=vec4(transformed,1.); vec3 wnq=objectNormal;
        #ifdef USE_INSTANCING
          wpq=instanceMatrix*wpq; wnq=mat3(instanceMatrix)*wnq;
        #endif
        vWp=(modelMatrix*wpq).xyz; vWn=normalize(mat3(modelMatrix)*wnq);${low ? 'vGr=abs(vWn.y)>.55?vWp.xz:vec2(vWp.x+vWp.z,vWp.y);' : ''}`);
    if (low) { s.fragmentShader = 'varying vec3 vWp;varying vec3 vWn;varying vec2 vGr;uniform sampler2D uGrain;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        diffuseColor.rgb*=1.+((texture2D(uGrain,vGr*${scale.toFixed(3)}).r-.5)*.9+(texture2D(uGrain,vGr*${(scale * 0.17).toFixed(4)}).r-.5)*1.1)*${amount.toFixed(3)};`); return; }
    s.fragmentShader = 'varying vec3 vWp;varying vec3 vWn;uniform sampler2D uGrain;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        { float up=smoothstep(.35,.75,abs(vWn.y)); vec2 side=vec2(vWp.x+vWp.z,vWp.y);
          float a=mix(texture2D(uGrain,side*${scale.toFixed(3)}).r,texture2D(uGrain,vWp.xz*${scale.toFixed(3)}).r,up);
          float b=mix(texture2D(uGrain,side*${(scale * 0.17).toFixed(4)}).r,texture2D(uGrain,vWp.xz*${(scale * 0.17).toFixed(4)}).r,up);
          diffuseColor.rgb*=1.+((a-.5)*.9+(b-.5)*1.1)*${amount.toFixed(3)}; }`);
  };
  mat.customProgramCacheKey = () => `q${scale}_${amount}_${sway}_${low}`;
  return mat;
}
// Scattered things (grass, flowers, stones, small trees) sink into the ground before they are only a pixel or two high,
// so whole cells of them can be switched off without anything popping. `far` is in metres at a normal field of view.
export const sight = { value: 1 }; // makes far things nearer when the view is wide, further when it is zoomed in
const kin = new WeakMap();
export function sinking(mat, far) {
  let m = kin.get(mat); if (!m) kin.set(mat, m = new Map()); if (m.has(far)) return m.get(far);
  const c = mat.clone(); c.onBeforeCompile = (s, r) => { mat.onBeforeCompile(s, r); s.uniforms.uFar = { value: far }; s.uniforms.uSight = sight;
    s.vertexShader = 'uniform float uFar,uSight;\n' + s.vertexShader.replace('#include <project_vertex>', `
      #ifdef USE_INSTANCING
        transformed*=1.-smoothstep(uFar*.8,uFar,distance((modelMatrix*vec4(instanceMatrix[3].xyz,1.)).xyz,cameraPosition)*uSight);
      #endif
      #include <project_vertex>`); };
  c.customProgramCacheKey = () => mat.customProgramCacheKey() + '|sink'; m.set(far, c); return c;
}
export function makeMaterials(quality = 'high') {
  const low = quality === 'low', S = ({ roughness, ...o }) => (low ? new THREE.MeshLambertMaterial({ vertexColors: true, ...o }) : new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0, roughness, ...o }));
  return {
    solid: detail(S({ roughness: 0.86 }), { scale: 0.22, amount: 0.2, low }),                 // walls, wood, props
    ground: detail(S({ roughness: 0.95 }), { scale: 0.11, amount: 0.42, low }),               // terrain, rocks, snow
    road: detail(S({ roughness: 0.8, ...(low && { color: new THREE.Color(1.14, 1.09, 1.02) }), polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), { scale: 0.3, amount: 0.24, low }),
    shiny: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.22, metalness: 0.15 }),                                      // glass, metal, paint
    glow: new THREE.MeshBasicMaterial({ vertexColors: true }),                           // lamps, neon, screens
    foliage: detail(S({ roughness: 0.9 }), { scale: 0.5, amount: 0.35, sway: 0.012, low }),   // leaves; closed blobs
    leafcard: detail(S({ roughness: 0.9, side: THREE.DoubleSide }), { scale: 0.5, amount: 0.3, sway: 0.05, low }), // grass, flowers, flags
  };
}
