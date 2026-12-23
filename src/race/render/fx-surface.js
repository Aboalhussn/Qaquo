// Things that lie on the ground: skid marks (one ring-buffer mesh) and decals (contact shadow, light pool, landing ring).
import * as THREE from 'three';
import { SS } from './fx-glsl.js';

const flat = { transparent: true, depthWrite: false, premultipliedAlpha: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, side: THREE.DoubleSide };

export function createSkids(scene, { max = 900, life = 7 } = {}) {
  const S = 9, data = new Float32Array(max * 4 * S), index = new Uint16Array(max * 6);
  for (let i = 0; i < max; i++) { const o = i * 4; index.set([o, o + 1, o + 2, o + 1, o + 3, o + 2], i * 6); }
  const g = new THREE.BufferGeometry(), buf = new THREE.InterleavedBuffer(data, S); buf.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('position', new THREE.InterleavedBufferAttribute(buf, 3, 0)); g.setAttribute('aInfo', new THREE.InterleavedBufferAttribute(buf, 3, 3)); g.setAttribute('aHot', new THREE.InterleavedBufferAttribute(buf, 3, 6)); g.setIndex(new THREE.BufferAttribute(index, 1));
  const uniforms = { uTime: { value: 0 }, uLife: { value: life } };
  const mat = new THREE.ShaderMaterial({
    ...flat, uniforms,
    vertexShader: `attribute vec3 aInfo, aHot; uniform float uTime, uLife; varying vec4 v; varying vec3 vHot;
      void main() { float age = uTime - aInfo.x; v = vec4(aInfo.y, aInfo.z * clamp(1.0 - age / uLife, 0.0, 1.0), exp(-age * 9.0), 0.0); vHot = aHot;
        gl_Position = v.y <= 0.0 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `${SS}varying vec4 v; varying vec3 vHot;
      void main() { float e = 1.0 - v.x * v.x, a = ss(0.0, 0.45, e) * v.y * (0.75 + 0.25 * cos(v.x * 9.0)); float hot = v.z * step(0.01, dot(vHot, vHot));
        gl_FragColor = vec4(mix(vec3(0.07, 0.075, 0.11) * a, vHot * ss(0.35, 1.0, e), hot), a * (1.0 - hot * 0.4)); }`,
  });
  const mesh = new THREE.Mesh(g, mat); mesh.name = 'fx-skids'; mesh.frustumCulled = false; mesh.renderOrder = 3; scene.add(mesh);
  let head = 0, fresh = 0, now = 0;
  const v = (o, x, y, z, u, a, c) => { data[o] = x; data[o + 1] = y; data[o + 2] = z; data[o + 3] = now; data[o + 4] = u; data[o + 5] = a; data[o + 6] = (c >> 16 & 255) / 255; data[o + 7] = (c >> 8 & 255) / 255; data[o + 8] = (c & 255) / 255; };
  return {
    mesh,
    begin(t) { now = t; uniforms.uTime.value = t; },
    // w is one wheel's memory: { on, x, y, z, a, b, c, d, has }. Call every frame; on = rubber is on the road.
    draw(w, on, x, y, z, width, alpha, hot) {
      if (!on) { w.on = w.has = false; return; }
      if (!w.on) { w.on = true; w.has = false; w.x = x; w.y = y; w.z = z; return; }
      const dx = x - w.x, dz = z - w.z, l = Math.hypot(dx, dz);
      if (l < 0.32) return;
      if (l > 6) { w.on = false; return; }
      const nx = -dz / l * width, nz = dx / l * width;
      if (!w.has) { w.a = w.x - nx; w.b = w.z - nz; w.c = w.x + nx; w.d = w.z + nz; w.has = true; }
      const o = head * 4 * S, a2 = x - nx, b2 = z - nz, c2 = x + nx, d2 = z + nz;
      v(o, w.a, w.y, w.b, -1, alpha, hot); v(o + S, w.c, w.y, w.d, 1, alpha, hot); v(o + 2 * S, a2, y, b2, -1, alpha, hot); v(o + 3 * S, c2, y, d2, 1, alpha, hot);
      w.x = x; w.y = y; w.z = z; w.a = a2; w.b = b2; w.c = c2; w.d = d2; head = (head + 1) % max; fresh++;
    },
    end() {
      if (!fresh) return; const n = 4 * S, from = head - fresh;
      if (fresh >= max) buf.addUpdateRange(0, max * n);
      else if (from >= 0) buf.addUpdateRange(from * n, fresh * n);
      else { buf.addUpdateRange((from + max) * n, -from * n); if (head) buf.addUpdateRange(0, head * n); }
      buf.needsUpdate = true; fresh = 0;
    },
    dispose() { scene.remove(mesh); g.dispose(); mat.dispose(); },
  };
}

// Instanced flat quads. kind 0 = shadow, 1 = pool of light, 2 = ring.
export function createDecals(scene, max = 24) {
  const S = 16, data = new Float32Array(max * S), g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1]), 3)); g.setIndex([0, 2, 1, 0, 3, 2]);
  const buf = new THREE.InstancedInterleavedBuffer(data, S, 1); buf.setUsage(THREE.DynamicDrawUsage);
  for (let i = 0; i < 4; i++) g.setAttribute('d' + i, new THREE.InterleavedBufferAttribute(buf, 4, i * 4));
  const mat = new THREE.ShaderMaterial({
    ...flat,
    vertexShader: `attribute vec4 d0, d1, d2, d3; varying vec2 vP; varying vec4 vC; varying vec2 vK;
      void main() { vP = position.xz; vC = d3; vK = vec2(d0.w, d1.w);
        gl_Position = projectionMatrix * viewMatrix * vec4(d0.xyz + d1.xyz * position.x + d2.xyz * position.z, 1.0); }`,
    fragmentShader: `${SS}varying vec2 vP; varying vec4 vC; varying vec2 vK;
      void main() { float a, r = length(vP);
        if (vK.x < 0.5) { vec2 q = max(abs(vP) - vec2(0.34, 0.42), 0.0) / vec2(0.66, 0.58); a = 1.0 - ss(0.0, 1.0, length(q)); a = a * vC.a; gl_FragColor = vec4(vC.rgb * a, a); }
        else if (vK.x < 1.5) { a = pow(max(0.0, 1.0 - r), 1.7) * vC.a; gl_FragColor = vec4(vC.rgb * a, a * 0.15); }
        else { float w = mix(0.34, 0.05, vK.y); a = ss(w, 0.0, abs(r - (1.0 - w))) * vC.a; gl_FragColor = vec4(vC.rgb * a, a); } }`,
  });
  const mesh = new THREE.Mesh(g, mat); mesh.name = 'fx-decals'; mesh.frustumCulled = false; mesh.renderOrder = 4; scene.add(mesh); let n = 0;
  return {
    mesh, begin() { n = 0; },
    // (rx..) right and (bx..) back half-axes on the ground plane
    add(kind, x, y, z, rx, ry, rz, bx, by, bz, color, alpha, t = 0) {
      if (n >= max || alpha <= 0.003) return; const o = n++ * S;
      data[o] = x; data[o + 1] = y; data[o + 2] = z; data[o + 3] = kind; data[o + 4] = rx; data[o + 5] = ry; data[o + 6] = rz; data[o + 7] = t; data[o + 8] = bx; data[o + 9] = by; data[o + 10] = bz;
      data[o + 12] = (color >> 16 & 255) / 255; data[o + 13] = (color >> 8 & 255) / 255; data[o + 14] = (color & 255) / 255; data[o + 15] = alpha;
    },
    end() { g.instanceCount = n; mesh.visible = n > 0; if (n) { buf.addUpdateRange(0, n * S); buf.needsUpdate = true; } },
    dispose() { scene.remove(mesh); g.dispose(); mat.dispose(); },
  };
}
