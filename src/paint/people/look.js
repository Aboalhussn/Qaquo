// How the painters are lit: soft cloth, warm fur, wet paint for hair, rubber, and big living eyes. One shader for everything, no pictures.
import * as THREE from 'three';
const HEAD = `varying vec4 vTint, vFx; varying vec2 vUvA; varying vec3 vRest, vRestN, vEyeV;`;
// the eye: a deep iris under a clear dome. uvA = angles from the middle of the ball
const EYE = `
  if (kind > 3.5 && kind < 4.5) {
    float sd = vRest.x < 0. ? -1. : 1.; vec3 tv = normalize(vEyeV); vec2 look = vec2(uLook.x * sd, uLook.y) + vec2(-uCross, -.01), par = vec2(dot(tv, vec3(sd * cos(uYaw), 0., sin(uYaw))), tv.y) * .16;
    vec2 e = (vUvA - look + par * .0) / uIrisR, deep = (vUvA - look + par * .62) / uIrisR; float d = length(e), dd = length(deep), aa = fwidth(d) + .012, an = atan(deep.y, deep.x), rim = smoothstep(1. + aa, 1. - aa, d);
    float fib = .5 + .5 * sin(an * 22. + 3. * sin(an * 7.)); vec3 ic = uIris * mix(.42, 1.0, smoothstep(.62, -.55, deep.y)); ic += uIris * vec3(.75, .85, .7) * smoothstep(-.12, -.95, deep.y) * smoothstep(1., .72, dd); ic *= 1. + (fib - .5) * .34 * smoothstep(.3, .6, dd); ic = mix(ic, uIris * .16, smoothstep(.78, 1.0, d)); 
    float pd = length(vec2(deep.x * uSlit, deep.y)), pw = fwidth(pd) + .012; ic = mix(ic, vec3(.018, .012, .03), smoothstep(uPupil + pw, uPupil - pw, pd)); ic += uIris * .5 * smoothstep(.05, .0, abs(pd - uPupil - .05)) * .5;
    vec3 white = mix(vec3(1., .985, .97), vec3(.80, .80, .93), smoothstep(.1, .75, vUvA.y)) * mix(1., .72, smoothstep(.75, 1.25, length(vUvA))); diffuseColor.rgb = mix(white, ic, rim); isEye = 1.;
    vec2 h1 = (vUvA - look - vec2(sd * .2, .27)) / vec2(.17, .2), h2 = (vUvA - look - vec2(sd * -.22, -.28)) / vec2(.085, .085), h3 = (vUvA - look - vec2(sd * .36, .02)) / vec2(.06, .07); float hw = fwidth(h1.x) + .05; glint = smoothstep(1. + hw, 1. - hw, length(h1)) + .75 * smoothstep(1.1, .8, length(h2)) + .6 * smoothstep(1.1, .8, length(h3));
  }`;
// feathers: a dark quill and slanting barbs. uvA = [-1 .. 1 across, 0 .. 1 along]
const FEATHER = `
  if (vUvA.y > .02 && kind < 6.5) { float u = abs(vUvA.x), t = vUvA.y, q = (t * 30. - u * 5.5), fw = fwidth(q), b = .5 + .5 * sin(q * 6.283), w = .085 * smoothstep(.95, .3, t) + .01, e = fwidth(vUvA.x); diffuseColor.rgb *= 1. - .15 * smoothstep(.35, .95, b) * smoothstep(.5, .15, fw) * smoothstep(.08, .3, u); diffuseColor.rgb *= 1. - .38 * smoothstep(w + e, w - e, u) * smoothstep(.3, .5, t) * smoothstep(1., .85, t); }
  // knitted stripes (kind 7) and rings of dark fur (kind 8): uvA.y runs along, so they stay sharp on any mesh
  if (kind > 6.5) { float ring = step(7.5, kind), v = vUvA.y * mix(7., 9., ring) + ring * .035 * sin(vRest.x * 190. + vRest.y * 60.), w = fwidth(v) + .02, q = abs(fract(v) - .5), k = smoothstep(.27 + w, .27 - w, q); if (ring > .5) k = max(k * step(.36, vUvA.y), smoothstep(.915 - w * .1, .915 + w * .1, vUvA.y)); diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.069, .023, .112), vec3(.079, .030, .019), ring), k); }`;
