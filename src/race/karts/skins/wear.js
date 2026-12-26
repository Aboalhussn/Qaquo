// How a skin dresses a kart or a driver. The kart file builds everything as always; when it has a look, dress() then drops, recolours
// or bends the finished parts and adds the skin's own. A look (all optional):
//   map      { [colour or 'paint']: colour | f(v) }       v = { x, y, z, nx, ny, nz, hex, k } of one point, k = 0..1 by how much it faces up
//   parts    { section: null (left out) | colour | f(v) | { map, to, skip } }   sections are the c.mark() names; to(v) moves a point, skip(i) leaves out the i-th piece
//   paint    { id, color, rough, metal, coat, ink, shine, print }         the body paint, see painted()
//   wheels   changes to c.wheels();   extra(c)  adds parts;   body, head  the same for the driver
import * as THREE from 'three';

const col = new THREE.Color(), out = new THREE.Color(), v = {};
export const TIME = { value: 0 }; // seconds, for everything that moves by itself
const tick = () => { TIME.value = performance.now() / 1000 % 3600; };

function recolour(g, rule, tag) { // rule(hex) -> colour | f(v) | undefined
  const P = g.attributes.position, N = g.attributes.normal, C = g.attributes.color, a = new Float32Array(C.array.length); let r = -1, y = -1, b = -1, hex = 0, to;
  for (let i = 0; i < P.count; i++) {
    const j = i * 3, c = C.array; if (c[j] !== r || c[j + 1] !== y || c[j + 2] !== b) { r = c[j]; y = c[j + 1]; b = c[j + 2]; hex = col.setRGB(r, y, b).getHex(); to = rule(hex); }
    if (to === undefined) { a[j] = r; a[j + 1] = y; a[j + 2] = b; continue; }
    if (typeof to === 'function') { v.x = P.getX(i); v.y = P.getY(i); v.z = P.getZ(i); v.nx = N.getX(i); v.ny = N.getY(i); v.nz = N.getZ(i); v.k = v.ny * 0.5 + 0.5; v.hex = hex; v.tag = tag; v.i = i; out.set(to(v)); } else out.set(to);
    a[j] = out.r; a[j + 1] = out.g; a[j + 2] = out.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
}
export function dress(c) {
  const L = c.look, bins = {}, map = L.map ?? {}, seen = {};
  for (const [bin, list] of Object.entries(c.bins)) for (const g of list) {
    const { part, tag } = g.userData, p = L.parts?.[part]; if (p === null) continue; const nth = seen[part] = (seen[part] ?? -1) + 1; if (p?.skip?.(nth)) continue;
    const own = p && typeof p === 'object' ? p.map ?? {} : null, all = own || p === undefined ? undefined : p, pick = k => all ?? own?.[k] ?? map[k]; let to = bin;
    if (p?.to) { const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const q = p.to({ x: P.getX(i), y: P.getY(i), z: P.getZ(i) }); P.setXYZ(i, q[0], q[1], q[2]); } g.computeVertexNormals(); }
    if (bin === 'paint') { const k = pick('paint'); if (k !== undefined) { recolour(g, () => k, tag); to = 'trim'; } }
    else if (bin === 'trim') recolour(g, pick, tag);
    else if (bin === 'lamp') recolour(g, h => map['lamp:' + h], tag);
    (bins[to] ??= []).push(g);
  }
  c.bins = bins; c.section = '+'; L.extra?.(c);
  if (L.glow && bins.lamp) for (const g of bins.lamp) if (!g.attributes.flow) g.setAttribute('flow', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(-1), 1)); // plain lamps stay as they are
}

