// Everything that flies, splashes, pops and glows in war mode. The bits move on the graphics card: a burst writes its
// numbers once and costs nothing afterwards. All pools are fixed, so nothing is allocated while playing.
import * as THREE from 'three';
import { WEAPONS, BALLOON } from '../../shared/battle/config.js';
import { flying, model, balloonGeo, TINT } from './arms/models.js';
import { flyingMore, bubbleMaterial } from './arms/flying-more.js';
import { P, merge, toyMaterial, chunk, turn, rod } from './arms/parts.js';
import { createGlow } from './arms/glow.js';
import { bitsTexture, marksTexture, numsTexture, BIT, MARK } from './arms/atlas.js';
import { PAL } from '../world/core/palette.js';
import { SUN_DIR } from '../world/core/sky.js';
export const KIND = { pistol: 0, sniper: 1, tomato: 2, confetti: 3, pillow: 4, balloon: 5, rifle: 6, syrup: 7, ball: 8, slipper: 9, bubble: 10 }; // weapon id 5 to 9 = pool id + 1
const KEYS = Object.keys(KIND), PAPER = [0xff5fa8, 0xffc531, 0x8a6cff, 0x18c7b4, 0xff9130, 0x2d7ff9].map(c => new THREE.Color(c)), C = h => new THREE.Color(h);
const WATER = [C(0x3cc4ff), C(0x8fe4ff), C(0x1f97ee)], PULP = [C(0xff6034), C(0xff8a4a), C(0xf04a2a)], WHITE = C(0xffffff), CREAM = C(0xfff6e6), DUST = C(0xe9d9b8), GOLD = C(0xffc531), BLUE = C(0x2f9bff), FEATH = [C(0xffffff), C(0xffffff), C(0xcfc4ff)], FLASH = [C(0xc9f1ff), C(0xfff0c4), C(0xffd0b0), C(0xffe0f0), C(0xffffff), C(0xc9f1ff), C(0xfff0d0), C(0xf0c890), C(0xffffff), C(0xfff3d6), C(0xe6f8ff)];
const SYRUP = [C(0x6a2807), C(0x8a390c), C(0x4e1c05), C(0xa84f12)], SOAP = [C(0xffb3dc), C(0xa8ecff), C(0xfff3b0), C(0xc9baff), C(0xffffff)], SOLE = C(0x1fa8f0), CORAL = C(0xff6b57);
const TINTS = { syrup: 0x8a4312, ball: 0x12a86b, slipper: 0x1fa8f0, bubble: 0xc39bff, ...TINT };
const GAP = [0, 0, 0.55, 1.1, 0.8, 0.5, 0, 0.42, 0.9, 0.6, 1.3], SHADE = [0, 0, 1, 0, 1, 1, 0, 1, 1, 1, 0]; // metres between two bits of a trail; who throws a shadow
// The guns, by pool: glow colour, spark colour (never red: a hit is light, not blood), bolt length and half width, flash and flame size,
// where the drawn barrel ends seen from the point the rules shoot from [right, up, forward], size of the hole in a wall.
const GUNS = { 0: { c: C(TINT.pistol), s: C(0x8fe9ff), len: 2.6, w: 0.017, star: 0.14, flame: 0.42, off: [-0.155, -0.2, 0.36], hole: 0.1, n: 9 }, 6: { c: C(TINT.rifle), s: C(0xffb060), len: 3.4, w: 0.016, star: 0.16, flame: 0.56, off: [-0.158, -0.26, 0.69], hole: 0.095, n: 7 }, 1: { c: C(TINT.sniper), s: C(0xffe08a), len: 6, w: 0.024, star: 0.27, flame: 1.05, off: [-0.157, -0.22, 0.98], hole: 0.19, n: 18, trail: 0.8 } };
const EMBER = C(0xff7a1e), SMOG = C(0xe9edf4), STONE = [C(0xd8cfc0), C(0xa79f97), C(0x6f6a70)];
const TONE = '#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
const quad = (n, floats, parts) => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const a = new Float32Array(n * floats), b = new THREE.InstancedInterleavedBuffer(a, floats); b.setUsage(THREE.DynamicDrawUsage); let o = 0; for (const [k, s] of parts) { g.setAttribute(k, new THREE.InterleavedBufferAttribute(b, s, o)); o += s; } g.instanceCount = n; return { g, a, b }; };

