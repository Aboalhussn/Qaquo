// Everything that flies, bursts and glows in war mode. The bits move on the graphics card: a burst writes its
// numbers once and costs nothing afterwards. All pools are fixed, so nothing is allocated while playing.
import * as THREE from 'three';
import { WEAPONS, BALLOON } from '../../shared/battle/config.js';
import { model, grenadeModel, TINT } from './arms/models.js';
import { flying } from './arms/flying-more.js';
import { P, merge, toyMaterial, chunk, pipe, board } from './arms/parts.js';
import { createGlow } from './arms/glow.js';
import { bitsTexture, marksTexture, numsTexture, BIT, MARK } from './arms/atlas.js';
import { SUN_DIR } from '../world/core/sky.js';
export const KIND = { pistol: 0, sniper: 1, launcher: 2, shotgun: 3, shock: 4, balloon: 5, rifle: 6, frost: 7, ricochet: 8, blade: 9, smg: 10 }; // weapon id 5 to 9 = pool id + 1
const KEYS = Object.keys(KIND), C = h => new THREE.Color(h), WHITE = C(0xffffff);
const CAP = [40, 12, 16, 72, 16, 16, 64, 20, 24, 16, 64]; // shots alive at once, by pool
// The weapons, by pool. c = glow, s = sparks (never red: a hit is light, not blood), off = where the drawn barrel ends seen from the point
// the rules shoot from [right, up, forward]. Flash: star and flame size, spikes, sparks, puffs. len, w = the bolt of light: metres long, half width.
// Guns with a hole shoot nothing but light; n = sparks on a wall, chips, puffs, tail = how long the line of the shot stays, thin = how strong.
const G = {
  0: { c: C(TINT.pistol), s: C(0x8fe9ff), len: 5, w: 0.024, tail: 0.2, thin: 0.7, star: 0.14, flame: 0.42, off: [-0.155, -0.2, 0.36], hole: 0.1, n: 9, chips: 3 },
  1: { c: C(TINT.sniper), s: C(0xffe08a), len: 10, w: 0.024, star: 0.27, spikes: 8, flame: 1.05, sparks: 5, puffs: 4, off: [-0.157, -0.22, 0.98], hole: 0.19, n: 18, chips: 9, big: true, tail: 0.8, thin: 0.75 },
  2: { c: C(TINT.launcher), s: C(0xffc062), len: 1.25, w: 0.034, star: 0.3, spikes: 8, flame: 0.62, sparks: 5, puffs: 5, off: [-0.164, -0.271, 0.596] },
  3: { c: C(TINT.shotgun), s: C(0xd8ff8a), len: 2.6, w: 0.016, star: 0.27, spikes: 9, flame: 0.7, fan: 2, sparks: 6, puffs: 4, off: [-0.153, -0.188, 0.576], hole: 0.07, n: 3, chips: 1.4 },
  4: { c: C(0x7a42ff), s: C(0xd6c4ff), star: 0.27, spikes: 10, sparks: 4, off: [-0.157, -0.234, 0.597] },
  5: { c: C(TINT.balloon), s: C(0xffc062), len: 0.5, w: 0.02 },
  6: { c: C(TINT.rifle), s: C(0xffb060), len: 6, w: 0.024, tail: 0.2, thin: 0.7, star: 0.16, flame: 0.56, off: [-0.158, -0.26, 0.69], hole: 0.095, n: 7, chips: 3 },
  7: { c: C(0x5cc6ff), s: C(0xd8f3ff), len: 1.1, w: 0.024, star: 0.2, spikes: 6, flame: 0.4, sparks: 3, puffs: 2, off: [-0.155, -0.202, 0.83] },
  8: { c: C(TINT.ricochet), s: C(0xffa6e6), len: 1.9, w: 0.021, star: 0.18, flame: 0.5, sparks: 2, off: [-0.157, -0.23, 0.666], hole: 0.11, n: 10, chips: 3, tail: 0.45, thin: 0.6 },
  9: { c: C(TINT.blade), s: C(0xb4ffe6), star: 0.22, spikes: 4, sparks: 4, off: [-0.164, -0.239, 0.53] },
  10: { c: C(TINT.smg), s: C(0xfff6a0), len: 4, w: 0.019, tail: 0.15, thin: 0.5, star: 0.115, flame: 0.34, off: [-0.153, -0.182, 0.352], hole: 0.075, n: 5, chips: 1.4 },
};
for (const k in G) { const g = G[k]; g.light = !!g.hole; g.spikes ||= 6; g.sparks ||= 1; g.puffs ||= 1; }
const EMBER = C(0xff7a1e), FIRE = [C(0xff8a1f), C(0xff6a14), C(0xffa52e)], SMOG = C(0xe9edf4), SOOT = C(0x4b4850), STONE = [C(0xd8cfc0), C(0xa79f97), C(0x6f6a70)], IRON = [C(0x59617a), C(0x8b95aa)];
const ICE = [C(0xeefaff), C(0xbfeaff), C(0x8ed6ff)], COLD = C(0x7fd2ff), MIST = C(0xdff4ff);
// What flies up under somebody who slides, by ground: puffs (chance of one), how thick, bits at once and their size
const DUST = Object.fromEntries(Object.entries({
  sand: [1, 0.62, 2, 0.016, 0.034, [0xf0d4bc, 0xe6c3a8], [0xcf9f7c, 0xa97c5c]], dirt: [1, 0.58, 2, 0.018, 0.04, [0xcdb189, 0xbfa27a], [0x9a7a50, 0x7f633f, 0xb0915f]], grass: [0.5, 0.42, 3, 0.02, 0.046, [0xcfc79a, 0xbfb585], [0x6f9a3c, 0x55802f, 0x86683f]],
  snow: [1, 0.85, 3, 0.018, 0.042, [0xf3f8ff, 0xe2ecfb], [0xffffff, 0xe6effc]], stone: [0.8, 0.46, 1, 0.012, 0.026, [0xd8d2ca, 0xc6c0ba], [0xa79f97, 0x8d8780]], water: [0.5, 0.4, 5, 0.016, 0.034, [0xdff1f6, 0xcfe8f0], [0xcdeaf4, 0x9fd3e6]],
}).map(([k, [puffs, thick, bits, s0, s1, puff, bit]]) => [k, { puffs, thick, bits, s0, s1, puff: puff.map(C), bit: bit.map(C) }]));
const TONE = '#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
const quad = (n, floats, parts) => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const a = new Float32Array(n * floats), b = new THREE.InstancedInterleavedBuffer(a, floats); b.setUsage(THREE.DynamicDrawUsage); let o = 0; for (const [k, s] of parts) { g.setAttribute(k, new THREE.InterleavedBufferAttribute(b, s, o)); o += s; } g.instanceCount = n; return { g, a, b }; };

