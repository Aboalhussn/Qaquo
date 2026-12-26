// Splat effects of the paint weapons' royal and legendary skins: whoever is splatted by one leaves in the skin's own way. Only looks; the ink of the scorer's team stays the main colour.
//   hasSplat(of, n) -> has this skin of paint weapon `of` an effect
//   const s = createSplat(group, { quality, sun, calm, max });
//   s.warm(of, n)   builds it before it is needed, so the first splat does not stutter
//   s.play({ of, n, x, y, z, yaw, color, victim, high }) -> seconds, or 0 when it is not played (unknown, or as many as allowed are running): then show the usual splash.
//     y = the floor; high = how far above it the victim was; color = the scorer's team; victim = a character ({ root }) whose root lives in the same space as `group`, or null.
//     From play on the victim's root belongs to the effect (holds(victim) says so); when it is over it is hidden, standing and at its normal size again.
//   s.update(dt, foes, sees)   foes: everybody alive ({ x, y, z }) that must stay visible; an effect in front of one of them turns thin round that place. sees(foe) is asked last: false = a wall is between, so nothing may give the place away. Both can be left out.
//   s.release(victim)   gives the character back early · s.clear() · s.dispose()
// Cost: one draw call for each running effect, one for the soft lights of all of them, and the victim's own while it can still be seen. Shapes are built once and stay; every frame only a small table of matrices goes to the graphics card.
import * as THREE from 'three';
import { SUN_DIR } from '../world/core/sky.js';
import { WET_GLSL } from '../paint/diver.js';
import { ACTS } from './ko-paint/acts.js';
import { Kit } from './ko-paint/shapes.js';
const SIZE = 64, TONE = '#include <tonemapping_fragment>\n#include <colorspace_fragment>\n', SOFT = 160, FLOATS = 16, built = new Map(), key = (of, n) => of * 10 + n;
export const hasSplat = (of, n) => key(of, n) in ACTS;
function build(k, low) { const id = k + (low ? 'l' : ''); if (!built.has(id)) { const kit = new Kit(low), o = ACTS[k].build(kit, low); if (kit.n > SIZE) throw new Error('splat ' + k + ': too many pieces'); built.set(id, { geo: kit.geometry(), n: kit.n, o }); } return built.get(id); }

const VERT = `attribute vec4 aK; attribute vec3 aD,color; uniform highp sampler2D tM; uniform vec3 uTeam,sun,uFoe; flat varying vec3 vF; varying vec3 vN,vP,vC,vS; varying vec2 vG;
  void main(){ int i=int(aK.x+.5); vec4 a=texelFetch(tM,ivec2(i,0),0),b=texelFetch(tM,ivec2(i,1),0),c=texelFetch(tM,ivec2(i,2),0),d=texelFetch(tM,ivec2(i,3),0); vec4 p=vec4(position+aD*d.x,1.); vec3 q=vec3(dot(a,p),dot(b,p),dot(c,p)); if(d.z<.5){ gl_Position=vec4(2.,2.,2.,1.); return; }
    vec3 n=vec3(dot(cross(b.xyz,c.xyz),normal),dot(cross(c.xyz,a.xyz),normal),dot(cross(a.xyz,b.xyz),normal)); /* right for flattened pieces too */ vec4 m=modelViewMatrix*vec4(q,1.); vP=-m.xyz; vF=(viewMatrix*vec4(uFoe,1.)).xyz; vN=normalMatrix*normalize(n+vec3(0.,1e-6,0.)); vS=(viewMatrix*vec4(sun,0.)).xyz; vC=mix(color,color*uTeam,aK.y); vG=vec2(aK.z+d.y,aK.w); gl_Position=projectionMatrix*m; }`;