export function createFx(scene, { quality = 'high', groundAt = null } = {}) {
  const root = new THREE.Group(); root.name = 'war-fx'; scene.add(root);
  const rich = quality === 'low' ? 0.5 : quality === 'medium' ? 0.75 : 1, N = quality === 'low' ? 420 : 900, time = { value: 0 }, right = { value: new THREE.Vector3(1, 0, 0) }, up = { value: new THREE.Vector3(0, 1, 0) };
  const floorAt = (x, y, z) => { if (!groundAt) return 0; const g = groundAt(x, z), v = typeof g === 'number' ? g : g.y; return v > y + 0.4 ? y - 0.02 : v; };
  let seed = 7; const R = (a, b) => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return a + (b - a) * ((seed >>> 0) / 4294967296); }, any = l => l[(R(0, l.length)) | 0], count = n => Math.max(1, Math.round(n * rich));
  const add = (g, m, order) => { const q = new THREE.Mesh(g, m); q.frustumCulled = false; q.renderOrder = order; q.visible = false; root.add(q); return q; };

  // ---- bits: drops and puffs are round billboards shaded like balls; paper, stars, seeds and feathers are tumbling cards
  const bit = quad(N, 18, [['aPos', 4], ['aVel', 4], ['aCol', 4], ['aPhy', 4], ['aCell', 2]]); bit.a.fill(-99);
  const bitM = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { t: time, map: { value: bitsTexture() }, sun: { value: SUN_DIR } },
    vertexShader: `attribute vec4 aPos,aVel,aCol,aPhy; attribute vec2 aCell; uniform float t; uniform vec3 sun; varying vec2 u; varying vec3 c; varying float b,k; varying vec3 S;
      mat3 rot(vec3 a,float g){float s=sin(g),q=cos(g),o=1.-q;return mat3(o*a.x*a.x+q,o*a.x*a.y+a.z*s,o*a.x*a.z-a.y*s,o*a.x*a.y-a.z*s,o*a.y*a.y+q,o*a.y*a.z+a.x*s,o*a.x*a.z+a.y*s,o*a.y*a.z-a.x*s,o*a.z*a.z+q);}
      void main(){ float age=t-aPos.w, life=aVel.w, f=age/life; if(age<0.||f>=1.||life<=0.){gl_Position=vec4(2.,2.,2.,1.);return;}
      float g=aPhy.x,d=aPhy.y,e=exp(-d*age),h=(1.-e)/d; vec3 v=aVel.xyz*e; vec3 p=aPos.xyz+aVel.xyz*h; float vt=g/d; p.y-=vt*(age-h); v.y-=vt*(1.-e);
      float s=aCol.w,fl=aPhy.w+.03; bool land=p.y<fl; if(land){p.y=fl; v=vec3(0.);} b=aCell.x<0.?1.:0.; k=aCell.y>1.5?0.:1.; S=normalize((viewMatrix*vec4(sun,0.)).xyz); c=aCol.rgb;
      vec4 q;
      if(b>.5){ float grow=aCell.y>1.5?(.45+.55*min(1.,f*7.)):1.; s*=grow*(1.-f*f*f); if(land&&aCell.y<1.5) s*=max(0.,1.-f)*.8; q=modelViewMatrix*vec4(p,1.); vec2 a=(viewMatrix*vec4(v,0.)).xy; float sp=length(a); vec2 y=sp>.01?a/sp:vec2(0.,1.); float st=aCell.y>1.5?1.:1.+min(1.1,sp*.09); q.xy+=(vec2(y.y,-y.x)*position.x/sqrt(st)+y*position.y*st)*s; u=position.xy; S.xy=vec2(dot(S.xy,vec2(y.y,-y.x)),dot(S.xy,y)); }
      else { s*=min(1.,age*14.)*(1.-smoothstep(.8,1.,f)); vec3 ax=normalize(vec3(sin(aPhy.z*3.1),cos(aPhy.z*5.3),sin(aPhy.z*7.7+1.)));
        vec3 l=position*s; vec3 nn; if(land){ float w=aPhy.z; l=vec3(l.x*cos(w)-l.y*sin(w),0.,l.x*sin(w)+l.y*cos(w)); nn=vec3(0.,1.,0.);} else { float an=aPhy.z+age*(aCell.y+3.)*(mod(aPhy.z,2.)>1.?1.:-1.); mat3 M=rot(ax,an); l=M*l; nn=M*vec3(0.,0.,1.); p.x+=sin(age*4.+aPhy.z)*.06*d; }
        k=.80+.32*abs(dot(nn,sun)); q=modelViewMatrix*vec4(p+l,1.); float i=aCell.x; u=(vec2(mod(i,4.),3.-floor(i/4.))+position.xy*.47+.5)/4.; }
      gl_Position=projectionMatrix*q; }`,
    fragmentShader: `uniform sampler2D map; varying vec2 u; varying vec3 c; varying float b,k; varying vec3 S;
      void main(){ vec3 o; if(b>.5){ float r=dot(u,u); if(r>1.) discard; vec3 n=vec3(u,sqrt(1.-r)); float l=dot(n,S)*.5+.5; o=c*mix(.70+.36*l,.62+.5*l,k)+k*pow(max(0.,dot(n,normalize(S+vec3(0.,0.,1.)))),36.)*.55; } else { vec4 m=texture2D(map,u); if(m.a<.5) discard; o=m.rgb*c*k; }
      gl_FragColor=vec4(o,1.);
      ${TONE}}` });
  const bits = add(bit.g, bitM, 1); let bi = 0, bitEnd = 0;
  // cell: -1 drop, -2 puff, otherwise a picture. grav, drag: how it falls
  const spit = (cell, x, y, z, vx, vy, vz, size, col, life, grav, drag, floor) => { const a = bit.a, o = bi * 18; bi = (bi + 1) % N; const ph = R(0, 6.28);
    a[o] = x; a[o + 1] = y; a[o + 2] = z; a[o + 3] = time.value; a[o + 4] = vx; a[o + 5] = vy; a[o + 6] = vz; a[o + 7] = life; a[o + 8] = col.r; a[o + 9] = col.g; a[o + 10] = col.b; a[o + 11] = size; a[o + 12] = grav; a[o + 13] = Math.max(0.05, drag); a[o + 14] = ph; a[o + 15] = floor; a[o + 16] = cell < 0 ? -1 : cell; a[o + 17] = cell === -2 ? 2 : cell === -1 ? 1 : R(2, 8);
    bit.b.needsUpdate = true; if (time.value + life > bitEnd) bitEnd = time.value + life; bits.visible = true; };

  // ---- marks on walls and ground (40) and quick rings (24), all in one go
  const D = 40, MR = 24, HB = quality === 'low' ? 24 : 48, mk = quad(D + MR + HB, 18, [['aPos', 4], ['aU', 4], ['aN', 4], ['aCol', 4], ['aA', 2]]); mk.a.fill(-99);
  const mkM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, uniforms: { t: time, map: { value: marksTexture() } },
    vertexShader: `attribute vec4 aPos,aU,aN,aCol; attribute vec2 aA; uniform float t; varying vec2 u; varying vec4 c;
      void main(){ float age=t-aPos.w,life=aA.x,f=age/life; if(age<0.||f>=1.||life<=0.){gl_Position=vec4(2.,2.,2.,1.);return;} float s;
      if(aA.y<-.5){ s=aU.w; c=vec4(aCol.rgb,1.-smoothstep(.75,1.,f)); } else if(aA.y<.001){ float q=min(1.,age*9.); s=aU.w*(q*(1.+.35*sin(q*3.14159))); c=vec4(aCol.rgb,1.-smoothstep(.7,1.,f)); } else { s=mix(aU.w,aA.y,1.-(1.-f)*(1.-f)); c=vec4(aCol.rgb,.95*(1.-f*f*f)); }
      vec3 n=aN.xyz,U=aU.xyz,V=cross(n,U); gl_Position=projectionMatrix*viewMatrix*vec4(aPos.xyz+(U*position.x+V*position.y)*s+n*.015,1.); float i=aN.w; u=(vec2(mod(i,4.),3.-floor(i/4.))+position.xy*.49+.5)/4.; }`,
    fragmentShader: `uniform sampler2D map; varying vec2 u; varying vec4 c; void main(){ vec4 m=texture2D(map,u); float a=m.a*c.a; if(a<.01) discard; gl_FragColor=vec4(m.rgb*c.rgb*.97,a);
      ${TONE}}` });
  const marks = add(mk.g, mkM, 3); let di = 0, ri = 0, hi = 0, markEnd = 0;
  const mark = (slot, cell, x, y, z, nx, ny, nz, turnBy, s0, s1, col, life) => { let ux = ny > 0.7 || ny < -0.7 ? 1 : nz, uy = 0, uz = ny > 0.7 || ny < -0.7 ? 0 : -nx; const d = ux * nx + uz * nz; ux -= nx * d; uy -= ny * d; uz -= nz * d; let l = Math.hypot(ux, uy, uz) || 1; ux /= l; uy /= l; uz /= l; const vx = ny * uz - nz * uy, vy = nz * ux - nx * uz, vz = nx * uy - ny * ux, c = Math.cos(turnBy), s = Math.sin(turnBy), a = mk.a, o = slot * 18;
    a[o] = x; a[o + 1] = y; a[o + 2] = z; a[o + 3] = time.value; a[o + 4] = ux * c + vx * s; a[o + 5] = uy * c + vy * s; a[o + 6] = uz * c + vz * s; a[o + 7] = s0; a[o + 8] = nx; a[o + 9] = ny; a[o + 10] = nz; a[o + 11] = cell; a[o + 12] = col.r; a[o + 13] = col.g; a[o + 14] = col.b; a[o + 15] = 1; a[o + 16] = life; a[o + 17] = s1; mk.b.needsUpdate = true; if (time.value + life > markEnd) markEnd = time.value + life; marks.visible = true; };
  const decal = (cell, x, y, z, nx, ny, nz, size, life) => { mark(di, cell, x + nx * 0.004 * (di % 8), y + ny * 0.004 * (di % 8), z + nz * 0.004 * (di % 8), nx, ny, nz, R(0, 6.28), size, 0, WHITE, life); di = (di + 1) % D; };
  const hole = (cell, x, y, z, nx, ny, nz, size, life) => { const o = 0.002 * (hi % 9); mark(D + MR + hi, cell, x + nx * o, y + ny * o, z + nz * o, nx, ny, nz, R(0, 6.28), size, -1, WHITE, life); hi = (hi + 1) % HB; }; // bullet holes have their own places, so a rifle never wipes the splashes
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

  // ---- things in flight, one instanced mesh per kind, filled up to the ones alive
  const CAP = [40, 12, 16, 72, 16, 16, 64, 20, 24, 16, 64], soapM = bubbleMaterial(time), KN = CAP.length, pool = [...flying(), ...flyingMore()].map((g, i) => { const m = g && new THREE.InstancedMesh(g, i === 10 ? soapM : toyMaterial(), CAP[i]); if (m) { if (i === 10) m.renderOrder = 4; m.frustumCulled = false; m.count = 0; m.visible = false; m.castShadow = !!SHADE[i]; if (i === 3) m.setColorAt(0, WHITE); m.name = 'fly:' + KEYS[i]; root.add(m); } return { m, live: [], free: Array.from({ length: CAP[i] }, () => ({ kind: i, on: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, age: 0, trail: 0, spin: 0, col: 0, size: 1, yaw: 0, jolt: 9, sx: 0, sy: 0, sz: 0, ox: 0, oy: 0, oz: 0 })) }; });
  // ---- guns: nothing but light in the air. A bolt leaves the drawn barrel and slides onto the true path within a few metres.
  const glow = createGlow(time, 96, quality === 'low' ? 150 : 320); root.add(glow.mesh);
  const slide = (h, d) => Math.max(0, 1 - d / 9);
  const flash = (G, k, h, tip) => { const l = Math.hypot(h.vx, h.vy, h.vz) || 1, dx = h.vx / l, dy = h.vy / l, dz = h.vz / l, q = Math.hypot(dx, dz) || 1, rx = -dz / q, rz = dx / q, [a, b, f0] = G.off; let f = f0; h.ox = rx * a - dx * dy / q * b; h.oy = q * b; h.oz = rz * a - dz * dy / q * b; if (tip) { const ex = tip.x - h.x, ey = tip.y - h.y, ez = tip.z - h.z; f = ex * dx + ey * dy + ez * dz; h.ox = ex - dx * f; h.oy = ey - dy * f; h.oz = ez - dz * f; } h.sx = h.x + dx * f; h.sy = h.y + dy * f; h.sz = h.z + dz * f; const x = h.sx + h.ox, y = h.sy + h.oy, z = h.sz + h.oz, big = k === 1, e = 0.05;
    glow.flame(x, y, z, dx * G.flame, dy * G.flame, dz * G.flame, G.c, G.flame * 0.34, R(0, 9), e); glow.star(x, y, z, G.c, G.star * R(0.9, 1.15), big ? 8 : 6, R(0, 9), 0.2, e);
    for (let i = 0, n = big ? count(5) : 1; i < n; i++) glow.spark(x, y, z, dx * R(5, 11) + R(-2.4, 2.4), dy * R(5, 11) + R(-1.6, 2.4), dz * R(5, 11) + R(-2.4, 2.4), G.s, 0.006, R(0.08, 0.16), 6, 5, 0.02);
    for (let i = 0, n = big ? count(4) : 1; i < n; i++) glow.smoke(x + dx * i * 0.12, y + dy * i * 0.12, z + dz * i * 0.12, dx * R(0.6, 1.8) + R(-0.3, 0.3), R(0.25, 0.6), dz * R(0.6, 1.8) + R(-0.3, 0.3), SMOG, 0.035, big ? R(0.2, 0.34) : 0.13, big ? 0.42 : 0.28, R(0, 9), big ? R(0.5, 0.8) : 0.36); };
  const back = (h, G, L, x, y, z, out) => { const d = Math.hypot(x - h.sx, y - h.sy, z - h.sz), t = Math.max(0, d - L), q = d > 0 ? t / d : 0, k = 1 - t / 9 > 0 ? 1 - t / 9 : 0; out.set(h.sx + (x - h.sx) * q + h.ox * k, h.sy + (y - h.sy) * q + h.oy * k, h.sz + (z - h.sz) * q + h.oz * k); return d; };
  const bolts = () => { glow.begin(); for (const k in GUNS) { const G = GUNS[k]; for (const h of pool[k].live) { if ((h.x - h.sx) * h.vx + (h.y - h.sy) * h.vy + (h.z - h.sz) * h.vz <= 0) continue; const d = back(h, G, G.len, h.x, h.y, h.z, _p), s = slide(h, d), x = h.x + h.ox * s, y = h.y + h.oy * s, z = h.z + h.oz * s; if (G.trail) glow.bolt(h.sx + h.ox, h.sy + h.oy, h.sz + h.oz, x, y, z, G.c, 0.011, 0.75); glow.bolt(_p.x, _p.y, _p.z, x, y, z, G.c, G.w); } } glow.done(); };
  // the bolt stays for a blink after it is over, so a shot at arm's length is seen too
  const spent = (h, x, y, z) => { const G = GUNS[h.kind]; if ((x - h.sx) * h.vx + (y - h.sy) * h.vy + (z - h.sz) * h.vz <= 0) return; back(h, G, G.len, x, y, z, _p); glow.streak(_p.x, _p.y, _p.z, x, y, z, G.c, G.w, 0.045); if (G.trail) glow.trail(h.sx + h.ox, h.sy + h.oy, h.sz + h.oz, x, y, z, G.c, 0.011, 0.75, G.trail); };
  const strike = (k, x, y, z, nx, ny, nz, body, fl) => { const G = GUNS[k], big = k === 1, X = x + nx * 0.03, Y = y + ny * 0.03, Z = z + nz * 0.03, v = big ? 1.5 : 1;
    if (body) { glow.star(X, Y, Z, G.s, big ? 0.42 : 0.24, big ? 8 : 6, R(0, 9), 0.14, 0.07); for (let i = 0, n = count(big ? 10 : 5); i < n; i++) glow.spark(X, Y, Z, (nx * 2.4 + R(-4, 4)) * v, (ny * 2.4 + R(-2.4, 4.4)) * v, (nz * 2.4 + R(-4, 4)) * v, i % 2 ? G.s : WHITE, big ? 0.008 : 0.006, R(0.1, 0.2), 8, 5, 0.035); if (big) ring(MARK.thin, X, Y, Z, nx, ny, nz, 0.1, 0.62, G.s, 0.2); return; }
    glow.star(X, Y, Z, G.s, big ? 0.36 : 0.21, big ? 8 : 5, R(0, 9), 0.16, 0.05); glow.hot(x, y, z, nx, ny, nz, EMBER, G.hole * 1.15, big ? 0.8 : 0.4); hole(big ? MARK.scorch : MARK.bullet, x, y, z, nx, ny, nz, G.hole * R(0.9, 1.15) * 1.6, big ? 9 : 6); ring(MARK.thin, X, Y, Z, nx, ny, nz, 0.05, big ? 0.62 : 0.27, G.s, big ? 0.22 : 0.15);
    for (let i = 0, n = count(G.n); i < n; i++) glow.spark(X, Y, Z, (nx * R(2, 7) + R(-3.4, 3.4)) * v, (ny * R(2, 7) + R(-2.4, 3.8)) * v, (nz * R(2, 7) + R(-3.4, 3.4)) * v, i % 3 ? G.s : WHITE, big ? 0.0065 : 0.0045, R(0.12, big ? 0.42 : 0.28), 16, 3, 0.04);
    for (let i = 0, n = count(big ? 9 : 3); i < n; i++) spit(BIT.chip, X, Y, Z, (nx * R(1, 3) + R(-1.6, 1.6)) * v, (ny * R(1, 3) + R(0, 2.6)) * v, (nz * R(1, 3) + R(-1.6, 1.6)) * v, big ? R(0.025, 0.055) : R(0.018, 0.034), any(STONE), R(0.4, 0.75), 15, 0.8, fl);
    for (let i = 0, n = big ? 3 : 1; i < n; i++) glow.smoke(X, Y, Z, nx * R(0.6, 1.6) + R(-0.3, 0.3), ny * R(0.6, 1.6) + R(0.1, 0.5), nz * R(0.6, 1.6) + R(-0.3, 0.3), SMOG, 0.05, big ? R(0.26, 0.4) : 0.17, big ? 0.36 : 0.24, R(0, 9), big ? R(0.5, 0.85) : 0.38); };
  const _p = new THREE.Vector3(), _d = new THREE.Vector3(), _q = new THREE.Quaternion(), _r = new THREE.Quaternion(), _s = new THREE.Vector3(), _m = new THREE.Matrix4(), FWD = new THREE.Vector3(0, 0, -1), XA = new THREE.Vector3(1, 0, 0), YA = new THREE.Vector3(0, 1, 0), ZA = new THREE.Vector3(0, 0, 1), crates = [];
  const kindOf = w => (typeof w === 'string' ? KIND[w] : w === BALLOON.id ? 5 : w > 4 ? w + 1 : w), last = new Float32Array(KN).fill(-9), lastFrom = new Array(KN).fill(null);
  const puff = (k, x, y, z, dx, dy, dz) => { const f = -999;
    for (let i = 0, n = count(k === 10 ? 1 : k === 2 || k === 8 ? 8 : 5); i < n; i++) spit(-2, x, y, z, dx * R(1, 4) + R(-1, 1), dy * R(1, 4) + R(-0.4, 1.3), dz * R(1, 4) + R(-1, 1), (k === 10 ? 0.05 : k === 9 ? 0.09 : k === 8 ? 0.2 : 0.15) * R(0.7, 1.3), FLASH[k], R(0.18, 0.42), -1.5, 5, f);
    if (k === 3) for (let i = 0, n = count(16); i < n; i++) spit(i % 5 ? BIT.paper : BIT.curl, x, y, z, dx * R(2, 11) + R(-2, 2), dy * R(2, 11) + R(-1, 2.4), dz * R(2, 11) + R(-2, 2), R(0.045, 0.085), any(PAPER), R(0.7, 1.3), 6, 3, f);
    if (k === 2) for (let i = 0; i < 4; i++) spit(BIT.seed, x, y, z, dx * R(3, 7) + R(-1, 1), dy * 5 + R(0, 2), dz * R(3, 7) + R(-1, 1), 0.035, WHITE, 0.7, 14, 1, f);
    if (k === 4) for (let i = 0, n = count(4); i < n; i++) spit(BIT.feather, x, y, z, dx * R(1, 4) + R(-1, 1), R(0, 2), dz * R(1, 4) + R(-1, 1), R(0.07, 0.11), any(FEATH), R(0.9, 1.6), 3, 3, f);
    if (k === 7) for (let i = 0, n = count(7); i < n; i++) spit(-1, x, y, z, dx * R(3, 8) + R(-1.3, 1.3), dy * 6 + R(-0.4, 1.8), dz * R(3, 8) + R(-1.3, 1.3), R(0.03, 0.06), any(SYRUP), R(0.4, 0.7), 14, 1, f);
    if (k === 8) ring(MARK.ring, x + dx * 0.2, y + dy * 0.2, z + dz * 0.2, dx, dy, dz, 0.15, 0.75, WHITE, 0.26);
    if (k === 9) for (let i = 0; i < 3; i++) spit(BIT.star, x, y, z, dx * R(1, 3) + R(-1.4, 1.4), R(0.4, 2.2), dz * R(1, 3) + R(-1.4, 1.4), R(0.05, 0.08), i ? GOLD : WHITE, R(0.4, 0.6), 4, 2, f);
    if (k === 10) for (let i = 0; i < 2; i++) spit(BIT.bub, x, y, z, dx * R(1, 4) + R(-0.7, 0.7), R(0.1, 1), dz * R(1, 4) + R(-0.7, 0.7), R(0.03, 0.055), any(SOAP), R(0.5, 0.9), -0.6, 2, f); };
  // a thing that ran out of breath in the air
  const fade = (k, x, y, z) => { if (GUNS[k]) return; if (k === 10) return pop(x, y, z, 7, -999); if (k > 6) for (let i = 0; i < 4; i++) spit(-2, x, y, z, R(-1.4, 1.4), R(-0.6, 1.4), R(-1.4, 1.4), R(0.08, 0.15), k === 7 ? SYRUP[3] : WHITE, R(0.25, 0.4), -1, 4, -999); };
  // the skin of a bubble breaks: drops fly out from where it was, a thin ring that faces the camera, one sparkle
  const pop = (x, y, z, n, fl) => { const e = right.value, q = up.value; ring(MARK.soap, x, y, z, e.y * q.z - e.z * q.y, e.z * q.x - e.x * q.z, e.x * q.y - e.y * q.x, 0.24, 0.52, WHITE, 0.24); for (let i = 0, m = count(n); i < m; i++) { const a = (i / m) * 6.283 + R(-0.2, 0.2), c = Math.cos(a), s = Math.sin(a), v = R(2, 3.4); spit(-1, x + (e.x * c + q.x * s) * 0.26, y + (e.y * c + q.y * s) * 0.26, z + (e.z * c + q.z * s) * 0.26, (e.x * c + q.x * s) * v, (e.y * c + q.y * s) * v + 0.4, (e.z * c + q.z * s) * v, R(0.022, 0.045), any(SOAP), R(0.3, 0.55), 7, 3, fl); } spit(BIT.glint, x, y, z, 0, 0.3, 0, 0.17, WHITE, 0.26, 0, 1, fl); };
  const drops = (x, y, z, nx, ny, nz, n, sp, big, fl) => { for (let i = 0, m = count(n); i < m; i++) spit(-1, x, y, z, nx * sp * R(0.2, 1) + R(-sp, sp) * 0.75, ny * sp * R(0.2, 1) + R(0, sp) * 0.7, nz * sp * R(0.2, 1) + R(-sp, sp) * 0.75, R(0.3, 1) * big, any(WATER), R(0.45, 0.95), 15, 0.8, fl); };

  function splash(kind, x, y, z, nx = 0, ny = 1, nz = 0, body = false) {
    const k = kindOf(kind), fl = floorAt(x, y, z), X = x + nx * 0.05, Y = y + ny * 0.05, Z = z + nz * 0.05;
    if (GUNS[k]) strike(k, x, y, z, nx, ny, nz, body, fl);
    else if (k === 2) { ring(MARK.ring, X, Y, Z, nx, ny, nz, 0.3, 2.1, GOLD, 0.36);
      for (let i = 0, n = count(18); i < n; i++) spit(i % 3 ? -1 : BIT.pulp, X, Y, Z, nx * 3 + R(-5, 5), ny * 3 + R(0.5, 5.5), nz * 3 + R(-5, 5), i % 3 ? R(0.05, 0.12) : R(0.1, 0.17), i % 3 ? any(PULP) : WHITE, R(0.6, 1.1), 15, 0.9, fl);
      for (let i = 0, n = count(14); i < n; i++) spit(BIT.seed, X, Y, Z, nx * 3 + R(-5, 5), ny * 3 + R(1, 6), nz * 3 + R(-5, 5), R(0.05, 0.075), WHITE, R(0.8, 1.4), 14, 0.9, fl);
      for (let i = 0, n = count(8); i < n; i++) spit(BIT.skin, X, Y, Z, nx * 2 + R(-3.5, 3.5), ny * 2 + R(1.5, 5), nz * 2 + R(-3.5, 3.5), R(0.12, 0.19), WHITE, R(0.9, 1.5), 9, 1.6, fl);
      spit(BIT.leaf, X, Y, Z, nx * 2 + R(-1, 1), 5.5, nz * 2 + R(-1, 1), 0.2, WHITE, 1.6, 7, 1.6, fl); if (!body) decal(R(0, 1) < 0.5 ? MARK.tomato : MARK.tomato2, x, y, z, nx, ny, nz, R(0.85, 1.05), 9); }
    else if (k === 3) { for (let i = 0, n = count(5); i < n; i++) spit(i % 4 ? BIT.paper : BIT.curl, X, Y, Z, nx * 2 + R(-2, 2), ny * 2 + R(0.5, 3), nz * 2 + R(-2, 2), R(0.05, 0.09), any(PAPER), R(0.8, 1.6), 4, 2.6, fl); if (!body && R(0, 1) < 0.45) decal(MARK.confetti, x, y, z, nx, ny, nz, R(0.35, 0.5), 5); }
    else if (k === 4) { ring(MARK.ring, X, Y, Z, nx, ny, nz, 0.2, 1.3, CREAM, 0.34); for (let i = 0, n = count(6); i < n; i++) spit(-2, X, Y, Z, nx * 2 + R(-3, 3), ny * 2 + R(0, 2), nz * 2 + R(-3, 3), R(0.12, 0.24), WHITE, R(0.3, 0.55), -1, 5, fl);
      for (let i = 0, n = count(20); i < n; i++) spit(BIT.feather, X, Y, Z, nx * 3 + R(-4, 4), ny * 3 + R(1, 5.5), nz * 3 + R(-4, 4), R(0.09, 0.17), any(FEATH), R(1.6, 2.8), 2.6, 2.6, fl); if (!body) decal(MARK.feather, x, y, z, nx, ny, nz, 0.7, 6); }
    else if (k === 7) { ring(MARK.ring, X, Y, Z, nx, ny, nz, 0.25, 1.9, SYRUP[3], 0.36); for (let i = 0, n = count(30); i < n; i++) { const s = i % 4 ? 1 : 0.45; spit(-1, X, Y, Z, (nx * 2.4 + R(-4, 4)) * s, (ny * 2.4 + R(0.6, 5)) * s, (nz * 2.4 + R(-4, 4)) * s, i % 4 ? R(0.045, 0.1) : R(0.11, 0.17), any(SYRUP), R(0.6, 1.15), 13, 1, fl); } for (let i = 0; i < 3; i++) spit(BIT.glint, X, Y, Z, nx + R(-2, 2), ny + R(1, 3), nz + R(-2, 2), R(0.08, 0.13), GOLD, 0.45, 3, 2, fl); if (!body) decal(MARK.syrup, x, y, z, nx, ny, nz, R(0.95, 1.15), 8); else decal(MARK.syrup, x, fl + 0.01, z, 0, 1, 0, R(0.5, 0.65), 5); }
    else if (k === 8) { ring(MARK.burst, X, Y, Z, nx, ny, nz, 0.2, 0.75, body ? GOLD : CREAM, 0.24); ring(MARK.ring, X, Y, Z, nx, ny, nz, 0.25, 1.25, WHITE, 0.32); for (let i = 0, n = count(8); i < n; i++) spit(-2, X, Y, Z, nx * 1.6 + R(-3, 3), ny * 1.6 + R(-0.4, 2), nz * 1.6 + R(-3, 3), R(0.1, 0.2), i % 2 ? WHITE : DUST, R(0.28, 0.5), -1, 5, fl); if (body) for (let i = 0, n = count(8); i < n; i++) spit(BIT.star, X, Y, Z, R(-3.6, 3.6), R(1.5, 5), R(-3.6, 3.6), R(0.09, 0.15), i % 3 ? GOLD : WHITE, R(0.6, 1), 8, 1.4, fl); else decal(MARK.ball, x, y, z, nx, ny, nz, 0.26, 4); }
    else if (k === 9) { ring(MARK.burst, X, Y, Z, nx, ny, nz, 0.18, 0.8, body ? GOLD : CREAM, 0.26); ring(MARK.dash, X, Y, Z, nx, ny, nz, 0.2, 0.95, WHITE, 0.34); for (let i = 0; i < 5; i++) spit(-2, X, Y, Z, nx * 1.6 + R(-2.4, 2.4), ny * 1.6 + R(0, 2), nz * 1.6 + R(-2.4, 2.4), R(0.08, 0.15), i % 2 ? WHITE : DUST, R(0.26, 0.45), -1, 5, fl); for (let i = 0, n = count(body ? 9 : 4); i < n; i++) spit(BIT.star, X, Y, Z, nx * 2 + R(-3, 3), ny * 2 + R(1.4, 4.6), nz * 2 + R(-3, 3), R(0.08, 0.14), i % 3 === 0 ? SOLE : i % 3 === 1 ? GOLD : CORAL, R(0.6, 1), 8, 1.4, fl); if (!body) decal(MARK.sole, x, y, z, nx, ny, nz, 0.32, 6); }
    else if (k === 10) { pop(X + nx * 0.2, Y + ny * 0.2, Z + nz * 0.2, 12, fl); for (let i = 0; i < 3; i++) spit(BIT.bub, X, Y, Z, nx + R(-1, 1), ny + R(0.6, 2), nz + R(-1, 1), R(0.04, 0.08), any(SOAP), R(0.6, 1.1), -0.8, 2, fl); if (!body && R(0, 1) < 0.5) ring(MARK.soap, X, Y, Z, nx, ny, nz, 0.22, 0.34, WHITE, 1.4); }
    else { ring(MARK.ring, X, Y, Z, nx, ny, nz, 0.3, 2.6, WATER[1], 0.42); ring(MARK.dash, X, Y, Z, nx, ny, nz, 0.2, 1.7, WHITE, 0.5); drops(X, Y, Z, nx, ny, nz, 40, 5.6, 0.12, fl); for (let i = 0, n = count(7); i < n; i++) spit(BIT.rubber, X, Y, Z, nx * 2 + R(-4, 4), ny * 2 + R(1, 5), nz * 2 + R(-4, 4), R(0.06, 0.12), i % 3 ? BLUE : GOLD, R(0.7, 1.2), 11, 1.4, fl); if (!body) decal(MARK.water, x, y, z, nx, ny, nz, 1.15, 5); }
  }
  const fx = {
    root, TINT,
    shot(s, spec) { // -> handle for move() and end(). s.tip = where the barrel really ends, if known (otherwise the aiming pose is assumed)
      const w = spec ? spec.id : s.w, k = kindOf(w), P0 = pool[k], h = P0.free.pop() || P0.live.shift(); h.on = true; h.x = s.x; h.y = s.y; h.z = s.z; h.vx = s.vx || 0; h.vy = s.vy || 0; h.vz = s.vz || 0; h.age = 0; h.trail = 0; h.jolt = 9; h.yaw = Math.atan2(-h.vx, -h.vz); h.spin = R(0, 6); h.col = (R(0, 6)) | 0; h.size = R(0.9, 1.1); P0.live.push(h); if (GUNS[k]) { h.size = 1; flash(GUNS[k], k, h, s.tip); return h; }
      const from = s.from ?? null; if (time.value - last[k] > 0.02 || lastFrom[k] !== from) { last[k] = time.value; lastFrom[k] = from; const l = Math.hypot(h.vx, h.vy, h.vz) || 1; if (k !== 5) puff(k, h.x, h.y, h.z, h.vx / l, h.vy / l, h.vz / l); } return h; },
    move(h, x, y, z, vx, vy, vz) {
      if (!h.on) return; h.trail += Math.hypot(x - h.x, y - h.y, z - h.z); h.x = x; h.y = y; h.z = z; h.vx = vx; h.vy = vy; h.vz = vz; const k = h.kind; if (GUNS[k]) return; const gap = GAP[k] / rich; if (h.trail < gap) return; h.trail = 0;
      if (k === 2) spit(R(0, 1) < 0.35 ? BIT.seed : -1, x, y, z, vx * 0.25 + R(-0.6, 0.6), vy * 0.25, vz * 0.25 + R(-0.6, 0.6), R(0.03, 0.05), R(0, 1) < 0.3 ? WHITE : any(PULP), 0.5, 11, 1, -999);
      else if (k === 3) spit(BIT.paper, x, y, z, vx * 0.12 + R(-1, 1), vy * 0.12 + R(-0.4, 1), vz * 0.12 + R(-1, 1), R(0.03, 0.05), PAPER[h.col], 0.6, 3, 3, -999);
      else if (k === 4) spit(BIT.feather, x, y, z, vx * 0.15 + R(-0.8, 0.8), R(-0.2, 0.8), vz * 0.15 + R(-0.8, 0.8), R(0.06, 0.1), any(FEATH), R(0.8, 1.5), 1.8, 2.4, -999);
      else if (k === 7) spit(-1, x, y - 0.03, z, vx * 0.45 + R(-0.35, 0.35), vy * 0.45 - 0.3, vz * 0.45 + R(-0.35, 0.35), R(0.03, 0.065), any(SYRUP), 0.55, 11, 1, -999);
      else if (k === 8) spit(-2, x, y, z, R(-0.2, 0.2), R(0, 0.4), R(-0.2, 0.2), R(0.07, 0.1), WHITE, 0.32, -0.5, 3, -999);
      else if (k === 9) spit(-2, x, y, z, R(-0.4, 0.4), R(-0.2, 0.4), R(-0.4, 0.4), R(0.045, 0.075), R(0, 1) < 0.5 ? GOLD : WHITE, 0.4, -0.3, 3, -999);
      else if (k === 10) spit(BIT.bub, x + R(-0.2, 0.2), y - 0.2, z + R(-0.2, 0.2), vx * 0.3, R(-0.2, 0.3), vz * 0.3, R(0.025, 0.045), any(SOAP), 0.6, -0.3, 1.5, -999);
      else spit(-1, x, y - 0.1, z, vx * 0.4 + R(-0.3, 0.3), vy * 0.4, vz * 0.4 + R(-0.3, 0.3), R(0.02, 0.035), any(WATER), 0.4, 10, 1, -999); },
    end(h, hit) { if (!h || !h.on) return; h.on = false; const l = pool[h.kind].live, i = l.indexOf(h); if (i >= 0) { l[i] = l[l.length - 1]; l.pop(); } pool[h.kind].free.push(h); if (GUNS[h.kind]) spent(h, hit ? hit.x : h.x, hit ? hit.y : h.y, hit ? hit.z : h.z); if (!hit) fade(h.kind, h.x, h.y, h.z); else splash(KEYS[h.kind], hit.x, hit.y, hit.z, hit.nx ?? 0, hit.ny ?? 1, hit.nz ?? 0, hit.target !== undefined && hit.target !== null && hit.target !== -1); },
    splash,
    bounce(x, y, z, nx = 0, ny = 1, nz = 0) { // the football jumps off something
      let best = null, d = 1.5; for (const h of pool[8].live) { const q = Math.hypot(h.x - x, h.y - y, h.z - z); if (q < d) { d = q; best = h; } } if (best) best.jolt = 0;
      const X = x + nx * 0.04, Y = y + ny * 0.04, Z = z + nz * 0.04, fl = floorAt(x, y, z); ring(MARK.ring, X, Y, Z, nx, ny, nz, 0.14, 0.7, WHITE, 0.28); for (let i = 0, n = count(5); i < n; i++) spit(-2, X, Y, Z, nx * 0.8 + R(-1.8, 1.8), ny * 0.8 + R(-0.2, 1.1), nz * 0.8 + R(-1.8, 1.8), R(0.06, 0.12), i % 2 ? WHITE : DUST, R(0.22, 0.4), -0.8, 5, fl); },
    slowed(x, y, z) { // x y z = the feet of somebody sticky; call about 8 times a second
      const fl = floorAt(x, y, z); for (let i = 0; i < 2; i++) { const a = R(0, 6.28); spit(-1, x + Math.cos(a) * 0.33, y + R(0.35, 1.35), z + Math.sin(a) * 0.33, R(-0.2, 0.2), R(-0.4, 0.3), R(-0.2, 0.2), R(0.03, 0.06), any(SYRUP), R(0.5, 0.75), 8, 1.2, fl); }
      if (R(0, 1) < 0.22) ring(MARK.syrup, x + R(-0.15, 0.15), fl + 0.02, z + R(-0.15, 0.15), 0, 1, 0, 0.16, 0.3, WHITE, 1.5); },
    out(x, y, z, color = 0xffc531) { const c = tint(color), fl = floorAt(x, y, z), Y = y + 0.95; ring(MARK.ring, x, fl + 0.06, z, 0, 1, 0, 0.3, 2.4, c, 0.5); ring(MARK.dash, x, fl + 0.07, z, 0, 1, 0, 0.2, 1.6, WHITE, 0.6);
      for (let i = 0, n = count(16); i < n; i++) { const a = R(0, 6.28); spit(-2, x + Math.cos(a) * 0.2, Y + R(-0.5, 0.5), z + Math.sin(a) * 0.2, Math.cos(a) * R(2, 4), R(-0.5, 2), Math.sin(a) * R(2, 4), R(0.09, 0.18), i % 3 ? WHITE : c, R(0.35, 0.6), -1.5, 5, fl); }
      for (let i = 0, n = count(54); i < n; i++) { const a = R(0, 6.28), s = R(1, 5.5); spit(i % 6 === 0 ? BIT.curl : BIT.paper, x, Y, z, Math.cos(a) * s, R(2, 9), Math.sin(a) * s, R(0.06, 0.11), i % 3 ? any(PAPER) : c, R(1.4, 2.6), 5, 2, fl); }
      for (let i = 0, n = count(12); i < n; i++) { const a = (i / n) * 6.28; spit(BIT.star, x, Y, z, Math.cos(a) * R(2.5, 4.5), R(3, 6.5), Math.sin(a) * R(2.5, 4.5), R(0.13, 0.22), i % 3 ? GOLD : WHITE, R(1, 1.7), 7, 1.6, fl); } },
    spawnRing(x, y, z, color = 0x18b7a6) { const c = tint(color); ring(MARK.dash, x, y + 0.05, z, 0, 1, 0, 1.5, 0.75, c, 1.1); ring(MARK.ring, x, y + 0.04, z, 0, 1, 0, 0.3, 1.35, c, 0.8); ring(MARK.soft, x, y + 0.03, z, 0, 1, 0, 1.0, 1.2, c, 1.2);
      for (let i = 0, n = count(20); i < n; i++) { const a = (i / n) * 6.28, r = R(0.6, 0.95); spit(i % 4 ? -1 : BIT.star, x + Math.cos(a) * r, y + 0.05, z + Math.sin(a) * r, -Math.sin(a) * 1.4, R(1.6, 4.6), Math.cos(a) * 1.4, i % 4 ? R(0.03, 0.06) : R(0.08, 0.13), i % 2 ? c : WHITE, R(0.7, 1.2), 0.5, 1.4, y - 9); } },
    number(x, y, z, dmg, head = false) { const n = Math.max(1, Math.min(999, Math.round(dmg))), len = n > 99 ? 3 : n > 9 ? 2 : 1, s = head ? 0.27 : n >= 40 ? 0.24 : 0.185, c = head ? HOT : n >= 40 ? BIG : WHITE, X = x + R(-0.22, 0.22), Y = y + R(0, 0.2), st = (len - 1 + (head ? 1 : 0)) / 2; for (let i = 0, q = n; i < len; i++, q = (q / 10) | 0) glyph(q % 10, st - i, 0, X, Y, z, s, c); if (head) glyph(10, st - len, 0, X, Y, z, s, c); },
    crate(kind, weapon = 0) { const o = makeCrate(kind, weapon); o.userData.phase = R(0, 6); crates.push(o); return o; },
    update(dt, camera) {
      time.value += dt; const T = time.value; if (camera) { const e = camera.matrixWorld.elements; right.value.set(e[0], e[1], e[2]); up.value.set(e[4], e[5], e[6]); }
      if (bits.visible && T > bitEnd) bits.visible = false; if (marks.visible && T > markEnd) marks.visible = false; if (nums.visible && T > numEnd) nums.visible = false;
      bolts(); glow.tick(dt);
      for (let k = 0; k < KN; k++) { if (GUNS[k]) continue; const { m, live } = pool[k], n = live.length; m.visible = n > 0; m.count = n; if (!n) continue;
        if (k === 10) { const a = m.instanceMatrix.array; for (let i = 0, o = 0; i < n; i++, o += 16) { const h = live[i], g = Math.min(1, h.age * 5); h.age += dt; a[o] = 0.3 * h.size * (0.25 + 0.75 * g * (2 - g)); a[o + 1] = h.spin; a[o + 12] = h.x; a[o + 13] = h.y + Math.sin(h.age * 4 + h.spin) * 0.04; a[o + 14] = h.z; } m.instanceMatrix.needsUpdate = true; continue; }
        for (let i = 0; i < n; i++) { const h = live[i]; h.age += dt; _d.set(h.vx, h.vy, h.vz); const sp = _d.length(); if (sp > 0.01) _q.setFromUnitVectors(FWD, _d.multiplyScalar(1 / sp)); else _q.identity(); _p.set(h.x, h.y, h.z); let s = h.size * Math.min(1, 0.35 + h.age * 10), st = s;
          if (k === 2) _q.multiply(_r.setFromAxisAngle(XA, h.spin - h.age * 9)); else if (k === 3) _q.multiply(_r.setFromAxisAngle(XA, h.spin + h.age * 17)).multiply(_r.setFromAxisAngle(ZA, h.age * 9)); else if (k === 8) _q.multiply(_r.setFromAxisAngle(XA, h.spin - h.age * 10)); else if (k === 7) st = s * (1 + Math.sin(h.age * 17 + h.spin) * 0.12);
          else if (k === 9) _q.setFromAxisAngle(YA, h.yaw).multiply(_r.setFromAxisAngle(XA, 0.7)).multiply(_r.setFromAxisAngle(YA, h.spin + h.age * 15)); // lies back towards the thrower, so its top shows
          else if (k === 4) _q.multiply(_r.setFromAxisAngle(XA, -h.age * 8)); else _q.multiply(_r.setFromAxisAngle(XA, h.spin - h.age * 7));
          _s.set(s, s, st); if (k === 8 && h.jolt < 0.4) { h.jolt += dt; const w = Math.cos(h.jolt * 34) * 0.24 * (1 - h.jolt / 0.4); _s.set(s * (1 + w * 0.6), s * (1 - w), s * (1 + w * 0.6)); } if (k === 5 || k === 4) { const w = Math.sin(h.age * 26) * 0.09; _s.set(s * (1 + w), s * (1 - w), s * (1 + w)); } m.setMatrixAt(i, _m.compose(_p, _q, _s)); if (k === 3) m.setColorAt(i, PAPER[h.col]); }
        m.instanceMatrix.needsUpdate = true; if (k === 3) m.instanceColor.needsUpdate = true; }
      glowT.value = T; for (let i = crates.length - 1; i >= 0; i--) { const o = crates[i]; if (!o.parent) { if (o.userData.seen) { crates[i] = crates[crates.length - 1]; crates.pop(); } continue; } o.userData.seen = true; if (!o.visible) { o.userData.pop = 0; continue; } const u = o.userData, a = T * 2.2 + u.phase, it = u.item; u.pop = Math.min(1, u.pop + dt * 2.6); const q = 1 - u.pop, s = u.pop < 1 ? 1 - q * q * q + 0.25 * Math.sin(u.pop * Math.PI) : 1; it.scale.setScalar(Math.max(0.001, s)); it.position.y = 0.1 + Math.sin(a) * 0.055; it.rotation.y = T * 0.9 + u.phase; it.rotation.z = Math.sin(a * 0.5) * 0.04; } },
    clear() { bit.a.fill(-99); mk.a.fill(-99); nu.a.fill(-99); bit.b.needsUpdate = mk.b.needsUpdate = nu.b.needsUpdate = true; bitEnd = markEnd = numEnd = 0; bits.visible = marks.visible = nums.visible = false; for (const q of pool) { while (q.live.length) { const h = q.live.pop(); h.on = false; q.free.push(h); } if (q.m) { q.m.count = 0; q.m.visible = false; } } glow.clear(); },
    dispose() { fx.clear(); scene.remove(root); bit.g.dispose(); mk.g.dispose(); nu.g.dispose(); bitM.dispose(); mkM.dispose(); nuM.dispose(); soapM.dispose(); pool.forEach(q => q.m?.dispose()); glow.dispose(); crates.length = 0; },
    stats() { return { bits: N, live: pool.map(q => q.live.length), crates: crates.length }; },
  };
  const tints = new Map(), tint = h => { let c = tints.get(h); if (!c) tints.set(h, c = new THREE.Color(h)); return c; };
  return fx;
}

