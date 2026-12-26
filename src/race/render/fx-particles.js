// All billboard particles in ONE instanced draw call. The GPU does the motion: a particle is written once, at birth.
// The first `fixed` slots are sprites that are placed again every frame (glows, flares, dizzy stars).
import * as THREE from 'three';
import { SS } from './fx-glsl.js';

export const SHAPE = { puff: 0, streak: 1, star: 2, ring: 3, chunk: 4, glow: 5, toon: 6, flare: 7 };
const STRIDE = 24;

// SKINS: karts in a skin are about (fx-skins.js). Then there are pictures (shape 8 and up), which flip, flap or stay upright, and uGo: the speed of a kart that is shown standing still.
const vert = /* glsl */`
precision highp float;
#ifdef SKINS
#define VIEW modelViewMatrix
uniform vec3 uGo;
#else
#define VIEW viewMatrix
#endif
attribute vec4 a0, a1, a2, a3, a4, a5;
uniform float uTime; uniform vec3 uCamVel;
varying vec2 vP; varying vec4 vCol; varying vec4 vK; // shape, additive, life 0..1, height above the ground
void main() {
  float age = uTime - a0.w, t = age / a1.w;
  if (t < 0.0 || t >= 1.0 || a3.a <= 0.002) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  float drag = max(a4.z, 0.001), e = exp(-drag * age);
  vec3 p = a0.xyz + a1.xyz * (1.0 - e) / drag; p.y -= 0.5 * a4.w * age * age;
  vec3 v = a1.xyz * e; v.y -= a4.w * age;
  if (p.y < a5.x) { p.y = a5.x + (a5.x - p.y) * 0.35 * exp(-3.0 * t); v.y *= -0.35; } // bounce off the ground
  float quick = a5.z, turn = a2.z + a2.w * age;
#ifdef SKINS
  float move = floor(quick * 0.5), big = length(modelViewMatrix[0].xyz); quick -= move * 2.0; p -= uGo * age;
#endif
  float size = mix(a2.x, a2.y, quick > 0.5 ? 1.0 - (1.0 - t) * (1.0 - t) : t);
  vec2 q = position.xy, o;
#ifdef SKINS
  size *= big;
  if (move > 2.5) turn = 0.3 * sin(age * 8.0 + a2.z);
  else if (move > 1.5) { turn = 0.6 * sin(age * 3.0 + a2.z); q.x *= 0.28 + 0.72 * abs(sin(age * 20.0 + a2.z)); p.y += 0.1 * sin(age * 9.0 + a2.z); }
  else if (move > 0.5) { float f = cos(age * (7.0 + a2.w) + a2.z); q.x *= abs(f) < 0.12 ? 0.12 : f; p.xz += 0.1 * sin(vec2(5.0, 6.1) * age + a2.z); }
#endif
  vec4 mv = VIEW * vec4(p, 1.0);
  if (a5.y > 0.0) {                                   // streak along the motion seen by the camera
    vec3 vv = (VIEW * vec4(v - uCamVel, 0.0)).xyz;
    vec2 d = vv.xy - mv.xy * (vv.z / mv.z); float l = length(d);
    vec2 u = l > 0.01 ? d / l : vec2(1.0, 0.0);
    o = u * q.x * (size + min(l * a5.y, size * 9.0)) + vec2(-u.y, u.x) * q.y * size;
  } else {
    float c = cos(turn), s = sin(turn);
    o = mat2(c, s, -s, c) * q * size;
  }
  bool small = a5.y > 0.0 || abs(a4.x - 4.0) < 0.5;
  float high = small ? 1.0 : (p.y + VIEW[1][0] * o.x + VIEW[1][1] * o.y - a5.x) / (0.45 * size + 0.02); // big soft shapes fade out where they meet the ground
  mv.xy += o; mv.xyz *= 1.0 - (a4.x > 4.5 && a4.x != 6.0 ? 0.1 + 0.7 * size : 0.06) / max(length(mv.xyz), 1.5); // light sits in front of the wheel it comes from
  gl_Position = projectionMatrix * mv;
  vP = position.xy; vCol = a3; vK = vec4(a4.xy, a5.w > 0.5 ? 0.0 : t, min(high, 2.0));
#ifdef SKINS
  if (a4.x > 7.5) { vK.w = 1.0; vCol.a *= smoothstep(0.7, 2.2, -mv.z / big); } // a picture that passes close by the eye must not cover the road
#endif
}`;
const frag = /* glsl */`
precision highp float;
varying vec2 vP; varying vec4 vCol; varying vec4 vK;
${SS}
#ifdef SKINS
uniform sampler2D uPics;
#endif
void main() {
  float r = length(vP), t = vK.z, a = 0.0, k = vK.x; vec3 c = vCol.rgb;
#ifdef SKINS
  if (k > 7.5) {
    k -= 8.0; vec4 p = texture2D(uPics, (floor(vec2(mod(k + 0.5, 8.0), (k + 0.5) * 0.125)) + vec2(vP.x, -vP.y) * 0.5 + 0.5) / vec2(8.0, 4.0)); float f = vCol.a * ss(0.0, 0.07, t) * ss(1.0, 0.72, t);
    if (p.a * f < 0.01) discard; gl_FragColor = vec4(p.rgb * c * f, p.a * f * (1.0 - vK.y)); return;
  }
#endif
  if (k < 0.5) {                                      // puff: round cartoon cloud, lit from above
    float an = atan(vP.y, vP.x), edge = 0.95 + 0.04 * sin(an * 3.0 + vCol.b * 40.0) + 0.02 * sin(an * 4.0 + 1.7);
    a = ss(edge, edge - 0.55, r) * ss(0.0, 0.08, t) * pow(1.0 - t, 1.3);
    c *= 0.9 + 0.16 * ss(-0.5, 0.7, vP.y);
  } else if (k < 1.5) {                               // streak: hot head, thin tail
    float x = vP.x * 0.5 + 0.5, w = x * sqrt(max(0.0, 1.0 - x)) * 2.4;
    float d = abs(vP.y) / max(w, 0.001); a = ss(1.0, 0.5, d) * ss(0.0, 0.25, x);
    c = mix(c, vec3(1.0, 0.99, 0.94), ss(0.55, 0.0, d) * ss(0.35, 0.8, x) * (1.0 - 0.6 * t)); a *= 1.0 - t * t * t;
  } else if (k < 2.5) {                               // four-point twinkle
    float d = sqrt(abs(vP.x)) + sqrt(abs(vP.y)); a = ss(1.0, 0.86, d);
    c = mix(c, vec3(1.0), ss(0.75, 0.35, d)); a *= 1.0 - t * t;
  } else if (k < 3.5) {                               // ring that thins out as it grows
    float w = mix(0.3, 0.04, t); a = ss(w, w * 0.45, abs(r - (0.95 - w))) * (1.0 - t * t);
    c = mix(c, vec3(1.0), 0.45 * (1.0 - t));
  } else if (k < 4.5) {                               // solid little chunk or blade
    float d = abs(vP.x) + abs(vP.y) * 1.9; a = ss(1.0, 0.9, d) * ss(1.0, 0.75, t);
    c *= vP.y > 0.0 ? 1.12 : 0.8;
  } else if (k < 5.5) { a = pow(max(0.0, 1.0 - r), 2.2) * (1.0 - t);
  } else if (k < 6.5) {                               // toy star with an ink outline
    float an = atan(vP.x, vP.y), w = abs(floor(0.5 + an / 1.25664) * 1.25664 - an);
    float f = r * (cos(w) + 1.75 * sin(w)); a = ss(1.0, 0.94, f);
    c = mix(vec3(0.1, 0.13, 0.25), mix(c, vec3(1.0, 0.98, 0.85), ss(0.5, 0.1, f)), ss(0.76, 0.7, f)); a *= 1.0 - t * t;
  } else {                                            // flare: hot heart and long rays
    vec2 q = abs(vP), m = q.yx; float ray = max(0.0, 1.0 - q.x) * ss(0.075, 0.0, q.y / max(0.05, 1.0 - q.x)) + max(0.0, 1.0 - m.x) * ss(0.075, 0.0, m.y / max(0.05, 1.0 - m.x)) * 0.7;
    float g = pow(max(0.0, 1.0 - r), 3.0), h = ss(0.26, 0.1, r); a = clamp(g * 1.1 + ray + h, 0.0, 1.0); c = mix(c, vec3(1.0), clamp(h + ray * 0.6, 0.0, 1.0)); a *= 1.0 - t;
  }
  a *= vCol.a * ss(0.0, 1.0, vK.w); if (a < 0.004) discard;
  gl_FragColor = vec4(c * a, a * (1.0 - vK.y));       // premultiplied: vK.y = 1 is pure light
}`;

