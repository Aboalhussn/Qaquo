// Light for a night without real lamps: thousands of bulbs in one draw call, neon that pulses, soft pools on the ground, fireworks and jets.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const memo = new Map(), lin = h => { let c = memo.get(h); if (!c) { const q = new THREE.Color(h); memo.set(h, c = [q.r, q.g, q.b]); } return c; };
const END = '#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}', _v = new THREE.Vector4();
const DOT = 'varying vec3 vC; void main(){ float r=length(gl_PointCoord-.5)*2.; if(r>1.) discard; float a=1.-r; gl_FragColor=vec4(vC*a*a*a*.62+mix(vC,vec3(dot(vC,vec3(.4))),.45)*smoothstep(.36,.2,r)*1.25,1.);\n' + END;
const SIZE = 'float d=-mv.z; mv.z+=min(.4,d*.05); gl_Position=projectionMatrix*mv; float px=size*projectionMatrix[1][1]*vh/max(d,.1), sp=max(px,2.4); gl_PointSize=min(sp,150.); float fade=min(1.,.25+px/sp)*(1.-.85*smoothstep(fg.x,fg.y,d));';
export class Glow {
  constructor(k, fog) {
    this.k = k; this.low = k.quality === 'low'; this.list = []; this.neon = new Map(); this.soft = new Map(); const U = this.U = { t: { value: 0 }, vh: { value: 720 }, fg: { value: new THREE.Vector2(fog[0], fog[1]) }, hz: { value: new THREE.Color(0) } };
    const add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: U }, head = 'uniform float t,vh; uniform vec2 fg; varying vec3 vC;';
    this.bulbMat = new THREE.ShaderMaterial({ ...add, fragmentShader: DOT, vertexShader: `${head} attribute vec3 col,b; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); float size=b.x; ${SIZE} float q=fract(b.y-t*b.z), l=b.z>.01?.22+1.05*smoothstep(0.,.12,q)*(1.-smoothstep(.42,.6,q)):.88+.12*sin(t*2.6+b.y*40.); vC=col*l*fade; }` });
    this.jetMat = new THREE.ShaderMaterial({ ...add, fragmentShader: DOT, vertexShader: `${head} attribute vec3 col,vel; attribute vec2 b; void main(){ float T=2.*vel.y/9., a=fract(t/T+b.y)*T; vec3 p=position+vel*a-vec3(0.,4.5*a*a,0.); vec4 mv=modelViewMatrix*vec4(p,1.); float size=b.x*(.6+a*.5); ${SIZE} vC=col*fade*.2; }` });
    this.fireMat = new THREE.ShaderMaterial({ ...add, fragmentShader: DOT, vertexShader: `${head} attribute vec3 col,vel; attribute vec2 b; void main(){ float a=fract(t/8.5+b.x)*8.5-b.y, up=clamp(a/1.3,0.,1.), g=a-1.3; vec3 p=position; float on=0.; if(g>0.){ p+=vel*(1.-exp(-g*1.9))-vec3(0.,2.2*g*g,0.); on=smoothstep(2.9,.9,g)*(1.-b.y*3.5); } else if(a>0.){ p.y-=(1.-up)*(1.-up)*95.; on=b.y<.02&&vel.x>0.&&vel.y>0.?.25:0.; } vec4 mv=modelViewMatrix*vec4(p,1.); float size=4.2; ${SIZE} vC=col*on*1.5; if(on<=0.) gl_Position=vec4(2.,2.,2.,1.); }` });
    this.neonMat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: 'uniform float t; uniform vec2 fg; attribute vec3 col; attribute vec2 ph; varying vec3 vC; varying float vF; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mv; float w=.5+.5*sin(ph.x*6.2832-t*ph.y); vC=col*(.34+.86*w*w); vF=smoothstep(fg.x,fg.y,-mv.z); }', fragmentShader: 'uniform vec3 hz; varying vec3 vC; varying float vF; void main(){ gl_FragColor=vec4(mix(vC,hz,vF*.8),1.);\n' + END });
    this.softMat = new THREE.ShaderMaterial({ ...add, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5, vertexShader: 'uniform vec2 fg; attribute vec3 col; varying vec3 vC; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mv; vC=col*(1.-smoothstep(fg.x,fg.y,-mv.z)); }', fragmentShader: 'varying vec3 vC; void main(){ gl_FragColor=vec4(vC,1.); #include <colorspace_fragment>\n}'.replace('; #inc', ';\n#inc') });
    k.animate((dt, t) => { U.t.value = t; });
  }
  // One bulb: size = radius of its halo in metres, run > 0 = it chases (phase says when)
  bulb(x, y, z, c, size = 0.8, phase = Math.random(), run = 0, list = this.list) { list.push([x, y, z, c, size, phase, run]); }
  // n bulbs from a to b, hanging down by sag. cols are used in turn
  row(a, b, n, cols, { size = 0.8, sag = 0, run = 0, wave = 4, ends = true, list } = {}) { if (this.low) n = Math.max(2, Math.round(n * 0.6)); for (let i = ends ? 0 : 0.5; i <= n; i++) { const u = i / n, w = sag * 4 * u * (1 - u); this.bulb(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - w, a[2] + (b[2] - a[2]) * u, cols[Math.floor(i) % cols.length], size, run ? i / wave : i * 0.37, run, list); } }
  ring(at, n, cols, o = {}) { if (this.low) n = Math.round(n * 0.6); for (let i = 0; i < n; i++) { const p = at(i / n); this.bulb(...p, cols[i % cols.length], o.size ?? 0.8, o.run ? i / (o.wave ?? 4) : i * 0.37, o.run ?? 0, o.list); } }
  cloud(list, mat = this.bulbMat) { // -> one Points object
    const g = new THREE.BufferGeometry(), n = list.length, p = new Float32Array(n * 3), c = new Float32Array(n * 3), b = new Float32Array(n * 3); list.forEach((q, i) => { p.set([q[0], q[1], q[2]], i * 3); c.set(lin(q[3]), i * 3); b.set([q[4], q[5], q[6]], i * 3); });
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('col', new THREE.BufferAttribute(c, 3)); g.setAttribute('b', new THREE.BufferAttribute(b, 3)); return this.dots(g, mat);
  }
  dots(g, mat) { const o = new THREE.Points(g, mat), vh = this.U.vh; o.renderOrder = 4; o.onBeforeRender = r => { vh.value = r.getCurrentViewport(_v).w; mat.uniformsNeedUpdate = true; }; return o; }
  // Neon that pulses: any painted geometry (kit G) already in place. key = merged together
  pulse(key, geo, phase = 0, speed = 3) { const g = geo.index ? geo.toNonIndexed() : geo.clone(), n = g.attributes.position.count, o = new THREE.BufferGeometry(), ph = new Float32Array(n * 2); for (let i = 0; i < n; i++) { ph[i * 2] = typeof phase === 'function' ? phase(g.attributes.position.getX(i), g.attributes.position.getY(i), g.attributes.position.getZ(i)) : phase; ph[i * 2 + 1] = speed; } o.setAttribute('position', g.attributes.position); o.setAttribute('col', g.attributes.color); o.setAttribute('ph', new THREE.BufferAttribute(ph, 2)); if (this.low) key = key.replace(/\d+$/, ''); let l = this.neon.get(key); if (!l) this.neon.set(key, l = []); l.push(o); }
  // Soft light added on top of the picture: quads with a colour (already dimmed) at every corner
  sheet(key, pos, col) { if (this.low) key = 'all'; let l = this.soft.get(key); if (!l) this.soft.set(key, l = [[], []]); for (const v of pos) l[0].push(v); for (const v of col) l[1].push(v); }
  // Height of what lies there: road, its edge or the ground
  floor(x, z) { const { T, L } = this.k, q = T.nearest(x, z), g = L.terrainY(x, z), d = Math.abs(q.d), c = L.cutDist(x, z) < 9 ? L.groundAt(x, z) : null; if (c && c.cut >= 0) return c.y + 0.06; const y = T.at(q.s).y; if (L.onDeck(q.s) || Math.abs(q.along) > 4) return g; return d < T.wall ? y + 0.05 : Math.max(g, y - (d - T.wall) * 0.43); }
  // A round pool of light. Near the road its corners follow the road's own edges, so no part of it dips under a kerb or a slope
  pool(x, z, r, c, power = 0.4) {
    const { T, L } = this.k, [R, G, B] = lin(c), pos = [], col = [], q = T.nearest(x, z), W = T.wall, near = this.k.roadDist(x, z) < W + r, up = L.onDeck(q.s), rows = [];
    if (near) { const m = Math.ceil((r * 2.6) / (this.low ? 5 : 2.4)), ds = [-W, -T.half, 0, T.half, W]; for (let d = -T.half + 2.6; d < T.half; d += this.low ? 9 : 2.2) ds.push(d); if (!up) for (let d = W + 1.6; d < W + r * 2; d += this.low ? 4 : 2.2) ds.push(d, -d); ds.sort((a, b) => a - b); const use = ds.filter(d => Math.abs(d - q.d) < r + 2.3); for (let i = 0; i <= m; i++) { const s = q.s + (i / m - 0.5) * r * 2.6; rows.push(use.map(d => { const p = T.at(s, d); return [p.x, Math.abs(d) <= W ? p.y + 0.06 - (Math.abs(d) > T.half ? 0.02 : 0) : this.floor(p.x, p.z) + 0.07, p.z]; })); } }
    else { const m = this.low ? 6 : 9; for (let i = 0; i <= m; i++) rows.push(Array.from({ length: m + 1 }, (_, j) => { const X = x + (i / m * 2 - 1) * r, Z = z + (j / m * 2 - 1) * r; return [X, this.floor(X, Z) + 0.07, Z]; })); }
    const w = p => { const u = 1 - ((p[0] - x) ** 2 + (p[2] - z) ** 2) / (r * r); return u > 0 ? u * u * power : 0; };
    for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j + 1 < rows[i].length; j++) { const a = rows[i][j], b = rows[i + 1][j], d = rows[i][j + 1], e = rows[i + 1][j + 1]; for (const t of [[a, b, d], [d, b, e]]) { const l = t.map(w); if (l[0] + l[1] + l[2] === 0) continue; t.forEach((p, n) => { pos.push(...p); col.push(R * l[n], G * l[n], B * l[n]); }); } }
    this.sheet(Math.floor(x / 260) + '|' + Math.floor(z / 260), pos, col);
  }
  // A soft cone of light, thin at a and wide at b (search lights, jets)
  beam(key, a, b, r0, r1, c, power) { const [R, G, B] = lin(c), pos = [], col = [], A = new THREE.Vector3(...a), D = new THREE.Vector3(...b).sub(A), s = new THREE.Vector3(1, 0, 0).cross(D).normalize(), u = s.clone().cross(D).normalize(), m = 7, P = (e, r, i) => { const t = (i / m) * 6.2832; return A.clone().addScaledVector(D, e).addScaledVector(s, Math.cos(t) * r).addScaledVector(u, Math.sin(t) * r).toArray(); }; for (let i = 0; i < m; i++) for (const [e, j] of [[0, i], [0, i + 1], [1, i], [1, i], [0, i + 1], [1, i + 1]]) { pos.push(...P(e, e ? r1 : r0, j)); const w = e ? 0 : power; col.push(R * w, G * w, B * w); } this.sheet(key, pos, col); }
  vels(items, mat) { const n = items.length, g = new THREE.BufferGeometry(), f = (k, a, s) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); f('position', items.flatMap(i => i[0]), 3); f('vel', items.flatMap(i => i[1]), 3); f('col', items.flatMap(i => lin(i[2])), 3); f('b', items.flatMap(i => i[3]), 2); const o = this.dots(g, mat); o.frustumCulled = false; return n && o; }
  finish(haze) {
    this.U.hz.value.set(haze); const put = (o, name) => { o.name = 'fair:' + name; o.userData.bystander = true; this.k.group.add(o); }, all = this.cloud(this.list); all.frustumCulled = false; put(all, 'bulbs');
    for (const [k, l] of this.neon) { const m = new THREE.Mesh(mergeGeometries(l), this.neonMat); put(m, 'neon ' + k); }
    for (const [k, [p, c]] of this.soft) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('col', new THREE.Float32BufferAttribute(c, 3)); const m = new THREE.Mesh(g, this.softMat); m.renderOrder = 3; put(m, 'soft ' + k); }
  }
}
