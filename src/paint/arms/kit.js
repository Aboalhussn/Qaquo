// Workshop for the paint weapons: bevelled plates cut from side outlines, turned metal, vents and rails, merged into one mesh.
// Outlines are written as [forward, up] in metres with the grip at 0, 0. Forward is -Z.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
export { chunk } from '../../battle/arms/parts.js';
// tone: colour, roughness, metal, kind. kind 0 plain, 1 team colour, 2 light strip in the team colour, 3 paint cell, 4 white light.
export const T = {
  graphite: [0x5a6273, 0.36, 0.25, 0], dark: [0x181b22, 0.5, 0.1, 0], white: [0xf1f3f7, 0.26, 0, 0], shade: [0xaab1bd, 0.38, 0.05, 0], steel: [0x9aa4b2, 0.24, 0.7, 0], rubber: [0x363c48, 0.7, 0, 0],
  team: [0xffffff, 0.3, 0, 1], glow: [0xffffff, 0.4, 0, 2], cell: [0xffffff, 0.05, 0, 3], coat: [0xffffff, 0.12, 0, 1], lens: [0xffffff, 0.1, 0, 4],
};
const _c = new THREE.Color(), E = new THREE.Euler(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), W = new THREE.Vector3();
// Give a shape its tone and place. o: x, u (up), f (forward), rx ry rz, s, fill 'f' | 'y' | 'x' = the way a cell empties or a strip lights up, flip = other way round, by(x, u, f) -> brightness
export function part(g, tone, o = {}) {
  if (g.index) g = g.toNonIndexed(); for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); if (!g.attributes.normal) g.computeVertexNormals();
  const s = o.s ?? 1; g.applyMatrix4(M.compose(W.set(o.x || 0, o.u || 0, -(o.f || 0)), Q.setFromEuler(E.set(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ')), Array.isArray(s) ? S.set(...s) : S.setScalar(s)));
  g.computeBoundingBox(); const b = g.boundingBox, p = g.attributes.position, n = p.count, col = new Float32Array(n * 3), mat = new Float32Array(n * 4), ax = o.fill || 'f', lo = ax === 'f' ? -b.max.z : ax === 'x' ? b.min.x : b.min.y, hi = ax === 'f' ? -b.min.z : ax === 'x' ? b.max.x : b.max.y; _c.set(tone[0]);
  for (let i = 0; i < n; i++) { const j = i - (i % 3), k = o.by ? o.by((p.getX(j) + p.getX(j + 1) + p.getX(j + 2)) / 3, (p.getY(j) + p.getY(j + 1) + p.getY(j + 2)) / 3, -(p.getZ(j) + p.getZ(j + 1) + p.getZ(j + 2)) / 3) : 1; col[i * 3] = _c.r * k; col[i * 3 + 1] = _c.g * k; col[i * 3 + 2] = _c.b * k;
    const v = ((ax === 'f' ? -p.getZ(i) : ax === 'x' ? p.getX(i) : p.getY(i)) - lo) / Math.max(1e-6, hi - lo); mat[i * 4] = tone[1]; mat[i * 4 + 1] = tone[2]; mat[i * 4 + 2] = tone[3]; mat[i * 4 + 3] = o.flip ? 1 - v : v; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aMat', new THREE.BufferAttribute(mat, 4)); g.morphAttributes = {}; return g;
}
export const merge = l => { const g = mergeGeometries(l); g.computeBoundingSphere(); return g; };
export const tris = g => (g.index ? g.index.count : g.attributes.position.count) / 3;
const V2 = l => l.map(([x, y]) => new THREE.Vector2(x, y));
// A side outline with thickness and cut edges. slim(up, forward) narrows it, so bodies are not plain boards.
export function plate(pts, thick, bevel = 0.006, { hole = null, slim = null, inset = true } = {}) {
  let q = pts; if (inset && bevel) q = shrink(pts, bevel); const s = new THREE.Shape(V2(q)); if (hole) for (const h of hole) s.holes.push(new THREE.Path(V2(inset && bevel ? shrink(h, -bevel) : h)));
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(1e-4, thick - bevel * 2), bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1, curveSegments: 1, steps: 1 }).translate(0, 0, -thick / 2 + bevel).rotateY(Math.PI / 2);
  if (slim) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * slim(p.getY(i), -p.getZ(i))); g.computeVertexNormals(); } return g;
}
// The bevel grows outwards, so the outline is pulled in by the same amount first and sizes stay as written.
function shrink(pts, d) { let a = 0; const n = pts.length; for (let i = 0; i < n; i++) { const p = pts[i], q = pts[(i + 1) % n]; a += p[0] * q[1] - q[0] * p[1]; } const sg = a > 0 ? 1 : -1;
  return pts.map((p, i) => { const A = pts[(i + n - 1) % n], B = pts[(i + 1) % n]; let ux = p[0] - A[0], uy = p[1] - A[1], vx = B[0] - p[0], vy = B[1] - p[1]; const lu = Math.hypot(ux, uy) || 1, lv = Math.hypot(vx, vy) || 1; ux /= lu; uy /= lu; vx /= lv; vy /= lv; const nx = -(uy + vy) * sg, ny = (ux + vx) * sg, l = Math.hypot(nx, ny) || 1, c = Math.max(0.45, (nx * -uy * sg + ny * ux * sg) / l); return [p[0] + (nx / l) * d / c, p[1] + (ny / l) * d / c]; }); }