const FRAG = `varying vec3 vN,vP,vC,vS; varying vec2 vG; uniform float uThin; flat varying vec3 vF; ${WET_GLSL}
  void main(){ float z=length(vP),keep=min(smoothstep(.7,2.3,z),1.-.8*uThin*smoothstep(1.7,1.05,length(cross(vF,vP/z)))); if(keep<.999&&fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))>keep) discard; /* never a wall in front of the eyes, nor in front of somebody who can still shoot */
    vec3 V=normalize(vP),N=normalize(vN),S=normalize(vS); if(dot(N,V)<0.) N=-N; float l=dot(N,S)*.5+.5,nv=dot(N,V); vec3 dry=vC*(.36+.82*smoothstep(.1,.85,l))+vC*vC*.12*(1.-l),o=mix(dry,wet(vC,N,V,S,viewMatrix[1].xyz),vG.y); o=mix(o,vC*vC*.32+vC*.10,smoothstep(.36,.10,nv)*.62*(1.-min(1.,vG.x))); /* a drawn edge, so it stands out on paint of its own colour */ o+=vC*vG.x; gl_FragColor=vec4(o,1.);\n${TONE}}`;
// soft things that face the camera: 0 glow · 1 ring · 2 puff · 3 sparkle · 4 line from a to b · 5 ring lying on the floor · 6 streak
const SV = `attribute vec4 aA,aB,aC,aE; varying vec2 u; varying vec4 c; varying vec4 e; void main(){ e=aE; c=aC; vec4 m; float k=aE.x; vec2 q=position.xy; u=q; if(k>4.5&&k<5.5){ m=viewMatrix*vec4(aA.xyz+vec3(q.x,0.,q.y)*aA.w,1.); }
    else if(k>3.5){ vec4 a=viewMatrix*vec4(aA.xyz,1.),b=viewMatrix*vec4(aB.xyz,1.); vec2 d=b.xy/-b.z-a.xy/-a.z; d/=max(length(d),1e-5); m=mix(a,b,q.y*.5+.5); m.xy+=vec2(d.y,-d.x)*q.x*max(aA.w,-m.z*.0016); }
    else { m=viewMatrix*vec4(aA.xyz,1.); float s=sin(aB.w),w=cos(aB.w); m.xy+=mat2(w,s,-s,w)*q*aA.w; } gl_Position=projectionMatrix*m; }`;
const SF = `varying vec2 u; varying vec4 c; varying vec4 e; void main(){ float k=e.x,r=length(u),a; vec3 o=c.rgb; if(k<.5){ a=pow(max(0.,1.-r),2.); }
    else if(k<1.5||k>4.5&&k<5.5){ float w=e.z,x=abs(r-1.+w)/w; a=smoothstep(1.,.45,x); o=mix(o,vec3(1.),smoothstep(.5,.0,x)*.45); }
    else if(k<2.5){ float g=atan(u.y,u.x),b=.80+.10*sin(g*5.+e.w)+.07*sin(g*3.-e.w*2.); a=smoothstep(b,b-.16,r)*.95; float l=dot(u,vec2(-.35,.62)); o=mix(o*.62,mix(o,vec3(1.),.35),smoothstep(-.6,.55,l)); }
    else if(k<3.5){ vec2 q=abs(u); a=max(smoothstep(.30,.0,q.x*q.y*9.+r*.28)*step(r,1.),.0)*(1.-r); a=min(1.,a*2.2); o=mix(o,vec3(1.),.65*(1.-r)); }
    else { float x=abs(u.x); a=smoothstep(1.,.5,x)*(k>5.5?pow(u.y*.5+.5,1.6):1.); o=mix(o,vec3(1.),smoothstep(.55,.0,x)*.7); }
    a*=c.a; if(a<.012) discard; vec4 q=vec4(o,1.); gl_FragColor=q;\n${TONE} gl_FragColor=vec4(gl_FragColor.rgb*a,a*(1.-e.y)); }`; // e.y: 1 = pure light, 0 = covers