export function material(team, low, head = null) {
  const m = new THREE.MeshToonMaterial(), u = m.userData.u = { uTeam: { value: new THREE.Color(team) }, uFlash: { value: 0 } }; if (head) Object.assign(u, { uLook: { value: new THREE.Vector3() }, uIris: { value: new THREE.Color(head.iris.c) }, uIrisR: { value: new THREE.Vector2(...head.iris.r) }, uPupil: { value: head.iris.pupil }, uSlit: { value: head.iris.slit || 1 }, uYaw: { value: head.yaw }, uCross: { value: head.iris.cross ?? 0.1 } });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 tint, fx; attribute vec2 uvA; ${head ? 'uniform vec3 uLook;' : ''} ${HEAD}`).replace('#include <begin_vertex>', `#include <begin_vertex>\nvTint = tint; vFx = fx; vUvA = uvA; vRest = position; vRestN = normal; vEyeV = ${head ? '(inverse(modelViewMatrix) * vec4(0., 0., 0., 1.)).xyz - position' : 'vec3(0.)'}; ${head ? 'if (fx.y > .37 && fx.y < .42) transformed.z += uLook.z * .032;' : ''} /* a moving lid cuts the corner: the ball makes room */`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${HEAD} uniform vec3 uTeam; uniform float uFlash; float glint = 0., isEye = 0.; ${head ? 'uniform vec3 uLook, uIris; uniform vec2 uIrisR; uniform float uPupil, uSlit, uYaw, uCross;' : ''}`)
      .replace('#include <color_fragment>', `float kind = floor(vFx.y * 10.2 + .5), gloss = vFx.x, open = vFx.z; diffuseColor.rgb = vTint.rgb * mix(vec3(1.), uTeam, vTint.a); ${head ? EYE : FEATHER}
  float isSkin = (kind > .5 && kind < 1.5) || kind > 7.5 ? 1. : 0., isWet = kind > 1.5 && kind < 2.5 ? 1. : 0., isCloth = kind < .5 ? 1. : 0.;`)
      .replace('#include <lights_toon_pars_fragment>', `varying vec3 vViewPosition; struct ToonMaterial { vec3 diffuseColor; float gloss, skin, wet, open; }; vec3 gSpec = vec3(0.);
void RE_Direct_Toon(const in IncidentLight L, const in vec3 p, const in vec3 n, const in vec3 v, const in vec3 cc, const in ToonMaterial m, inout ReflectedLight r) {
  float d = dot(n, L.direction), k = mix(smoothstep(-.12, .42, d), clamp(d, 0., 1.), .45); vec3 t = mix(vec3(k), vec3(smoothstep(-.42, .6, d), smoothstep(-.24, .62, d), smoothstep(-.18, .64, d)), max(m.skin, m.wet * .5));
  r.directDiffuse += t * L.color * mix(.55, 1., m.open) * BRDF_Lambert(m.diffuseColor); vec3 h = normalize(L.direction + v); float nh = max(dot(n, h), 0.);
  gSpec += L.color * smoothstep(0., .25, d) * m.open * (pow(nh, mix(10., 220., m.gloss * m.gloss)) * m.gloss * mix(.09, .34, m.gloss) + m.wet * .05 * pow(nh, 18.)); }
void RE_IndirectDiffuse_Toon(const in vec3 i, const in vec3 p, const in vec3 n, const in vec3 v, const in vec3 cc, const in ToonMaterial m, inout ReflectedLight r) { r.indirectDiffuse += i * mix(vec3(.42, .40, .46), vec3(1.), m.open) * BRDF_Lambert(m.diffuseColor); }
#define RE_Direct RE_Direct_Toon
#define RE_IndirectDiffuse RE_IndirectDiffuse_Toon`)
      .replace('#include <lights_toon_fragment>', 'ToonMaterial material; material.diffuseColor = diffuseColor.rgb; material.gloss = gloss; material.skin = isSkin; material.wet = isWet; material.open = mix(open, 1., isEye);')
      .replace('#include <aomap_fragment>', `vec3 V0 = normalize(vViewPosition), rv = reflect(-V0, normal), wr = (vec4(rv, 0.) * viewMatrix).xyz, wn = (vec4(normal, 0.) * viewMatrix).xyz; float fr = 1. - clamp(dot(normal, V0), 0., 1.), upk = .5 + .5 * wn.y, ao2 = mix(open, 1., isEye);
  // what shiny things mirror: a bright sky with a soft window, a dim ground
  vec3 env = mix(vec3(.30, .28, .30), vec3(.80, .90, 1.05), smoothstep(-.1, .55, wr.y)); float win = smoothstep(.42, .72, wr.y) * smoothstep(1., .84, wr.y) * (.6 + .4 * smoothstep(-.4, .5, wr.x)); float F0 = mix(.02, .055, gloss), Fr = F0 + (1. - F0) * pow(fr, 4.5) * .4;
  // from afar a thin dark edge cuts the person out of paint of the same colour; close by it is only a breath
  float ink = smoothstep(.5, .82, fr) * mix(.12, .78, smoothstep(4., 11., vViewPosition.z)) * (1. - isEye); reflectedLight.directDiffuse *= 1. - ink; reflectedLight.indirectDiffuse *= 1. - ink; gSpec *= 1. - ink;
  totalEmissiveRadiance += gSpec * (1. - isEye) + (env * Fr * (1. - isWet * .45) + win * mix(.0, .12, isWet) + win * .05 * gloss) * smoothstep(.25, .9, gloss) * ao2 * (1. - isEye * .6)
    + (1. - ink) * diffuseColor.rgb * mix(vec3(.13), vec3(.24, .19, .175), isSkin) * mix(.4, 1., ao2) + isWet * diffuseColor.rgb * .10
    + mix(diffuseColor.rgb, vec3(1.), .3) * smoothstep(.5, 1., fr) * upk * upk * ao2 * mix(${low ? '.22' : '.34'}, .5, isSkin) * (1. - isWet * .75) * (1. - ink) + isEye * diffuseColor.rgb * .22 + vec3(uFlash) + vec3(glint) * 1.15;`);
  };
  m.customProgramCacheKey = () => 'qaquo-painter2' + (low ? 'l' : 'h') + (head ? 'f' : ''); return m;
}
// shadows without the whiskers (kind 6): on a cheek they would look like scratches
let bare = null; export const shadowOnly = () => { if (!bare) { bare = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); bare.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 fx;').replace('#include <project_vertex>', '#include <project_vertex>\nif (abs(fx.y * 10.2 - 6.) < .4) gl_Position = vec4(9., 9., 9., 1.);'); }; } return bare; };
