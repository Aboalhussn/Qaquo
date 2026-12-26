// Workshop for the paint weapons: bevelled plates cut from side outlines, turned metal, vents and rails, merged into one mesh.
// Outlines are written as [forward, up] in metres with the grip at 0, 0. Forward is -Z.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
export { chunk } from '../../battle/arms/parts.js';
// tone: colour, roughness, metal, kind. kind 0 plain, 1 team colour, 2 light strip in the team colour, 3 paint cell, 4 white light, 5 carbon weave, 6 bristles (fill 0 root .. 1 tip, bent by uBend).
export const T = {
  graphite: [0x5a6273, 0.36, 0.25, 0], dark: [0x181b22, 0.5, 0.1, 0], white: [0xf1f3f7, 0.26, 0, 0], shade: [0xaab1bd, 0.38, 0.05, 0], steel: [0x9aa4b2, 0.24, 0.7, 0], rubber: [0x363c48, 0.7, 0, 0],
  team: [0xffffff, 0.3, 0, 1], glow: [0xffffff, 0.4, 0, 2], cell: [0xffffff, 0.05, 0, 3], coat: [0xffffff, 0.12, 0, 1], lens: [0xffffff, 0.1, 0, 4],
  gun: [0x414858, 0.3, 0.35, 0], carbon: [0x444b5a, 0.2, 0.1, 5], hair: [0xe9e2d2, 0.42, 0, 6], alloy: [0xc3cad4, 0.2, 0.85, 0],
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
// fine: rounded outlines, round bevels and soft normals (quality high); without it plain cut edges.
let fine = true; export const detail = v => { fine = v; }, isFine = () => fine;
// Rounds the corners of an outline; sharp needles and short edges get less.
function fillet(pts, r) { const n = pts.length, o = []; for (let i = 0; i < n; i++) { const p = pts[i], a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]), ux = (a[0] - p[0]) / la, uy = (a[1] - p[1]) / la, vx = (b[0] - p[0]) / lb, vy = (b[1] - p[1]) / lb, turn = Math.PI - Math.acos(Math.max(-1, Math.min(1, ux * vx + uy * vy))); if (turn < 0.12) { o.push(p); continue; }
  const d = Math.min(r * Math.tan(turn / 2) + r * 0.35, la * 0.42, lb * 0.42), k = 2; for (let j = 0; j <= k; j++) { const t = j / k, A = (1 - t) * (1 - t) * d, B = t * t * d; o.push([p[0] + ux * A + vx * B, p[1] + uy * A + vy * B]); } } return o; }
// Normals weighted by area and cut at hard edges: big faces stay flat, bevels catch the light in one soft line.
export function soften(g, crease = 0.72) { if (g.index) g = g.toNonIndexed(); const p = g.attributes.position.array, n = p.length / 9, F = new Float32Array(n * 6), at = new Map(), N = new Float32Array(p.length), key = i => Math.round(p[i] * 2e4) * 73856093 ^ Math.round(p[i + 1] * 2e4) * 19349663 ^ Math.round(p[i + 2] * 2e4) * 83492791, C = Math.cos(crease);
  for (let i = 0; i < n; i++) { const o = i * 9, ax = p[o + 3] - p[o], ay = p[o + 4] - p[o + 1], az = p[o + 5] - p[o + 2], bx = p[o + 6] - p[o], by = p[o + 7] - p[o + 1], bz = p[o + 8] - p[o + 2], x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, l = Math.hypot(x, y, z) || 1e-12; F.set([x, y, z, x / l, y / l, z / l], i * 6); for (let k = 0; k < 3; k++) { const h = key(o + k * 3); let q = at.get(h); if (!q) at.set(h, q = []); q.push(i); } }
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { const o = i * 9 + k * 3, f = i * 6; let x = 0, y = 0, z = 0; for (const j of at.get(key(o))) { const h = j * 6; if (F[f + 3] * F[h + 3] + F[f + 4] * F[h + 4] + F[f + 5] * F[h + 5] < C) continue; x += F[h]; y += F[h + 1]; z += F[h + 2]; } const l = Math.hypot(x, y, z) || 1; N[o] = x / l; N[o + 1] = y / l; N[o + 2] = z / l; }
  g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); return g; }
