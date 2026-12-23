// Boost strips and ramps. Both are laid on env.ground, so what you see is what the wheels feel. 2 draw calls.
import * as THREE from 'three';

const INK = '#1b2140', CREAM = '#fff4de', YELLOW = '#ffc629', SKY = '#35b6ff', LIFT = 0.022;

// Eight-point star of two squares, as on Iraqi tiles
function star(c, x, y, r, fill, stroke, w) {
  c.beginPath(); for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, q = i % 2 ? r * 0.765 : r; c[i ? 'lineTo' : 'moveTo'](x + Math.sin(a) * q, y - Math.cos(a) * q); } c.closePath();
  if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = w; c.lineJoin = 'round'; c.stroke(); }
}
function stripes(c, x, y, w, h, size, a, b) {
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.fillStyle = a; c.fillRect(x, y, w, h); c.fillStyle = b;
  for (let i = -w - size; i < h + w; i += size * 2) { c.beginPath(); c.moveTo(x, y + i); c.lineTo(x + w, y + i + w); c.lineTo(x + w, y + i + w + size); c.lineTo(x, y + i + size); c.fill(); }
  c.restore();
}
// Atlas, 1024 px square. Top of the ramp: x 0..620, y 0 = the lip. Side: x 660..820. Back: x 850..1010.
function rampTexture(quality) {
  const n = 1024, k = quality === 'low' ? 0.5 : 1, cv = document.createElement('canvas'); cv.width = cv.height = n * k;
  const c = cv.getContext('2d'); c.scale(k, k); c.fillStyle = INK; c.fillRect(0, 0, n, n);
  const g = c.createLinearGradient(0, 0, 0, n); g.addColorStop(0, '#5fc8ff'); g.addColorStop(1, '#1e97ea'); c.fillStyle = g; c.fillRect(0, 0, 640, n);
  c.save(); c.beginPath(); c.rect(84, 0, 452, n); c.clip(); c.globalAlpha = 0.16; for (let y = 40; y < n; y += 113) for (let x = 84 + 56; x < 560; x += 113) star(c, x, y, 50, null, '#ffffff', 7); c.restore();
  stripes(c, 0, 0, 70, n, 64, YELLOW, INK); stripes(c, 550, 0, 90, n, 64, YELLOW, INK);
  c.fillStyle = CREAM; c.fillRect(70, 0, 13, n); c.fillRect(537, 0, 13, n);
  const arrow = () => { c.beginPath(); for (const [x, y] of [[310, 150], [512, 470], [396, 470], [396, 790], [224, 790], [224, 470], [108, 470]]) c.lineTo(x, y); c.closePath(); };
  c.lineJoin = 'round'; arrow(); c.strokeStyle = INK; c.lineWidth = 44; c.stroke(); c.fillStyle = CREAM; c.fill(); c.strokeStyle = CREAM; c.lineWidth = 12; c.stroke();
  star(c, 310, 905, 62, YELLOW, INK, 12); star(c, 310, 905, 26, CREAM, INK, 8);
  c.fillStyle = CREAM; c.fillRect(0, 0, 640, 40); c.fillStyle = YELLOW; c.fillRect(0, 40, 640, 26); c.fillStyle = INK; c.fillRect(0, 66, 640, 10); c.fillStyle = CREAM; c.fillRect(0, n - 26, 640, 26);
  stripes(c, 650, 0, 180, n, 76, YELLOW, INK); c.fillStyle = INK; c.fillRect(650, 0, 26, n); // side: dark foot
  c.fillStyle = SKY; c.fillRect(840, 0, 184, n); c.fillStyle = INK; c.fillRect(840, 0, 24, n); c.fillStyle = CREAM; c.fillRect(986, 0, 38, n);
  for (let y = 62; y < 700; y += 124) star(c, 926, y, 44, YELLOW, INK, 9);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

function buildRamps(env) {
  const T = env.track, pos = [], nor = [], uv = [], idx = [], n = 20, U = p => p / 1024, V = p => 1 - p / 1024;
  const put = (p, a, b) => (pos.push(p.x, p.y, p.z), uv.push(U(a), V(b)), nor.push(0, 1, 0), pos.length / 3 - 1);
  const quad = (a, b, c, d) => idx.push(a, b, c, a, c, d);
  for (const r of env.features.ramps) {
    const w = r.width / 2, up = t => r.height * t ** 1.35;
    const point = (t, side) => { // read the ground a hair inside, where the ramp surely is, then use the exact height
      const s = r.s + t * r.length, e = T.at(s, r.d + side * w), i = T.at(r.s + Math.min(Math.max(t, 0.002), 0.998) * r.length, r.d + side * (w - 0.03)), g = env.ground(i.x, i.z, i.i);
      const inside = g.ramp ? up(Math.min(1, Math.max(0, T.wrap(g.s - r.s) / r.length))) : 0;
      return { x: e.x, z: e.z, base: g.y - inside, y: g.y - inside + up(t) };
    };
    const rows = Array.from({ length: n + 1 }, (_, i) => { const t = (i / n) ** 0.85; return [t, point(t, -1), point(t, 1)]; });
    let a = null; // top; split across so the texture stays straight
    for (const [t, l, q] of rows) { const y = 1023 - t * 1022, lift = t === 0 ? 0.012 : 0.004, b = [put({ ...l, y: l.y + lift }, 1, y), put({ ...q, y: q.y + lift }, 619, y)]; if (a) quad(a[0], a[1], b[1], b[0]); a = b; }
    for (const side of [1, 2]) { a = null; for (const row of rows) { const p = row[side], y = 8 + row[0] * 1000, h = Math.max(0, p.y - p.base), b = [put({ ...p, y: p.base - 0.15 }, 664, y), put(p, 676 + h * 118, y)]; if (a) side === 1 ? quad(a[0], a[1], b[1], b[0]) : quad(a[1], a[0], b[0], b[1]); a = b; } }
    const [, l, q] = rows[n]; quad(put({ ...q, y: q.base - 0.15 }, 850, 0), put({ ...l, y: l.base - 0.15 }, 850, 620), put(l, 1018, 620), put(q, 1018, 0));
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

function buildStrips(env) {
  const T = env.track, pos = [], uv = [], fin = [], idx = [];
  const put = (s, d, up, a, b, f) => { const p = T.at(s, d), g = env.ground(p.x, p.z, p.i); pos.push(p.x, g.y + up, p.z); uv.push(a, b); fin.push(f); };
  for (const r of env.features.strips) {
    const n = Math.ceil(r.length / 0.35), w = r.width / 2, span = r.length;
    // panel, then a low curtain of light on each side so the strip can be seen from far away
    for (const [d0, d1, h, f] of [[-w, w, 0, 0], [-w, -w, 0.8, 1], [w, w, 0.8, 1]]) {
      const o = pos.length / 3;
      for (let i = 0; i <= n; i++) { const t = i / n, s = r.s + t * r.length; put(s, r.d + d0, LIFT, t * span, f ? 0 : -w, f); put(s, r.d + d1, LIFT + h, t * span, f ? 1 : w, f); if (i < n) { const k = o + i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aFin', new THREE.Float32BufferAttribute(fin, 1)); g.setIndex(idx);
  return g;
}
const stripMaterial = r => new THREE.ShaderMaterial({
  uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uTime: { value: 0 }, uSize: { value: new THREE.Vector2(r.length, r.width / 2) } }]),
  transparent: true, depthWrite: false, premultipliedAlpha: true, side: THREE.DoubleSide, fog: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2,
  vertexShader: `attribute float aFin; varying vec2 vU; varying float vF;
    #include <fog_pars_vertex>
    void main() { vU = uv; vF = aFin; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
    }`,
  fragmentShader: `uniform float uTime; uniform vec2 uSize; varying vec2 vU; varying float vF;
    #include <fog_pars_fragment>
    vec3 lin(vec3 c) { return pow(c, vec3(2.2)); }
    // covered part of a band around 0 with half width w, soft by one pixel
    float band(float d, float w, float px) { return clamp((w - abs(d)) / px + 0.5, 0.0, 1.0); }
    void main() {
      vec3 ink = lin(vec3(0.09, 0.11, 0.24)), yel = lin(vec3(1.0, 0.77, 0.12)), sky = lin(vec3(0.16, 0.70, 1.0)), cream = lin(vec3(1.0, 0.965, 0.88));
      float a = 1.0; vec3 c;
      if (vF > 0.5) { float run = 0.6 + 0.4 * sin(vU.x * 1.8 - uTime * 11.0); a = pow(1.0 - vU.y, 1.6) * 0.85 * run * smoothstep(0.0, 0.8, vU.x) * smoothstep(0.0, 0.8, uSize.x - vU.x); c = mix(sky, cream, 0.35 * run) * a; a *= 0.35; }
      else {
        vec2 px = max(fwidth(vU), vec2(1e-4)); float per = 2.3334, along = vU.x + abs(vU.y) * 0.85 - uTime * 4.2, f = (fract(along / per) - 0.5) * per, pc = px.x + px.y * 0.85;
        float far = clamp(pc / per * 1.3 - 0.5, 0.0, 1.0);        // too small to draw: settle on the average colour
        float wave = 0.5 + 0.5 * sin(uTime * 9.0 - vU.x * 1.4);
        c = mix(ink, sky * 0.45, 0.35 * smoothstep(0.0, uSize.x, vU.x));
        vec3 chev = mix(yel, cream, 0.25 * wave) * 1.12;
        c = mix(c, chev, mix(band(f, 0.58, pc), 0.5, far)); c = mix(c, cream * 1.15, mix(band(f - 0.48, 0.13, pc), 0.12, far));
        float side = uSize.y - abs(vU.y), end = min(vU.x, uSize.x - vU.x);
        c = mix(c, ink, band(side - 0.29, 0.07, px.y)); c = mix(c, mix(sky, cream, 0.35 * wave) * 1.15, band(side - 0.1, 0.125, px.y)); // glowing rails
        // row of tile stars at the entry and the exit
        vec2 q = vec2((fract((vU.y + uSize.y) / 0.4) - 0.5) * 0.4, end - 0.24); vec2 e = abs(q); float oct = min(max(e.x, e.y), (e.x + e.y) * 0.7071);
        c = mix(c, ink, band(end - 0.24, 0.27, px.x)); c = mix(c, cream * 1.1, clamp((0.13 - oct) / max(px.x, px.y) + 0.5, 0.0, 1.0) * step(0.2, side)); c = mix(c, ink, clamp((0.055 - length(q)) / max(px.x, px.y) + 0.5, 0.0, 1.0) * step(0.2, side));
      }
      gl_FragColor = vec4(c, a);
      #include <colorspace_fragment>
      #include <fog_fragment>
    }`,
});

export function createFeatureViews({ scene, env, quality = 'high' }) {
  const root = new THREE.Group(); root.name = 'features'; scene.add(root); const junk = []; let clock = 0, strips = null;
  if (env.features.ramps.length) {
    const map = rampTexture(quality), g = buildRamps(env), m = new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: 0.22, roughness: 0.7 });
    const ramps = new THREE.Mesh(g, m); ramps.name = 'ramps'; ramps.castShadow = ramps.receiveShadow = true; root.add(ramps); junk.push(map, g, m);
  }
  if (env.features.strips.length) {
    const g = buildStrips(env), m = stripMaterial(env.features.strips[0]);
    strips = new THREE.Mesh(g, m); strips.name = 'strips'; strips.renderOrder = 1; root.add(strips); junk.push(g, m);
  }
  return {
    root,
    update(dt, time) { clock = time ?? clock + dt; if (strips) strips.material.uniforms.uTime.value = clock % 1000; },
    dispose() { scene.remove(root); for (const o of junk) o.dispose(); },
  };
}