// Turned around the forward axis: profile [[radius, forward], ...]. Every step keeps its own edge, as if cut on a lathe. flat = an n-sided bar.
export function lathe(prof, seg = 20, flat = false, soft = false) { // soft = one flowing surface, for glass
  const nn = prof.map((_, i) => { let x = 0, y = 0; for (const j of [i - 1, i]) if (j >= 0 && j < prof.length - 1) { const a = prof[j], b = prof[j + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; x += (b[1] - a[1]) / l; y -= (b[0] - a[0]) / l; } const l = Math.hypot(x, y) || 1; return [x / l, y / l]; });
  const pos = [], nor = [], off = flat ? Math.PI / seg : 0;
  for (let i = 0; i < prof.length - 1; i++) { const [r0, f0] = prof[i], [r1, f1] = prof[i + 1], l = Math.hypot(r1 - r0, f1 - f0) || 1, n0 = (f1 - f0) / l, n1 = -(r1 - r0) / l; if (l < 1e-6) continue;
    for (let k = 0; k < seg; k++) { const a = off + (k / seg) * Math.PI * 2, b = off + ((k + 1) / seg) * Math.PI * 2, m = (a + b) / 2, v = (r, f, t, e = 0) => { const [nr, nf] = soft ? nn[i + e] : [n0, n1]; pos.push(Math.sin(t) * r, Math.cos(t) * r, -f); const q = flat ? m : t; nor.push(Math.sin(q) * nr, Math.cos(q) * nr, -nf); };
      if (r0 > 1e-6) { v(r0, f0, a); v(r0, f0, b); v(r1, f1, r1 > 1e-6 ? b : a, 1); } if (r1 > 1e-6) { v(r0, f0, r0 > 1e-6 ? a : m); v(r1, f1, b, 1); v(r1, f1, a, 1); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return g;
}
export const bar = (w, h, d) => new THREE.BoxGeometry(w, h, d);
// The one material of all weapons. Plain parts read their colour from the vertices; team colour, light strips and the paint cell are drawn from three uniforms.
// It carries its own soft studio reflection, so metal and glass look right without an environment map.
export const PAINT_GLSL = `
vec3 studio(vec3 N, vec3 V, vec3 up, float gloss){ vec3 R=reflect(-V,N); float e=dot(R,up); return (mix(vec3(.20,.19,.22),vec3(.72,.88,1.05),smoothstep(-.35,.55,e))*.55+vec3(1.,.98,.94)*smoothstep(.30,.30+mix(.5,.06,gloss),e)*(1.-smoothstep(.80,.86+mix(.2,.0,gloss),e))*1.1); }\n`;
const HEAD = `varying vec4 vM; uniform float uFill,uGlow,uT;\n`;
export function armMaterial(team, { low = false, inst = false } = {}) {
  const m = low ? new THREE.MeshLambertMaterial({ vertexColors: true }) : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, envMapIntensity: 0.8 }), u = { uTeam: { value: new THREE.Color(team) }, uFill: { value: 1 }, uGlow: { value: 1 }, uT: { value: 0 } };
  m.userData.u = u; m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = `attribute vec4 aMat; varying vec4 vM; ${inst ? 'attribute vec3 aTeam; varying vec3 vTeam;' : ''}\n` + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\nvM=aMat; ${inst ? 'vTeam=aTeam;' : ''}`);
    let f = HEAD + (inst ? 'varying vec3 vTeam;\n#define TEAM vTeam\n' : 'uniform vec3 uTeam;\n#define TEAM uTeam\n') + PAINT_GLSL + s.fragmentShader;
    f = f.replace('#include <color_fragment>', `#include <color_fragment>
      float kd=vM.z; vec3 lit=vec3(0.); float wet=0.;
      if(kd>.5&&kd<1.5){ diffuseColor.rgb*=TEAM; lit=diffuseColor.rgb*.30; }
      else if(kd>1.5&&kd<2.5){ float on=smoothstep(uGlow+.03,uGlow-.03,vM.w)*step(.001,uGlow); diffuseColor.rgb=TEAM*.16; lit=mix(TEAM*.16,TEAM*1.05,on); }
      else if(kd>3.5){ diffuseColor.rgb=vec3(.05); lit=mix(TEAM,vec3(1.),.12); }
      else if(kd>2.5){ wet=smoothstep(uFill+.006,uFill-.006,vM.w); diffuseColor.rgb=mix(vec3(.018,.022,.032),TEAM*.92,wet); lit=TEAM*.30*wet; float e=abs(vM.w-uFill); lit+=mix(TEAM,vec3(1.),.75)*smoothstep(.028,.010,e)*.75; }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vM.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vM.y;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { vec3 V=normalize(vViewPosition),up=viewMatrix[1].xyz; float nv=saturate(dot(normal,V)),fr=pow(1.-nv,4.),gl=1.-vM.x; vec3 F=mix(vec3(.045),diffuseColor.rgb,vM.y); F+=(1.-F)*fr*.55*gl;
        vec3 st=studio(normal,V,up,gl); totalEmissiveRadiance+=lit+st*F*gl*gl*${low ? '1.5' : '1.25'}+diffuseColor.rgb*(${low ? '.02' : '.05'}+.16*fr);
        if(kd>2.5&&kd<3.5) totalEmissiveRadiance+=mix(vec3(.10,.13,.17),TEAM*.25,wet)*pow(1.-nv,1.6)+st*.10; if(kd>2.5&&kd<3.5){ vec3 H=normalize(normalize((viewMatrix*vec4(-.35,.9,.3,0.)).xyz)+V); float hl=dot(normal,H); totalEmissiveRadiance+=vec3(.95)*smoothstep(.975,.99,hl)*.75+vec3(.5)*smoothstep(.80,.83,hl)*(1.-smoothstep(.86,.89,hl))*.35; } }`);
    s.fragmentShader = f;
  };
  m.customProgramCacheKey = () => 'paintarm' + (low ? 1 : 0) + (inst ? 1 : 0); return m;
}
