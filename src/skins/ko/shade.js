// The two solid shaders of the knock-out effects: `propMaterial` for everything an effect brings along (one mesh, moved part by part) and `bodyMaterial`, which
// lays ice, gold, stone or cloth over the person that is out. They are made only when somebody in the match wears a skin that has an effect.
import * as THREE from 'three';
import { PARTS } from './kit.js';
export const blank = () => { const t = new THREE.DataArrayTexture(new Uint8Array([255, 255, 255, 0]), 1, 1, 1); t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
// metal without an environment (as in chars/cloth.js), light at the outline
const METAL = `vec3 kv = normalize(vViewPosition), kr = reflect(-kv, normal); float ks = smoothstep(-0.12, 0.16, kr.y), kf = 1.0 - clamp(dot(normal, kv), 0.0, 1.0);`;
const sheen = (c, m) => `diffuseColor.rgb = mix(${c}, ${c} * (0.5 + 0.62 * ks), ${m}); totalEmissiveRadiance += ${m} * ${c} * (0.12 + 0.6 * smoothstep(0.45, 0.8, kr.y) + 0.42 * smoothstep(-0.12, 0.0, kr.y) * (1.0 - smoothstep(0.0, 0.2, kr.y)));`;
// uP: a matrix per part; its last row carries how much is there (0..1), how brightly it flashes, and which stretch of a ribbon is drawn (to, from)
export function propMaterial() {
  const u = { uP: { value: new Float32Array(PARTS * 16) }, uArt: { value: null }, uSee: { value: 1 } }, m = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, side: THREE.DoubleSide, forceSinglePass: true });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 aT, aM; uniform mat4 uP[${PARTS}]; varying vec4 vT, vM; varying vec4 vX; varying float vLow; mat4 kP;`)
      .replace('#include <beginnormal_vertex>', 'kP = uP[int(aM.z + 0.5)]; vX = vec4(kP[0][3], kP[1][3], kP[2][3], kP[3][3]); kP[0][3] = kP[1][3] = kP[2][3] = 0.0; kP[3][3] = 1.0; vT = aT; vM = aM; vec3 objectNormal = mat3(kP) * normal; objectNormal /= max(1e-4, length(objectNormal));')
      .replace('#include <begin_vertex>', 'vec3 transformed = (kP * vec4(position, 1.0)).xyz; vLow = transformed.y;').replace('#include <project_vertex>', '#include <project_vertex>\nif (vX.x <= 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nprecision mediump sampler2DArray; uniform sampler2DArray uArt; uniform float uSee; varying vec4 vT, vM, vX; varying float vLow;')
      .replace('#include <color_fragment>', '#include <color_fragment>\nif (vLow < -0.02 || vM.w > vX.z || vM.w < vX.w) discard; vec4 kt = texture(uArt, vec3(vT.xy, max(0.0, vT.z))); float ko = step(-0.5, vT.z); kt = mix(vec4(1.0, 1.0, 1.0, 0.0), kt, ko); diffuseColor.rgb *= kt.rgb; float glass = step(vM.y, 0.95) * step(0.0, vM.y);')
      .replace('#include <emissivemap_fragment>', `${METAL} { float mt = step(1.05, vM.x) * step(vM.x, 1.45); vec3 mc = diffuseColor.rgb; ${sheen('mc', 'mt')} }
 totalEmissiveRadiance += diffuseColor.rgb * (0.13 + kf * kf * kf * 0.4 + step(1.5, vM.x) * 0.85 + kt.a * vT.w * (1.0 + 1.5 * vX.y) + vX.y * (1.0 - 0.8 * step(0.01, vT.w))); totalEmissiveRadiance += vec3(1.0) * vX.y * 0.1 * step(vT.w, 0.01);
 diffuseColor.a = (vM.y < 0.0 ? kt.a * -vM.y : mix(vM.y, min(1.0, vM.y + kf * kf * 0.55 + kt.a * vT.w * 0.4), glass)) * vX.x * uSee * smoothstep(0.7, 1.9, length(vViewPosition)); if (diffuseColor.a < 0.01) discard;`); }; // close to the eye it steps aside
  m.customProgramCacheKey = () => 'qaquo-ko-prop'; m.userData.u = u; return m;
}
// The person's own material with a coat over it. Everything that moves is in five numbers of four, one set for every effect that runs.
export function bodyUniforms() { const V = (...a) => ({ value: new THREE.Vector4(...a) }); return { uArt: { value: null }, kA: V(-1, 1, 0, -1), kC: V(1, 1, 1, 0), kE: V(0, 0, 0, 0), kG: V(0, 1, 0, 4), kL: V(1, 1, 1, 0), kV: V(0, 0, 0, 0) }; }
const cache = new WeakMap();
// kA: how high the coat reaches, from below (1) or above (-1), glow of its edge, picture · kC: colour, how much of the picture · kE: light at the outline, how narrow · kG: how much is gone, from above (1), below (-1) or everywhere (0), metal, size of the picture
// kL: colour of the edge, painted light · kV: swelling in metres, light of the whole coat, how much of the old colours stays
export function bodyMaterial(base, u) {
  let own = cache.get(u); if (!own) cache.set(u, own = new Map()); if (own.has(base)) return own.get(base);
  const m = base.clone(), was = base.onBeforeCompile, key = base.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => { was(s, r); Object.assign(s.uniforms, { kArt: u.uArt, kA: u.kA, kC: u.kC, kE: u.kE, kG: u.kG, kL: u.kL, kV: u.kV });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 kRest, kNor; uniform vec4 kV;').replace('#include <begin_vertex>', '#include <begin_vertex>\nkRest = position; kNor = normal; transformed += normal * kV.x;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nprecision mediump sampler2DArray; uniform sampler2DArray kArt; uniform vec4 kA, kC, kE, kG, kL, kV; varying vec3 kRest, kNor;').replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
 ${METAL} float kn = 0.5 + 0.5 * sin(kRest.x * 31.0 + 3.0 * sin(kRest.y * 17.0)) * sin(kRest.y * 27.0 + kRest.z * 33.0), kh = kRest.y / 1.8, kq = kG.y > 0.5 ? 1.0 - kh : kG.y < -0.5 ? kh : kn, kd = kG.x * 1.3 - (abs(kG.y) > 0.5 ? kq + kn * 0.3 : kq * 1.02 + 0.14); if (kG.x > 0.0 && kd > 0.0) discard;
 float ke = (kRest.y - kA.x) * kA.y + (kn - 0.5) * 0.1, kc = smoothstep(0.02, -0.02, ke); vec3 kw = abs(kNor); kw = pow(kw, vec3(6.0)); kw /= kw.x + kw.y + kw.z + 1e-4; float kz = max(0.0, kA.w);
 vec4 kt = texture(kArt, vec3(kRest.zy * kG.w, kz)) * kw.x + texture(kArt, vec3(kRest.xz * kG.w, kz)) * kw.y + texture(kArt, vec3(kRest.xy * kG.w, kz)) * kw.z; float kl = dot(diffuseColor.rgb, vec3(0.3, 0.55, 0.15)); vec3 kk = kC.rgb * mix(vec3(1.0), kt.rgb, kC.w) * (0.62 + 0.85 * sqrt(clamp(kl, 0.0, 1.0))); kk = mix(kk, diffuseColor.rgb * kC.rgb * 1.2, kV.z);
 PM diffuseColor.rgb = mix(diffuseColor.rgb, kk, kc); { float mt = kG.z * kc; vec3 mc = diffuseColor.rgb; ${sheen('mc', 'mt')} }
 totalEmissiveRadiance += kc * (kE.rgb * pow(kf, max(0.1, kE.w)) * 1.6 + kt.rgb * kt.a * kL.w + kk * kV.y) + kL.rgb * (kA.z * smoothstep(0.07, 0.0, abs(ke)) + step(0.001, kG.x) * smoothstep(-0.12, 0.0, kd) * 0.9);`.replace('PM', /float pm = /.test(s.fragmentShader) ? 'pm *= 1.0 - kc;' : '')); };
  m.customProgramCacheKey = () => key + '|ko'; own.set(base, m); return m;
}