export function createFx(scene, { quality = 'high', groundAt = null } = {}) {
  const root = new THREE.Group(); root.name = 'war-fx'; scene.add(root);
  const rich = quality === 'low' ? 0.5 : quality === 'medium' ? 0.75 : 1, N = quality === 'low' ? 420 : 900, time = { value: 0 }, right = { value: new THREE.Vector3(1, 0, 0) }, up = { value: new THREE.Vector3(0, 1, 0) };
  const floorAt = (x, y, z) => { if (!groundAt) return 0; const g = groundAt(x, z), v = typeof g === 'number' ? g : g.y; return v > y + 0.4 ? y - 0.02 : v; };
  let seed = 7; const R = (a, b) => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return a + (b - a) * ((seed >>> 0) / 4294967296); }, any = l => l[(R(0, l.length)) | 0], count = n => Math.max(1, Math.round(n * rich));
  const add = (g, m, order) => { const q = new THREE.Mesh(g, m); q.frustumCulled = false; q.renderOrder = order; q.visible = false; root.add(q); return q; };

  // ---- bits: tumbling cards cut from the 2 x 2 atlas; splinters of light keep their brightness on every side
  const bit = quad(N, 18, [['aPos', 4], ['aVel', 4], ['aCol', 4], ['aPhy', 4], ['aCell', 2]]); bit.a.fill(-99);
  const bitM = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { t: time, map: { value: bitsTexture() }, sun: { value: SUN_DIR } },
    vertexShader: `attribute vec4 aPos,aVel,aCol,aPhy; attribute vec2 aCell; uniform float t; uniform vec3 sun; varying vec2 u; varying vec3 c;
      mat3 rot(vec3 a,float g){float s=sin(g),q=cos(g),o=1.-q;return mat3(o*a.x*a.x+q,o*a.x*a.y+a.z*s,o*a.x*a.z-a.y*s,o*a.x*a.y-a.z*s,o*a.y*a.y+q,o*a.y*a.z+a.x*s,o*a.x*a.z+a.y*s,o*a.y*a.z-a.x*s,o*a.z*a.z+q);}
      void main(){ float age=t-aPos.w, life=aVel.w, f=age/life; if(age<0.||f>=1.||life<=0.){gl_Position=vec4(2.,2.,2.,1.);return;}
      float g=aPhy.x,d=aPhy.y,e=exp(-d*age),h=(1.-e)/d; vec3 p=aPos.xyz+aVel.xyz*h; p.y-=g/d*(age-h);
      float s=aCol.w*min(1.,age*14.)*(1.-smoothstep(.75,1.,f)),fl=aPhy.w+.03; bool land=p.y<fl; if(land) p.y=fl; s*=smoothstep(.5,2.2,distance(p,cameraPosition)); vec3 ax=normalize(vec3(sin(aPhy.z*3.1),cos(aPhy.z*5.3),sin(aPhy.z*7.7+1.)));
      vec3 l=position*s,nn; if(land){ float w=aPhy.z; l=vec3(l.x*cos(w)-l.y*sin(w),0.,l.x*sin(w)+l.y*cos(w)); nn=vec3(0.,1.,0.);} else { float an=aPhy.z+age*(aCell.y+3.)*(mod(aPhy.z,2.)>1.?1.:-1.); mat3 M=rot(ax,an); l=M*l; nn=M*vec3(0.,0.,1.); }
      float i=aCell.x,k=abs(dot(nn,sun)); c=aCol.rgb*(i<.5?1.05+.55*k:.72+.45*k); u=(vec2(mod(i,2.),1.-floor(i/2.))+position.xy*.47+.5)/2.; gl_Position=projectionMatrix*modelViewMatrix*vec4(p+l,1.); }`,
    fragmentShader: `uniform sampler2D map; varying vec2 u; varying vec3 c; void main(){ vec4 m=texture2D(map,u); if(m.a<.5) discard; gl_FragColor=vec4(m.rgb*c,1.);
      ${TONE}}` });
  const bits = add(bit.g, bitM, 1); let bi = 0, bitEnd = 0;
  // cell: see BIT. grav, drag: how it falls
  const spit = (cell, x, y, z, vx, vy, vz, size, col, life, grav, drag, floor) => { const a = bit.a, o = bi * 18; bi = (bi + 1) % N; const ph = R(0, 6.28);
    a[o] = x; a[o + 1] = y; a[o + 2] = z; a[o + 3] = time.value; a[o + 4] = vx; a[o + 5] = vy; a[o + 6] = vz; a[o + 7] = life; a[o + 8] = col.r; a[o + 9] = col.g; a[o + 10] = col.b; a[o + 11] = size; a[o + 12] = grav; a[o + 13] = Math.max(0.05, drag); a[o + 14] = ph; a[o + 15] = floor; a[o + 16] = cell; a[o + 17] = R(2, 8);
    bit.b.needsUpdate = true; if (time.value + life > bitEnd) bitEnd = time.value + life; bits.visible = true; };

  // ---- marks on walls and ground (40) and quick rings (24), all in one go
  const D = 40, MR = 24, HB = quality === 'low' ? 32 : 64, mk = quad(D + MR + HB, 18, [['aPos', 4], ['aU', 4], ['aN', 4], ['aCol', 4], ['aA', 2]]); mk.a.fill(-99);
  const mkM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, uniforms: { t: time, map: { value: marksTexture() } },
    vertexShader: `attribute vec4 aPos,aU,aN,aCol; attribute vec2 aA; uniform float t; varying vec2 u; varying vec4 c;
      void main(){ float age=t-aPos.w,life=aA.x,f=age/life; if(age<0.||f>=1.||life<=0.){gl_Position=vec4(2.,2.,2.,1.);return;} float s;
      if(aA.y<-.5){ s=aU.w; c=vec4(aCol.rgb,1.-smoothstep(.75,1.,f)); } else if(aA.y<.001){ float q=min(1.,age*9.); s=aU.w*(q*(1.+.35*sin(q*3.14159))); c=vec4(aCol.rgb,1.-smoothstep(.7,1.,f)); } else { s=mix(aU.w,aA.y,1.-(1.-f)*(1.-f)); c=vec4(aCol.rgb,.95*(1.-f*f*f)); }
      vec3 n=aN.xyz,U=aU.xyz,V=cross(n,U); gl_Position=projectionMatrix*viewMatrix*vec4(aPos.xyz+(U*position.x+V*position.y)*s+n*.015,1.); float i=aN.w; u=(vec2(mod(i,3.),2.-floor(i/3.))+position.xy*.49+.5)/3.; }`,
    fragmentShader: `uniform sampler2D map; varying vec2 u; varying vec4 c; void main(){ vec4 m=texture2D(map,u); float a=m.a*c.a; if(a<.01) discard; gl_FragColor=vec4(m.rgb*c.rgb*.97,a);
      ${TONE}}` });
  const marks = add(mk.g, mkM, 3); let di = 0, ri = 0, hi = 0, markEnd = 0;
  const mark = (slot, cell, x, y, z, nx, ny, nz, turnBy, s0, s1, col, life) => { let ux = ny > 0.7 || ny < -0.7 ? 1 : nz, uy = 0, uz = ny > 0.7 || ny < -0.7 ? 0 : -nx; const d = ux * nx + uz * nz; ux -= nx * d; uy -= ny * d; uz -= nz * d; let l = Math.hypot(ux, uy, uz) || 1; ux /= l; uy /= l; uz /= l; const vx = ny * uz - nz * uy, vy = nz * ux - nx * uz, vz = nx * uy - ny * ux, c = Math.cos(turnBy), s = Math.sin(turnBy), a = mk.a, o = slot * 18;
    a[o] = x; a[o + 1] = y; a[o + 2] = z; a[o + 3] = time.value; a[o + 4] = ux * c + vx * s; a[o + 5] = uy * c + vy * s; a[o + 6] = uz * c + vz * s; a[o + 7] = s0; a[o + 8] = nx; a[o + 9] = ny; a[o + 10] = nz; a[o + 11] = cell; a[o + 12] = col.r; a[o + 13] = col.g; a[o + 14] = col.b; a[o + 15] = 1; a[o + 16] = life; a[o + 17] = s1; mk.b.needsUpdate = true; if (time.value + life > markEnd) markEnd = time.value + life; marks.visible = true; };
  const decal = (cell, x, y, z, nx, ny, nz, size, life) => { mark(di, cell, x + nx * 0.004 * (di % 8), y + ny * 0.004 * (di % 8), z + nz * 0.004 * (di % 8), nx, ny, nz, R(0, 6.28), size, 0, WHITE, life); di = (di + 1) % D; };
  const hole = (cell, x, y, z, nx, ny, nz, size, life) => { const o = 0.002 * (hi % 9); mark(D + MR + hi, cell, x + nx * o, y + ny * o, z + nz * o, nx, ny, nz, R(0, 6.28), size, -1, WHITE, life); hi = (hi + 1) % HB; }; // bullet holes have their own places, so a rifle never wipes the big marks
  const ring = (cell, x, y, z, nx, ny, nz, s0, s1, col, life) => { mark(D + ri, cell, x, y, z, nx, ny, nz, R(0, 3), s0, s1, col, life); ri = (ri + 1) % MR; };

  // ---- numbers
  const NN = 60, nu = quad(NN, 12, [['aPos', 4], ['aCol', 4], ['aGl', 4]]); nu.a.fill(-99);
  const nuM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, uniforms: { t: time, map: { value: numsTexture() }, R: right, U: up },
    vertexShader: `attribute vec4 aPos,aCol,aGl; uniform float t; uniform vec3 R,U; varying vec2 u; varying vec4 c; void main(){ float age=t-aPos.w,f=age/.95; if(age<0.||f>=1.){gl_Position=vec4(2.,2.,2.,1.);return;} float q=min(1.,age*8.),s=aCol.w*(q+.5*sin(q*3.14159)); vec3 p=aPos.xyz+U*(.75*(1.-(1.-f)*(1.-f)));
      vec4 m=viewMatrix*vec4(p,1.); s*=clamp(-m.z/9.,.75,3.2); m.xy+=position.xy*s+vec2(aGl.y*s*1.16,aGl.z*s); c=vec4(aCol.rgb,1.-smoothstep(.65,1.,f)); gl_Position=projectionMatrix*m; float i=aGl.x; u=(vec2(mod(i,4.),3.-floor(i/4.))+position.xy*.49+.5)/4.; }`,
    fragmentShader: `uniform sampler2D map; varying vec2 u; varying vec4 c; void main(){ vec4 m=texture2D(map,u); if(m.a<.02) discard; gl_FragColor=vec4(m.rgb*c.rgb,m.a*c.a);
      #include <colorspace_fragment>
      }` });
  const nums = add(nu.g, nuM, 9); let ni = 0, numEnd = 0; const HOT = C(0xffd23a), BIG = C(0xff9a4a);
  const glyph = (g, off, lift, x, y, z, s, c) => { const a = nu.a, o = ni * 12; ni = (ni + 1) % NN; a[o] = x; a[o + 1] = y; a[o + 2] = z; a[o + 3] = time.value; a[o + 4] = c.r; a[o + 5] = c.g; a[o + 6] = c.b; a[o + 7] = s; a[o + 8] = g; a[o + 9] = off; a[o + 10] = lift; a[o + 11] = 0; nu.b.needsUpdate = true; numEnd = time.value + 1; nums.visible = true; };

  // ---- things in flight. Solid ones are one instanced mesh per kind, filled up to the ones alive; the rest is light.
  const solid = flying(), KN = CAP.length, pool = CAP.map((cap, i) => { const m = solid[i] ? new THREE.InstancedMesh(solid[i], toyMaterial(), cap) : null; if (m) { m.frustumCulled = false; m.count = 0; m.visible = false; m.castShadow = i !== 7; m.name = 'fly:' + KEYS[i]; root.add(m); } return { m, live: [], free: Array.from({ length: cap }, () => ({ kind: i, on: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, age: 0, trail: 0, spin: 0, yaw: 0, sx: 0, sy: 0, sz: 0, ox: 0, oy: 0, oz: 0, tx: 0, ty: 0, tz: 0 })) }; });
  const glow = createGlow(time, 170, quality === 'low' ? 220 : 480); root.add(glow.mesh);
  const _p = new THREE.Vector3(), _d = new THREE.Vector3(), _q = new THREE.Quaternion(), _r = new THREE.Quaternion(), _s = new THREE.Vector3(), _m = new THREE.Matrix4(), FWD = new THREE.Vector3(0, 0, -1), YA = new THREE.Vector3(0, 1, 0), XA = new THREE.Vector3(1, 0, 0), ZA = new THREE.Vector3(0, 0, 1), crates = [];
  const kindOf = w => (typeof w === 'string' ? KIND[w] : w === BALLOON.id ? 5 : w > 4 ? w + 1 : w), last = new Float32Array(KN).fill(-9), lastFrom = new Array(KN).fill(null);
  // A shot leaves the drawn barrel and slides onto the true path within a few metres: s = where it left, o = how far beside the path that was.
  const seat = (g, h, tip) => { h.sx = h.x; h.sy = h.y; h.sz = h.z; h.ox = h.oy = h.oz = 0; if (!g.off) return; const l = Math.hypot(h.vx, h.vy, h.vz) || 1, dx = h.vx / l, dy = h.vy / l, dz = h.vz / l, q = Math.hypot(dx, dz) || 1, [a, b, f0] = g.off; let f = f0; h.ox = -dz / q * a - dx * dy / q * b; h.oy = q * b; h.oz = dx / q * a - dz * dy / q * b;
    if (tip) { const ex = tip.x - h.x, ey = tip.y - h.y, ez = tip.z - h.z; f = ex * dx + ey * dy + ez * dz; h.ox = ex - dx * f; h.oy = ey - dy * f; h.oz = ez - dz * f; } h.sx += dx * f; h.sy += dy * f; h.sz += dz * f; };
  const slide = d => Math.max(0, 1 - d / 9), ahead = (h, x, y, z) => (x - h.sx) * h.vx + (y - h.sy) * h.vy + (z - h.sz) * h.vz > 0;
  const seen = (h, out) => { const s = slide(Math.hypot(h.x - h.sx, h.y - h.sy, h.z - h.sz)); return out.set(h.x + h.ox * s, h.y + h.oy * s, h.z + h.oz * s); }; // where the shot is drawn
  const back = (h, L, x, y, z, out) => { const d = Math.hypot(x - h.sx, y - h.sy, z - h.sz), t = Math.max(0, d - L), q = d > 0 ? t / d : 0, k = slide(t); out.set(h.sx + (x - h.sx) * q + h.ox * k, h.sy + (y - h.sy) * q + h.oy * k, h.sz + (z - h.sz) * q + h.oz * k); }; // L metres further back on its way
  const smoke = (x, y, z, v, up, c, r0, r1, a, life) => glow.smoke(x, y, z, R(-v, v), R(up * 0.3, up), R(-v, v), c, r0, r1, a, R(0, 9), life);

  // ---- the barrel flashes, once per shot (a shotgun sends its pellets in one go)
  const flash = (k, h) => { const g = G[k], l = Math.hypot(h.vx, h.vy, h.vz) || 1, dx = h.vx / l, dy = h.vy / l, dz = h.vz / l, x = h.sx + h.ox, y = h.sy + h.oy, z = h.sz + h.oz, e = 0.05, soft = g.sparks > 1;
    if (g.flame) glow.flame(x, y, z, dx * g.flame, dy * g.flame, dz * g.flame, g.c, g.flame * 0.34, R(0, 9), e);
    for (let i = 0; i < (g.fan || 0); i++) { const s = (i ? 1 : -1) * 0.3, L = g.flame * 0.8; glow.flame(x, y, z, (dx - dz * s) * L, (dy + R(-0.1, 0.1)) * L, (dz + dx * s) * L, g.c, L * 0.3, R(0, 9), e); }
    glow.star(x, y, z, g.c, g.star * R(0.9, 1.15), g.spikes, R(0, 9), k === 9 ? 0.07 : 0.2, k === 4 || k === 9 ? 0.07 : e);
    if (k === 4) { glow.ring(x, y, z, dx, dy, dz, g.c, 0.06, 0.5, 0.3, 0.2); glow.ring(x + dx * 0.25, y + dy * 0.25, z + dz * 0.25, dx, dy, dz, g.s, 0.04, 0.3, 0.25, 0.26); } else if (k === 9) glow.ring(x, y, z, dx, dy, dz, g.c, 0.08, 0.34, 0.12, 0.14);
    for (let i = 0, n = soft ? count(g.sparks) : 1; i < n; i++) glow.spark(x, y, z, dx * R(5, 11) + R(-2.4, 2.4), dy * R(5, 11) + R(-1.6, 2.4), dz * R(5, 11) + R(-2.4, 2.4), g.s, 0.006, R(0.08, 0.16), 6, 5, 0.02);
    if (k !== 4 && k !== 9) for (let i = 0, n = soft ? count(g.puffs) : 1; i < n; i++) glow.smoke(x + dx * i * 0.12, y + dy * i * 0.12, z + dz * i * 0.12, dx * R(0.6, 1.8) + R(-0.3, 0.3), R(0.25, 0.6), dz * R(0.6, 1.8) + R(-0.3, 0.3), k === 7 ? MIST : SMOG, 0.035, soft ? R(0.2, 0.34) : 0.13, soft ? 0.42 : 0.28, R(0, 9), soft ? R(0.5, 0.8) : 0.36); };
  // ---- what is written every frame: bolts, tails, the ball of air, the arc round a turning blade
  const lights = () => { glow.begin(); for (let k = 0; k < KN; k++) { const g = G[k]; for (const h of pool[k].live) {
    if (k === 4) { seen(h, _p); const q = Math.min(1, 0.35 + h.age * 6); glow.orb(_p.x, _p.y, _p.z, g.c, (0.36 + 0.03 * Math.sin(h.age * 38)) * q, h.spin, h.age); continue; }
    if (k === 9) { seen(h, _p); const a = TILT, s = Math.sin(a); glow.arc(_p.x, _p.y, _p.z, Math.sin(h.yaw) * s, Math.cos(a), Math.cos(h.yaw) * s, g.c, 0.37, h.yaw + h.spin + h.age * SPIN + 1.2); continue; }
    if (!ahead(h, h.x, h.y, h.z)) continue; back(h, g.len, h.x, h.y, h.z, _p); const s = slide(Math.hypot(h.x - h.sx, h.y - h.sy, h.z - h.sz)), x = h.x + h.ox * s, y = h.y + h.oy * s, z = h.z + h.oz * s;
    if (g.tail) glow.bolt(h.sx + h.ox, h.sy + h.oy, h.sz + h.oz, x, y, z, g.c, g.big ? 0.011 : 0.015, g.thin); glow.bolt(_p.x, _p.y, _p.z, x, y, z, g.c, g.w); } } glow.done(); };
  const TILT = 0.34, SPIN = 24;
  // the bolt stays for a blink after it is over, so a shot at arm's length is seen too
  const spent = (h, x, y, z) => { const g = G[h.kind]; if (!g.len || !ahead(h, x, y, z)) return; back(h, g.len, x, y, z, _p); glow.streak(_p.x, _p.y, _p.z, x, y, z, g.c, g.w, 0.045); if (g.tail) glow.trail(h.sx + h.ox, h.sy + h.oy, h.sz + h.oz, x, y, z, g.c, g.big ? 0.011 : 0.015, g.thin, g.tail); };

  // ---- hits
  const sparks = (n, X, Y, Z, nx, ny, nz, out, side, c, w, life, grav, sec = 0.04) => { for (let i = 0, m = count(n); i < m; i++) glow.spark(X, Y, Z, nx * out * R(0.3, 1) + R(-side, side), ny * out * R(0.3, 1) + R(-side * 0.7, side * 1.1), nz * out * R(0.3, 1) + R(-side, side), i % 3 ? c : WHITE, w, life * R(0.45, 1), grav, 3, sec); };
  const chips = (cell, n, X, Y, Z, nx, ny, nz, out, side, s0, s1, tones, life, grav, fl) => { for (let i = 0, m = count(n); i < m; i++) spit(cell, X, Y, Z, nx * out * R(0.3, 1) + R(-side, side), ny * out * R(0.3, 1) + R(0, side * 1.5), nz * out * R(0.3, 1) + R(-side, side), R(s0, s1), any(tones), life * R(0.6, 1.1), grav, 0.9, fl); };
  const near = (Y, fl) => Y - fl < 1.6; // low enough for the ground to answer
  // a bolt of light meets something
  const strike = (k, x, y, z, nx, ny, nz, body, fl) => { const g = G[k], big = g.big, X = x + nx * 0.03, Y = y + ny * 0.03, Z = z + nz * 0.03, v = big ? 1.5 : 1, few = k === 3 ? R(0, 1) < 0.35 : true;
    if (body) { glow.star(X, Y, Z, g.s, big ? 0.42 : k === 3 || k === 10 ? 0.17 : 0.24, big ? 8 : 6, R(0, 9), 0.14, 0.07); sparks(big ? 10 : k === 3 ? 2 : 5, X, Y, Z, nx, ny, nz, 3 * v, 4 * v, g.s, big ? 0.008 : 0.006, 0.2, 8, 0.035); if (big || k === 8) glow.ring(X, Y, Z, nx, ny, nz, g.s, 0.1, big ? 0.62 : 0.4, 0.1, 0.2); return; }
    glow.star(X, Y, Z, g.s, big ? 0.36 : g.hole * 2.1, big ? 8 : 5, R(0, 9), 0.16, 0.05); glow.hot(x, y, z, nx, ny, nz, k === 8 ? g.c : EMBER, g.hole * 1.15, big ? 0.8 : 0.4); hole(big ? MARK.scorch : MARK.bullet, x, y, z, nx, ny, nz, g.hole * R(0.9, 1.15) * 1.6, big ? 9 : 6); if (few) glow.ring(X, Y, Z, nx, ny, nz, g.s, 0.05, big ? 0.62 : g.hole * 2.8, 0.14, big ? 0.22 : 0.15);
    sparks(g.n, X, Y, Z, nx, ny, nz, 7 * v, 3.4 * v, g.s, big ? 0.0065 : 0.0045, big ? 0.42 : 0.28, 16); if (few || R(0, 1) < 0.5) chips(BIT.chip, g.chips, X, Y, Z, nx, ny, nz, 3 * v, 1.6 * v, big ? 0.025 : 0.018, big ? 0.055 : 0.034, STONE, 0.7, 15, fl);
    if (few) for (let i = 0, n = big ? 3 : 1; i < n; i++) glow.smoke(X, Y, Z, nx * R(0.6, 1.6) + R(-0.3, 0.3), ny * R(0.6, 1.6) + R(0.1, 0.5), nz * R(0.6, 1.6) + R(-0.3, 0.3), SMOG, 0.05, big ? R(0.26, 0.4) : 0.17, big ? 0.36 : 0.24, R(0, 9), big ? R(0.5, 0.85) : 0.38); };
  // shell and grenade: a hard flash, tongues of cut fire, a fireball that cools to soot, sparks, metal, a ring over the ground
  const boom = (k, x, y, z, nx, ny, nz, body, fl) => { const X = x + nx * 0.12, Y = y + ny * 0.12, Z = z + nz * 0.12, m = k === 5 ? 1.12 : 1, c = G[k].c;
    glow.star(X, Y, Z, c, 1.75 * m, 11, R(0, 9), 0.24, 0.085); glow.ring(X, Y, Z, 0, 0, 0, G[k].s, 0.4, 2.1 * m, 0.09, 0.2);
    for (let i = 0, n = count(9), a0 = R(0, 6); i < n; i++) { const a = a0 + (i / n) * 6.283 + R(-0.25, 0.25), q = R(0.35, 1.15), L = R(1.1, 2.1) * m; _d.set(Math.cos(a), 0, Math.sin(a)); if (Math.abs(ny) < 0.7) _d.set(-nz * _d.x, _d.z, nx * _d.x); _d.x += nx * q; _d.y += ny * q; _d.z += nz * q; _d.normalize(); glow.flame(X, Y, Z, _d.x * L, _d.y * L, _d.z * L, any(FIRE), L * 0.36, R(0, 9), R(0.11, 0.2), 1); }
    for (let i = 0, n = count(9); i < n; i++) glow.fire(X, Y, Z, nx * R(0.5, 3) + R(-3.4, 3.4) * m, ny * R(0.5, 3) + R(-0.6, 3.6), nz * R(0.5, 3) + R(-3.4, 3.4) * m, any(FIRE), 0.34, R(0.55, 1) * m, R(0, 9), R(0.4, 0.8), R(-0.05, 0.2));
    for (let i = 0, n = count(5); i < n; i++) glow.smoke(X + R(-0.4, 0.4), Y + R(0, 0.4), Z + R(-0.4, 0.4), nx + R(-1.2, 1.2), R(0.8, 2.6), nz + R(-1.2, 1.2), SOOT, 0.3, R(0.75, 1.25) * m, 0.5, R(0, 9), R(0.9, 1.6));
    sparks(20, X, Y, Z, nx, ny, nz, 7, 8 * m, G[k].s, 0.011, 0.55, 13, 0.05); chips(BIT.metal, 6, X, Y, Z, nx, ny, nz, 4, 4.5, 0.035, 0.07, IRON, 1.1, 15, fl); if (!body) chips(BIT.chip, 10, X, Y, Z, nx, ny, nz, 5, 3.6, 0.03, 0.085, STONE, 1, 15, fl);
    if (!body) { decal(MARK.blast, x, y, z, nx, ny, nz, 1.1 * m, 9); glow.hot(x, y, z, nx, ny, nz, EMBER, 0.62 * m, 0.7); glow.ring(X, Y, Z, nx, ny, nz, c, 0.35, 2.7 * m, 0.16, 0.36); }
    if (ny < 0.7 && near(Y, fl)) glow.ring(x, fl + 0.06, z, 0, 1, 0, c, 0.35, 2.5 * m, 0.14, 0.38); };
  // the ball of pressed air bursts: rings that run far, hardly any dirt
  const wave = (x, y, z, nx, ny, nz, body, fl) => { const g = G[4], X = x + nx * 0.08, Y = y + ny * 0.08, Z = z + nz * 0.08;
    glow.star(X, Y, Z, g.c, 1.05, 12, R(0, 9), 0.13, 0.12); glow.star(X, Y, Z, g.c, 0.6, 7, R(0, 9), 0.34, 0.2); for (let i = 0, n = count(7); i < n; i++) { const L = R(0.7, 1.3); _d.set(nx * 0.8 + R(-1, 1), ny * 0.8 + R(-0.7, 1), nz * 0.8 + R(-1, 1)).normalize(); glow.flame(X, Y, Z, _d.x * L, _d.y * L, _d.z * L, g.c, L * 0.3, R(0, 9), R(0.14, 0.24), 1); } glow.ring(X, Y, Z, 0, 0, 0, g.c, 0.2, 1.75, 0.2, 0.3); glow.ring(X, Y, Z, 0, 0, 0, g.s, 0.1, 1.05, 0.1, 0.42);
    if (!body) { glow.ring(X, Y, Z, nx, ny, nz, g.c, 0.25, 2.5, 0.24, 0.4); glow.ring(X, Y, Z, nx, ny, nz, g.s, 0.1, 1.5, 0.12, 0.55); decal(MARK.zap, x, y, z, nx, ny, nz, 0.85, 5); chips(BIT.chip, 7, X, Y, Z, nx, ny, nz, 3, 3.4, 0.025, 0.06, STONE, 0.9, 13, fl); }
    if ((body || ny < 0.7) && near(Y, fl)) glow.ring(x, fl + 0.06, z, 0, 1, 0, g.c, 0.3, 2.3, 0.22, 0.45);
    sparks(14, X, Y, Z, nx, ny, nz, 4, 6.5, g.s, 0.009, 0.32, 0, 0.05); for (let i = 0, n = count(4); i < n; i++) smoke(X, Y, Z, 1.8, 0.9, g.c, 0.25, R(0.5, 0.85), 0.42, R(0.35, 0.65)); };
  // the shard breaks: a crown of crystals stands where it hit, splinters, cold mist
  const freeze = (x, y, z, nx, ny, nz, body, fl) => { const g = G[7], X = x + nx * 0.05, Y = y + ny * 0.05, Z = z + nz * 0.05;
    glow.star(X, Y, Z, g.s, 0.55, 6, R(0, 9), 0.12, 0.08); glow.ring(X, Y, Z, nx, ny, nz, g.s, 0.12, 1.3, 0.1, 0.32);
    for (let i = 0, n = count(body ? 6 : 9), a0 = R(0, 6); i < n; i++) { const a = a0 + (i / n) * 6.283 + R(-0.3, 0.3), q = i % 3 ? R(0.45, 0.9) : R(1.4, 2.4), L = i % 3 ? R(0.28, 0.5) : R(0.45, 0.72); _d.set(Math.cos(a), 0, Math.sin(a)); if (Math.abs(ny) < 0.7) _d.set(-nz * _d.x, _d.z, nx * _d.x); _d.x += nx * q; _d.y += ny * q; _d.z += nz * q; _d.normalize(); glow.ice(x, y, z, _d.x * L, _d.y * L, _d.z * L, COLD, L * 0.17, R(0, 9), body ? R(0.25, 0.4) : R(0.9, 1.5)); }
    chips(BIT.ice, 16, X, Y, Z, nx, ny, nz, 3.4, 3, 0.035, 0.09, ICE, 0.9, 12, fl); sparks(6, X, Y, Z, nx, ny, nz, 4, 4, g.s, 0.006, 0.3, 6); for (let i = 0, n = count(5); i < n; i++) smoke(X + R(-0.2, 0.2), Y, Z + R(-0.2, 0.2), 0.9, 0.5, MIST, 0.16, R(0.42, 0.75), 0.4, R(0.7, 1.3));
    if (!body) decal(MARK.frost, x, y, z, nx, ny, nz, 0.85, 7); else if (near(Y, fl)) decal(MARK.frost, x, fl + 0.01, z, 0, 1, 0, 0.6, 5); };
  // the crescent cuts: one long slash of light, sparks along it
  const cut = (x, y, z, nx, ny, nz, body, fl) => { const g = G[9], X = x + nx * 0.05, Y = y + ny * 0.05, Z = z + nz * 0.05, e = right.value, a = R(-0.35, 0.35), c = Math.cos(a), s = Math.sin(a), q = up.value; for (let i = 0; i < 2; i++) { const L = i ? 0.42 : 0.72, w = i ? -1.4 : 1, tx = e.x * c + q.x * s * w, ty = e.y * c + q.y * s * w, tz = e.z * c + q.z * s * w; glow.flame(X, Y, Z, tx * L, ty * L, tz * L, g.c, L * 0.34, R(0, 9), 0.1); glow.flame(X, Y, Z, -tx * L, -ty * L, -tz * L, g.c, L * 0.34, R(0, 9), 0.1); }
    glow.star(X, Y, Z, g.s, 0.34, 6, R(0, 9), 0.12, 0.08); glow.ring(X, Y, Z, nx, ny, nz, g.c, 0.1, 0.7, 0.1, 0.24); sparks(body ? 10 : 16, X, Y, Z, nx, ny, nz, 5, 5, g.s, 0.007, 0.36, 12);
    if (!body) { hole(MARK.scorch, x, y, z, nx, ny, nz, 0.24, 7); glow.hot(x, y, z, nx, ny, nz, g.c, 0.2, 0.6); chips(BIT.chip, 6, X, Y, Z, nx, ny, nz, 3, 2, 0.02, 0.045, STONE, 0.7, 15, fl); } };
  function splash(kind, x, y, z, nx = 0, ny = 1, nz = 0, body = false) { const k = kindOf(kind), fl = floorAt(x, y, z); G[k].light ? strike(k, x, y, z, nx, ny, nz, body, fl) : k === 4 ? wave(x, y, z, nx, ny, nz, body, fl) : k === 7 ? freeze(x, y, z, nx, ny, nz, body, fl) : k === 9 ? cut(x, y, z, nx, ny, nz, body, fl) : boom(k, x, y, z, nx, ny, nz, body, fl); }
  // out of breath in the air, or a blade that is home again
  const fade = (k, x, y, z) => { if (k === 9) { glow.star(x, y, z, G[9].c, 0.3, 6, R(0, 9), 0.1, 0.1); glow.ring(x, y, z, 0, 0, 0, G[9].c, 0.36, 0.08, 0.12, 0.16); } else if (k === 7) smoke(x, y, z, 0.4, 0.3, MIST, 0.08, 0.3, 0.35, 0.4); };

  const fx = {
    root, TINT,
    shot(s, spec) { // -> handle for move() and end(). s.tip = where the barrel really ends, if known (otherwise the aiming pose is assumed)
      const k = kindOf(spec ? spec.id : s.w), P0 = pool[k], g = G[k], h = P0.free.pop() || P0.live.shift(); h.on = true; h.x = s.x; h.y = s.y; h.z = s.z; h.vx = s.vx || 0; h.vy = s.vy || 0; h.vz = s.vz || 0; h.age = h.trail = 0; h.yaw = Math.atan2(-h.vx, -h.vz); h.spin = R(0, 6); P0.live.push(h); seat(g, h, s.tip); h.tx = h.sx + h.ox; h.ty = h.sy + h.oy; h.tz = h.sz + h.oz;
      const from = s.from ?? null; if (k !== 5 && (k !== 3 || time.value - last[k] > 0.02 || lastFrom[k] !== from)) { last[k] = time.value; lastFrom[k] = from; flash(k, h); } return h; },
    move(h, x, y, z, vx, vy, vz) {
      if (!h.on) return; h.trail += Math.hypot(x - h.x, y - h.y, z - h.z); h.x = x; h.y = y; h.z = z; h.vx = vx; h.vy = vy; h.vz = vz; const k = h.kind, g = G[k]; if (g.light) return; const gap = (k === 4 ? 1.15 : k === 9 ? 0.55 : k === 5 ? 0.5 : 0.6) / (k === 9 ? 1 : rich); if (h.trail < gap) return; h.trail = 0; seen(h, _p);
      if (k === 4) { glow.ring(_p.x, _p.y, _p.z, vx, vy, vz, g.c, 0.1, 0.36, 0.14, 0.28); if (R(0, 1) < 0.5) sparks(1, _p.x, _p.y, _p.z, 0, 0, 0, 0, 2.4, g.s, 0.006, 0.2, 0); }
      else if (k === 9) { glow.trail(h.tx, h.ty, h.tz, _p.x, _p.y, _p.z, g.c, 0.02, 0.5, 0.28, 1); h.tx = _p.x; h.ty = _p.y; h.tz = _p.z; }
      else if (k === 7) { smoke(_p.x, _p.y, _p.z, 0.25, 0.15, MIST, 0.05, R(0.14, 0.24), 0.42, R(0.3, 0.55)); if (R(0, 1) < 0.4) spit(BIT.ice, _p.x, _p.y, _p.z, vx * 0.1 + R(-0.5, 0.5), R(-0.3, 0.4), vz * 0.1 + R(-0.5, 0.5), R(0.018, 0.034), any(ICE), 0.4, 5, 1.5, -999); }
      else { glow.trail(h.tx, h.ty, h.tz, _p.x, _p.y, _p.z, SMOG, 0.03, 0.42, 0.7, 1); h.tx = _p.x; h.ty = _p.y; h.tz = _p.z; if (R(0, 1) < 0.4) smoke(_p.x, _p.y, _p.z, 0.2, 0.4, SMOG, 0.05, R(0.14, 0.24), 0.3, R(0.5, 0.8)); if (R(0, 1) < 0.5) glow.spark(_p.x, _p.y, _p.z, vx * 0.15 + R(-0.9, 0.9), vy * 0.15 + R(-0.5, 0.9), vz * 0.15 + R(-0.9, 0.9), g.s, 0.006, 0.26, 9, 3, 0.04); } },
    end(h, hit) { if (!h || !h.on) return; h.on = false; const l = pool[h.kind].live, i = l.indexOf(h); if (i >= 0) { l[i] = l[l.length - 1]; l.pop(); } pool[h.kind].free.push(h); spent(h, hit ? hit.x : h.x, hit ? hit.y : h.y, hit ? hit.z : h.z); if (!hit) { seen(h, _p); fade(h.kind, _p.x, _p.y, _p.z); } else splash(KEYS[h.kind], hit.x, hit.y, hit.z, hit.nx ?? 0, hit.ny ?? 1, hit.nz ?? 0, !!hit.faded || (hit.target !== undefined && hit.target !== null && hit.target !== -1)); },
    splash,
    bounce(x, y, z, nx = 0, ny = 1, nz = 0) { // a ricochet bolt turns on a wall: its line so far stays for a moment and a new one starts here
      const g = G[8]; let best = null, d = 0.6; for (const h of pool[8].live) { const l = Math.hypot(h.vx, h.vy, h.vz) || 1, t = Math.max(0, ((x - h.x) * h.vx + (y - h.y) * h.vy + (z - h.z) * h.vz) / l), q = Math.hypot(h.x + h.vx / l * t - x, h.y + h.vy / l * t - y, h.z + h.vz / l * t - z) + t * 0.02; if (t < 20 && q < d) { d = q; best = h; } }
      if (best) { const h = best, q = 2 * (h.vx * nx + h.vy * ny + h.vz * nz); spent(h, x, y, z); h.x = h.sx = x; h.y = h.sy = y; h.z = h.sz = z; h.ox = h.oy = h.oz = 0; h.vx -= q * nx; h.vy -= q * ny; h.vz -= q * nz; }
      const X = x + nx * 0.03, Y = y + ny * 0.03, Z = z + nz * 0.03; glow.star(X, Y, Z, g.c, 0.3, 7, R(0, 9), 0.13, 0.07); glow.ring(X, Y, Z, nx, ny, nz, g.c, 0.06, 0.5, 0.13, 0.26); glow.hot(x, y, z, nx, ny, nz, g.c, 0.1, 0.45); sparks(6, X, Y, Z, nx, ny, nz, 5, 3.6, g.s, 0.005, 0.24, 10); },
    slowed(x, y, z) { // x y z = the feet of somebody frozen; call about 8 times a second
      const fl = floorAt(x, y, z), a = R(0, 6.28), c = Math.cos(a), s = Math.sin(a), L = R(0.2, 0.42); glow.ice(x + c * 0.3, fl + 0.01, z + s * 0.3, c * L * 0.5, L, s * L * 0.5, COLD, L * 0.19, R(0, 9), R(0.55, 0.8));
      const b = R(0, 6.28), r = R(0.3, 0.4); if (R(0, 1) < 0.6) spit(BIT.ice, x + Math.cos(b) * r, y + R(0.4, 1.4), z + Math.sin(b) * r, Math.cos(b) * 0.4, R(-0.2, 0.4), Math.sin(b) * 0.4, R(0.022, 0.045), any(ICE), 0.7, 5, 1.2, fl); if (R(0, 1) < 0.6) glow.smoke(x + Math.cos(b) * 0.3, y + R(0.1, 1.1), z + Math.sin(b) * 0.3, R(-0.3, 0.3), R(-0.35, 0.05), R(-0.3, 0.3), MIST, 0.12, R(0.26, 0.42), 0.36, R(0, 9), R(0.5, 0.9)); if (R(0, 1) < 0.12) ring(MARK.frost, x, fl + 0.02, z, 0, 1, 0, 0.3, 0.55, WHITE, 1.6); },
    // Somebody slides: x y z = the feet, ground = a key of DUST. Call about every 60 ms; first = the puff when it starts. Thrown up behind the shoes and left behind.
    slide(x, y, z, vx, vz, ground = 'sand', first = false) {
      const D = DUST[ground] || DUST.sand, v = Math.hypot(vx, vz) || 1, dx = vx / v, dz = vz / v, k = Math.min(1, v / 10), fl = y + 0.015;
      for (let i = 0, n = first ? count(5) : R(0, 1) < rich * D.puffs ? 1 : 0; i < n; i++) { const a = R(-0.3, 0.3), b = R(0.05, 0.5); glow.smoke(x - dx * b - dz * a, y + R(0.05, 0.12), z - dz * b + dx * a, vx * 0.3 + R(-0.7, 0.7), R(0.3, 0.9), vz * 0.3 + R(-0.7, 0.7), any(D.puff), 0.09, R(0.32, 0.54) * (first ? 1.25 : 0.65 + 0.35 * k), D.thick, R(0, 9), R(0.4, 0.7)); }
      for (let i = 0, n = first ? count(D.bits * 3) : R(0, 1) < rich ? Math.ceil(D.bits * k) : 0; i < n; i++) { const q = R(0, 1) < 0.5 ? 1 : -1, a = q * R(0.05, 0.32), s = q * R(0.3, 1.7); spit(BIT.chip, x + dx * 0.15 - dz * a, y + 0.05, z + dz * 0.15 + dx * a, vx * R(0.1, 0.5) - dz * s, R(0.7, 2.1), vz * R(0.1, 0.5) + dx * s, R(D.s0, D.s1), any(D.bit), R(0.3, 0.55), 11, 1, fl); } },
    out(x, y, z, color = 0xffc531) { const c = tint(color), fl = floorAt(x, y, z), Y = y + 0.95; // somebody is out: they break into splinters of light that rise and go
      glow.star(x, Y, z, c, 1.15, 10, R(0, 9), 0.16, 0.12); glow.ring(x, fl + 0.06, z, 0, 1, 0, c, 0.3, 2.3, 0.16, 0.5); glow.ring(x, Y, z, 0, 0, 0, WHITE, 0.25, 1.3, 0.07, 0.3); ring(MARK.dash, x, fl + 0.05, z, 0, 1, 0, 0.5, 1.15, c, 0.9);
      for (let i = 0, n = count(40); i < n; i++) { const a = R(0, 6.28), r = R(0.05, 0.32), s = R(0.4, 3.4); spit(BIT.light, x + Math.cos(a) * r, y + R(0.15, 1.7), z + Math.sin(a) * r, Math.cos(a) * s, R(0.2, 3), Math.sin(a) * s, R(0.05, 0.13), i % 3 ? c : WHITE, R(0.7, 1.7), -1.6, 2.6, fl); }
      sparks(16, x, Y, z, 0, 1, 0, 4, 6, c, 0.009, 0.45, 5); for (let i = 0; i < 3; i++) smoke(x, Y + R(-0.4, 0.3), z, 0.7, 0.9, SMOG, 0.3, R(0.6, 0.85), 0.3, R(0.5, 0.8)); },
    spawnRing(x, y, z, color = 0x18b7a6) { const c = tint(color); ring(MARK.dash, x, y + 0.05, z, 0, 1, 0, 1.4, 0.72, c, 1.1); ring(MARK.soft, x, y + 0.03, z, 0, 1, 0, 0.9, 1.1, c, 1.1); glow.ring(x, y + 0.06, z, 0, 1, 0, c, 0.3, 1.4, 0.12, 0.6);
      for (let i = 0, n = count(16); i < n; i++) { const a = (i / n) * 6.28, r = R(0.55, 0.85); spit(BIT.light, x + Math.cos(a) * r, y + 0.05, z + Math.sin(a) * r, -Math.sin(a) * 1.2, R(1.4, 4.4), Math.cos(a) * 1.2, R(0.04, 0.09), i % 3 ? c : WHITE, R(0.7, 1.2), 0.5, 1.4, y - 9); } },
    number(x, y, z, dmg, head = false) { const n = Math.max(1, Math.min(999, Math.round(dmg))), len = n > 99 ? 3 : n > 9 ? 2 : 1, s = head ? 0.27 : n >= 40 ? 0.24 : 0.185, c = head ? HOT : n >= 40 ? BIG : WHITE, X = x + R(-0.22, 0.22), Y = y + R(0, 0.2), st = (len - 1 + (head ? 1 : 0)) / 2; for (let i = 0, q = n; i < len; i++, q = (q / 10) | 0) glyph(q % 10, st - i, 0, X, Y, z, s, c); if (head) glyph(10, st - len, 0, X, Y, z, s, c); },
    crate(kind, weapon = 0) { const o = makeCrate(kind, weapon); o.userData.phase = R(0, 6); crates.push(o); return o; },
    update(dt, camera) {
      time.value += dt; const T = time.value; if (camera) { const e = camera.matrixWorld.elements; right.value.set(e[0], e[1], e[2]); up.value.set(e[4], e[5], e[6]); }
      if (bits.visible && T > bitEnd) bits.visible = false; if (marks.visible && T > markEnd) marks.visible = false; if (nums.visible && T > numEnd) nums.visible = false;
      lights(); glow.tick(dt);
      for (let k = 0; k < KN; k++) { const { m, live } = pool[k], n = live.length; for (let i = 0; i < n; i++) live[i].age += dt; if (!m) continue; m.visible = n > 0; m.count = n; if (!n) continue;
        for (let i = 0; i < n; i++) { const h = live[i], s = Math.min(1, 0.35 + h.age * 10); seen(h, _p);
          if (k === 9) _q.setFromAxisAngle(YA, h.yaw).multiply(_r.setFromAxisAngle(XA, TILT)).multiply(_r.setFromAxisAngle(YA, h.spin + h.age * SPIN)); // lies back towards the thrower, so its top shows
          else { _d.set(h.vx, h.vy, h.vz); const sp = _d.length(); if (sp > 0.01) _q.setFromUnitVectors(FWD, _d.multiplyScalar(1 / sp)); else _q.identity(); _q.multiply(k === 5 ? _r.setFromAxisAngle(XA, h.spin - h.age * 11) : _r.setFromAxisAngle(ZA, h.spin + h.age * (k === 7 ? 9 : 5))); }
          m.setMatrixAt(i, _m.compose(_p, _q, _s.setScalar(k === 5 ? s * 1.25 : s))); } m.instanceMatrix.needsUpdate = true; }
      glowT.value = T; for (let i = crates.length - 1; i >= 0; i--) { const o = crates[i]; if (!o.parent) { if (o.userData.seen) { crates[i] = crates[crates.length - 1]; crates.pop(); } continue; } o.userData.seen = true; if (!o.visible) { o.userData.pop = 0; continue; } const u = o.userData, a = T * 2.2 + u.phase, it = u.item; u.pop = Math.min(1, u.pop + dt * 2.6); const q = 1 - u.pop, s = u.pop < 1 ? 1 - q * q * q + 0.25 * Math.sin(u.pop * Math.PI) : 1; it.scale.setScalar(Math.max(0.001, s)); it.position.y = 0.1 + Math.sin(a) * 0.055; it.rotation.y = T * 0.9 + u.phase; it.rotation.z = Math.sin(a * 0.5) * 0.04; } },
    clear() { bit.a.fill(-99); mk.a.fill(-99); nu.a.fill(-99); bit.b.needsUpdate = mk.b.needsUpdate = nu.b.needsUpdate = true; bitEnd = markEnd = numEnd = 0; bits.visible = marks.visible = nums.visible = false; for (const q of pool) { while (q.live.length) { const h = q.live.pop(); h.on = false; q.free.push(h); } if (q.m) { q.m.count = 0; q.m.visible = false; } } glow.clear(); },
    dispose() { fx.clear(); scene.remove(root); bit.g.dispose(); mk.g.dispose(); nu.g.dispose(); bitM.dispose(); mkM.dispose(); nuM.dispose(); pool.forEach(q => q.m?.dispose()); glow.dispose(); crates.length = 0; },
    stats() { return { bits: N, live: pool.map(q => q.live.length), crates: crates.length }; },
  };
  const tints = new Map(), tint = h => { let c = tints.get(h); if (!c) tints.set(h, c = new THREE.Color(h)); return c; };
  return fx;
}

