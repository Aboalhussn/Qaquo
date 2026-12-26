// Exhaust flames (one instanced draw) and the screen speed lines (one ring near the edges, nothing in the middle).
import * as THREE from 'three';
import { SS } from './fx-glsl.js';
import { FORM, PAINT } from './fx-flames.js';

// skins: karts in a skin are about; their flames have forms of their own (fx-flames.js), in the same draw call.
export function createFlames(scene, max = 16, skins = false) {
  // Two nested teardrops, open at the nozzle, pointing back along +z. x = layer: 0 outer, 1 core
  const pos = [], layer = [], idx = [], A = 18, Z = 9;
  for (let l = 0; l < 2; l++) for (let j = 0; j <= Z; j++) for (let i = 0; i <= A; i++) {
    const t = j / Z, a = i / A * Math.PI * 2, r = (0.55 + 0.75 * Math.sin(Math.min(1, t * 2.6) * Math.PI / 2)) * Math.pow(1 - t, 0.6) * (l ? 0.55 : 1);
    pos.push(Math.cos(a) * r, Math.sin(a) * r, t * (l ? 0.72 : 1)); layer.push(l);
    if (j < Z && i < A) { const o = l * (Z + 1) * (A + 1) + j * (A + 1) + i; idx.push(o, o + A + 1, o + 1, o + 1, o + A + 1, o + A + 2); }
  }
  const S = skins ? 20 : 16, data = new Float32Array(max * S), g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('layer', new THREE.Float32BufferAttribute(layer, 1)); g.setIndex(idx);
  const buf = new THREE.InstancedInterleavedBuffer(data, S, 1); buf.setUsage(THREE.DynamicDrawUsage);
  for (let i = 0; i < S / 4; i++) g.setAttribute('f' + i, new THREE.InterleavedBufferAttribute(buf, 4, i * 4));
  const uniforms = { uTime: { value: 0 } };
  const mat = new THREE.ShaderMaterial({
    uniforms, defines: skins ? { SKINS: 1 } : {}, transparent: true, depthWrite: false, premultipliedAlpha: true, side: THREE.DoubleSide,
    // f0 nozzle, seed / f1 quaternion / f2 radius, length, power, form / f3 colour, how much it covers / f4 second colour, side
    vertexShader: `attribute vec4 f0, f1, f2, f3; attribute float layer; uniform float uTime; varying vec3 vN, vV, vCol; varying vec3 vK;
      vec3 turn(vec4 q, vec3 v) { return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
      ${FORM}void main() { float z = position.z, s = f0.w, w = 1.0 + z * (0.22 * sin(z * 13.0 - uTime * 46.0 + s) + 0.12 * sin(z * 23.0 - uTime * 71.0 + s * 3.0));
        vec3 p = vec3(position.xy * f2.x * w, z * f2.y * (0.9 + 0.1 * sin(uTime * 57.0 + s)));
        p.x += z * z * f2.x * 0.7 * sin(uTime * 31.0 + s - z * 5.0); p.y += z * z * f2.x * 0.5 * sin(uTime * 37.0 + s * 2.0 - z * 6.0) + z * z * 0.06;
        vec3 side = vec3(normalize(position.xy + 1e-4), 0.25);
#ifdef SKINS
        #define VIEW modelViewMatrix
        vF = vec4(side.xy, f2.w, f3.w); vB = f4.rgb; if (f2.w > 0.5) { if (layer > 0.5) z /= 0.72; p = form(f2.w, side.xy, z, layer, uTime, s, f4.w) * vec3(f2.x, f2.x, f2.y); if (f2.w > 1.5 && f2.w < 2.5) side = vec3(0.1, 1.0, 0.0); }
#else
        #define VIEW viewMatrix
#endif
        vec4 mv = VIEW * vec4(f0.xyz + turn(f1, p), 1.0);
        vN = (VIEW * vec4(turn(f1, side), 0.0)).xyz; vV = -mv.xyz; vCol = f3.rgb; vK = vec3(layer, z, f2.z);
        gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `${SS}varying vec3 vN, vV, vCol; varying vec3 vK;
      ${PAINT}void main() {
#ifdef SKINS
        if (vF.z > 0.5) { paint(); return; }
#endif
        float f = abs(dot(normalize(vN), normalize(vV))), z = vK.y, a; vec3 c;
        if (vK.x < 0.5) { a = 0.95 * f * sqrt(f) * ss(1.0, 0.6, z); c = mix(mix(vCol, vec3(1.0, 0.86, 0.35), 0.45 * (1.0 - z)), vCol, z); }
        else { a = 0.95 * ss(0.72, 0.42, z) * ss(0.0, 0.5, f); c = mix(vec3(1.0, 0.99, 0.9), vec3(1.0, 0.85, 0.35), z * 1.4); }
        a *= vK.z; gl_FragColor = vec4(c * a, a * 0.55); }`,
  });
  const mesh = new THREE.Mesh(g, mat); mesh.name = 'fx-flames'; mesh.frustumCulled = false; mesh.renderOrder = 10; scene.add(mesh); let n = 0;
  return {
    mesh, begin(t) { n = 0; uniforms.uTime.value = t; },
    add(x, y, z, q, radius, length, power, color, seed, form = 0, solid = 0, second = 0, side = 1) {
      if (n >= max) return; const o = n++ * S;
      data[o] = x; data[o + 1] = y; data[o + 2] = z; data[o + 3] = seed; data[o + 4] = q.x; data[o + 5] = q.y; data[o + 6] = q.z; data[o + 7] = q.w; data[o + 8] = radius; data[o + 9] = length; data[o + 10] = power;
      data[o + 12] = (color >> 16 & 255) / 255; data[o + 13] = (color >> 8 & 255) / 255; data[o + 14] = (color & 255) / 255;
      if (skins) { data[o + 11] = form; data[o + 15] = solid; data[o + 16] = (second >> 16 & 255) / 255; data[o + 17] = (second >> 8 & 255) / 255; data[o + 18] = (second & 255) / 255; data[o + 19] = side; }
    },
    end() { g.instanceCount = n; mesh.visible = n > 0; if (n) { buf.addUpdateRange(0, n * S); buf.needsUpdate = true; } },
    dispose() { scene.remove(mesh); g.dispose(); mat.dispose(); },
  };
}

export function createSpeedLines(scene) {
  const N = 40, pos = [], idx = [];
  for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); pos.push(c * 0.6, s * 0.6, 0, c * 1.5, s * 1.5, 0); if (i < N) { const o = i * 2; idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  const uniforms = { uTime: { value: 0 }, uPower: { value: 0 }, uTint: { value: new THREE.Color(1, 1, 1) } };
  const mat = new THREE.ShaderMaterial({
    uniforms, transparent: true, depthTest: false, depthWrite: false, premultipliedAlpha: true, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 vP; void main() { vP = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `precision highp float; ${SS}varying vec2 vP; uniform float uTime, uPower; uniform vec3 uTint;
      float h(float n) { return fract(sin(n * 91.345) * 47453.545); }
      float lines(float an, float r, float n, float off) {
        float x = an * n, id = floor(x), beat = uTime * (5.0 + 4.0 * h(id + off)) + h(id * 1.7 + off) * 9.0, k = floor(beat), f = fract(beat);
        float on = step(0.52, h(id * 3.1 + k * 7.7 + off)), from = 0.74 + 0.3 * h(id * 5.3 + k + off) + 0.16 * f;
        float w = 0.44 * clamp((r - from) / 0.55, 0.0, 1.0), d = abs(fract(x) - 0.5);
        return on * ss(w, w * 0.55, d) * step(from, r) * sin(f * 3.14159); }
      void main() { float r = length(vP), an = atan(vP.y, vP.x) / 6.28318 + 0.5;
        float a = max(lines(an, r, 64.0, 0.0), lines(an, r, 38.0, 17.0) * 0.85), b = ss(0.85, 1.5, r) * 0.16;
        a *= ss(0.7, 1.0, r) * 0.78; vec3 c = mix(vec3(1.0, 0.98, 0.92), uTint, 0.28);
        gl_FragColor = vec4((c * a + uTint * b) * uPower, a * uPower); }`,
  });
  const mesh = new THREE.Mesh(g, mat); mesh.name = 'fx-speedlines'; mesh.frustumCulled = false; mesh.renderOrder = 1000; mesh.visible = false; scene.add(mesh);
  return {
    mesh, set(time, power, color) { mesh.visible = power > 0.02; uniforms.uTime.value = time % 100; uniforms.uPower.value = power; if (color !== undefined) uniforms.uTint.value.setRGB((color >> 16 & 255) / 255, (color >> 8 & 255) / 255, (color & 255) / 255); },
    dispose() { scene.remove(mesh); g.dispose(); mat.dispose(); },
  };
}
