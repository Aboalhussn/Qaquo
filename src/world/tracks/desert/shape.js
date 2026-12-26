// Small helpers of this track: free sheets of quads, and three materials with drawn joints and layers.
import * as THREE from 'three';
import { detail } from '../../core/materials.js';
import { shade } from '../../core/kit.js';

export const C = { sand: 0xe8b06a, sandLight: 0xf6cd8c, sandDeep: 0xc98549, terra: 0xc4562f, terraDark: 0x8f3a24, rust: 0xa84428, orange: 0xe07a3f, cream: 0xf9dfae, bone: 0xf4e6c6, boneDark: 0xc9a878, brick: 0xd99c5e, brickB: 0xcd8b50, brickDark: 0xa9683a, stone: 0xe6bd84, stoneDark: 0xb07f4e,
  blue: 0x2570c4, blueB: 0x3488d8, blueDark: 0x1a4f98, teal: 0x25a7a4, gold: 0xffc23a, goldDark: 0xc98518, red: 0xc93a3a, wood: 0x8a5632, woodDark: 0x5a3521, green: 0x6f9c3a, greenLight: 0xa9bf4c, greenDark: 0x3f6b31 };
const c = new THREE.Color();
// Collects flat quads and triangles with a colour each. toward = a point they should face, so the order of corners does not matter.
export class Sheet {
  constructor() { this.p = []; this.c = []; }
  tri(a, b, d, col, t) { if (t) { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2]; if ((uy * vz - uz * vy) * (t[0] - a[0]) + (uz * vx - ux * vz) * (t[1] - a[1]) + (ux * vy - uy * vx) * (t[2] - a[2]) < 0) [b, d] = [d, b]; } this.p.push(...a, ...b, ...d); c.set(col); for (let i = 0; i < 3; i++) this.c.push(c.r, c.g, c.b); }
  quad(a, b, d, e, col, t) { this.tri(a, b, d, col, t); this.tri(a, d, e, col, t); }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.computeVertexNormals(); return g; }
  // rows of points, grid[i][j]; col(i, j); toward(i, j)
  grid(grid, col, toward) { if (typeof col !== 'function') { const v = col; col = () => v; } for (let i = 0; i + 1 < grid.length; i++) { const A = grid[i], B = grid[i + 1]; if (!A || !B) continue; for (let j = 0; j + 1 < A.length; j++) this.quad(A[j], B[j], B[j + 1], A[j + 1], col(i, j), toward(i, j)); } return this; }
}
export const put = (k, sheet, mat = 'solid', o) => { if (sheet.p.length) k.add(sheet.geo(), 0, 0, 0, 0, mat, o); };
// A ribbon along the lap: rows(s) -> [[d, y], ...] in real heights. Faces the point (d, up) seen from the road.
export function ribbon(k, s0, s1, step, rows, col, mat, face, up = 60, o) {
  const n = Math.max(1, Math.round((s1 - s0) / step)), sh = new Sheet(), g = [], t = [];
  for (let i = 0; i <= n; i++) { const s = s0 + (i / n) * (s1 - s0), r = rows(s, i), q = k.T.at(s, face); g.push(r && r.map(([d, y]) => { const p = k.T.at(s, d); return [p.x, y, p.z]; })); t.push([q.x, q.y + up, q.z]); }
  put(k, sh.grid(g, col, i => t[i]), mat, o);
}
const skin = (mat, key, body) => { const was = mat.onBeforeCompile, k0 = mat.customProgramCacheKey?.() ?? ''; mat.onBeforeCompile = (s, r) => { was(s, r); s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + body); }; mat.customProgramCacheKey = () => k0 + key; return mat; };
export function materials(k) {
  const low = k.quality === 'low', S = r => (low ? new THREE.MeshLambertMaterial({ vertexColors: true }) : new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0, roughness: r }));
  k.mats.brick = skin(detail(S(0.88), { scale: 0.2, amount: 0.22, low }), 'brick', `{ vec3 n=normalize(vWn); vec2 t=normalize(vec2(n.z,-n.x)+1e-5); vec2 q=abs(n.y)<.6?vec2(dot(vWp.xz,t),vWp.y):vWp.xz; float r=floor(q.y/.62),x=q.x/1.7+.5*mod(r,2.); vec2 e=abs(vec2(fract(x)-.5,fract(q.y/.62)-.5)); e=vec2((.5-e.x)*1.7,(.5-e.y)*.62);
    float w=fwidth(q.y)+fwidth(q.x)*.5,f=1.-smoothstep(.1,.42,w),j=1.-smoothstep(.03,.05+w,min(e.x,e.y)); float a=fract(sin(dot(vec2(floor(x),r),vec2(12.99,78.23)))*43758.5); diffuseColor.rgb*=mix(1.,(1.-.3*j)*(.88+.22*a),f); }`);
  k.mats.rock = skin(detail(S(0.95), { scale: 0.13, amount: 0.4, low }), 'rock', '{ float y=vWp.y+sin(vWp.x*.07)*.5+sin(vWp.z*.09)*.5,s=1.-smoothstep(.6,.85,abs(vWn.y)),w=fwidth(y); float l=sin(y*5.2)*.5+sin(y*2.3+1.)*.5; diffuseColor.rgb*=1.+l*.11*s*(1.-smoothstep(.2,.9,w)); }');
  skin(k.mats.ground, 'dune', '{ vec2 p=vWp.xz; float a=dot(p,vec2(.86,.5))+sin(p.y*.11+p.x*.05)*1.6+sin(p.y*.31)*.5,w=fwidth(a); diffuseColor.rgb*=1.+sin(a*3.1)*.06*smoothstep(.75,.95,vWn.y)*(1.-smoothstep(.25,.9,w)); }'); // wind ripples on the sand
}
const LAYER = [0xb9583a, 0xcf7a4c, 0xa9482e, 0xe0986a, 0xc56a42, 0xf0c592, 0xb0503a, 0xd07c50, 0x9a4230, 0xe0a070, 0xbd6040, 0xf2cb9a];
export const layer = (y, n = 0) => LAYER[((Math.floor(y / 2.4 + n) % 12) + 12) % 12];
