// The Qaquo cup: a golden bowl whose rim is an eight-pointed star, two curled handles and a big star standing in it.
// createTrophy({ quality }) -> { root, height, width, triangles, glow(k), dispose() }. Stands on y = 0, looks towards +z, about 1.3 high, one draw call.
// It brings its own light (a painted evening that the metal mirrors), so it looks the same in any scene.
import * as THREE from 'three';
const GOLD = 0xffcb4a, DEEP = 0xe39a2a, TEAL = 0x0fae9f, NAVY = 0x2b2f7a, TAU = Math.PI * 2, STEP = TAU / 16, V = THREE.Vector3;
// Edge of a star made of two squares, about 1 on average. 16 straight pieces from tip to notch
const square = a => 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))), edge = a => Math.max(square(a), square(a + Math.PI / 4)) / 1.24;
export const starTips = (r, turn = 0) => Array.from({ length: 16 }, (_, i) => { const a = i * STEP + turn, k = (i % 2 ? 1 / Math.cos(Math.PI / 8) : Math.SQRT2) / Math.SQRT2 * r; return [Math.cos(a) * k, Math.sin(a) * k]; });

class Shape {
  p = []; n = []; c = []; k = []; i = []; col = new THREE.Color();
  add(x, y, z, nx, ny, nz, enamel) { this.p.push(x, y, z); this.n.push(nx, ny, nz); this.c.push(this.col.r, this.col.g, this.col.b); this.k.push(enamel); return this.p.length / 3 - 1; }
  // A turned piece: points [radius, height, how much of a star], smooth inside the piece, sharp between pieces. Every side of the star has its own normals.
  turn(points, color, { rows = 1, cols = 1, enamel = 0 } = {}) {
    this.col.set(color); const curve = new THREE.CatmullRomCurve3(points.map(q => new V(...q)), false, 'centripetal'), at = t => (points.length === 2 ? new V(...points[0]).lerp(new V(...points[1]), t) : curve.getPoint(t)), pos = (a, t) => { const q = at(Math.min(1, Math.max(0, t))), r = q.x * (1 + q.z * (edge(a) - 1)); return new V(Math.cos(a + STEP) * r, q.y, Math.sin(a + STEP) * r); };
    for (let f = 0; f < 16; f++) { const base = this.p.length / 3; for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) { const u = i / cols, t = j / rows, a = (f + u) * STEP, b = (f + Math.min(0.98, Math.max(0.02, u))) * STEP, q = pos(a, t), da = pos(b + 0.004, t).sub(pos(b - 0.004, t)), dt = pos(b, t + 0.01).sub(pos(b, t - 0.01)); if (da.lengthSq() < 1e-12) da.set(-Math.sin(b + STEP), 0, Math.cos(b + STEP)); const n = dt.cross(da).normalize(); this.add(q.x, q.y, q.z, n.x, n.y, n.z, enamel); }
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const a = base + j * (cols + 1) + i, b = a + cols + 1; this.i.push(a, b, a + 1, a + 1, b, b + 1); } } return this;
  }
  // A star cut like a jewel: a ridge to every tip. m places it; back = also from behind
  jewel(r, high, color, m, { enamel = 0, back = false, turn = STEP } = {}) {
    this.col.set(color); const tips = starTips(r, turn), N = new THREE.Matrix3().getNormalMatrix(m), a = new V(), b = new V(), c = new V();
    for (const s of back ? [1, -1] : [1]) for (let i = 0; i < 16; i++) { const q = tips[i], w = tips[(i + 1) % 16]; a.set(0, 0, high * s); b.set(q[0], q[1], 0); c.set(w[0], w[1], 0); const n = b.clone().sub(a).cross(c.clone().sub(a)).multiplyScalar(s).applyMatrix3(N).normalize(); const id = [a, b, c].map(o => { o.applyMatrix4(m); return this.add(o.x, o.y, o.z, n.x, n.y, n.z, enamel); }); s > 0 ? this.i.push(...id) : this.i.push(id[0], id[2], id[1]); }
    return this;
  }
  tube(points, r0, r1, color, long, round) {
    this.col.set(color); for (const s of [1, -1]) { const c = new THREE.CatmullRomCurve3(points.map(([x, y]) => new V(x * s, y, 0)), false, 'centripetal'), base = this.p.length / 3; for (let j = 0; j <= long; j++) { const t = j / long, p = c.getPoint(t), d = c.getTangent(t), out = new V(-d.y, d.x, 0), r = r0 + (r1 - r0) * t; for (let i = 0; i <= round; i++) { const a = i / round * TAU, x = Math.cos(a), z = Math.sin(a); this.add(p.x + out.x * x * r, p.y + out.y * x * r, z * r * 1.25, out.x * x, out.y * x, z, 0); } }
      for (let j = 0; j < long; j++) for (let i = 0; i < round; i++) { const a = base + j * (round + 1) + i, b = a + round + 1; this.i.push(a, a + 1, b, a + 1, b + 1, b); } } return this;
  }
  geometry() { const g = new THREE.BufferGeometry(), f = (k, a, n) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); f('position', this.p, 3); f('normal', this.n, 3); f('color', this.c, 3); f('enamel', this.k, 1); g.setIndex(this.i); g.computeBoundingSphere(); g.computeBoundingBox(); return g; }
}

