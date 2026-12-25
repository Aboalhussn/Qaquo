// How the painters are lit: a soft step from light to shade, warm edge on skin, a ring of light on hair, a bright rim, paint splashes on cloth and a drawn atlas for the face.
import * as THREE from 'three';
let mask = null; const rnd = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
// a tile of splashes, soft at the edge so the shader can cut it sharp
function splashes() {
  if (mask) return mask; const N = 512, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), r = rnd(77); g.fillStyle = '#000'; g.fillRect(0, 0, N, N); g.fillStyle = '#fff'; g.filter = 'blur(1.6px)';
  const blob = (x, y, R) => { const n = 9 + Math.floor(r() * 5), ph = r() * 6, arms = Array.from({ length: n }, () => 0.62 + r() * 0.75); for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) { if (x + ox < -90 || x + ox > N + 90 || y + oy < -90 || y + oy > N + 90) continue; g.beginPath(); g.arc(x + ox, y + oy, R * 0.66, 0, 7); g.fill(); arms.forEach((k, i) => { const a = ph + (i / n) * 6.283, e = R * k * 1.15, s = R * 0.17; g.beginPath(); g.moveTo(x + ox + Math.cos(a - 0.3) * R * 0.62, y + oy + Math.sin(a - 0.3) * R * 0.62); g.quadraticCurveTo(x + ox + Math.cos(a - 0.06) * R * 0.75, y + oy + Math.sin(a - 0.06) * R * 0.75, x + ox + Math.cos(a) * e, y + oy + Math.sin(a) * e); g.quadraticCurveTo(x + ox + Math.cos(a + 0.06) * R * 0.75, y + oy + Math.sin(a + 0.06) * R * 0.75, x + ox + Math.cos(a + 0.3) * R * 0.62, y + oy + Math.sin(a + 0.3) * R * 0.62); g.fill(); g.beginPath(); g.arc(x + ox + Math.cos(a) * e, y + oy + Math.sin(a) * e, s * (0.5 + k * 0.4), 0, 7); g.fill(); if (i % 3 === 0) { g.beginPath(); g.arc(x + ox + Math.cos(a) * e * 1.45, y + oy + Math.sin(a) * e * 1.45, s * 0.55, 0, 7); g.fill(); } }); } };
  for (const [x, y, R] of [[95, 110, 46], [330, 70, 28], [420, 260, 52], [210, 300, 34], [70, 420, 30], [310, 440, 42], [480, 470, 20], [180, 190, 14], [250, 170, 11]]) blob(x, y, R); for (let i = 0; i < 26; i++) { g.beginPath(); g.arc(r() * N, r() * N, 2 + r() * 5, 0, 7); g.fill(); }
  mask = new THREE.CanvasTexture(c); mask.wrapS = mask.wrapT = THREE.RepeatWrapping; mask.anisotropy = 4; return mask;
}
export function material(atlas, team, low, seed = 0) {
  const m = new THREE.MeshToonMaterial({ vertexColors: true }), u = m.userData.u = { uAtlas: { value: atlas }, uMask: { value: splashes() }, uTeam: { value: new THREE.Color(team) }, uFace: { value: new THREE.Vector2(0, 0) }, uFlash: { value: 0 }, uSeed: { value: new THREE.Vector2(seed * 0.283, seed * 0.171) } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 fx; attribute vec2 uvA; varying vec4 vFx; varying vec2 vUvA; varying vec3 vRest, vRestN; uniform vec2 uFace;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFx = fx; vUvA = uvA + (fx.z > 2.5 ? uFace : vec2(0.)); vRest = position; vRestN = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vFx; varying vec2 vUvA; varying vec3 vRest, vRestN; uniform sampler2D uAtlas, uMask; uniform vec3 uTeam; uniform float uFlash; uniform vec2 uSeed;')
      .replace('#include <color_fragment>', `#include <color_fragment>
  float gloss = vFx.x, isSkin = (vFx.z > .5 && vFx.z < 1.5) || vFx.z > 2.5 ? 1. : 0., isHair = vFx.z > 1.5 && vFx.z < 2.5 ? 1. : 0.;
  if (vFx.w > .5) { vec4 t = texture2D(uAtlas, vUvA); diffuseColor.rgb = mix(diffuseColor.rgb, t.rgb, t.a); }
  float sa = abs(vFx.y); if (sa > .01) { vec2 q = abs(vRestN.z) > abs(vRestN.x) ? vRest.xy * vec2(vRestN.z > 0. ? -1. : 1., 1.) : vRest.zy + vec2(.37, .21); q += uSeed; float a = texture2D(uMask, q * 1.75).r, e = fwidth(a) + .06, nz = .5 + .5 * sin(q.x * 11. + 1.3 + vFx.y * 3.) * sin(q.y * 8. + 2.1), k = smoothstep(.5 - e, .5 + e, a - smoothstep(sa, sa + .12, nz) - .7 * (1. - smoothstep(.04, .3, abs(abs(vRestN.z) - abs(vRestN.x))))); diffuseColor.rgb = mix(diffuseColor.rgb, vFx.y > 0. ? uTeam : mix(uTeam, vec3(1.), .78), k); gloss = mix(gloss, .75, k); }`)
      .replace('#include <lights_toon_pars_fragment>', `varying vec3 vViewPosition; struct ToonMaterial { vec3 diffuseColor; float gloss, skin, hair; }; vec3 gSpec = vec3(0.);
void RE_Direct_Toon(const in IncidentLight L, const in vec3 p, const in vec3 n, const in vec3 v, const in vec3 cc, const in ToonMaterial m, inout ReflectedLight r) {
  float d = dot(n, L.direction), k = mix(smoothstep(-.06, .34, d), clamp(d, 0., 1.), .42); vec3 t = mix(vec3(k), vec3(mix(smoothstep(-.26, .34, d), max(d, 0.), .36), mix(smoothstep(-.12, .36, d), max(d, 0.), .4), mix(smoothstep(-.08, .38, d), max(d, 0.), .4)), m.skin);
  r.directDiffuse += t * L.color * BRDF_Lambert(m.diffuseColor); vec3 h = normalize(L.direction + v);
  float s = pow(max(dot(n, h), 0.), mix(14., 180., m.gloss)) * m.gloss * smoothstep(0., .2, d); gSpec += L.color * s * .22;
  ${low ? '' : 'if (m.hair > .5) { vec3 u = normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz); vec3 tg = normalize(u - n * dot(u, n) + 1e-4); float th = dot(tg, normalize(h + n * .18)), b = sqrt(max(0., 1. - th * th)); gSpec += L.color * mix(m.diffuseColor, vec3(.5), .12) * smoothstep(.94, .998, b) * smoothstep(-.1, .5, d) * .15; }'}
}
void RE_IndirectDiffuse_Toon(const in vec3 i, const in vec3 p, const in vec3 n, const in vec3 v, const in vec3 cc, const in ToonMaterial m, inout ReflectedLight r) { r.indirectDiffuse += i * BRDF_Lambert(m.diffuseColor); }
#define RE_Direct RE_Direct_Toon
#define RE_IndirectDiffuse RE_IndirectDiffuse_Toon`)
      .replace('#include <lights_toon_fragment>', 'ToonMaterial material; material.diffuseColor = diffuseColor.rgb; material.gloss = gloss; material.skin = isSkin; material.hair = isHair;')
      .replace('#include <aomap_fragment>', `vec3 V0 = normalize(vViewPosition); float fr = 1. - clamp(dot(normal, V0), 0., 1.), upk = .5 + .5 * dot(normal, normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz));
  totalEmissiveRadiance += gSpec + diffuseColor.rgb * mix(vec3(.10), vec3(.13, .09, .08), isSkin) + mix(diffuseColor.rgb, vec3(1.), .25) * smoothstep(.55, 1., fr) * upk * upk * ${low ? '.34' : '.5'} + vec3(uFlash);`);
  };
  m.customProgramCacheKey = () => 'qaquo-painter' + (low ? 'l' : 'h'); return m;
}