// ---- materials
// Body paint of a skin. print: { size, draw(g, n) } = a tile of n x n pixels laid on from three sides (size in metres).
// ink = GLSL that changes `col` from p (place), n (facing), t (seconds); shine = GLSL that adds light to `glow`.
const GLSL = `float dots(vec2 q, float r) { float a = length(fwidth(q)); return 1.0 - smoothstep(r - a, r + a, length(fract(q) - 0.5)); }
float line(float x, float w) { float a = fwidth(x); return 1.0 - smoothstep(w - a, w + a, abs(x)); }`; // round dots in a grid, a line of half width w
const made = new Map();
function painted(o, quality) {
  const key = o.id + quality; if (made.has(key)) return made.get(key);
  const base = { color: o.color ?? 0xffffff, roughness: o.rough ?? 0.4, metalness: o.metal ?? 0, envMapIntensity: o.env ?? 0.6 }, m = quality === 'low' ? new THREE.MeshStandardMaterial(base) : new THREE.MeshPhysicalMaterial({ ...base, clearcoat: o.coat ?? 0.7, clearcoatRoughness: 0.12 });
  let map = null; if (o.print) { const n = 256, cv = document.createElement('canvas'); cv.width = cv.height = n; o.print.draw(cv.getContext('2d'), n); map = new THREE.CanvasTexture(cv); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; }
  m.onBeforeCompile = s => {
    s.uniforms.uT = TIME; if (map) s.uniforms.uPrint = { value: map };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt, vFace;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position; vFace = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vAt, vFace; uniform float uT; ${GLSL} ${map ? 'uniform sampler2D uPrint;' : ''}`)
      .replace('#include <color_fragment>', `{ vec3 p = vAt, n = normalize(vFace), col = diffuseColor.rgb; float t = uT;
        ${map ? `vec3 side = pow(abs(n), vec3(4.0)); side /= side.x + side.y + side.z; col *= texture2D(uPrint, p.zy * ${(1 / o.print.size).toFixed(3)}).rgb * side.x + texture2D(uPrint, p.xz * ${(1 / o.print.size).toFixed(3)}).rgb * side.y + texture2D(uPrint, p.xy * ${(1 / o.print.size).toFixed(3)}).rgb * side.z;` : ''}
        ${o.ink ?? ''} diffuseColor.rgb = col; }`)
      .replace('#include <emissivemap_fragment>', `{ vec3 p = vAt, n = normalize(vFace), glow = vec3(0.0); float t = uT; ${o.shine ?? ''} totalEmissiveRadiance += glow; }`);
  };
  m.customProgramCacheKey = () => key; m.userData.live = !!o.shine || /\bt\b/.test(o.ink ?? ''); made.set(key, m); return m;
}
// Lamps that run along a line: every point carries `flow`, its place in the row (one light every 1.0), or -1 for a steady lamp.
let running = null;
function flowing() {
  if (running) return running; const m = running = new THREE.MeshBasicMaterial({ vertexColors: true });
  m.onBeforeCompile = s => { s.uniforms.uT = TIME; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float flow; varying float vFlow;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFlow = flow;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vFlow; uniform float uT;').replace('#include <color_fragment>', '#include <color_fragment>\nif (vFlow >= 0.0) { float q = abs(fract(vFlow - uT * 0.9) - 0.5) * 2.0; diffuseColor.rgb = mix(diffuseColor.rgb * 0.8, min(diffuseColor.rgb * 1.3 + 0.38, 1.0), smoothstep(0.35, 0.95, q)); }'); };
  m.customProgramCacheKey = () => 'kart-flow'; m.userData.live = true; return m;
}
export function dressMaterials(look, mats, quality) { const m = { ...mats }; if (look.paint) m.paint = painted(look.paint, quality); if (look.glow) m.lamp = flowing(); return m; }
export const live = mesh => { if (mesh.material.userData.live) mesh.onBeforeRender = tick; };

// ---- colours by facing: metals and stones that look right without a material of their own. rows [how far up -1..1, colour]
export const ramp = (...rows) => { const c = rows.map(([y, h]) => [y, new THREE.Color(h)]), o = new THREE.Color(); return q => { let k = 0; while (k < c.length - 2 && q.ny > c[k + 1][0]) k++; const [a, A] = c[k], [b, B] = c[k + 1]; return o.copy(A).lerp(B, Math.min(1, Math.max(0, (q.ny - a) / (b - a)))).getHex(); }; };
export const GOLDEN = ramp([-1, 0x8a4a08], [-0.4, 0xd98a12], [-0.1, 0x9a5a0a], [0.05, 0xe39a1c], [0.3, 0xfff0a8], [0.65, 0xffc53a], [1, 0xffe07a]);
export const CHROMED = ramp([-1, 0x8d97ad], [-0.45, 0xc9d2e2], [-0.12, 0x4a5470], [0.02, 0x7e8cab], [0.2, 0xffffff], [0.6, 0xc4d6f2], [1, 0xf4f9ff]);
export const STEEL = ramp([-1, 0x3c4452], [-0.3, 0x8a94a6], [-0.05, 0x4d5667], [0.1, 0x99a4b7], [0.35, 0xdfe6f0], [0.7, 0x9da8bb], [1, 0xc3ccda]);
export const GUNMETAL = ramp([-1, 0x14161d], [-0.2, 0x3b4152], [0, 0x20242f], [0.3, 0x737c94], [0.6, 0x3a4152], [1, 0x565f77]);
export const ICE = ramp([-1, 0x2f7fc4], [-0.2, 0x8fd2f7], [0, 0x5fb4ea], [0.35, 0xf4fdff], [0.7, 0xb5e6ff], [1, 0xffffff]);
export const mix = (a, b, k) => col.set(a).lerp(out.set(b), Math.min(1, Math.max(0, k))).getHex();

// ---- parts that several skins use
const V = (x, y, z) => new THREE.Vector3(x, y, z), ray = new THREE.Raycaster();
export const near = (a, b, k) => a + (b - a) * k;
export const row = (n, f) => Array.from({ length: n }, (_, i) => f(n > 1 ? i / (n - 1) : 0, i));
export const ring = (n, f) => Array.from({ length: n }, (_, i) => f(i / n * Math.PI * 2, i));
// The body of the kart where a ray from outside meets it: at(c, [x, y, z], from) -> [x, y, z] lifted a little
export function at(c, [x, y, z], [dx, dy, dz], lift = 0, mesh = c.shells[0]) { const d = V(dx, dy, dz).normalize(); ray.set(V(x, y, z).addScaledVector(d, 3), d.clone().negate()); const h = ray.intersectObject(mesh, false)[0], p = h ? h.point : V(x, y, z); return p.addScaledVector(d, lift).toArray(); }
// Turn a piece that faces +Z toward n and put it at p. up: where its +Y goes, roughly.
export function put(g, p, n, up = [0, 1, 0]) { const z = V(...n).normalize(), x = V(...up).cross(z); if (x.lengthSq() < 1e-5) x.set(1, 0, 0); x.normalize(); return g.applyMatrix4(new THREE.Matrix4().makeBasis(x, V(0, 0, 0).crossVectors(z, x), z).setPosition(...p)); }
export function mesh(p, ix) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; }
// A piece whose points already have colours: hex(i) for point i
export function hued(g, hex) { const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { col.set(hex(i)); a.set([col.r, col.g, col.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.userData = { keepColor: true }; return g; }
// Colour by facing for a piece of the skin's own
export function lit(c, f, g, both = false) { const N = g.attributes.normal, P = g.attributes.position; const h = hued(g, i => f({ x: P.getX(i), y: P.getY(i), z: P.getZ(i), nx: N.getX(i), ny: N.getY(i), nz: N.getZ(i), k: N.getY(i) * 0.5 + 0.5, i })); return both ? c.both(0, h) : c.add(0, h); }
// Everything that run() adds gets its colour from f instead of `hex`
export function metal(c, f, run) { const n = c.bins.trim?.length ?? 0; run(); for (const g of c.bins.trim.slice(n)) recolour(g, () => f); }
// A glowing piece. flow: number, f(x, y, z), or null for steady
export function glow(c, hex, g, flow = null, both = false) { c.add('lamp:' + hex, g); const m = c.bins.lamp.at(-1), P = m.attributes.position; m.setAttribute('flow', new THREE.BufferAttribute(Float32Array.from({ length: P.count }, (_, i) => flow === null ? -1 : typeof flow === 'number' ? flow : Math.max(0, flow(P.getX(i), P.getY(i), P.getZ(i)))), 1)); if (both) glow(c, hex, flip(g), flow === null || typeof flow === 'number' ? flow : (x, y, z) => flow(-x, y, z)); return c; }
export function flip(g) { g = g.clone(); if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]); g.scale(-1, 1, 1); const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]]; return g; }
// Thin tube along points; light = lights that run along it (0 = steady).
export function wire(pts, r, { segs = pts.length * 2, sides = 5, closed = false } = {}) { return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p)), closed), segs, r, sides, closed); }
export function neon(c, hex, pts, r = 0.012, { lights = 2, segs = pts.length * 2, sides = 4, closed = false, both = false, from = 0 } = {}) {
  const g = wire(pts, r, { segs, sides, closed }), f = Float32Array.from({ length: g.attributes.position.count }, (_, i) => from + g.attributes.uv.getX(i) * lights); g.deleteAttribute('uv');
  for (const k of both ? [g, flip(g)] : [g]) { c.add('lamp:' + hex, k); c.bins.lamp.at(-1).setAttribute('flow', new THREE.BufferAttribute(lights ? f : new Float32Array(f.length).fill(-1), 1)); }
}
// Feather or leaf: a slim blade from p along points, colours per ring.
export function plume(c, pts, wide, hues, { segs = 5, thin = 0.16, up = [0, 1, 0], both = false, stem = 0.35 } = {}) { c.sweep(0xffffff, pts, [wide * stem, wide * 0.92, wide, wide * 0.72, 0.002], { segs, sides: 4, flat: thin, up, both, color: i => hues[Math.min(hues.length - 1, Math.floor(i / segs * hues.length))] }); }
// Open flower facing n: n petals and a raised heart.
export function bloom(c, p, n, r, petal, heart = 0xffc53a, { petals = 5, cup = 0.3, both = false, deep = null } = {}) {
  const round = c.quality !== 'low' && r > 0.05, F = round ? [0.55, 0.93, 1, 0.93] : [0.6, 1], T = round ? [0, 0.24, 0.5, 0.76] : [0, 0.5], m = F.length, K = petals * m, q = [0, 0, 0], ix = [];
  for (let i = 0; i < K; i++) { const e = i % m, a = (Math.floor(i / m) + T[e]) / petals * Math.PI * 2, k = F[e]; q.push(Math.cos(a) * r * k, Math.sin(a) * r * k, r * cup * (e ? 1 : 0.45)); ix.push(0, 1 + i, 1 + (i + 1) % K); }
  const g = put(mesh(q, ix), p, n), d = deep ?? mix(petal, 0x7a1040, 0.35), h = hued(g, i => i === 0 ? d : (i - 1) % m ? petal : mix(petal, d, 0.45)); both ? c.both(0, h) : c.add(0, h);
  const b = new THREE.ConeGeometry(r * 0.3, r * 0.3, 5, 1, true); b.rotateX(Math.PI / 2); b.translate(0, 0, r * 0.2); put(b, p, n); both ? c.both(heart, b) : c.add(heart, b);
}
// Leaf: four triangles with a fold.
export function leaf(c, hex, p, dir, up, long, wide, both = false) { const d = V(...dir).normalize(), u = V(...up).normalize(), s = V(0, 0, 0).crossVectors(d, u).normalize(), P = V(...p), q = [P, P.clone().addScaledVector(d, long * 0.45).addScaledVector(s, wide).addScaledVector(u, long * 0.16), P.clone().addScaledVector(d, long * 0.5).addScaledVector(u, long * 0.05), P.clone().addScaledVector(d, long * 0.45).addScaledVector(s, -wide).addScaledVector(u, long * 0.16), P.clone().addScaledVector(d, long)].flatMap(a => a.toArray()); const g = mesh(q, [0, 1, 2, 1, 4, 2, 0, 2, 3, 2, 4, 3]); both ? c.both(hex, g) : c.add(hex, g); }
// Tassel hanging from p: bead, neck and a skirt of thread.
export function tassel(c, p, hex, s = 1, bead = 0xffb81f, both = false) { const a = new THREE.OctahedronGeometry(0.02 * s, 0).translate(p[0], p[1], p[2]), b = new THREE.ConeGeometry(0.028 * s, 0.12 * s, 5, 1, true).translate(p[0], p[1] - 0.066 * s, p[2]); both ? c.both(bead, a).both(hex, b) : c.add(bead, a).add(hex, b); }
// Flat outlines in colours, layered on a plane that faces n (up = its top). pts in metres round p.
export function signs(c, p, n, up = [0, 1, 0]) { let k = 0; return (hex, pts, lift = 0.004, both = false) => { const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(q => new THREE.Vector2(...q)))); g.translate(0, 0, lift * (1 + k++ * 0.25)); put(g, p, n, up); both ? c.both(hex, g) : c.add(hex, g); }; }
export const star = (n, r, r2, x = 0, y = 0, a0 = Math.PI / 2) => row(n * 2 + 1, (_, i) => { const a = a0 + i / n * Math.PI, q = i % 2 ? r2 : r; return [x + Math.cos(a) * q, y + Math.sin(a) * q]; }).slice(0, -1);
// Recolour a finished geometry (the big tyres). map = { colour: colour | f(v) }
export const repaint = (g, map) => recolour(g, h => map[h]);
// Fur trim: a ragged roll along points.
export function fluff(c, hex, pts, r, { segs = 20, closed = true, both = false, dark = mix(hex, 0x6f86b8, 0.35) } = {}) {
  const S = c.quality === 'low' ? 4 : 6, g = wire(pts, r, { segs, sides: S, closed }), P = g.attributes.position, N = g.attributes.normal, w = S + 1; g.deleteAttribute('uv');
  const deep = i => { const a = Math.floor(i / w) % segs, b = (i % w) % S; return Math.abs(Math.sin(a * 12.99 + b * 78.23) * 43758.5) % 1; }; // ragged, but the same every time
  for (let i = 0; i < P.count; i++) { const k = (0.5 - deep(i)) * 0.95 * r; P.setXYZ(i, P.getX(i) + N.getX(i) * k, P.getY(i) + N.getY(i) * k, P.getZ(i) + N.getZ(i) * k); }
  g.computeVertexNormals(); const h = hued(g, i => (mix(hex, dark, deep(i) * 1.15))); both ? c.both(0, h) : c.add(0, h);
}
// Shaggy wool: every lock is three triangles with a ridge. list = [[place, outward, along, length, width, colour], ...]
export function shag(c, list, both = false) {
  const p = [], ix = [], hue = []; const O = V(0, 0, 0), A = V(0, 0, 0), S = V(0, 0, 0);
  for (const [at, out, dir, len, wide, hex] of list) {
    const i = p.length / 3; O.set(...out).normalize(); A.set(...dir).normalize(); S.crossVectors(A, O).normalize();
    for (const [s, a, o, dark] of [[-1, 0, 0, 0.4], [1, 0, 0, 0.4], [0, 0.45, 0.55, 0], [0, 1, 0.15, -0.25]]) { for (let k = 0; k < 3; k++) p.push(at[k] + S.getComponent(k) * s * wide / 2 + A.getComponent(k) * a * len + O.getComponent(k) * o * wide); hue.push(dark > 0 ? mix(hex, 0x1e0f08, dark) : mix(hex, 0xf0c890, -dark)); }
    ix.push(i, i + 1, i + 2, i, i + 2, i + 3, i + 2, i + 1, i + 3);
  }
  const g = mesh(p, ix), N = g.attributes.normal; O.set(...list[0][1]); if (N.getX(2) * O.x + N.getY(2) * O.y + N.getZ(2) * O.z < 0) { for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]]; g.setIndex(ix); g.computeVertexNormals(); }
  const h = hued(g, i => hue[i]); both ? c.both(0, h) : c.add(0, h);
}
// Six-sided crystal standing on p and pointing along d.
export function crystal(p, d, r, len, sides = 6) { const g = new THREE.LatheGeometry([[r * 0.8, 0], [r, len * 0.7], [0.0005, len]].map(q => new THREE.Vector2(...q)), sides).toNonIndexed(); g.computeVertexNormals(); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), V(...d).normalize())); return g.translate(...p); }
// Woven cloth: one colour for every little square. at(u, v) -> [x, y, z]; hue(i, j); the side that is seen is the one where u x v points out (two: both).
export function cloth(c, at, nu, nv, hue, { two = false, both = false } = {}) {
  const p = [], a = [], N = []; const flat = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) flat.push(...at(i / nu, j / nv));
  const w = nv + 1, ix = []; for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const q = i * w + j; ix.push(q, q + w, q + 1, q + 1, q + w, q + w + 1); }
  const n = mesh(flat, ix).attributes.normal; for (let k = 0; k < ix.length; k++) { const q = Math.floor(k / 6), v = ix[k]; p.push(flat[v * 3], flat[v * 3 + 1], flat[v * 3 + 2]); N.push(n.getX(v), n.getY(v), n.getZ(v)); col.set(hue(Math.floor(q / nv), q % nv)); a.push(col.r, col.g, col.b); }
  for (const s of two ? [1, -1] : [1]) { const g = new THREE.BufferGeometry(), I = ix.map((_, i) => (s > 0 ? i : i - (i % 3) + 2 - (i % 3))); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N.map(q => q * s), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(a, 3)); g.setIndex(I); g.userData = { keepColor: true }; both ? c.both(0, g) : c.add(0, g); }
}