const shader = () => new THREE.ShaderMaterial({
  uniforms: { uGlow: { value: 0 }, uInto: { value: new THREE.Matrix3() } }, // uInto: turns the world so that the lamps stand the same way around every podium
  vertexShader: 'uniform mat3 uInto;attribute vec3 color;attribute float enamel;varying vec3 vC,vN,vW;varying float vE;void main(){vC=color;vE=enamel;vN=normalize(uInto*mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vW=uInto*w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
  // what the metal mirrors: a warm ground, a glowing horizon, a violet sky and three soft lamps
  fragmentShader: `varying vec3 vC,vN,vW;varying float vE;uniform float uGlow;uniform mat3 uInto;
  vec3 around(vec3 r){vec3 c=mix(vec3(.10,.045,.04),vec3(1.02,.72,.42),smoothstep(-.85,-.1,r.y));c=mix(c,vec3(1.75,1.42,1.02),smoothstep(-.12,.05,r.y));c=mix(c,vec3(.74,.60,.52),smoothstep(.08,.36,r.y));c=mix(c,vec3(.40,.40,.62),smoothstep(.4,.95,r.y));
    c+=vec3(3.4,3.2,2.8)*smoothstep(.86,.95,dot(r,normalize(vec3(-.55,.5,.67))));c+=vec3(1.5,1.4,1.2)*smoothstep(.80,.97,dot(r,normalize(vec3(-.42,-.3,.86))));c+=vec3(2.,1.9,1.9)*smoothstep(.93,.97,dot(r,normalize(vec3(.75,.32,.58))));c+=vec3(1.3,.75,.45)*smoothstep(.8,.95,dot(r,normalize(vec3(.6,.1,-.8))));return c;}
  void main(){vec3 n=normalize(vN),v=normalize(uInto*cameraPosition-vW);if(!gl_FrontFacing)n=-n;float nv=clamp(dot(n,v),0.,1.),fr=pow(1.-nv,5.);vec3 e=around(reflect(-v,n));float key=clamp(dot(n,normalize(vec3(-.45,.62,.64))),0.,1.),up=.5+.5*n.y;
    vec3 metal=e*mix(vC,vec3(1.,.95,.85),fr*.7)+vC*(.05+.2*key),glass=vC*(.34+.75*key+.25*up)+e*mix(.035,.7,fr);
    gl_FragColor=vec4(mix(metal,glass,vE)+vC*uGlow,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }` });