// ---- crates: a dark case with a lit edge in the accent of its prize, a glow on the ground and a soft pillar of light
const glowT = { value: 0 }, crateGeo = new Map(), glowMat = new Map(); let glowGeo;
const INK = 0x232a3b, CASE = 0x343c50, RIM = 0x566180, PALE = 0xdfe4ee, LIT = { rough: 0.4, metal: 2 };
function makeCrate(kind, weapon) {
  const key = kind === 'weapon' ? WEAPONS[weapon].key : kind, tint = TINT[key], M4 = THREE.Matrix4; let g = crateGeo.get(key);
  if (!g) { const deep = C(tint).multiplyScalar(0.72), S = [-1, 1], side = (pts, t, col, o) => P(board(pts, t, 0.012), col, o), list = [
      side([[-0.29, 0.07], [-0.33, 0.13], [-0.33, 0.32], [-0.27, 0.38], [0.27, 0.38], [0.33, 0.32], [0.33, 0.13], [0.29, 0.07]], 0.84, INK, { rough: 0.5, metal: 0.2 }), // the case, seen from its end
      P(chunk(0.76, 0.03, 0.46, 0.008), 0x151a26, { y: 0.385, rough: 0.9 })];
    for (const x of S) list.push(side([[-0.31, 0.055], [-0.355, 0.12], [-0.355, 0.33], [-0.285, 0.402], [0.285, 0.402], [0.355, 0.33], [0.355, 0.12], [0.31, 0.055]], 0.1, CASE, { x: x * 0.375, rough: 0.42, metal: 0.25 }), side([[-0.02, 0.15], [-0.07, 0.2], [-0.07, 0.24], [0.07, 0.24], [0.07, 0.2], [0.02, 0.15]], 0.02, PALE, { x: x * 0.428, rough: 0.4 }), P(chunk(0.022, 0.024, 0.5, 0.004), deep, { x: x * 0.375, y: 0.402, ...LIT }));
    for (const z of S) list.push(P(chunk(0.62, 0.022, 0.02, 0.004), deep, { y: 0.306, z: z * 0.332, ...LIT }), P(chunk(0.3, 0.1, 0.03, 0.01), RIM, { y: 0.19, z: z * 0.33, rough: 0.4, metal: 0.3 }), P(chunk(0.1, 0.02, 0.02, 0.004), deep, { y: 0.19, z: z * 0.343, ...LIT }));
    const put = (geo, m) => { const q = geo.clone(); q.applyMatrix4(m); list.push(q); }, at = (x, y, z) => new M4().makeTranslation(x, y, z), turnZ = r => new M4().makeRotationZ(r), size = s => new M4().makeScale(s, s, s);
    if (kind === 'ammo') { // three magazines standing in the case, with lit rounds on top
      for (const x of [-0.24, 0, 0.24]) { const lean = x * 0.35, up = x ? 0.6 : 0.66, m = at(x, up, 0).multiply(turnZ(-lean)); put(P(chunk(0.17, 0.44, 0.1, 0.018), INK, { rough: 0.45, metal: 0.3 }), m); put(P(chunk(0.182, 0.07, 0.112, 0.012), RIM, { y: -0.12, rough: 0.4, metal: 0.3 }), m); put(P(chunk(0.182, 0.05, 0.112, 0.012), PALE, { y: 0.2, rough: 0.35 }), m); put(P(chunk(0.09, 0.2, 0.116, 0.006), deep, { y: 0.03, ...LIT }), m); for (const q of [-0.04, 0.04]) put(P(pipe([[0, -0.05], [0.026, -0.05], [0.026, 0.03], [0.012, 0.075], [0, 0.08]], 8).rotateX(Math.PI / 2), 0xffc531, { x: q, y: 0.27, rough: 0.3, metal: 0.4 }), m); } }
    else if (kind === 'weapon') { const o = model(weapon), base = at(0, 0.7, 0).multiply(new M4().makeRotationY(Math.PI / 2)).multiply(new M4().makeRotationX(0.26)).multiply(size(1.3)).multiply(at(0, 0, -middle(o.body))); put(o.body, base); o.moves.forEach(q => put(q.geo, base.clone().multiply(at(...q.at)))); }
    else if (kind === 'balloon') for (const [x, z, r] of [[-0.23, 0.07, 0.22], [0.23, 0.07, -0.22], [0, -0.09, 0]]) put(grenadeModel().body, at(x, x ? 0.52 : 0.58, z).multiply(turnZ(r)).multiply(size(2)));
    else { const cy = (r0, y0, y1, col, o, r1 = r0) => P(pipe([[0, y0], [r0, y0], [r1, y1], [0, y1]], 10).rotateX(Math.PI / 2), col, o); // a clean canister with a green cross on four sides
      list.push(cy(0.2, 0.4, 0.46, CASE, { rough: 0.4, metal: 0.3 }), cy(0.175, 0.46, 0.92, 0xf4f7fb, { rough: 0.3 }), cy(0.2, 0.92, 0.96, CASE, { rough: 0.4, metal: 0.3 }), cy(0.17, 0.96, 1.03, CASE, { rough: 0.4, metal: 0.3 }, 0.12), P(chunk(0.2, 0.035, 0.05, 0.01), RIM, { y: 1.09, rough: 0.4 }), ...S.map(x => P(chunk(0.03, 0.09, 0.05, 0.008), RIM, { x: x * 0.085, y: 1.05, rough: 0.4 })), cy(0.181, 0.478, 0.496, deep, LIT), cy(0.181, 0.884, 0.902, deep, LIT));
      for (let i = 0; i < 4; i++) for (const w of S) { const q = P(w > 0 ? chunk(0.19, 0.06, 0.02, 0.004) : chunk(0.06, 0.19, 0.02, 0.004), deep, { z: 0.172, y: 0.69, ...LIT }); list.push(q.rotateY(i * Math.PI / 2)); } }
    crateGeo.set(key, g = merge(list)); }
  glowGeo ||= (() => { const c = new THREE.CylinderGeometry(0.8, 0.62, 1.7, 20, 1, true).translate(0, 0.86, 0), f = new THREE.CircleGeometry(1.05, 24).rotateX(-Math.PI / 2).translate(0, 0.04, 0); { const p = c.attributes.position, a = new Float32Array(p.count); for (let i = 0; i < p.count; i++) a[i] = p.getY(i) > 0.8 ? 0 : 0.34; c.setAttribute('a', new THREE.BufferAttribute(a, 1)); } { const p = f.attributes.position, a = new Float32Array(p.count); for (let i = 0; i < p.count; i++) a[i] = Math.hypot(p.getX(i), p.getZ(i)) < 0.1 ? 0.9 : 0; f.setAttribute('a', new THREE.BufferAttribute(a, 1)); } return merge([c, f]); })();
  let gm = glowMat.get(tint); if (!gm) glowMat.set(tint, gm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: glowT, c: { value: new THREE.Color(tint).lerp(new THREE.Color(0xffffff), 0.22) } }, vertexShader: 'attribute float a; varying float v; uniform float t; void main(){ v=a*(.85+.15*sin(t*2.6)); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying float v; uniform vec3 c; void main(){ gl_FragColor=vec4(c,v);\n' + TONE + '}' }));
  const o = new THREE.Group(), item = new THREE.Mesh(g, toyMaterial()), glow = new THREE.Mesh(glowGeo, gm); item.castShadow = true; glow.renderOrder = 2; o.name = 'crate:' + key; o.add(item, glow); o.userData = { item, pop: 1, phase: 0, seen: false, tint }; return o;
}
// the middle of a model along z, to lay it down centred over its case
function middle(geo) { geo.computeBoundingBox(); return (geo.boundingBox.min.z + geo.boundingBox.max.z) / 2; }