export function createParticles(scene, { max = 1400, fixed = 96, pics = null } = {}) {
  const g = new THREE.InstancedBufferGeometry(), data = new Float32Array(max * STRIDE);
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const buf = new THREE.InstancedInterleavedBuffer(data, STRIDE, 1); buf.setUsage(THREE.DynamicDrawUsage);
  for (let i = 0; i < 6; i++) g.setAttribute('a' + i, new THREE.InterleavedBufferAttribute(buf, 4, i * 4));
  g.instanceCount = max;
  const uniforms = { uTime: { value: 0 }, uCamVel: { value: new THREE.Vector3() } };
  if (pics) { uniforms.uPics = { value: pics }; uniforms.uGo = { value: new THREE.Vector3() }; }
  const mat = new THREE.ShaderMaterial({ defines: pics ? { SKINS: 1 } : {}, vertexShader: vert, fragmentShader: frag, uniforms, transparent: true, depthWrite: false, premultipliedAlpha: true, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(g, mat); mesh.name = 'fx-particles'; mesh.frustumCulled = false; mesh.renderOrder = 12; scene.add(mesh);
  const ring = max - fixed; let head = 0, fresh = 0, used = 0, now = 0;

  const write = (i, x, y, z, vx, vy, vz, life, s0, s1, rot, spin, color, alpha, shape, add, drag, grav, floor, stretch, quick, still) => {
    const o = i * STRIDE;
    data[o] = x; data[o + 1] = y; data[o + 2] = z; data[o + 3] = now; data[o + 4] = vx; data[o + 5] = vy; data[o + 6] = vz; data[o + 7] = life;
    data[o + 8] = s0; data[o + 9] = s1; data[o + 10] = rot; data[o + 11] = spin;
    data[o + 12] = (color >> 16 & 255) / 255; data[o + 13] = (color >> 8 & 255) / 255; data[o + 14] = (color & 255) / 255; data[o + 15] = alpha;
    data[o + 16] = shape; data[o + 17] = add; data[o + 18] = drag; data[o + 19] = grav; data[o + 20] = floor; data[o + 21] = stretch; data[o + 22] = quick; data[o + 23] = still;
  };
  return {
    mesh, uniforms,
    begin(time) { now = time; uniforms.uTime.value = time; used = 0; },
    // Flying particle. quick = 1 grows fast then settles; + MOVE (fx-pictures.js) for a picture.
    emit(x, y, z, vx, vy, vz, life, s0, s1, color, alpha, shape, add = 0, drag = 1, grav = 0, floor = -1e6, stretch = 0, quick = 0) {
      write(fixed + head, x, y, z, vx, vy, vz, life, s0, s1, Math.random() * 6.283, (Math.random() - 0.5) * 6, color, alpha, shape, add, drag, grav, floor, stretch, quick, 0);
      head = (head + 1) % ring; fresh++;
    },
    // Sprite for this frame only.
    place(x, y, z, size, rot, color, alpha, shape, add = 0, floor = -1e6) {
      if (used < fixed) write(used++, x, y, z, 0, 0, 0, 1, size, size, rot, 0, color, alpha, shape, add, 1, 0, floor, 0, 0, 1);
    },
    end() {
      // Sprites not placed this frame go dark.
      for (let i = used; i < fixed; i++) data[i * STRIDE + 15] = 0;
      buf.addUpdateRange(0, fixed * STRIDE);
      if (fresh >= ring) buf.addUpdateRange(fixed * STRIDE, ring * STRIDE);
      else if (fresh) {
        const from = head - fresh;
        if (from >= 0) buf.addUpdateRange((fixed + from) * STRIDE, fresh * STRIDE);
        else { buf.addUpdateRange((fixed + from + ring) * STRIDE, -from * STRIDE); if (head) buf.addUpdateRange(fixed * STRIDE, head * STRIDE); }
      }
      buf.needsUpdate = true; fresh = 0;
    },
    dispose() { scene.remove(mesh); g.dispose(); mat.dispose(); },
  };
}
