// Everything you see of the items: pickup lanterns, the pomegranate bomb, its blast, shield bubbles, slowed karts.
// Reads the race state only. Each kind of thing is one InstancedMesh, hidden while empty.
// The shared motif is the khatim, the eight-pointed star made of two crossed squares.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { ITEMS } from '../sim/config.js';

const COL = { teal: 0x16d6cf, blue: 0x1557d6, gold: 0xffb928, goldDark: 0xd9820f, amber: 0xffd76a, cream: 0xfff3d6, ruby: 0xd9143f, rubyDark: 0x8d0d3c, coral: 0xff5a3c, saffron: 0xffa21f, violet: 0x8a4dff, lilac: 0xcfb2ff, cord: 0x6b4a2c, pith: 0xffe2a8 };
const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), rnd = (a, b) => a + Math.random() * (b - a);
const backOut = t => 1 + 2.9 * (t - 1) ** 3 + 1.9 * (t - 1) ** 2; // grows past its size, then settles

// ----------------------------------------------------------------- shaders
const VERT = /* glsl */`
attribute vec4 aFx, aTint;
#ifdef COLORS
attribute vec4 aCol;
varying vec4 vCol;
#endif
varying vec4 vFx, vTint; varying vec3 vN, vV, vP;
#include <common>
#include <fog_pars_vertex>
void main() {
  vFx = aFx; vTint = aTint; vP = position;
  #ifdef COLORS
  vCol = aCol;
  #endif
  mat3 m = mat3(instanceMatrix);
  vN = m * (normal / vec3(dot(m[0], m[0]), dot(m[1], m[1]), dot(m[2], m[2])));
  vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0);
  vV = cameraPosition - w.xyz;
  vec4 mvPosition = viewMatrix * w;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;
const FRAG = body => /* glsl */`
varying vec4 vFx, vTint; varying vec3 vN, vV, vP;
#ifdef COLORS
varying vec4 vCol;
#endif
uniform float uTime;
#include <common>
#include <fog_pars_fragment>
const vec3 SUN = vec3(-0.45, 0.78, 0.43);
float star8(vec2 p) { vec2 a = abs(p); return min(max(a.x, a.y), (a.x + a.y) * 0.7071); }
float band(float v, float at, float w) { float e = fwidth(v) + 1e-4; return smoothstep(at - w - e, at - w, v) * (1.0 - smoothstep(at + w, at + w + e, v)); }
void main() {
  ${body}
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;
const BODY = {
  // Painted toy look with its own light, so items stay bright in any part of the world.
  solid: `
  vec3 N = normalize(vN), V = normalize(vV), c = vCol.rgb * vTint.rgb;
  float glow = max(vCol.a, vTint.a), l = clamp(dot(N, SUN) * 0.5 + 0.5, 0.0, 1.0);
  float spec = pow(max(dot(N, normalize(SUN + V)), 0.0), 38.0), rim = pow(1.0 - max(dot(N, V), 0.0), 3.0);
  vec3 lit = c * mix(vec3(0.42, 0.44, 0.62), vec3(1.12, 1.08, 1.0), smoothstep(0.15, 0.85, l)) + spec * 0.55 + rim * (c * 0.5 + 0.08);
  gl_FragColor = vec4(mix(lit, c * 1.25, glow), 1.0);`,
  // Lantern glass: flat facets, deep blue foot, light rim, a glint that travels as it turns.
  glass: `
  vec3 N = normalize(vN), V = normalize(vV);
  if (vCol.a > 0.5) { // the star
    float d = star8(vP.xy);
    gl_FragColor = vec4(mix(vec3(1.0, 0.74, 0.2), vec3(1.0, 0.3, 0.0), smoothstep(0.08, 0.34, d)) * (0.72 + 0.35 * abs(N.z) + 0.1 * sin(uTime * 4.0 + vFx.x)), 1.0);
  } else {
  float f = pow(1.0 - max(dot(N, V), 0.0), 2.2), l = dot(N, SUN) * 0.5 + 0.5;
  vec3 c = mix(vec3(0.0, 0.06, 0.62), vec3(0.0, 0.50, 0.62), smoothstep(-0.6, 0.4, vP.y)) * (0.5 + 0.8 * l);
  float glint = pow(max(dot(reflect(-V, N), SUN), 0.0), 14.0) + 0.7 * pow(max(dot(reflect(-V, N), normalize(vec3(0.7, 0.35, 0.6))), 0.0), 24.0);
  gl_FragColor = vec4(c + f * vec3(0.05, 0.5, 0.55) + glint * vec3(1.0, 0.97, 0.85), clamp(0.5 + f * 0.7 + glint, 0.0, 1.0)); }`,
  // Star tile of light on the road under a lantern. fx.x = brightness
  tile: `
  float s = star8(vP.xz), a = band(s, 0.78, 0.045) + band(s, 0.62, 0.018) * 0.8 + 0.45 * smoothstep(0.62, 0.0, s);
  gl_FragColor = vec4(vTint.rgb * 1.15, min(a, 1.0) * vFx.x);
  if (gl_FragColor.a < 0.01) discard;`,
  // Where the bomb will land. The outer edge is the real reach. fx.x = 0..1 through the flight
  marker: `
  float r = length(vP.xz), ang = atan(vP.z, vP.x), t = vFx.x, s = star8(vP.xz);
  float dash = smoothstep(-0.1, 0.1, sin(ang * 16.0 + uTime * 5.0));
  float edge = band(r, 0.955, 0.04), aim = band(s, mix(0.8, 0.14, t), 0.035), core = 1.0 - smoothstep(0.09, 0.1, s);
  vec3 red = vec3(0.95, 0.03, 0.06), pale = vec3(1.0, 0.86, 0.6);
  float pulse = 0.5 + 0.5 * sin(t * t * 40.0);
  gl_FragColor = vec4(mix(mix(red, pale, edge * dash), pale, max(aim, core)), max(max(edge, aim), max(core, (0.45 + 0.22 * pulse) * step(r, 0.955))) * smoothstep(0.0, 0.12, t));
  if (gl_FragColor.a < 0.01) discard;`,
  // Ring running outward on the road. fx.x = 0..1 age, fx.y = 1 for a star shape
  shock: `
  float t = vFx.x, r = mix(length(vP.xz), star8(vP.xz) * 1.12, vFx.y), w = 0.26 * (1.0 - t) + 0.01;
  float a = smoothstep(0.97 - w, 0.95, r) * (1.0 - smoothstep(0.95, 0.98, r));
  gl_FragColor = vec4(mix(vTint.rgb, vec3(1.0, 0.96, 0.85), smoothstep(0.86, 0.95, r) * (1.0 - t)), a * (1.0 - t * t));
  if (gl_FragColor.a < 0.01) discard;`,
  // Fire shell of the blast: torn open from the top as it grows. fx.x = 0..1 age
  dome: `
  vec3 N = normalize(vN), V = normalize(vV); float t = vFx.x;
  float n = sin(vP.x * 9.0 + vFx.y) * sin(vP.y * 8.0 - t * 5.0) * sin(vP.z * 9.0 + vFx.y * 2.0) * 0.5 + 0.5;
  if (n * 0.75 + (1.0 - vP.y) * 0.35 < t * 1.25 - 0.1) discard;
  float f = 1.0 - abs(dot(N, V)), k = f + n * 0.25 - t * 0.5;
  vec3 c = mix(vec3(0.95, 0.07, 0.12), vec3(1.0, 0.42, 0.03), smoothstep(0.0, 0.3, k)); c = mix(c, vec3(1.0, 0.9, 0.55), smoothstep(0.45, 0.62, k));
  gl_FragColor = vec4(c * 1.15, mix(0.96, 0.6, t));`,
  // Shield. fx.x = strength 0..1, fx.y = warning 0..1
  bubble: `
  vec3 N = normalize(vN), V = normalize(vV), q = normalize(vP), a = abs(q); float seen = 1.0;
  if (!gl_FrontFacing) { if (length(vV) > 4.0) discard; N = -N; seen = 0.6; } // the far side shows only to the driver sitting inside
  float f = pow(1.0 - max(dot(N, V), 0.0), 2.0);
  vec2 uv = a.x > a.y && a.x > a.z ? q.zy / a.x : a.y > a.z ? q.xz / a.y : q.xy / a.z;
  float s = star8((fract(uv * 1.5) - 0.5) * 2.0), line = band(s, 0.7, 0.03);
  float sweep = smoothstep(0.35, 0.0, abs(fract(uTime * 0.45) * 3.4 - 1.7 - q.y - q.x * 0.35));
  float glint = pow(max(dot(reflect(-V, N), SUN), 0.0), 40.0);
  vec3 c = mix(mix(vec3(0.0, 0.62, 0.85), vec3(0.45, 1.0, 0.92), f), mix(vec3(0.95, 0.06, 0.05), vec3(1.0, 0.42, 0.12), f), vFx.y);
  c = mix(c, vec3(1.0), line * 0.55 + glint);
  gl_FragColor = vec4(c, clamp(0.05 + 0.22 * vFx.y + f * 0.9 + line * (0.2 + 0.6 * sweep) + sweep * 0.08 + glint, 0.0, 1.0) * vFx.x * seen);`,
  // Sticky swirl under a slowed kart. fx.x = strength
  swirl: `
  float r = length(vP.xz), ang = atan(vP.z, vP.x), arm = sin(ang * 4.0 + r * 9.0 + uTime * 2.2);
  float wob = 0.9 + 0.05 * sin(ang * 5.0 + uTime * 3.0) + 0.03 * sin(ang * 9.0 - uTime * 2.0);
  vec3 c = mix(vec3(0.2, 0.05, 0.75), vec3(0.62, 0.34, 1.0), smoothstep(-0.25, 0.25, arm));
  gl_FragColor = vec4(mix(c, vec3(0.86, 0.75, 1.0), band(r / wob, 0.94, 0.035)), 0.82 * vFx.x * (1.0 - smoothstep(wob - 0.015, wob, r)));
  if (gl_FragColor.a < 0.01) discard;`,
};

// --------------------------------------------------------------- geometry
// Gives a part one colour (and glow 0..1), and flat faces unless smooth is set.
function part(g, hex, { glow = 0, smooth = false } = {}) {
  for (const n of Object.keys(g.attributes)) if (n !== 'position' && n !== 'normal') g.deleteAttribute(n);
  const h = g.index ? g.toNonIndexed() : g; if (!smooth) h.computeVertexNormals();
  const c = new THREE.Color(hex), n = h.attributes.position.count, a = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b, glow], i * 4);
  h.setAttribute('aCol', new THREE.BufferAttribute(a, 4)); return h;
}
const INNER = 0.765; // inner / outer radius of the khatim
const starRing = (r, y) => Array.from({ length: 16 }, (_, i) => { const a = i / 16 * TAU, q = i % 2 ? r * INNER : r; return new THREE.Vector3(Math.sin(a) * q, y, Math.cos(a) * q); });
// Closed faceted body through star rings, bottom to top.
function starBody(rings) {
  const p = [], tri = (...v) => v.forEach(q => p.push(q.x, q.y, q.z));
  for (let k = 0; k < rings.length - 1; k++) for (let i = 0; i < 16; i++) { const j = (i + 1) % 16, a = rings[k], b = rings[k + 1]; tri(a[i], a[j], b[i]); tri(a[j], b[j], b[i]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g;
}
function rod(a, b, r, sides = 4) {
  const d = b.clone().sub(a), g = new THREE.CylinderGeometry(r, r, d.length(), sides, 1, true);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); return g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
}
const lathe = (pts, seg) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg);

