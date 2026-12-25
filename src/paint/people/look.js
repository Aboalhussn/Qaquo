// How the painters are lit: a soft step from light to shade, warm edge on skin, a ring of light on hair, a bright rim, paint splashes on cloth a badge, and for heads: living eyes, short hair that grows out of the skin, fine strands.
import * as THREE from 'three';
let mask = null; const rnd = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
// a tile of splashes, soft at the edge so the shader can cut it sharp
function splashes() {
  if (mask) return mask; const N = 512, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), r = rnd(77); g.fillStyle = '#000'; g.fillRect(0, 0, N, N); g.fillStyle = '#fff'; g.filter = 'blur(1.6px)';
  const blob = (x, y, R) => { const n = 9 + Math.floor(r() * 5), ph = r() * 6, arms = Array.from({ length: n }, () => 0.62 + r() * 0.75); for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) { if (x + ox < -90 || x + ox > N + 90 || y + oy < -90 || y + oy > N + 90) continue; g.beginPath(); g.arc(x + ox, y + oy, R * 0.66, 0, 7); g.fill(); arms.forEach((k, i) => { const a = ph + (i / n) * 6.283, e = R * k * 1.15, s = R * 0.17; g.beginPath(); g.moveTo(x + ox + Math.cos(a - 0.3) * R * 0.62, y + oy + Math.sin(a - 0.3) * R * 0.62); g.quadraticCurveTo(x + ox + Math.cos(a - 0.06) * R * 0.75, y + oy + Math.sin(a - 0.06) * R * 0.75, x + ox + Math.cos(a) * e, y + oy + Math.sin(a) * e); g.quadraticCurveTo(x + ox + Math.cos(a + 0.06) * R * 0.75, y + oy + Math.sin(a + 0.06) * R * 0.75, x + ox + Math.cos(a + 0.3) * R * 0.62, y + oy + Math.sin(a + 0.3) * R * 0.62); g.fill(); g.beginPath(); g.arc(x + ox + Math.cos(a) * e, y + oy + Math.sin(a) * e, s * (0.5 + k * 0.4), 0, 7); g.fill(); if (i % 3 === 0) { g.beginPath(); g.arc(x + ox + Math.cos(a) * e * 1.45, y + oy + Math.sin(a) * e * 1.45, s * 0.55, 0, 7); g.fill(); } }); } };
  for (const [x, y, R] of [[95, 110, 46], [330, 70, 28], [420, 260, 52], [210, 300, 34], [70, 420, 30], [310, 440, 42], [480, 470, 20], [180, 190, 14], [250, 170, 11]]) blob(x, y, R); for (let i = 0; i < 26; i++) { g.beginPath(); g.arc(r() * N, r() * N, 2 + r() * 5, 0, 7); g.fill(); }
  mask = new THREE.CanvasTexture(c); mask.wrapS = mask.wrapT = THREE.RepeatWrapping; mask.anisotropy = 4; return mask;
}
const FACE_V = `
if (fx.z > 3.5 && fx.z < 4.5) { float sd = position.x < 0. ? -1. : 1.; vec3 ec = vec3(sd * uEye.x, uEye.yz); vBall = (position - ec) / uEye.w; vEyeV = (inverse(modelViewMatrix) * vec4(0., 0., 0., 1.)).xyz - position; vSide = sd; transformed = ec + (transformed - ec) * (1. - uLook.z * .07) + vec3(0., 0., uLook.z * uEye.w * .1); }`;
// the eye: a white ball with a deep iris under a clear cornea
const FACE_F = `
  if (vFx.z > 3.5 && vFx.z < 4.5) {
    vec3 n = normalize(vBall), V = normalize(vEyeV); float yaw = uTurn * vSide + uLook.x; vec3 g = normalize(vec3(sin(yaw) * cos(uLook.y), sin(uLook.y), -cos(yaw) * cos(uLook.y))), rf = refract(-V, n, .75);
    float tt = (.80 - dot(n, g)) / min(-.2, dot(rf, g)); vec3 q = n + rf * max(0., tt) - g * .80, ux = normalize(cross(vec3(0., 1., 0.), g)), uy = cross(g, ux); vec2 e = vec2(dot(q, ux), dot(q, uy)) / uIrisR; float d = length(e), an = atan(e.y, e.x), aa = fwidth(d) + .015;
    float fib = .5 + .5 * sin(an * 27. + 2. * sin(an * 5.)) * sin(an * 11. + 1.3); vec3 ic = uIris * mix(.55, 1.25, smoothstep(.95, .42, d)) * mix(.78, 1.2, fib * smoothstep(.36, .6, d)); ic = mix(ic, uIris * vec3(1.9, 1.75, 1.5) + .04, .75 * smoothstep(.35, -.75, e.y) * smoothstep(1., .6, d) * smoothstep(.36, .52, d));
    ic *= mix(1., .16, smoothstep(.80, 1.0, d)); ic *= mix(1., .45, smoothstep(.1, .95, e.y)); ic = mix(ic, vec3(.012, .008, .012), smoothstep(uPupil + aa, uPupil - aa, d));
    vec3 white = mix(vec3(.90, .87, .85), vec3(.80, .62, .58), smoothstep(.55, .95, 1. - dot(n, vec3(sin(uTurn * vSide), 0., -cos(uTurn * vSide))) * 1.0)); diffuseColor.rgb *= mix(ic, white, smoothstep(1. - aa, 1. + aa * 1.6, d)); isEye = 1.;
    vec3 rl = reflect(-V, n); vec3 l1 = normalize(vec3(-.42, .55, -.8)), l2 = normalize(vec3(.42, -.42, -.85)); vec2 w = vec2(dot(rl - l1, normalize(cross(l1, vec3(0., 1., 0.)))), rl.y - l1.y); glint = smoothstep(.235, .19, length(w * vec2(1., .86))) + .4 * smoothstep(.13, .06, length(rl - l2)); glint *= smoothstep(.35, .75, vColor.g);
  }
  // short hair painted into the skin: broken up by fine strokes, so the hairline is never an edge
  if (vFx.z > .5 && vFx.z < 1.5 && vUvA.x > .02) { vec3 r = vRest * 1000.; float az = atan(vRest.x, -vRest.z) * 118., s1 = noise2(vec2(az * .95 + r.y * .28, r.y * .13)), s2 = noise2(vec2(az * 2.1 + r.y * .5, r.y * .3 + 7.)), h = vUvA.x + (s1 - .5) * .42 + (s2 - .5) * .26; float k = smoothstep(.40, .68, h); diffuseColor.rgb = mix(diffuseColor.rgb, uRoot * (.55 + .95 * s2), k * .97); isSkin *= 1. - k; gloss *= 1. - k * .6; }`;