export function createTrophy({ quality = 'high' } = {}) {
  const low = quality === 'low', cols = low ? 1 : 2, r = n => Math.ceil(n * (low ? 0.6 : 1)), s = new Shape();
  s.turn([[0.31, 0, 0.95], [0.31, 0.035, 0.95]], GOLD).turn([[0.31, 0.035, 0.95], [0.282, 0.048, 0.95]], GOLD).turn([[0.282, 0.048, 0.95], [0.246, 0.152, 0.95]], NAVY, { enamel: 1 }).turn([[0.246, 0.152, 0.95], [0.272, 0.162, 0.95]], DEEP).turn([[0.272, 0.162, 0.95], [0.272, 0.188, 0.95]], GOLD)
    .turn([[0.272, 0.188, 0.95], [0.165, 0.215, 0.8], [0.082, 0.275, 0.35], [0.05, 0.335, 0]], GOLD, { rows: r(8), cols }).turn([[0.058, 0.335, 0], [0.09, 0.36, 0], [0.09, 0.395, 0], [0.058, 0.42, 0]], TEAL, { rows: r(6), cols, enamel: 1 })
    .turn([[0.05, 0.42, 0], [0.085, 0.45, 0.1], [0.2, 0.52, 0.5], [0.285, 0.64, 0.8], [0.315, 0.78, 0.95], [0.345, 0.9, 1]], GOLD, { rows: r(16), cols }).turn([[0.345, 0.9, 1], [0.375, 0.912, 1]], DEEP).turn([[0.375, 0.912, 1], [0.38, 0.945, 1]], GOLD).turn([[0.38, 0.945, 1], [0.34, 0.95, 1]], GOLD)
    .turn([[0.34, 0.95, 1], [0.3, 0.82, 0.95], [0.16, 0.76, 0.6], [0.03, 0.76, 0]], DEEP, { rows: r(6) }).turn([[0.03, 0.74, 0], [0.024, 1, 0]], GOLD)
    .tube([[0.12, 0.61], [0.36, 0.522], [0.53, 0.6], [0.585, 0.76], [0.55, 0.93], [0.455, 0.99], [0.4, 0.92], [0.43, 0.845], [0.485, 0.86]], 0.036, 0.018, GOLD, r(34), low ? 6 : 10);
  const m = new THREE.Matrix4(), ball = (x, y, R) => { const g = new THREE.IcosahedronGeometry(R, low ? 1 : 2), P = g.attributes.position; s.col.set(TEAL); const b = s.p.length / 3; for (let i = 0; i < P.count; i++) { const x0 = P.getX(i), y0 = P.getY(i), z0 = P.getZ(i); s.add(x + x0, y + y0, z0, x0 / R, y0 / R, z0 / R, 1); s.i.push(b + i); } g.dispose(); }; for (const k of [1, -1]) ball(0.487 * k, 0.862, 0.036);
  s.jewel(0.235, 0.075, GOLD, m.makeTranslation(0, 1.13, 0), { back: true, turn: 0 }).jewel(0.13, 0.05, TEAL, m.makeTranslation(0, 1.13, 0.045), { enamel: 1, turn: 0 }).jewel(0.13, 0.05, TEAL, m.makeTranslation(0, 1.13, -0.045).multiply(new THREE.Matrix4().makeRotationY(Math.PI)), { enamel: 1, turn: 0 });
  // the badge on the bowl leans with it
  const lean = z => m.makeRotationX(0.2).setPosition(0, 0.735, z); s.jewel(0.152, 0.03, DEEP, lean(0.318)).jewel(0.132, 0.03, NAVY, lean(0.321), { enamel: 1 }).jewel(0.07, 0.03, GOLD, lean(0.338));
  const geometry = s.geometry(), material = shader(), mesh = new THREE.Mesh(geometry, material), root = new THREE.Group(); mesh.castShadow = true; mesh.name = 'qaquo-cup'; root.name = 'trophy'; root.add(mesh);
  return { root, mesh, height: geometry.boundingBox.max.y, width: geometry.boundingBox.max.x * 2, triangles: geometry.index.count / 3, glow(k) { material.uniforms.uGlow.value = k; }, face(yaw) { material.uniforms.uInto.value.setFromMatrix4(new THREE.Matrix4().makeRotationY(-yaw)); }, dispose() { root.removeFromParent(); geometry.dispose(); material.dispose(); } };
}