const LANTERN = [[0.34, -0.6], [0.8, -0.02], [0.66, 0.3], [0.3, 0.6]]; // [radius, height]
function lanternFrame() {
  const R = LANTERN.map(([r, y]) => starRing(r * 1.015, y)), out = [];
  for (let i = 0; i < 16; i += 2) for (let k = 0; k < 3; k++) out.push(part(rod(R[k][i], R[k + 1][i], 0.03, 3), COL.gold));
  for (let i = 0; i < 16; i++) out.push(part(rod(R[1][i], R[1][(i + 1) % 16], 0.028, 3), COL.gold));
  out.push(part(lathe([[0.36, 0.56], [0.37, 0.64], [0.2, 0.74], [0.07, 0.86], [0.1, 0.93], [0, 1.04]], 8), COL.gold));
  out.push(part(lathe([[0, -0.86], [0.09, -0.77], [0.16, -0.72], [0.39, -0.65], [0.37, -0.56]], 8), COL.goldDark));
  return mergeGeometries(out);
}
// Glass, then the star of light. The star comes last in the same draw call, so it is never dulled by the glass.
function lanternGlass() {
  const s = new THREE.Shape(); starRing(0.4, 0).forEach((v, i) => i ? s.lineTo(v.x, v.z) : s.moveTo(v.x, v.z));
  return mergeGeometries([part(starBody(LANTERN.map(([r, y]) => starRing(r, y))), COL.teal), part(new THREE.ExtrudeGeometry(s, { depth: 0.2, bevelEnabled: false }).translate(0, 0, -0.1), COL.amber, { glow: 1 })]);
}
function pomegranate(hi) {
  let body = new THREE.SphereGeometry(0.56, hi ? 20 : 12, hi ? 14 : 9); body.deleteAttribute('uv'); body.deleteAttribute('normal'); body = mergeVertices(body); // welded, so no seam shows
  const p = body.attributes.position;
  for (let i = 0; i < p.count; i++) { // six soft sides, a flat foot and a neck that rises to the crown
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), k = 1 + 0.035 * Math.cos(a * 6) * (1 - Math.abs(y) / 0.56);
    p.setXYZ(i, x * k, y * 0.92 + Math.max(0, y - 0.42) * 0.9, z * k);
  }
  body.computeVertexNormals();
  const out = [part(body, COL.ruby, { smooth: true })];
  out.push(part(lathe([[0.17, 0.46], [0.15, 0.6], [0.2, 0.68], [0.1, 0.66], [0, 0.6]], hi ? 12 : 8), COL.goldDark));
  for (let i = 0; i < 6; i++) { // crown points, open like a flower
    const t = new THREE.ConeGeometry(0.13, 0.34, 3).scale(1, 1, 0.45).translate(0, 0.15, 0).rotateX(0.6).translate(0, 0.64, 0.17).rotateY(i / 6 * TAU); out.push(part(t, COL.gold));
  }
  // Skin split open on two sides, the seeds shining inside.
  for (const side of [0, Math.PI]) {
    out.push(part(new THREE.SphereGeometry(0.3, hi ? 14 : 8, hi ? 8 : 5).scale(0.95, 1.18, 0.3).translate(0, 0, 0.465).rotateY(side), COL.pith, { smooth: true }));
    for (const [x, y] of [[0, 0.25], [-0.13, 0.13], [0.13, 0.13], [0, 0.03], [-0.15, -0.1], [0.15, -0.1], [0, -0.2]]) {
      const z = 0.465 + 0.09 * Math.sqrt(Math.max(0, 1 - (x / 0.285) ** 2 - (y / 0.354) ** 2));
      out.push(part(new THREE.IcosahedronGeometry(0.075, hi ? 1 : 0).scale(1, 1.15, 0.6).translate(x, y, z).rotateY(side), 0xf0164a, { glow: 0.35, smooth: true }));
    }
  }
  const cord = new THREE.CatmullRomCurve3([[0, 0.6, 0], [0.02, 0.78, 0], [0.12, 0.92, 0.02], [0.25, 0.95, 0.03]].map(v => new THREE.Vector3(...v)));
  out.push(part(new THREE.TubeGeometry(cord, hi ? 7 : 4, 0.032, 5), COL.cord, { smooth: true }), part(new THREE.IcosahedronGeometry(0.085, 0).translate(0.27, 0.95, 0.03), COL.cream, { glow: 1 }));
  return mergeGeometries(out);
}
const FUSE = new THREE.Vector3(0.27, 0.95, 0.03);
function chevron() { // fat arrow pointing down
  const s = new THREE.Shape([[0, -0.2], [0.3, 0.06], [0.3, 0.24], [0, 0], [-0.3, 0.24], [-0.3, 0.06]].map(v => new THREE.Vector2(...v)));
  return part(new THREE.ExtrudeGeometry(s, { depth: 0.09, bevelEnabled: false }).translate(0, 0, -0.045), 0xffffff, { glow: 0.25 });
}
const flat = () => new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);