export function material(atlas, team, low, seed = 0, head = null) {
  const m = new THREE.MeshToonMaterial({ vertexColors: true }), u = m.userData.u = { uAtlas: { value: atlas }, uMask: { value: splashes() }, uTeam: { value: new THREE.Color(team) }, uFlash: { value: 0 }, uSeed: { value: new THREE.Vector2(seed * 0.283, seed * 0.171) } }; if (head) Object.assign(u, { uEye: { value: head.c }, uTurn: { value: head.turn }, uLook: { value: new THREE.Vector3() }, uIris: { value: new THREE.Color(head.iris) }, uRoot: { value: new THREE.Color(head.root) }, uIrisR: { value: head.irisR || 0.66 }, uPupil: { value: head.pupil || 0.4 } });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 fx; attribute vec2 uvA; varying vec4 vFx; varying vec3 vTan; varying vec2 vUvA; varying vec3 vRest, vRestN;' + (head ? 'uniform vec4 uEye; uniform vec3 uLook; varying vec3 vBall, vEyeV; varying float vSide;' : '')).replace('#include <skinnormal_vertex>', `#include <skinnormal_vertex>
vTan = vec3(0.); if (fx.z > 1.5 && fx.z < 2.5 && uvA.y > 0.) { vec3 tn = vec3(fx.y, fx.w, 1. - abs(fx.y) - abs(fx.w)); if (tn.z < 0.) tn.xy = (1. - abs(tn.yx)) * vec2(tn.x < 0. ? -1. : 1., tn.y < 0. ? -1. : 1.);
#ifdef USE_SKINNING
  tn = (skinMatrix * vec4(tn, 0.)).xyz;
#endif
  vTan = normalMatrix * tn; }`).replace('#include <begin_vertex>', '#include <begin_vertex>\nvFx = fx; vUvA = uvA; vRest = position; vRestN = normal;' + (head ? 'vBall = vEyeV = vec3(0., 0., 1.); vSide = 0.;' : '')).replace('#include <skinning_vertex>', (head ? FACE_V : '') + '\n#include <skinning_vertex>');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vFx; varying vec3 vTan; varying vec2 vUvA; varying vec3 vRest, vRestN; uniform sampler2D uAtlas, uMask; uniform vec3 uTeam; uniform float uFlash; uniform vec2 uSeed; float glint = 0., isEye = 0., hairH = 0.; vec3 gTan = vec3(0.); float hash2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float noise2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash2(i), hash2(i + vec2(1., 0.)), f.x), mix(hash2(i + vec2(0., 1.)), hash2(i + 1.), f.x), f.y); }' + (head ? 'uniform vec3 uIris, uRoot; uniform vec3 uLook; uniform float uTurn, uIrisR, uPupil; varying vec3 vBall, vEyeV; varying float vSide;' : ''))
      .replace('#include <color_fragment>', `#include <color_fragment>
  float gloss = vFx.x, isSkin = (vFx.z > .5 && vFx.z < 1.5) || (vFx.z > 2.5 && vFx.z < 3.5) ? 1. : 0., isHair = vFx.z > 1.5 && vFx.z < 2.5 ? 1. : 0.;
  if (isHair < .5 && vFx.w > .5) { vec4 t = texture2D(uAtlas, vUvA); diffuseColor.rgb = mix(diffuseColor.rgb, t.rgb, t.a); }
  float sa = isHair > .5 ? 0. : abs(vFx.y); if (sa > .01) { vec2 q = abs(vRestN.z) > abs(vRestN.x) ? vRest.xy * vec2(vRestN.z > 0. ? -1. : 1., 1.) : vRest.zy + vec2(.37, .21); q += uSeed; float a = texture2D(uMask, q * 1.75).r, e = fwidth(a) + .06, nz = .5 + .5 * sin(q.x * 11. + 1.3 + vFx.y * 3.) * sin(q.y * 8. + 2.1), k = smoothstep(.5 - e, .5 + e, a - smoothstep(sa, sa + .12, nz) - .7 * (1. - smoothstep(.04, .3, abs(abs(vRestN.z) - abs(vRestN.x))))); diffuseColor.rgb = mix(diffuseColor.rgb, vFx.y > 0. ? uTeam : mix(uTeam, vec3(1.), .78), k); gloss = mix(gloss, .75, k); }${head ? FACE_F : ''}
  // hair: fine strands across each clump, light and dark, that fade out with distance
  if (isHair > .5) { float su = vUvA.x, fw = fwidth(su), k1 = 1. - smoothstep(.25, .9, fw), k2 = 1. - smoothstep(.12, .4, fw), w = vUvA.y * .3; float a = noise2(vec2(su * 1.3 + w * .5, w)), b = noise2(vec2(su * 3.7 + w * .6 + 11., w * 1.6)); hairH = a * k1 * .0007 + b * k2 * .00016; diffuseColor.rgb *= 1. + (a - .5) * .5 * k1 + (b - .5) * .3 * k2; }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  if (vFx.z > 1.5 && vFx.z < 2.5) { vec3 sx = dFdx(vViewPosition), sy = dFdy(vViewPosition); if (dot(vTan, vTan) > .1) { gTan = normalize(vTan); vec3 r1 = cross(sy, normal), r2 = cross(normal, sx); float dt = dot(sx, r1); vec3 gd = sign(dt) * (dFdx(hairH) * r1 + dFdy(hairH) * r2); normal = normalize(abs(dt) * normal - gd * 1.); } }`)
      .replace('#include <lights_toon_pars_fragment>', `varying vec3 vViewPosition; struct ToonMaterial { vec3 diffuseColor; float gloss, skin, hair; }; vec3 gSpec = vec3(0.);
void RE_Direct_Toon(const in IncidentLight L, const in vec3 p, const in vec3 n, const in vec3 v, const in vec3 cc, const in ToonMaterial m, inout ReflectedLight r) {
  float d = dot(n, L.direction), k = mix(smoothstep(-.06, .34, d), clamp(d, 0., 1.), .42); vec3 t = mix(vec3(k), vec3(mix(smoothstep(-.36, .42, d), max(d, 0.), .36), mix(smoothstep(-.22, .44, d), max(d, 0.), .4), mix(smoothstep(-.17, .46, d), max(d, 0.), .4)), m.skin);
  r.directDiffuse += t * L.color * BRDF_Lambert(m.diffuseColor); vec3 h = normalize(L.direction + v);
  float s = pow(max(dot(n, h), 0.), mix(14., 180., m.gloss)) * m.gloss * smoothstep(0., .2, d); gSpec += L.color * s * .22;
  ${low ? '' : 'if (m.hair > .5) { vec3 u = normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz); vec3 tg = dot(gTan, gTan) > .1 ? gTan : normalize(u - n * dot(u, n) + 1e-4); float th = dot(tg, normalize(h + n * .18)), b = sqrt(max(0., 1. - th * th)); gSpec += L.color * mix(m.diffuseColor, vec3(.5), .12) * smoothstep(.94, .998, b) * smoothstep(-.1, .5, d) * .15; }'}
}
void RE_IndirectDiffuse_Toon(const in vec3 i, const in vec3 p, const in vec3 n, const in vec3 v, const in vec3 cc, const in ToonMaterial m, inout ReflectedLight r) { r.indirectDiffuse += i * BRDF_Lambert(m.diffuseColor); }
#define RE_Direct RE_Direct_Toon
#define RE_IndirectDiffuse RE_IndirectDiffuse_Toon`)
      .replace('#include <lights_toon_fragment>', 'ToonMaterial material; material.diffuseColor = diffuseColor.rgb; material.gloss = gloss; material.skin = isSkin; material.hair = isHair;')
      .replace('#include <aomap_fragment>', `vec3 V0 = normalize(vViewPosition); float fr = 1. - clamp(dot(normal, V0), 0., 1.), upk = .5 + .5 * dot(normal, normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz));
  totalEmissiveRadiance += gSpec + diffuseColor.rgb * mix(vec3(.10), vec3(.30, .235, .215), isSkin) + mix(diffuseColor.rgb, vec3(1.), .25) * smoothstep(.55, 1., fr) * upk * upk * ${low ? '.34' : '.5'} + vec3(uFlash) + vec3(glint) * 1.1;`);
  };
  m.customProgramCacheKey = () => 'qaquo-painter' + (low ? 'l' : 'h') + (head ? 'f' : ''); return m;
}