export function createSplat(scene, { quality = 'high', sun = SUN_DIR, calm = globalThis.matchMedia?.('(prefers-reduced-motion:reduce)').matches ?? false, max = quality === 'low' ? 3 : 5 } = {}) {
  const low = quality === 'low', root = new THREE.Group(), slots = [], eye = new THREE.Vector3(), white = new THREE.Color(1, 1, 1); root.name = 'splats'; scene.add(root); let seen = false, who = null, can = null;
  const look = function (r, s, camera) { eye.setFromMatrixPosition(camera.matrixWorld); seen = true; };
  const proto = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide, uniforms: { tM: { value: null }, uTeam: { value: white }, sun: { value: sun }, uThin: { value: 0 }, uFoe: { value: null } } });
  // the soft lights of all effects together
  const sa = new Float32Array(SOFT * FLOATS), sb = new THREE.InstancedInterleavedBuffer(sa, FLOATS), sg = new THREE.InstancedBufferGeometry(); sb.setUsage(THREE.DynamicDrawUsage); sg.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); sg.setIndex([0, 1, 2, 0, 2, 3]); ['aA', 'aB', 'aC', 'aE'].forEach((k, i) => sg.setAttribute(k, new THREE.InterleavedBufferAttribute(sb, 4, i * 4)));
  const sm = new THREE.ShaderMaterial({ vertexShader: SV, fragmentShader: SF, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }), softs = new THREE.Mesh(sg, sm); softs.frustumCulled = false; softs.renderOrder = 7; softs.visible = false; root.add(softs); let sn = 0;

  const tint = new Map(), rgb = c => { let q = tint.get(c); if (!q) tint.set(c, q = new THREE.Color(c)); return q; }, e = new THREE.Euler(0, 0, 0, 'YXZ'), q = new THREE.Quaternion(), m = new THREE.Matrix4(), p = new THREE.Vector3(), s3 = new THREE.Vector3(), a3 = new THREE.Vector3(), b3 = new THREE.Vector3(), c3 = new THREE.Vector3();
  // What an effect may do in a frame. Places are in metres round the victim's feet, +z looks to the camera.
  function slot() {
    const data = new Float32Array(SIZE * 16), tex = new THREE.DataTexture(data, SIZE, 4, THREE.RGBAFormat, THREE.FloatType), mat = proto.clone(), mesh = new THREE.Mesh(new THREE.BufferGeometry(), mat); mat.uniforms.tM.value = tex; mat.uniforms.sun.value = sun; mat.uniforms.uTeam.value = new THREE.Color(); mat.uniforms.uFoe.value = new THREE.Vector3(); mesh.visible = false; mesh.renderOrder = 1; mesh.onBeforeRender = look; root.add(mesh);
    const set = (i, g, qq) => { const E = m.elements; for (let r = 0; r < 3; r++) { const o = (r * SIZE + i) * 4; data[o] = E[r]; data[o + 1] = E[4 + r]; data[o + 2] = E[8 + r]; data[o + 3] = E[12 + r]; } const o = (3 * SIZE + i) * 4; data[o] = qq; data[o + 1] = g; data[o + 2] = 1; };
    const S = { on: false, t: 0, T: 0, act: null, b: null, victim: null, mesh, warm: 0, calm, low, vy: 0, high: 0, team: mat.uniforms.uTeam.value, light: new THREE.Color(), order: 'XYZ', x: 0, y: 0, z: 0, yaw: 0, turned: false, thin: 0, mid: false,
      // piece i at x y z, turned (first y, then x, then z), its size along each axis; bloom 0..1 opens it, glow is added light
      at(i, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0, bloom = 1, glow = 0) { if (!(sx > 0.001) || !(sy > 0.001)) return; m.compose(p.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), s3.set(sx, sy, sz)); set(i, glow, bloom); },
      one(i, x, y, z, s, rx, ry, rz, bloom, glow) { S.at(i, x, y, z, s, s, s, rx, ry, rz, bloom, glow); },
      // piece i at x y z with its front (+z) along dx dy dz
      along(i, x, y, z, dx, dy, dz, s, bloom = 1, glow = 0, roll = 0) { if (!(s > 0.001)) return; c3.set(dx, dy, dz).normalize(); a3.set(0, 1, 0).cross(c3); if (a3.lengthSq() < 1e-4) a3.set(1, 0, 0); a3.normalize(); b3.crossVectors(c3, a3); if (roll) { const C = Math.cos(roll), D = Math.sin(roll); p.copy(a3); a3.multiplyScalar(C).addScaledVector(b3, D); b3.multiplyScalar(C).addScaledVector(p, -D); } a3.multiplyScalar(s); b3.multiplyScalar(s); c3.multiplyScalar(s); m.makeBasis(a3, b3, c3).setPosition(x, y, z); set(i, glow, bloom); },
      // a soft thing; col: colour, or null for the ink, or 'l' for its light tone
      soft(kind, x, y, z, size, col, alpha, light = 1, turn = 0, wide = 0.12) { alpha *= 1 - 0.6 * S.thin; if (sn >= SOFT || alpha < 0.01 || size <= 0) return; const o = sn++ * FLOATS, k = mesh.scale.x, C = Math.cos(S.yaw), D = Math.sin(S.yaw), h = col === null ? S.team : col === 'l' ? S.light : rgb(col); sa[o] = S.x + (x * C + z * D) * k; sa[o + 1] = S.y + y * k; sa[o + 2] = S.z + (z * C - x * D) * k; sa[o + 3] = size * k; sa[o + 4] = sa[o + 5] = sa[o + 6] = 0; sa[o + 7] = turn; sa[o + 8] = h.r; sa[o + 9] = h.g; sa[o + 10] = h.b; sa[o + 11] = alpha; sa[o + 12] = kind; sa[o + 13] = light; sa[o + 14] = wide; sa[o + 15] = turn * 3 + sn; },
      line(kind, x, y, z, X, Y, Z, w, col, alpha, light = 0) { const o = sn * FLOATS, n = sn; S.soft(kind, x, y, z, w, col, alpha, light); if (sn === n) return; const k = mesh.scale.x, C = Math.cos(S.yaw), D = Math.sin(S.yaw); sa[o + 4] = S.x + (X * C + Z * D) * k; sa[o + 5] = S.y + Y * k; sa[o + 6] = S.z + (Z * C - X * D) * k; },
      // the victim; ry 0 = looks into the camera. Without a call it is not seen in this frame
      body(x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) { const v = S.victim?.root; if (!v || !(sx > 0.01) || !(sy > 0.01) || S.mid && S.thin > 0.4) return; const k = mesh.scale.x, C = Math.cos(S.yaw), D = Math.sin(S.yaw); v.visible = true; v.position.set(S.x + (x * C + z * D) * k, S.y + y * k, S.z + (z * C - x * D) * k); v.rotation.set(-rx, S.yaw + ry + Math.PI, -rz, 'YXZ'); /* people look to -z */ v.scale.set(sx * k, sy * k, Math.max(0.012, sz) * k); },
      // the victim's feet at X Y Z of something that stands at x y z and is turned by rx ry rz, turned with it: a picture on a sheet
      stuck(x, y, z, rx, ry, rz, X, Y, Z, sx, sy, sz) { p.set(X, Y, Z).applyEuler(e.set(rx, ry, rz)); S.body(x + p.x, y + p.y, z + p.z, sx, sy, sz, rx, ry, rz); },
    };
    S.data = data; S.tex = tex; S.mat = mat; slots.push(S); return S;
  }
  const free = () => slots.find(s => !s.on) || (slots.length < max ? slot() : null);
  function leave(S) { const v = S.victim?.root; if (v) { v.visible = false; v.rotation.set(0, v.rotation.y, 0, S.order); v.scale.set(1, 1, 1); } S.victim = null; S.on = false; S.mesh.visible = false; }
  // Is somebody who is alive behind this effect, as seen from the camera?
  function covers(S, foes, sees) {
    const y = S.y + 1.2, dx = S.x - eye.x, dy = y - eye.y, dz = S.z - eye.z, d = Math.hypot(dx, dy, dz), R = 1.5 * S.mesh.scale.x; if (d < 1) return false;
    for (const f of foes) { const x = f.x - eye.x, Y = f.y + 0.9 - eye.y, z = f.z - eye.z, D = Math.hypot(x, Y, z); if (D < d - 0.6) continue; const k = d / D, side = Math.hypot(x * k - dx, (Y * k - dy) * 0.8, z * k - dz); if (side < R + 0.4 * k && (!sees || sees(f))) { S.mid = side < 0.9 * S.mesh.scale.x; S.mat.uniforms.uFoe.value.set(f.x, f.y + 0.9, f.z); return true; } } return false;
  }
  function step(S, dt) {
    if (S.warm > 0) { if (--S.warm === 0 && !S.on) { S.mesh.visible = false; S.mesh.geometry.drawRange.count = Infinity; } if (!S.on) return; } S.t += dt; if (S.victim && !S.victim.root.parent) S.victim = null; if (S.t >= S.T) return leave(S);
    if (seen && !S.turned) { S.turned = true; const yaw = Math.atan2(eye.x - S.x, eye.z - S.z); S.vy += S.yaw - yaw; S.yaw = yaw; S.vy = Math.atan2(Math.sin(S.vy), Math.cos(S.vy)); } // everybody sees its front, and there it stays
    const far = seen ? Math.hypot(eye.x - S.x, eye.y - S.y, eye.z - S.z) : 0, k = 1 + 0.3 * Math.min(1, Math.max(0, (far - 14) / 22)); S.mesh.scale.setScalar(k); S.mesh.position.set(S.x, S.y, S.z); S.mesh.rotation.y = S.yaw; if (S.victim) S.victim.root.visible = false;
    S.thin += ((seen && who && covers(S, who, can) ? 1 : 0) - S.thin) * (1 - Math.exp(-14 * dt)); S.mat.uniforms.uThin.value = S.thin; S.data.fill(0, 3 * SIZE * 4); S.act.step(S.b.o, S.t, S); S.tex.needsUpdate = true; S.mesh.visible = true;
  }
  const pub = {
    root,
    warm(of, n) { const k = key(of, n); if (!ACTS[k]) return; const b = build(k, low), S = slots.find(s => !s.on && !s.warm) || (slots.length < max ? slot() : null); if (!S) return; S.mesh.geometry = b.geo; S.data.fill(0, 3 * SIZE * 4); S.tex.needsUpdate = true; S.thin = 0; S.warm = 3; S.mesh.frustumCulled = false; S.mesh.visible = true; }, // drawn once with nothing to see: the program and the shapes are then on the card
    play({ of, n, x, y, z, yaw = 0, color = 0xffa114, victim = null, high = 0 }) {
      const k = key(of, n), act = ACTS[k], S = act && free(); if (!S) return 0; S.b = build(k, low); S.act = act; S.mesh.geometry = S.b.geo; S.mesh.frustumCulled = true; S.on = true; S.t = S.thin = 0; S.T = act.time; S.x = x; S.y = y; S.z = z; S.high = Math.max(0, high); S.yaw = yaw + Math.PI; S.vy = 0; S.turned = false; S.team.set(color); S.light.copy(S.team).lerp(white, 0.45);
      if (victim?.root) { for (const o of slots) if (o !== S && o.victim === victim) o.victim = null; S.victim = victim; S.order = victim.root.rotation.order; } step(S, 0); return act.time; },
    release(v) { for (const S of slots) if (S.on && S.victim === v) { const o = S.t; leave(S); S.on = true; S.t = o; S.mesh.visible = true; } }, // the victim is needed again (it returned, or left the match); the effect goes on without it
    holds: v => slots.some(s => s.on && s.victim === v), busy: () => slots.reduce((a, s) => a + s.on, 0),
    update(dt, foes = null, sees = null) { who = foes; can = sees; sn = 0; for (const S of slots) if (S.on || S.warm) step(S, Math.min(0.1, Math.max(0, dt || 0))); sg.instanceCount = sn; softs.visible = sn > 0; if (sn) sb.needsUpdate = true; who = can = null; },
    clear() { for (const S of slots) if (S.on) leave(S); sn = 0; softs.visible = false; },
    dispose() { pub.clear(); root.removeFromParent(); sg.dispose(); sm.dispose(); proto.dispose(); for (const S of slots) { S.tex.dispose(); S.mat.dispose(); } for (const b of built.values()) b.geo.dispose(); }, // the shapes stay in memory and go up again when needed
  };
  return pub;
}