// ------------------------------------------------------------------ views
export function createItemViews({ scene, env, quality = 'high' }) {
  const hi = quality !== 'low', uTime = { value: 0 }, layers = [], root = new THREE.Group(); root.name = 'items'; scene.add(root);

  // A list of instances refilled every frame: begin(), add(matrix, tint, glow, fx...), end().
  function layer(geometry, body, max, { solid = false, colors = solid, order = 0, decal = false, side = THREE.FrontSide } = {}) {
    const material = new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG(BODY[body]), uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uTime }, fog: true, side,
      defines: colors ? { COLORS: '' } : {}, transparent: !solid, depthWrite: solid, polygonOffset: decal, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
    });
    const mesh = new THREE.InstancedMesh(geometry, material, max); mesh.frustumCulled = false; mesh.renderOrder = order; mesh.name = `items-${body}`;
    const attr = n => { const a = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); a.setUsage(THREE.DynamicDrawUsage); geometry.setAttribute(n, a); return a; };
    const tint = attr('aTint'), fx = attr('aFx'); mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); root.add(mesh);
    const L = {
      begin() { mesh.count = 0; },
      add(m, c, glow = 0, x = 0, y = 0) { const i = mesh.count; if (i >= max) return; mesh.count++; mesh.setMatrixAt(i, m); tint.setXYZW(i, c.r, c.g, c.b, glow); fx.setXYZW(i, x, y, 0, 0); },
      end() {
        mesh.visible = mesh.count > 0; if (!mesh.visible) return;
        for (const [a, n] of [[mesh.instanceMatrix, 16], [tint, 4], [fx, 4]]) { a.clearUpdateRanges(); a.addUpdateRange(0, mesh.count * n); a.needsUpdate = true; }
      },
      dispose() { geometry.dispose(); material.dispose(); mesh.dispose(); },
    };
    layers.push(L); return L;
  }

  const nBox = Math.max(1, env.spots.length), nPart = hi ? 110 : 56;
  const frame = layer(lanternFrame(), 'solid', nBox, { solid: true });
  const glass = layer(lanternGlass(), 'glass', nBox, { order: 3, colors: true });
  const tiles = layer(flat(), 'tile', nBox, { order: 1, decal: true });
  const bombs = layer(pomegranate(hi), 'solid', 8, { solid: true });
  const markers = layer(flat(), 'marker', 8, { order: 1, decal: true });
  const shocks = layer(flat(), 'shock', 16, { order: 2, decal: true });
  const domes = layer(new THREE.SphereGeometry(1, hi ? 28 : 16, hi ? 12 : 8, 0, TAU, 0, Math.PI / 2), 'dome', 6, { order: 4, side: THREE.DoubleSide });
  const bubbles = layer(new THREE.SphereGeometry(1, hi ? 28 : 18, hi ? 18 : 12), 'bubble', 8, { order: 5, side: THREE.DoubleSide });
  const swirls = layer(flat(), 'swirl', 8, { order: 1, decal: true });
  const arrows = layer(chevron(), 'solid', 48, { solid: true });
  const puffs = layer(part(new THREE.IcosahedronGeometry(1, hi ? 2 : 1), 0xffffff, { smooth: true }), 'solid', nPart, { solid: true });
  const shards = layer(part(new THREE.OctahedronGeometry(1, 0).scale(0.55, 1, 0.3), 0xffffff), 'solid', nPart, { solid: true });

  const C = Object.fromEntries(Object.entries(COL).map(([k, v]) => [k, new THREE.Color(v)])), WHITE = new THREE.Color(1, 1, 1);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), E = new THREE.Euler(), V = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), TMP = new THREE.Color();
  const at = (x, y, z, q, sx, sy = sx, sz = sx) => M.compose(P.set(x, y, z), q, S.set(sx, sy, sz));

  // Rotation that lays a flat thing on the slope of the road.
  function slope(x, z, r = 2) {
    const h = env.track.nearest(x, z).i, y = (a, b) => env.ground(a, b, h).y;
    return new THREE.Quaternion().setFromUnitVectors(UP, new THREE.Vector3(y(x - r, z) - y(x + r, z), 2 * r, y(x, z - r) - y(x, z + r)).normalize());
  }
  const spots = env.spots.map((p, i) => ({ q: slope(p.x, p.z), y: env.ground(p.x, p.z).y + 0.06, turn: (i % 4) * 0.5 + Math.floor(i / 4), wait: 0, age: 9 }));
  const marks = new Map(), auras = new Map(), slows = new Map(), waves = [], blasts = [], live = { puff: [], shard: [] };

  // o: x y z, vx vy vz, size, life, color, glow, g gravity, drag
  const spawn = (kind, o) => { const a = live[kind]; if (a.length >= nPart) a.shift(); a.push({ age: 0, g: 0, drag: 0, glow: 0, rx: rnd(0, 6), ry: rnd(0, 6), spin: rnd(-9, 9), ...o }); };
  function burst(kind, n, x, y, z, speed, up, make) {
    for (let i = 0, m = hi ? n : Math.ceil(n * 0.55); i < m; i++) { const a = (i + Math.random() * 0.7) / m * TAU, s = speed * rnd(0.55, 1.1); spawn(kind, { x, y, z, vx: Math.sin(a) * s, vz: Math.cos(a) * s, vy: up * rnd(0.4, 1.2), ...make(i) }); }
  }
  function breakBox(p) {
    burst('shard', 12, p.x, p.y, p.z, 5.5, 6, i => ({ size: rnd(0.05, 0.11), life: rnd(0.45, 0.75), g: 16, color: [C.teal, C.gold, C.blue, C.teal][i % 4], glow: 0.35 }));
    burst('puff', 6, p.x, p.y, p.z, 2.4, 2, () => ({ size: rnd(0.16, 0.3), life: rnd(0.25, 0.4), drag: 3, color: C.amber, glow: 0.8 }));
  }
  function blast(e) {
    const q = slope(e.x, e.z, 3), { x, y, z, radius: R } = e;
    blasts.push({ x, y, z, q, R, age: 0, seed: rnd(0, 9) }); waves.push({ x, y: y + 0.12, z, q, R: R * 1.12, age: 0, life: 0.55, star: 0, color: C.coral });
    waves.push({ x, y: y + 0.1, z, q, R: R * 0.8, age: -0.09, life: 0.5, star: 1, color: C.saffron });
    burst('puff', 13, x, y + 0.4, z, R * 3.4, 2.5, () => ({ size: rnd(0.9, 1.5), life: rnd(0.5, 0.85), drag: 4, heat: rnd(-0.12, 0.2), glow: 0.35 }));
    burst('puff', 8, x, y + 1.2, z, R * 1.1, 11, () => ({ size: rnd(1.2, 1.9), life: rnd(0.55, 0.9), drag: 3.4, heat: rnd(-0.25, 0.1), glow: 0.4 }));
    burst('shard', 26, x, y + 0.6, z, R * 1.5, 11, i => ({ size: rnd(0.1, 0.2), life: rnd(0.6, 1.05), g: 22, color: i % 4 ? C.ruby : C.gold, glow: 0.4 }));
  }
  function stepParticles(kind, L, dt) {
    const a = live[kind]; let n = 0;
    for (const p of a) {
      p.age += dt; if (p.age >= p.life) continue; a[n++] = p;
      const f = Math.exp(-p.drag * dt); p.vx *= f; p.vz *= f; p.vy = p.vy * f - p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      const t = p.age / p.life, s = p.size * (kind === 'puff' ? Math.min(1, 0.35 + t * 5) * (1 - t * t * t) : 1 - t * t);
      Q.setFromEuler(E.set(p.rx + p.spin * p.age, p.ry, 0)); const c = p.heat === undefined ? p.color : t + p.heat < 0.45 ? TMP.lerpColors(C.cream, C.saffron, clamp((t + p.heat) / 0.45)) : TMP.lerpColors(C.saffron, C.coral, clamp((t + p.heat - 0.45) / 0.4));
      L.add(at(p.x, p.y, p.z, Q, Math.max(0.001, s)), c, p.glow);
    }
    a.length = n;
  }

  function update(dt, state, events = [], time = uTime.value + dt) {
    uTime.value = time % 1000; for (const l of layers) l.begin();

    for (const e of events) {
      const k = e.kart && state.karts.find(o => o.id === e.kart)?.position;
      if (e.type === 'bombBlast') blast(e);
      else if (e.type === 'shieldOn' && k) waves.push({ x: k.x, y: k.y + 0.1, z: k.z, q: slope(k.x, k.z), R: 3, age: 0, life: 0.4, star: 1, color: C.teal });
      else if (e.type === 'shieldBreak' && k) {
        auras.delete(e.kart); waves.push({ x: k.x, y: k.y + 0.1, z: k.z, q: slope(k.x, k.z), R: 3.6, age: 0, life: 0.45, star: 0, color: C.teal });
        burst('shard', 20, k.x, k.y + 1, k.z, 7, 6, i => ({ size: rnd(0.06, 0.13), life: rnd(0.4, 0.75), g: 15, color: i % 3 ? C.teal : WHITE, glow: 0.6 }));
      }
    }

    // Lanterns. Breaking and coming back are read from the timers, so a missed event never shows.
    state.boxes.forEach((b, i) => {
      const v = spots[i]; if (!v) return;
      if (b.wait > 0 && v.wait <= 0) breakBox(b);
      if (b.wait <= 0 && v.wait > 0) v.age = 0;
      v.wait = b.wait; v.age += dt;
      const back = b.wait > 0 ? 0 : clamp(v.age / 0.45), s = backOut(back);
      tiles.add(at(b.x, v.y, b.z, Q2.setFromAxisAngle(UP, time * 0.5).premultiply(v.q), 0.45 + 0.75 * back), C.amber, 0, 0.25 + 0.75 * back);
      if (back <= 0.02) return;
      at(b.x, b.y + 0.1 + 0.11 * Math.sin(time * 2.4 + v.turn), b.z, Q.setFromAxisAngle(UP, time * 1.25 + v.turn), s * 0.98);
      frame.add(M, WHITE); glass.add(M, WHITE, 0, v.turn);
    });

    for (const b of state.things) if (b.type === 'bomb') {
      let m = marks.get(b.id); if (!m) marks.set(b.id, m = { q: slope(b.to.x, b.to.z, 3), trail: 0 });
      m.seen = time; const f = clamp(b.t / ITEMS.bomb.flight), grow = 0.55 + 0.75 * Math.min(1, f * 5);
      markers.add(at(b.to.x, b.to.y + 0.09, b.to.z, m.q, ITEMS.bomb.radius), WHITE, 0, f);
      Q.setFromEuler(E.set(-0.25 + 0.45 * Math.sin(b.t * 9), b.id * 1.7 + b.t * 9, 0.3)); bombs.add(at(b.x, b.y, b.z, Q, grow), WHITE);
      m.trail += dt * (hi ? 60 : 30);
      while (m.trail >= 1) { m.trail--; V.copy(FUSE).multiplyScalar(grow).applyQuaternion(Q); spawn('puff', { x: b.x + V.x, y: b.y + V.y, z: b.z + V.z, vx: rnd(-1, 1), vy: rnd(0, 1.5), vz: rnd(-1, 1), size: rnd(0.09, 0.2), life: rnd(0.18, 0.38), color: Math.random() < 0.5 ? C.amber : C.saffron, glow: 1 }); }
    }
    for (const [id, m] of marks) if (m.seen !== time) marks.delete(id);

    for (let i = blasts.length - 1; i >= 0; i--) {
      const b = blasts[i], t = (b.age += dt) / 0.42; if (t >= 1) { blasts.splice(i, 1); continue; }
      const r = b.R * (0.25 + 0.78 * (1 - (1 - t) ** 3)); domes.add(at(b.x, b.y - 0.1, b.z, b.q, r, r * 0.72, r), WHITE, 0, t, b.seed);
    }
    for (let i = waves.length - 1; i >= 0; i--) {
      const w = waves[i], t = (w.age += dt) / w.life; if (t >= 1) { waves.splice(i, 1); continue; }
      if (t > 0) shocks.add(at(w.x, w.y, w.z, w.q, w.R * (0.15 + 0.85 * (1 - (1 - t) ** 2.4))), w.color, 0, t, w.star);
    }

    for (const k of state.karts) {
      const p = k.position;
      let a = auras.get(k.id) ?? 0; a = clamp(a + (k.shield > 0 ? dt / 0.35 : -dt / 0.18)); auras.set(k.id, a);
      if (a > 0) {
        const left = k.shield > 0 ? k.shield : 2, warn = left < 2 ? 0.5 - 0.5 * Math.cos((2 - left) ** 1.5 * 13) : 0, r = 1.85 * backOut(a) * (1 + 0.015 * Math.sin(time * 5));
        bubbles.add(at(p.x, p.y + 0.8, p.z, Q.setFromAxisAngle(UP, k.heading + time * 0.6), r, r * 0.94, r), WHITE, 0, a, warn);
      }
      let s = slows.get(k.id) ?? 0; s = clamp(s + (k.slow > 0 ? dt / 0.2 : -dt / 0.25)); slows.set(k.id, s);
      if (s > 0) {
        const h = env.ground(p.x, p.z, k.hint); // the swirl stays on the road when the kart hops
        swirls.add(at(p.x, h.y + 0.07, p.z, Q.setFromAxisAngle(UP, 0), 1.95 * backOut(s)), WHITE, 0, s);
        for (let i = 0; i < 6; i++) { // arrows circle the kart and sink into the swirl
          const f = (time * 0.75 + i * 0.5 + i / 6) % 1, g = i / 6 * TAU + time * 0.9, z = s * Math.min(1, f * 6, (1 - f) * 5) * 0.95;
          if (z > 0.02) arrows.add(at(p.x + Math.sin(g) * 1.5, h.y + 2.1 - 1.9 * f, p.z + Math.cos(g) * 1.5, Q.setFromAxisAngle(UP, g), z), TMP.lerpColors(C.lilac, C.violet, f));
        }
      }
    }
    stepParticles('puff', puffs, dt); stepParticles('shard', shards, dt);
    for (const l of layers) l.end();
  }
  return { update, dispose() { scene.remove(root); for (const l of layers) l.dispose(); } };
}