const V2 = l => l.map(([x, y]) => new THREE.Vector2(x, y));
// A side outline with thickness and cut edges (bevel = width of the cut). slim(up, forward) narrows it, so bodies are not plain boards.
// fine: every edge of the cut is broken once more by a hair, which with the weighted normals gives a thin line of light, as on a machined part.
export function plate(pts, thick, bevel = 0.006, { hole = null, slim = null, round = 0.0032 } = {}) {
  const H = thick / 2, tidy = fine && thick > 0.008 && bevel > 0.0018, e = Math.min(0.0013, bevel * 0.3), prof = tidy ? [[0, H - bevel - e], [e * 0.6, H - bevel + e * 0.6], [bevel - e * 0.6, H - e * 0.6], [bevel + e, H]] : bevel ? [[0, H - bevel], [bevel, H]] : [[0, H]];
  const ring = (o, d) => { const q = d ? shrink(o, d) : o; return tidy ? fillet(q, round) : q; }, ccw = o => { let a = 0; for (let i = 0; i < o.length; i++) { const p = o[i], q = o[(i + 1) % o.length]; a += p[0] * q[1] - q[0] * p[1]; } return a > 0; }, pos = [], put = (f, u, x) => pos.push(x, u, -f);
  const outs = [ccw(pts) ? pts : [...pts].reverse(), ...(hole || []).map(h => (ccw(h) ? [...h].reverse() : h))], caps = [];
  outs.forEach((o, i) => { const rs = prof.map(([d]) => ring(o, i ? -d : d)), n = rs[0].length, S = [[rs[0], -prof[0][1]], [rs[0], prof[0][1]]]; for (let k = 1; k < prof.length; k++) { S.push([rs[k], prof[k][1]]); S.unshift([rs[k], -prof[k][1]]); } caps.push(rs[rs.length - 1]);
    for (let k = 0; k < S.length - 1; k++) { const [A, x0] = S[k], [B, x1] = S[k + 1]; for (let j = 0; j < n; j++) { const m = (j + 1) % n; put(A[j][0], A[j][1], x0); put(A[m][0], A[m][1], x0); put(B[m][0], B[m][1], x1); put(A[j][0], A[j][1], x0); put(B[m][0], B[m][1], x1); put(B[j][0], B[j][1], x1); } } });
  const [c, ...h] = caps.map(V2), all = caps.flat(); for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(c, h)) { const A = all[i], B = all[j], C = all[k], up = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]) > 0, [P, Q] = up ? [C, B] : [B, C]; put(A[0], A[1], -H); put(P[0], P[1], -H); put(Q[0], Q[1], -H); put(A[0], A[1], H); put(Q[0], Q[1], H); put(P[0], P[1], H); }
  if (slim) for (let i = 0; i < pos.length; i += 3) pos[i] *= slim(pos[i + 1], -pos[i + 2]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); if (tidy) return soften(g); g.computeVertexNormals(); return g;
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
// A bent hose or bow through points [x, up, forward]; section = flattening of the round section [x, y].
export function hose(pts, r, n = 14, k = 8) { const c = new THREE.CatmullRomCurve3(pts.map(([x, u, f]) => new THREE.Vector3(x, u, -f))); const g = new THREE.TubeGeometry(c, fine ? n : Math.ceil(n / 3), r, fine ? k : 5, false); g.deleteAttribute('uv'); return g.toNonIndexed(); }
// Rings of points [x, up] at different places along the way, joined to a skin: rings = [[forward, [[x, u]...]]...]
export function loft(rings, { closed = false, crease = 0.6 } = {}) { const pos = [], n = rings[0][1].length; for (let i = 0; i < rings.length - 1; i++) { const [f0, a] = rings[i], [f1, b] = rings[i + 1]; for (let k = 0; k < n; k++) { const j = (k + 1) % n, A = [a[k][0], a[k][1], -(f0 + (a[k][2] || 0))], B = [a[j][0], a[j][1], -(f0 + (a[j][2] || 0))], C = [b[j][0], b[j][1], -(f1 + (b[j][2] || 0))], D = [b[k][0], b[k][1], -(f1 + (b[k][2] || 0))]; pos.push(...A, ...C, ...B, ...A, ...D, ...C); } }
  if (closed) { const [f, a] = rings[rings.length - 1]; let cx = 0, cy = 0; for (const q of a) { cx += q[0] / n; cy += q[1] / n; } for (let k = 0; k < n; k++) { const j = (k + 1) % n; pos.push(a[k][0], a[k][1], -f - (a[k][2] || 0), cx, cy, -f, a[j][0], a[j][1], -f - (a[j][2] || 0)); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); return soften(g, crease); }
export const bar = (w, h, d) => new THREE.BoxGeometry(w, h, d);
// The one material of all weapons. Plain parts read their colour from the vertices; team colour, light strips and the paint cell are drawn from three uniforms.
// It carries its own soft studio reflection, so metal and glass look right without an environment map.
export const PAINT_GLSL = `
vec3 studio(vec3 N, vec3 V, vec3 up, float gloss){ vec3 R=reflect(-V,N); float e=dot(R,up); return (mix(vec3(.20,.19,.22),vec3(.72,.88,1.05),smoothstep(-.35,.55,e))*.55+vec3(1.,.98,.94)*smoothstep(.30,.30+mix(.5,.06,gloss),e)*(1.-smoothstep(.80,.86+mix(.2,.0,gloss),e))*1.1); }\n`;
const HEAD = `varying vec4 vM; varying vec3 vO; uniform float uFill,uGlow,uT;\n`;
// Only for skins: more kinds. 7 wood, 8 scales, 9 fibres of straw or reed, 10 slanting stripes of a road works, 11 beaten metal, 12 a moving night sky, 13 a bundle that bends and drinks paint late, 14 bends, 15 a lamp that turns, 16 embers, 17 carved wood full of paint, 18 shimmering feather that bends, 19 engraved metal, 20 the team colour on something that bends
const KINDS = `
float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); } float nz(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1.,0.)),f.x),mix(h21(i+vec2(0.,1.)),h21(i+1.),f.x),f.y); }
vec3 more(float kd, vec3 c, float w, vec3 view, vec3 nrm, inout vec3 lit, inout float wet){ vec3 o=vO; float px=length(fwidth(o)); if(kd>19.5){ lit+=TEAM*.30; return c*TEAM; }
  if(kd<7.5){ vec2 p=vec2(o.z*9.,(o.y*1.3+o.x)*60.); float g=nz(p+nz(p*vec2(.6,.25))*2.5),l=abs(fract((o.y+o.x*.7)*46.+nz(vec2(o.z*7.,o.x*20.))*2.2)-.5); return c*(.80+.34*g)*(1.-.26*smoothstep(.16,.02,l)*smoothstep(.02,.004,px)); }
  if(kd<8.5){ float a=atan(o.x,o.y-.1); vec2 p=vec2(a*3.5,o.z*46.); p.x+=.5*mod(floor(p.y),2.); vec2 f=vec2(fract(p.x)-.5,fract(p.y)); float d=length(vec2(f.x*1.05,f.y*.92)),k=smoothstep(.02,.005,px); lit+=mix(c,TEAM,.3)*.22*smoothstep(.75,.2,abs(f.y-.35)+abs(f.x))*k; return c*mix(1.,(.55+.62*smoothstep(.95,.25,d))*(1.-.5*smoothstep(.40,.52,abs(f.x)+f.y*.12)),k); }
  if(kd<9.5){ float a=(o.x*1.3+o.y)*330.,k=smoothstep(.006,.0015,px); return c*(1.+k*(.20*sin(a+2.*nz(vec2(o.z*20.,a*.1)))+.24*(nz(vec2(o.z*30.,a*.35))-.5))); }
  if(kd<10.5){ float s=fract((o.z+o.y+o.x)*13.),e=fwidth((o.z+o.y+o.x)*13.)+.01; return mix(c,vec3(.022,.024,.032),smoothstep(.5-e,.5+e,s)); }
  if(kd<11.5){ vec2 p=vec2(atan(o.x,o.y-.11)*7.,o.z*52.); vec2 i=floor(p); float m=9.; for(int j=0;j<4;j++){ vec2 b=floor(p-.5)+vec2(float(j-(j/2)*2),float(j/2)); m=min(m,length(p-b-.5-(vec2(h21(b),h21(b+4.))-.5)*.5)); } float k=smoothstep(.012,.003,px); return c*mix(1.,.80+.34*smoothstep(.75,.1,m),k); }
  if(kd<12.5){ vec2 p=vec2(atan(o.x,o.y-.1)*4.+uT*.05,o.z*34.+uT*.22); vec2 i=floor(p),f=fract(p)-.5; float a=h21(i),t=.5+.5*sin(uT*(1.5+3.*a)+a*40.); f-=(vec2(fract(a*7.),fract(a*17.))-.5)*.6; float r=length(f),s=step(.55,a)*(smoothstep(.16*a,.0,r)+.45*smoothstep(.34,.0,abs(f.x)+abs(f.y)*8.)*step(.86,a)+.45*smoothstep(.34,.0,abs(f.y)+abs(f.x)*8.)*step(.86,a)); lit+=vec3(.95,.97,1.)*s*(.35+.65*t)+TEAM*.20*smoothstep(.45,.8,nz(p*.45+uT*.04)); return c; }
  if(kd<13.5){ float ph=o.x*420.+o.y*170.; vec3 b=c*(.74+.30*sin(ph)*.5+.22*nz(vec2(o.x*240.,o.z*16.))); wet=smoothstep(.40,.60,w+.07*sin(ph*.33)+.05*sin(ph)); lit+=TEAM*.26*wet; return mix(b,TEAM*(.80+.20*sin(ph)),wet); }
  if(kd<14.5) return c;
  if(kd<15.5){ float a=atan(o.x,o.z+w*0.); float b=pow(.5+.5*cos(a-uT*6.),6.); lit+=mix(TEAM,vec3(1.),.25*b)*(.45+1.5*b); return TEAM*.5; }
  if(kd<16.5){ float e=nz(o.xz*90.+vec2(0.,uT*2.))*.6+nz(o.yx*150.-uT*3.)*.4; lit+=mix(vec3(1.,.22,.03),vec3(1.,.85,.35),e)*(.5+1.1*e*(.7+.3*sin(uT*11.))); return vec3(.1,.02,.01); }
  if(kd<17.5){ float A=atan(o.y,o.z),x=abs(o.x)*10.7; vec2 p=vec2(A*1.5915,x); vec2 f=fract(p)-.5; float r=length(f),an=atan(f.y,f.x),pt=abs(r-.24-.09*cos(an*8.)),ln=min(min(pt,abs(r-.10)),abs(max(abs(f.x),abs(f.y))-.47)),e=.038+px*4.; float g=smoothstep(e+.02+px*5.,e-.01-px*5.,ln)*mix(1.,.45,smoothstep(.006,.016,px)); wet=1.-g; lit+=TEAM*.30*wet; return mix(TEAM*(.92+.12*nz(p*3.)),c*.62,g); }
  if(kd<18.5){ float nv=clamp(dot(normalize(view),nrm),0.,1.); vec3 ir=.5+.5*cos(6.283*(nv*1.3+w*.7+o.x*2.+uT*.06+vec3(.0,.30,.62))); float barb=.82+.18*sin((abs(o.x)*1.6-o.z)*620.)*smoothstep(.004,.001,px); lit+=c*ir*.34; return c*mix(vec3(1.),ir*1.5,.42)*barb; }
  vec2 p=vec2(atan(o.x,o.y-.12)*2.2282,o.z*31.); vec2 f=fract(p)-.5; float r=length(f),an=atan(f.y,f.x),k=smoothstep(.010,.003,px),l=min(abs(r-.27-.10*cos(an*8.)),min(abs(r-.09),abs(.5-max(abs(f.x),abs(f.y))))); return c*(1.-.5*k*smoothstep(.075,.03,l)+.16*k*smoothstep(.09,.14,l)); }
`;
export function armMaterial(team, { low = false, inst = false, skin = false } = {}) {
  const m = low ? new THREE.MeshLambertMaterial({ vertexColors: true }) : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, envMapIntensity: 0.8 }), u = { uTeam: { value: new THREE.Color(team) }, uFill: { value: 1 }, uGlow: { value: 1 }, uT: { value: 0 }, uBend: { value: new THREE.Vector3() } };
  m.userData.u = u; m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = `attribute vec4 aMat; varying vec4 vM; varying vec3 vO; uniform vec3 uBend; ${inst ? 'attribute vec3 aTeam; varying vec3 vTeam;' : ''}\n` + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\nvM=aMat; vO=position; if(aMat.z>5.5) transformed+=uBend*aMat.w*aMat.w; ${inst ? 'vTeam=aTeam;' : ''}`);
    let f = HEAD + (inst ? 'varying vec3 vTeam;\n#define TEAM vTeam\n' : 'uniform vec3 uTeam;\n#define TEAM uTeam\n') + PAINT_GLSL + s.fragmentShader;
    f = f.replace('#include <color_fragment>', `#include <color_fragment>
      float kd=vM.z; vec3 lit=vec3(0.); float wet=0.;
      if(kd>.5&&kd<1.5){ diffuseColor.rgb*=TEAM; lit=diffuseColor.rgb*.30; }
      else if(kd>1.5&&kd<2.5){ float on=smoothstep(uGlow+.03,uGlow-.03,vM.w)*step(.001,uGlow); diffuseColor.rgb=TEAM*.16; lit=mix(TEAM*.16,TEAM*1.05,on); }
      else if(kd>5.5){ float w=vM.w,ph=vO.x*310.+vO.y*170.,soak=smoothstep(.14,.30,w+.05*sin(ph)+.035*sin(ph*2.7)); diffuseColor.rgb*=.55+.45*smoothstep(0.,.25,w); diffuseColor.rgb=mix(diffuseColor.rgb*(.86+.14*sin(ph*3.)),TEAM*(.80+.20*sin(ph*2.)),soak); lit=TEAM*.26*soak; wet=soak; }
      else if(kd>4.5){ ${low ? '' : `vec2 wq=vec2(vO.z,vO.y+vO.x)*260.; float px=max(fwidth(wq.x),fwidth(wq.y)); vec2 wc=floor(wq); float tw=mod(wc.x+wc.y*2.,4.)<1.5?1.:0.; vec2 wf=fract(wq)-.5; float th=tw>.5?1.-1.5*wf.y*wf.y:1.-1.5*wf.x*wf.x; float wv=mix(.78,1.32,tw)*th; diffuseColor.rgb*=mix(wv,1.02,smoothstep(.35,.9,px));`} }
      else if(kd>3.5){ diffuseColor.rgb=vec3(.05); lit=mix(TEAM,vec3(1.),.12); }
      else if(kd>2.5){ float fl=uFill${low ? '' : '+(.010*sin(vO.y*95.+vO.x*60.+uT*2.3)+.006*sin(vO.x*140.-uT*3.1))*step(.02,uFill)*step(uFill,.985)'}; wet=smoothstep(fl+.006,fl-.006,vM.w); diffuseColor.rgb=mix(vec3(.018,.022,.032),TEAM*.92,wet); lit=TEAM*.30*wet; float e=abs(vM.w-fl);
        ${low ? '' : `vec3 bp=vO*vec3(60.,60.,46.)+vec3(0.,uT*.10,0.); vec3 bi=floor(bp); float hs=fract(sin(dot(bi,vec3(12.99,78.23,37.72)))*43758.5); vec3 bf=fract(bp)-.5-.22*(vec3(hs,fract(hs*7.3),fract(hs*13.7))-.5); float bd=length(bf),br=.10+.14*fract(hs*31.); float bb=step(.72,hs)*wet; lit+=(mix(TEAM,vec3(1.),.7)*.5*smoothstep(br+.05,br,bd)*(1.-smoothstep(br-.02,br-.10,bd))+vec3(.35)*smoothstep(.07,.02,length(bf-vec3(.05,.07,0.))))*bb; float sw=sin(vO.z*38.+sin(vO.y*55.+uT*.6)*1.2+uT*.35); lit+=TEAM*.10*sw*wet;`} lit+=mix(TEAM,vec3(1.),.75)*smoothstep(.028,.010,e)*.75; }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=kd>5.5?mix(vM.x,.12,wet):vM.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vM.y;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      ${low ? 'float roughnessFactor=kd>5.5?mix(vM.x,.12,wet):vM.x; /* the light material has no line for it */' : ''}
      { vec3 V=normalize(vViewPosition),up=viewMatrix[1].xyz; float nv=saturate(dot(normal,V)),fr=pow(1.-nv,4.),gl=1.-roughnessFactor; vec3 F=mix(vec3(.045),diffuseColor.rgb,vM.y); F+=(1.-F)*fr*.55*gl;
        vec3 st=studio(normal,V,up,gl); totalEmissiveRadiance+=lit+st*F*gl*gl*${low ? '1.5' : '1.25'}+diffuseColor.rgb*(${low ? '.02' : '.05'}+.16*fr);
        if(kd>2.5&&kd<3.5) totalEmissiveRadiance+=mix(vec3(.10,.13,.17),TEAM*.25,wet)*pow(1.-nv,1.6)+st*.10; if(kd>2.5&&kd<3.5){ vec3 H=normalize(normalize((viewMatrix*vec4(-.35,.9,.3,0.)).xyz)+V); float hl=dot(normal,H); totalEmissiveRadiance+=vec3(.95)*smoothstep(.975,.99,hl)*.75+vec3(.5)*smoothstep(.80,.83,hl)*(1.-smoothstep(.86,.89,hl))*.35; } }`);
    if (skin) { const swap = (t, a, b) => { if (!t.includes(a)) throw new Error('arm shader: ' + a); return t.replace(a, b); }; f = swap(f, PAINT_GLSL, PAINT_GLSL + KINDS); f = swap(f, 'if(kd>.5&&kd<1.5){', 'if(kd>6.5) diffuseColor.rgb=more(kd,diffuseColor.rgb,vM.w,vViewPosition,normalize(vNormal),lit,wet); else if(kd>.5&&kd<1.5){'); s.vertexShader = swap(s.vertexShader, 'if(aMat.z>5.5)', 'if(aMat.z>5.5&&aMat.z<6.5||aMat.z>12.5&&aMat.z<14.5||aMat.z>17.5&&aMat.z<18.5||aMat.z>19.5)'); }
    s.fragmentShader = f;
  };
  m.customProgramCacheKey = () => 'paintarm' + (low ? 1 : 0) + (inst ? 1 : 0) + (skin ? 's' : ''); return m;
}