// ---- crates: a painted wooden box with its prize sticking out, a glow on the ground and a soft pillar of light
const glowT = { value: 0 }, crateGeo = new Map(), glowMat = new Map(); let glowGeo;
function makeCrate(kind, weapon) {
  const key = kind === 'weapon' ? WEAPONS[weapon].key : kind, tint = TINTS[key], id = key; let g = crateGeo.get(id);
  if (!g) { const W = 0xf0b872, L = 0xcf8f4c, list = [P(chunk(0.8, 0.32, 0.6, 0.04), W, { y: 0.28, low: L, rough: 0.75 }), P(chunk(0.86, 0.11, 0.66, 0.025), tint, { y: 0.41, rough: 0.45 }), P(chunk(0.84, 0.07, 0.64, 0.02), tint, { y: 0.14, rough: 0.45 })];
    for (const x of [-1, 1]) for (const z of [-1, 1]) list.push(P(new THREE.BoxGeometry(0.09, 0.25, 0.09), PAL.white, { x: x * 0.385, y: 0.24, z: z * 0.285, rough: 0.6 })); list.push(P(new THREE.BoxGeometry(0.72, 0.02, 0.52), 0xf4dc9c, { y: 0.462, rough: 0.95 }));
    const put = (geo, m) => { const q = geo.clone(); q.applyMatrix4(m); list.push(q); }, M = new THREE.Matrix4(), E = new THREE.Matrix4();
    if (kind === 'weapon') { const o = model(weapon), base = M.makeTranslation(0, 0.74, 0).multiply(E.makeRotationY(Math.PI / 2)).multiply(new THREE.Matrix4().makeRotationX(0.32)).multiply(new THREE.Matrix4().makeScale(1.3, 1.3, 1.3)).multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.18)); put(o.body, base); o.moves.forEach((q, i) => put(q.geo, base.clone().multiply(new THREE.Matrix4().makeTranslation(...q.at)).multiply(weapon === 4 && i === 0 ? new THREE.Matrix4().makeScale(1, 1, 0.27) : new THREE.Matrix4()))); if (o.tank) put(P(o.tank.geo.clone(), o.tank.color ?? 0x35b9f2, { low: o.tank.low ?? o.tank.color ?? 0x1b86e0, rough: 0.1 }), base.clone().multiply(new THREE.Matrix4().makeTranslation(...o.tank.at))); }
    else if (kind === 'balloon') for (const [x, z, s, r] of [[-0.23, 0.08, 1.5, 0.3], [0.24, 0.06, 1.45, -0.3], [0.0, -0.12, 1.75, 0.03]]) put(balloonGeo(), M.makeTranslation(x, x ? 0.6 : 0.72, z).multiply(E.makeRotationZ(r)).multiply(new THREE.Matrix4().makeScale(s, s, s)));
    else { const gl = [[0.0, 0], [0.13, 0.005], [0.15, 0.05], [0.15, 0.12], [0.085, 0.24], [0.1, 0.3], [0.165, 0.44]]; // a tea glass: a hot chai puts anyone back on their feet
      list.push(P(turn([[0, 0], [0.18, 0.0], [0.27, 0.035], [0.26, 0.05], [0.0, 0.03]], 16), PAL.white, { y: 0.48, rough: 0.2 }), P(turn([[0.262, 0.036], [0.285, 0.045], [0.262, 0.056]], 16), PAL.coral, { y: 0.48, rough: 0.2 }), P(turn(gl, 14), 0xd2561c, { y: 0.52, low: 0xa83c12, rough: 0.06 }), P(turn([[0.166, 0.43], [0.18, 0.53], [0.172, 0.53], [0.16, 0.44], [0.0, 0.44]], 14), 0xe9f7ff, { y: 0.52, rough: 0.05, by: (x, y, z) => (y < 0.46 && Math.hypot(x, z) < 0.13 ? 0xe06a24 : 0xe9f7ff) }), P(turn([[0.09, 0.235], [0.1, 0.25], [0.09, 0.265]], 14), 0xffc24a, { y: 0.52, rough: 0.2, metal: 0.5 }), P(rod(0.011, [0.06, 0.95, 0], [0.2, 1.22, 0], 5), 0xe8eef2, { rough: 0.3, metal: 0.4 }), P(chunk(0.08, 0.08, 0.08, 0.015), PAL.white, { x: -0.22, y: 0.6, z: 0.12, ry: 0.5, rough: 0.9 })); }
    crateGeo.set(id, g = merge(list)); }
  glowGeo ||= (() => { const c = new THREE.CylinderGeometry(0.8, 0.62, 1.7, 20, 1, true).translate(0, 0.86, 0), f = new THREE.CircleGeometry(1.05, 24).rotateX(-Math.PI / 2).translate(0, 0.04, 0); { const p = c.attributes.position, a = new Float32Array(p.count); for (let i = 0; i < p.count; i++) a[i] = p.getY(i) > 0.8 ? 0 : 0.42; c.setAttribute('a', new THREE.BufferAttribute(a, 1)); } { const p = f.attributes.position, a = new Float32Array(p.count); for (let i = 0; i < p.count; i++) a[i] = Math.hypot(p.getX(i), p.getZ(i)) < 0.1 ? 0.9 : 0; f.setAttribute('a', new THREE.BufferAttribute(a, 1)); } return merge([c, f]); })();
  let gm = glowMat.get(tint); if (!gm) glowMat.set(tint, gm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: glowT, c: { value: new THREE.Color(tint).lerp(new THREE.Color(0xffffff), 0.22) } }, vertexShader: 'attribute float a; varying float v; uniform float t; void main(){ v=a*(.85+.15*sin(t*2.6)); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying float v; uniform vec3 c; void main(){ gl_FragColor=vec4(c,v);\n' + TONE + '}' }));
  const o = new THREE.Group(), item = new THREE.Mesh(g, toyMaterial()), glow = new THREE.Mesh(glowGeo, gm); item.castShadow = true; glow.renderOrder = 2; o.name = 'crate:' + key; o.add(item, glow); o.userData = { item, pop: 1, phase: 0, seen: false, tint }; return o;
}
