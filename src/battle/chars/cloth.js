// The cloth of the skins. Every skin has up to three drawings (red, green, blue of one 256 px tile); a piece of the Clay says with `pat` which one it wears,
// how big and in which colour, so one small picture dresses a whole person in every colour. Skin 0 never comes here.
import * as THREE from 'three';
export const N = 256, clock = { value: 0 }, tiles = new Map(), mats = new Map();
// the drawings of ART[id][n - 1]: functions (g, N), white on black, that repeat at the edges
function tile(key, draws) {
  if (tiles.has(key)) return tiles.get(key); const c = document.createElement('canvas'), k = document.createElement('canvas'); c.width = c.height = k.width = k.height = N; const g = c.getContext('2d'), h = k.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, N, N);
  draws.forEach((f, i) => { h.globalCompositeOperation = 'source-over'; h.fillStyle = '#000'; h.fillRect(0, 0, N, N); h.fillStyle = h.strokeStyle = '#fff'; h.lineCap = h.lineJoin = 'round'; h.save(); f(h, N); h.restore(); h.globalCompositeOperation = 'multiply'; h.fillStyle = ['#f00', '#0f0', '#00f'][i]; h.fillRect(0, 0, N, N); g.globalCompositeOperation = 'lighter'; g.drawImage(k, 0, 0); });
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; tiles.set(key, t); return t;
}
const VERT = '#include <begin_vertex>\nvPat = pat; vC2 = color2; vCh = vec3(1.0 - step(0.5, pat.z), step(0.5, pat.z) * (1.0 - step(1.5, pat.z)), step(1.5, pat.z)); vUp = position.y;';
// metal without an environment: a bright sky above, a dark ground below, a warm edge between them
const FRAG = `
 vec3 vv = normalize(vViewPosition), rr = reflect(-vv, normal); float mt = max(step(1.05, vGloss) * step(vGloss, 1.45), pm * step(1.5, vPat.w) * step(vPat.w, 2.5)), sky = smoothstep(-0.12, 0.16, rr.y);
 vec3 mc = diffuseColor.rgb; diffuseColor.rgb = mix(mc, mc * (0.62 + 0.5 * sky), mt); totalEmissiveRadiance += mt * mc * (0.1 + 0.34 * smoothstep(0.3, 0.75, rr.y) + 0.3 * smoothstep(-0.12, 0.0, rr.y) * (1.0 - smoothstep(0.0, 0.2, rr.y)));
 float wave = 0.5 + 0.5 * sin(uTime * 3.2 - vUp * 7.0); totalEmissiveRadiance += vC2 * pm * step(2.5, vPat.w) * (0.55 + 0.6 * wave); totalEmissiveRadiance += diffuseColor.rgb * step(2.9, vGloss) * (0.75 * wave - 0.35);`;
// base: makes the material of skin 0, with its own shader changes; ours come on top
export function clothMaterial(low, key, draws, base) {
  const k = low + '|' + key; if (mats.has(k)) return mats.get(k); const m = base(), was = m.onBeforeCompile, art = { value: tile(key, draws) };
  m.onBeforeCompile = (s, r) => { was(s, r); s.uniforms.uArt = art; s.uniforms.uTime = clock; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 pat; attribute vec3 color2; varying vec4 vPat; varying vec3 vC2, vCh; varying float vUp;').replace('#include <begin_vertex>', VERT);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uArt; uniform float uTime; varying vec4 vPat; varying vec3 vC2, vCh; varying float vUp;').replace('#include <color_fragment>', '#include <color_fragment>\nfloat pm = dot(texture2D(uArt, vPat.xy - vec2(0.0, step(3.5, vPat.w) * uTime * 0.22)).rgb, vCh) * step(0.5, vPat.w); diffuseColor.rgb = mix(diffuseColor.rgb, vC2, pm);').replace('totalEmissiveRadiance += diffuseColor.rgb * (0.13', FRAG + ' totalEmissiveRadiance += diffuseColor.rgb * (0.13');
    if (!low) s.fragmentShader = s.fragmentShader.replace('clamp(vGloss, 0.0, 1.0));', 'clamp(max(vGloss, pm * step(1.5, vPat.w)), 0.0, 1.0));'); };
  m.customProgramCacheKey = () => 'qaquo-cloth' + low; mats.set(k, m); return m;
}
