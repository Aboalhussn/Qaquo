// How the toys are lit: one shader for tin, glass, copper, wood, paper, rubber and plush. What shiny things mirror is a small made-up sky with
// a soft window, so a toy shines the same on every map and on phones without a baked surrounding.
import * as THREE from 'three';
const VARY = 'varying vec4 vTint, vFx; varying vec3 vRest, vRestN, vEyeV;';
export function material({ map, bump, low, iris, dark, swirl, face = true }) {
  const m = new THREE.MeshToonMaterial({ map }), u = m.userData.u = { uBump: { value: bump }, uLook: { value: new THREE.Vector4(0, 0, 1, 1) }, uIris: { value: new THREE.Color(iris) }, uDark: { value: new THREE.Color(dark) }, uGlass: { value: swirl.map(c => new THREE.Color(c)) }, uSoot: { value: 0 }, uFlash: { value: 0 } };
  m.defines = { ...(bump ? { RELIEF: 1 } : {}), ...(low ? { LITE: 1 } : {}) };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 tint, fx; ${VARY}`).replace('#include <begin_vertex>', '#include <begin_vertex>\nvTint = tint; vFx = fx; vRest = position; vRestN = normal; vEyeV = vec3(0.);')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvEyeV = -mvPosition.xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${VARY} uniform sampler2D uBump; uniform vec4 uLook; uniform vec3 uIris, uDark, uGlass[3]; uniform float uSoot, uFlash; float glint = 0., isEye = 0., open = 1., glow = 0.; float hash3(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise3(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(hash3(i), hash3(i + vec3(1, 0, 0)), f.x), mix(hash3(i + vec3(0, 1, 0)), hash3(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(hash3(i + vec3(0, 0, 1)), hash3(i + vec3(1, 0, 1)), f.x), mix(hash3(i + vec3(0, 1, 1)), hash3(i + vec3(1, 1, 1)), f.x), f.y), f.z); }`)
      .replace('#include <color_fragment>', `float kind = floor(vFx.z * 15.94 + .5), gloss = vFx.x, metal = vFx.y; vec3 ink3 = vTint.rgb * vTint.rgb; open = vTint.a; diffuseColor.rgb *= ink3; diffuseColor.a = 1.;
  if (kind > .5 && kind < 1.5) { // the eye: uv = angles from the middle of the ball, + .5; vFx.w > .5 = the toy's right one
    float sd = vFx.w > .5 ? 1. : -1.; vec2 e0 = (vMapUv - .5) * 2.2, e = (e0 - uLook.xy) / uLook.z; e.x += sd * .055 / uLook.z; float d = length(e), aa = fwidth(d) + .01, an = atan(e.y, e.x), R = .56, rim = smoothstep(R + aa, R - aa, d), q = d / R;
    float fib = .5 + .5 * sin(an * 26. + 3. * sin(an * 7.)); vec3 ic = uIris * mix(.38, 1.05, smoothstep(.34, -.34, e.y)); ic += (uIris * .8 + .12) * smoothstep(-.08, -.5, e.y) * smoothstep(1., .7, q); ic *= 1. + (fib - .5) * .3 * smoothstep(.35, .6, q); ic = mix(ic, uIris * .13, smoothstep(.8, 1., q)); float P = .52 * uLook.w; ic = mix(ic, vec3(.012, .009, .022), smoothstep(P + aa * 2., P - aa * 2., q));
    vec3 white = mix(vec3(1., .99, .97), vec3(.72, .75, .90), smoothstep(.25, .95, e0.y)) * mix(1., .78, smoothstep(.75, 1.15, length(e0))); diffuseColor.rgb = mix(white, ic, rim); isEye = 1.;
    vec2 h1 = (e - vec2(.17, .20)) / vec2(.125, .15), h2 = (e - vec2(-.17, -.2)) / .062; float hw = fwidth(h1.x) + .06; glint = smoothstep(1. + hw, 1. - hw, length(h1)) + .8 * smoothstep(1. + hw * 2., 1. - hw * 2., length(h2)); glint *= step(.2, uLook.w); }
  else if (kind > 1.5 && kind < 2.5) { // glass: a ribbon of colour turns inside the ball, seen bent; vFx.w = which colours. vRestN is where on the ball
    vec3 nn = normalize(vRestN), v3 = normalize(vEyeV), no = normalize(vNormal); vec2 bend = (v3 - no * dot(v3, no)).xy; vec3 p = nn * (1. - .35 * dot(no, v3)) + vec3(bend.x, bend.y, 0.) * .35; float a = atan(p.z, p.x), y = p.y; vec3 c0 = ink3;
    float w1 = sin(a * 2. + y * 5.2 + 1.2 * sin(y * 3.)), w2 = sin(a * 3. - y * 6.5 + 2.); vec3 cc = c0 * .92; float f1 = fwidth(w1) + .05, core = smoothstep(.05, .9, abs(dot(no, v3))); cc = mix(cc, uGlass[0], smoothstep(.45 - f1, .45 + f1 + .18, w1) * .95); cc = mix(cc, uGlass[1], smoothstep(.72 - f1, .72 + f1 + .1, w2) * .9); cc = mix(cc, vec3(1.), smoothstep(.93, .985, w1) * .75); cc *= mix(.55, 1.08, core);
    #ifndef LITE
    vec3 bp = nn * 7.; float bub = smoothstep(.80, .86, noise3(bp * 2.1)); cc += bub * .16;
    #endif
    diffuseColor.rgb = cc; glow = .2 * core; }
  #ifndef LITE
  else if (kind > 2.5 && kind < 3.5) diffuseColor.rgb *= .84 + .32 * noise3(vRest * 210.) * (.7 + .6 * noise3(vRest * 34.));
  #endif
  // soot: burnt black from below and in blots, only the eyes stay
  if (uSoot > 0.) { float so = clamp(uSoot * 1.5 - .55 + .75 * noise3(vRest * 9.) + .25 * noise3(vRest * 31.), 0., 1.) * (1. - isEye * .82); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.022, .018, .02), so * .84); gloss *= 1. - so * .8; metal *= 1. - so * .7; glow *= 1. - so; }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  #ifdef RELIEF
  if (isEye < .5) { vec2 dx = dFdx(vMapUv), dy = dFdy(vMapUv); float h0 = texture2D(uBump, vMapUv).r; vec2 dh = (vec2(texture2D(uBump, vMapUv + dx).r, texture2D(uBump, vMapUv + dy).r) - h0) * vFx.w * .016; vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1) * faceDirection; normal = normalize(abs(det) * normal - sign(det) * (dh.x * r1 + dh.y * r2)); }
  #endif`)
      .replace('#include <lights_toon_pars_fragment>', `varying vec3 vViewPosition; struct ToonMaterial { vec3 diffuseColor; float gloss, metal, soft, open; }; vec3 gSpec = vec3(0.);
void RE_Direct_Toon(const in IncidentLight L, const in vec3 p, const in vec3 n, const in vec3 v, const in vec3 cc, const in ToonMaterial m, inout ReflectedLight r) {
  float d = dot(n, L.direction), k = mix(smoothstep(-.12, .45, d), clamp(d, 0., 1.), .5); k = mix(k, smoothstep(-.4, .8, d), m.soft); r.directDiffuse += k * L.color * mix(.5, 1., m.open) * (1. - .68 * m.metal) * BRDF_Lambert(m.diffuseColor); vec3 h = normalize(L.direction + v); float nh = max(dot(n, h), 0.);
  gSpec += L.color * smoothstep(0., .25, d) * m.open * pow(nh, mix(9., 240., m.gloss * m.gloss)) * m.gloss * mix(.07, .32, m.gloss) * mix(vec3(1.), m.diffuseColor * 2.4 + .25, m.metal); }
void RE_IndirectDiffuse_Toon(const in vec3 i, const in vec3 p, const in vec3 n, const in vec3 v, const in vec3 cc, const in ToonMaterial m, inout ReflectedLight r) { r.indirectDiffuse += i * mix(vec3(.34, .32, .40), vec3(1.), m.open) * (1. - .5 * m.metal) * BRDF_Lambert(m.diffuseColor); }
#define RE_Direct RE_Direct_Toon
#define RE_IndirectDiffuse RE_IndirectDiffuse_Toon`)
      .replace('#include <lights_toon_fragment>', 'ToonMaterial material; material.diffuseColor = diffuseColor.rgb; material.gloss = gloss; material.metal = metal; material.soft = kind > 2.5 && kind < 3.5 ? 1. : kind > 4.5 && kind < 5.5 ? .6 : isEye; material.open = mix(open, 1., isEye * .7);')
      .replace('#include <aomap_fragment>', `vec3 V0 = normalize(vViewPosition), rv = reflect(-V0, normal), wr = (vec4(rv, 0.) * viewMatrix).xyz, wn = (vec4(normal, 0.) * viewMatrix).xyz; float fr = 1. - clamp(dot(normal, V0), 0., 1.), upk = .5 + .5 * wn.y, bl = 1. - gloss, isPlush = material.soft * step(kind, 3.5) * (1. - isEye);
  float hz = smoothstep(-.06 - bl * .7, .06 + bl * .7, wr.y); vec3 env = mix(vec3(.26, .22, .20) + .16 * smoothstep(0., -.9, wr.y), mix(vec3(1.02, .97, .90), vec3(.42, .60, .92), smoothstep(0., .8, wr.y)), hz); float ww = .05 + bl * .3, win = smoothstep(.40 - ww, .40 + ww, wr.y) * smoothstep(.93 + ww, .93 - ww, wr.y) * smoothstep(-.55 - ww, -.55 + ww, wr.x) * smoothstep(.55 + ww, .55 - ww, wr.x);
  float bar = isEye + step(1.5, kind) * step(kind, 2.5); env += win * mix(.9, 1.7, max(bar, metal)); float F0 = mix(.02, .06, gloss), Fr = F0 + (1. - F0) * pow(fr, 4.5) * .45 * gloss; vec3 mir = mix(vec3(Fr), diffuseColor.rgb * 1.2 + .015 + .3 * pow(fr, 4.), metal * .92); env = mix(env, env * env * .92, metal);
  float ink = smoothstep(.55, .86, fr) * mix(.08, .62, smoothstep(5., 13., vViewPosition.z)) * (1. - isEye); reflectedLight.directDiffuse *= 1. - ink; reflectedLight.indirectDiffuse *= 1. - ink; gSpec *= 1. - ink;
  totalEmissiveRadiance += gSpec * (1. - isEye) + env * mir * smoothstep(.12, .75, max(gloss, metal * .7)) * open * (1. - ink) * (1. - isEye * .55) + (1. - ink) * diffuseColor.rgb * mix(.11, .17, isPlush) * mix(.4, 1., open) + diffuseColor.rgb * glow
    + mix(diffuseColor.rgb, vec3(1.), .28) * smoothstep(.45, 1., fr) * (upk * upk * .32 * (1. - metal * .6) + isPlush * .34) * open * (1. - ink) * (1. - uSoot * .8) + isEye * diffuseColor.rgb * .2 + vec3(uFlash) + vec3(glint) * 1.1;`);
  };
  m.customProgramCacheKey = () => 'qaquo-toy' + (low ? 'l' : 'h') + (bump ? 'b' : ''); return m;
}
