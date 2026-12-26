// Ribbons that a boosting kart in a skin leaves behind: light trails, woven carpets, garlands. They stay where they were laid, so they bend with the road.
// One mesh with a ring buffer for all karts: one draw call, none while nobody boosts. Only made when somebody wears such a skin (fx-skins.js).
import * as THREE from 'three';
import { SS } from './fx-glsl.js';

export const RIBBON = { light: 0, barbs: 1, vine: 2, stars: 3, frost: 4, bulbs: 5, neon: 6, bars: 7, sadu: 8, beads: 9, pin: 10, cloth: 11, tracks: 12 };
export function createRibbons(scene, { max = 380, step = 0.7 } = {}) {
  const S = 16, data = new Float32Array(max * 4 * S), index = new Uint16Array(max * 6);
  for (let i = 0; i < max; i++) { const o = i * 4; index.set([o, o + 1, o + 2, o + 1, o + 3, o + 2], i * 6); }
  const g = new THREE.BufferGeometry(), buf = new THREE.InterleavedBuffer(data, S); buf.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('position', new THREE.InterleavedBufferAttribute(buf, 3, 0)); for (const [n, l, o] of [['r0', 4, 3], ['r1', 3, 7], ['rA', 3, 10], ['rB', 3, 13]]) g.setAttribute(n, new THREE.InterleavedBufferAttribute(buf, l, o)); g.setIndex(new THREE.BufferAttribute(index, 1));
  const uniforms = { uTime: { value: 0 }, uGo: { value: new THREE.Vector3() } };
  const mat = new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, premultipliedAlpha: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
    // r0 birth, across -1..1, metres along, kind / r1 life, strength, metres across / two colours
    vertexShader: `attribute vec4 r0; attribute vec3 r1, rA, rB; uniform float uTime; uniform vec3 uGo; varying vec4 vR; varying vec3 vA, vB, vS;
      void main() { float age = uTime - r0.x, t = min(1.0, age / max(r1.x, 0.001)); if (age < 0.0 || age > r1.x + 0.4 || r1.y <= 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; } // long gone, with all four corners
        
        vec3 p = position - uGo * age; if (r0.w > 10.5 && r0.w < 11.5) p.y += 0.09 * sin(r0.z * 2.6 - uTime * 11.0) * min(1.0, age * 5.0); // cloth waves
        vec4 mv = modelViewMatrix * vec4(p, 1.0); vR = r0; vR.x = t; vA = rA; vB = rB; vS = vec3(r1.y * smoothstep(0.6, 2.4, -mv.z), r1.z, 0.0); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `${SS}varying vec4 vR; varying vec3 vA, vB, vS; uniform float uTime;
      float line(float v, float w) { return ss(w, w * 0.5, abs(fract(v) - 0.5)); }
      float h(float n) { return fract(sin(n * 91.345) * 47453.545); }
      void main() { float t = vR.x, u = vR.y, x = abs(u), v = vR.z, k = vR.w, w = vS.y, end = 1.0 - t, a, solid = 0.95; vec3 c = vA, W = vec3(1.0, 0.99, 0.95);
        float q = v / w; // squares across the ribbon: u goes -1..1, q one step for its whole width
        if (k < 0.5) { float d = x / max(0.05, end); a = ss(1.0, 0.0, d) * 0.55 + ss(0.42, 0.25, d); c = mix(vA, vB, ss(0.4, 0.1, d)); a *= ss(0.0, 0.06, t); solid = 0.35; }
        else if (k < 1.5) { float d = abs(fract(q * 1.6 + x * 0.8) - 0.5), y = x / max(0.05, sqrt(end)); a = max(ss(0.34, 0.24, d) * ss(1.0, 0.85, y), ss(0.16, 0.1, x)); c = mix(vA, vB, ss(0.55, 0.75, x)); c = mix(c, W, ss(0.12, 0.06, x)); }
        else if (k < 2.5) { float s = u - 0.35 * sin(q * 3.14159); a = ss(0.15, 0.09, abs(s)); c = vA * 0.75; float i = floor(q * 1.5), o = mod(i + 64.0, 2.0) * 2.0 - 1.0; vec2 l = vec2((fract(q * 1.5) - 0.5) / 0.5, (u - o * 0.52) / 0.4); l = vec2(l.x + l.y * o * 0.5, l.y); float r = abs(l.x) * 1.25 + l.y * l.y; if (r < 1.0) { a = ss(1.0, 0.85, r); c = mix(vA, vB, mod(i + 64.0, 4.0) < 0.5 ? 1.0 : 0.0) * (l.x > 0.0 ? 1.0 : 0.82); } a *= ss(1.0, 0.6, t); }
        else if (k < 3.5) { vec2 g = vec2(q * 2.0, u); float i = floor(g.x), y = h(i) * 1.4 - 0.7, s = 0.25 + 0.35 * h(i + 7.0) * (0.6 + 0.4 * sin(uTime * 20.0 + i)); vec2 d = abs(vec2(fract(g.x) - 0.5, g.y - y)) / s; a = ss(1.0, 0.8, sqrt(d.x) + sqrt(d.y)); c = mix(W, vB, h(i + 3.0) * 0.6); float m = 0.5 * ss(1.0, 0.0, x) * end; c = mix(vA, c, a); a = max(a, m); solid = 0.35; }
        else if (k < 4.5) { float s = 0.75 + 0.25 * h(floor(q * 9.0)), e = ss(s, s - 0.12, x), i = floor(q * 2.0); vec2 d = vec2(fract(q * 2.0) - 0.5, u + 0.5 - h(i)); float an = atan(d.y, d.x), r = length(d), star = ss(0.07, 0.03, abs(sin(an * 3.0)) * r) * ss(0.36, 0.3, r); c = mix(vA, W, max(star, line(q * 2.0 + x * 0.8, 0.05) * 0.6)); a = e * mix(0.55, 0.95, star) * ss(1.0, 0.6, t); }
        else if (k < 5.5) { float y = u - 0.35 + 0.4 * abs(sin(q * 1.5708)); a = ss(0.1, 0.05, abs(y)); c = vec3(0.2, 0.3, 0.2); float i = floor(q * 2.0); vec2 d = vec2(fract(q * 2.0) - 0.5, (y + 0.22) * 0.5); float r = length(d), m = mod(i + 63.0, 3.0), on = 0.6 + 0.4 * step(0.5, fract(uTime * 5.0 + m / 3.0)); vec3 b = (m < 0.5 ? vA : m < 1.5 ? vB : vec3(1.0, 0.8, 0.25)) * on; if (r < 0.27) { a = 1.0; c = mix(b * mix(1.1, 0.75, ss(0.12, 0.27, r)), W, ss(0.12, 0.05, length(d - vec2(-0.08, 0.08))) * 0.9); } else { float s = ss(0.5, 0.27, r) * 0.45 * on; if (s > a) { a = s; c = b; solid = 0.2; } } a *= ss(1.0, 0.8, t); }
        else if (k < 6.5) { float d = x / max(0.05, sqrt(end)), l = ss(0.22, 0.1, abs(d - 0.72)); a = max(l, 0.3 * ss(1.0, 0.3, d)); c = mix(vA, vB, 0.5 + 0.5 * sin(v * 1.4 - uTime * 14.0)); c = mix(c, W, ss(0.09, 0.03, abs(d - 0.72)) * 0.85); solid = 0.4; }
        else if (k < 7.5) { float i = floor(v * 5.0), y = u * 0.5 + 0.5, top = 0.2 + 0.8 * h(i + floor(uTime * 11.0) * 3.7) * (1.0 - 0.6 * t), cell = floor(y * 7.0); a = ss(0.42, 0.34, abs(fract(v * 5.0) - 0.5)) * ss(0.44, 0.34, abs(fract(y * 7.0) - 0.5)) * step(cell / 7.0, top); c = mix(vA, vB, cell / 6.0); solid = 0.45; a *= 0.95; }
        else if (k < 8.5) { float y = x, p = fract(q) - 0.5, z = abs(p) * 2.0 + floor(y * 6.0) / 6.0; z = floor(z * 5.0); c = z < 1.0 ? W : z < 2.0 ? vec3(0.1, 0.07, 0.12) : z < 3.0 ? vec3(1.0, 0.55, 0.12) : z < 4.0 ? vB : vA; if (y > 0.74) c = y > 0.94 ? vec3(0.1, 0.07, 0.12) : mod(floor(q * 6.0 + 64.0), 2.0) < 0.5 ? W : vec3(0.1, 0.07, 0.12); a = 0.96 * ss(1.0, 0.72, t); float e = t - 0.8; if (e > 0.0 && fract(u * 6.0) > 0.6) a *= 0.3; }
        else if (k < 9.5) { float i = floor(q), m = mod(i + 64.0, 4.0), s = m < 0.5 ? 0.98 : 0.62; vec2 d = vec2(fract(q) - 0.5, u * 0.5) * 2.0; float r = length(d) / s; vec3 b = m < 0.5 ? vB : vA; a = ss(1.0, 0.9, r); c = b * mix(1.15, 0.5, ss(0.3, 1.0, r)); c = mix(c, W, ss(0.35, 0.15, length(d - vec2(-0.2, 0.25)))); if (x < 0.12 && a < 0.5) { a = 1.0; c = vA * 0.6; } a *= ss(1.0, 0.75, t); }
        else if (k < 10.5) { float y = u - 0.22 * sin(q * 0.8), l = ss(0.26, 0.2, abs(abs(y) - 0.45)); a = l; c = y > 0.0 ? vA : mix(vB, W, 0.4 + 0.6 * ss(0.1, 0.02, abs(abs(y) - 0.42))); a *= ss(1.0, 0.5, t); }
        else if (k < 11.5) { float cut = 0.86 + 0.14 * x, s = 0.86 + 0.14 * sin(v * 2.6 - uTime * 11.0); c = (x > 0.72 ? vB : mod(floor(q * 0.8) + 64.0, 2.0) < 0.5 ? vA : mix(vA, W, 0.82)) * s; a = 0.97 * ss(cut, cut - 0.03, t); }
        else { float i = floor(q * 1.6); vec2 d = vec2((fract(q * 1.6) - 0.5) * 1.3, u - (mod(i + 64.0, 2.0) - 0.5) * 0.7); float r = length(d * vec2(1.0, 1.15)), toe = length(vec2(d.x + 0.36, (abs(d.y) - 0.17))); a = max(ss(0.4, 0.34, r), ss(0.15, 0.1, toe)) * 0.8 * ss(1.0, 0.5, t); c = vA; }
        a *= vS.x * ss(1.0, 0.9, t); if (a < 0.01) discard; gl_FragColor = vec4(c * a, a * solid); }`,
  });
  const mesh = new THREE.Mesh(g, mat); mesh.name = 'fx-ribbons'; mesh.frustumCulled = false; mesh.renderOrder = 9; mesh.visible = false; scene.add(mesh);
  let head = 0, now = 0, until = -1, lo = max, hi = -1;
  const put = (o, x, y, z, birth, u, v, w) => { data[o] = x; data[o + 1] = y; data[o + 2] = z; data[o + 3] = birth; data[o + 4] = u; data[o + 5] = v; data[o + 6] = w.kind; data[o + 7] = w.life; data[o + 8] = w.power; data[o + 9] = w.wide; const A = w.a, B = w.b; data[o + 10] = (A >> 16 & 255) / 255; data[o + 11] = (A >> 8 & 255) / 255; data[o + 12] = (A & 255) / 255; data[o + 13] = (B >> 16 & 255) / 255; data[o + 14] = (B >> 8 & 255) / 255; data[o + 15] = (B & 255) / 255; };
  return {
    mesh, uniforms, begin(t) { now = t; uniforms.uTime.value = t; mesh.visible = t < until; },
    // w: one ribbon's memory. Then its two edges now. The youngest piece is stretched until it is long enough, so the ribbon always ends at the kart.
    lay(w, on, lx, ly, lz, rx, ry, rz) {
      if (!on) { w.on = false; return; }
      const mx = (lx + rx) / 2, my = (ly + ry) / 2, mz = (lz + rz) / 2;
      if (!w.on) { w.on = true; w.slot = -1; w.v ??= 0; Object.assign(w, { lx, ly, lz, rx, ry, rz, birth: now }); return; }
      const go = uniforms.uGo.value, age = now - w.birth, d = Math.hypot(mx - (w.lx + w.rx) / 2 + go.x * age, my - (w.ly + w.ry) / 2, mz - (w.lz + w.rz) / 2 + go.z * age); if (d > 8) { w.on = false; return; } if (d < 0.02) return;
      if (w.slot < 0) { w.slot = head; head = (head + 1) % max; }
      const o = w.slot * 4 * S, v = w.v + d; put(o, w.lx, w.ly, w.lz, w.birth, -1, w.v, w); put(o + S, w.rx, w.ry, w.rz, w.birth, 1, w.v, w); put(o + 2 * S, lx, ly, lz, now, -1, v, w); put(o + 3 * S, rx, ry, rz, now, 1, v, w);
      buf.addUpdateRange(o, 4 * S); buf.needsUpdate = true; until = Math.max(until, now + w.life); mesh.visible = true;
      if (d >= step) { w.lx = lx; w.ly = ly; w.lz = lz; w.rx = rx; w.ry = ry; w.rz = rz; w.birth = now; w.v = v > 512 ? 0 : v; w.slot = -1; }
    },
    dispose() { scene.remove(mesh); g.dispose(); mat.dispose(); },
  };
}
