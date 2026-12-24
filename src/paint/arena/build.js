// Collects many small shapes into one mesh. Every vertex has a colour and a "stuff" number: 0 plain, 1 brick, 2 planks, 3 metal, 4 glowing, 5 woven lattice.
import * as THREE from 'three';
const c = new THREE.Color(), v = new THREE.Vector3(), M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(), N = new THREE.Matrix3();
export const PLAIN = 0, BRICK = 1, PLANK = 2, METAL = 3, GLOW = 4, WOVEN = 5;
export class Build {
  p = []; n = []; c = []; m = []; i = []; turn = 1; // turn -1 = everything turned by half a circle (the other team's side)
  get tris() { return this.i.length / 3; }
  vert(x, y, z, nx, ny, nz, stuff) { const k = this.turn; this.p.push(x * k, y, z * k); this.n.push(nx * k, ny, nz * k); this.c.push(c.r, c.g, c.b); this.m.push(stuff); }
  // any three.js shape, placed by position, turn and size
  geo(g, color, x = 0, y = 0, z = 0, { rx = 0, ry = 0, rz = 0, s = 1, sx = s, sy = s, sz = s, stuff = 0, tint = null, matrix = null } = {}) {
    if (matrix) M.copy(matrix); else M.compose(v.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), S.set(sx, sy, sz)); N.getNormalMatrix(M); c.set(color); const base = this.p.length / 3, P = g.attributes.position, G = g.attributes.normal, r = c.r, gg = c.g, b = c.b;
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); if (tint) { const f = tint(v); c.setRGB(r * f, gg * f, b * f); } v.applyMatrix4(M); const { x: a, y: d, z: e } = v; v.fromBufferAttribute(G, i).applyMatrix3(N).normalize(); this.vert(a, d, e, v.x, v.y, v.z, stuff); }
    if (g.index) for (const q of g.index.array) this.i.push(base + q); else for (let i = 0; i < P.count; i++) this.i.push(base + i); return this;
  }
  // a box from corner to corner; bev = soft edge that catches the light (44 triangles, 24 corners)
  box(x0, x1, y0, y1, z0, z1, color, stuff = 0, bev = 0) {
    c.set(color); const base = this.p.length / 3, lo = [x0, y0, z0], hi = [x1, y1, z1], b = Math.min(bev, (x1 - x0) * 0.45, (y1 - y0) * 0.45, (z1 - z0) * 0.45), id = (ax, s, a, d) => base + (ax * 2 + s) * 4 + a + d * 2;
    for (let ax = 0; ax < 3; ax++) for (let s = 0; s < 2; s++) for (let d = 0; d < 2; d++) for (let a = 0; a < 2; a++) { const q = [0, 0, 0], n = [0, 0, 0], u = (ax + 1) % 3, w = (ax + 2) % 3; q[ax] = s ? hi[ax] : lo[ax]; q[u] = a ? hi[u] - b : lo[u] + b; q[w] = d ? hi[w] - b : lo[w] + b; n[ax] = s ? 1 : -1; this.vert(...q, ...n, stuff); }
    const quad = (a, d, e, f) => this.i.push(a, d, e, a, e, f);
    for (let ax = 0; ax < 3; ax++) { quad(id(ax, 1, 0, 0), id(ax, 1, 1, 0), id(ax, 1, 1, 1), id(ax, 1, 0, 1)); quad(id(ax, 0, 0, 0), id(ax, 0, 0, 1), id(ax, 0, 1, 1), id(ax, 0, 1, 0)); }
    if (b > 0) {
      const tri = (a, d, e) => { const P = this.p, g = i => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], A = g(a), B = g(d), C = g(e), k = this.turn, mx = (x0 + x1) / 2 * k, my = (y0 + y1) / 2, mz = (z0 + z1) / 2 * k, ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], wx = C[0] - A[0], wy = C[1] - A[1], wz = C[2] - A[2]; ((uy * wz - uz * wy) * (A[0] - mx) + (uz * wx - ux * wz) * (A[1] - my) + (ux * wy - uy * wx) * (A[2] - mz)) > 0 ? this.i.push(a, d, e) : this.i.push(a, e, d); };
      for (let ax = 0; ax < 3; ax++) { const u = (ax + 1) % 3; for (let s = 0; s < 2; s++) for (let t = 0; t < 2; t++) { const a = id(ax, s, t, 0), d = id(ax, s, t, 1), e = id(u, t, 0, s), f = id(u, t, 1, s); tri(a, d, f); tri(a, f, e); } }
      for (let s = 0; s < 2; s++) for (let t = 0; t < 2; t++) for (let w = 0; w < 2; w++) tri(id(0, s, t, w), id(1, t, w, s), id(2, w, s, t));
    } return this;
  }
  // a bar between two points
  bar(a, b, r, color, stuff = METAL, sides = 5, r2 = r) { v.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const l = v.length(); Q.setFromUnitVectors(S.set(0, 1, 0), v.normalize()); M2.compose(new THREE.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), Q, S.set(1, 1, 1)); return this.geo(new THREE.CylinderGeometry(r2, r, l, sides, 1, true), color, 0, 0, 0, { matrix: M2.clone(), stuff }); }
  // flat piece of corners in order, seen from both sides when the material allows
  poly(pts, color, normal, stuff = 0) { c.set(color); const b = this.p.length / 3; for (const q of pts) this.vert(q[0], q[1], q[2], normal[0], normal[1], normal[2], stuff); for (let i = 2; i < pts.length; i++) this.i.push(b, b + i - 1, b + i); return this; }
  mesh(material, { cast = false, receive = true, name = '' } = {}) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('stuff', new THREE.Float32BufferAttribute(this.m, 1)); g.setIndex(this.i); g.computeBoundingSphere(); const m = new THREE.Mesh(g, material); m.castShadow = cast; m.receiveShadow = receive; m.name = name; m.matrixAutoUpdate = false; return m; }
}
// The one material of all dressing. sway = leaves move a little in the wind
export function stuffMaterial(U, low, { sway = false, side = THREE.FrontSide } = {}) {
  const m = low ? new THREE.MeshLambertMaterial({ vertexColors: true, side }) : new THREE.MeshStandardMaterial({ vertexColors: true, side, roughness: 0.82, metalness: 0 });
  m.onBeforeCompile = s => {
    s.uniforms.uNoise = U.uNoise; s.uniforms.uTime = U.uTime;
    s.vertexShader = 'attribute float stuff;varying float vStuff;varying vec3 vW;varying vec3 vWN;uniform float uTime;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\nvStuff=stuff;vWN=normal;${sway ? 'float sw=stuff*stuff*.22;transformed+=vec3(sin(uTime*1.3+position.x*.7+position.z),sin(uTime*1.9+position.x*2.)*.6,cos(uTime*1.1+position.z*.8))*sw;' : ''}vW=transformed;`);
    s.fragmentShader = 'varying float vStuff;varying vec3 vW;varying vec3 vWN;uniform sampler2D uNoise;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      ${sway ? '' : `float glow=0.;{vec3 an=abs(vWN);vec2 q=an.y>.6?vW.xz:an.x>an.z?vW.zy:vW.xy;vec4 nz=texture2D(uNoise,q*.11);diffuseColor.rgb*=.9+.2*nz.r;
      if(vStuff>.5&&vStuff<1.5){vec2 b=q/vec2(.5,.17);b.x+=.5*mod(floor(b.y),2.);vec2 f=fract(b),w=fwidth(b)+.001;vec2 e=smoothstep(vec2(.0),vec2(.05,.12)+w,f)*smoothstep(vec2(.0),vec2(.05,.12)+w,1.-f);float fade=1.-smoothstep(.25,.9,w.y);float id=fract(sin(dot(floor(b),vec2(12.99,78.23)))*4375.5);diffuseColor.rgb*=mix(1.,mix(.78,.93+.17*id,e.x*e.y),fade);}
      else if(vStuff>1.5&&vStuff<2.5){float b=(an.y>.6?q.x:q.x)/.24,w=fwidth(b)+.001,f=fract(b);diffuseColor.rgb*=mix(1.,mix(.72,.94+.12*fract(sin(floor(b)*91.7)*437.),smoothstep(0.,.07+w,f)*smoothstep(0.,.07+w,1.-f)),1.-smoothstep(.3,1.,w));}
      else if(vStuff>3.5&&vStuff<4.5)glow=1.;
      else if(vStuff>4.5){vec2 b=vec2(q.x+q.y,q.x-q.y)/.17;vec2 w=fwidth(b)+.001,f=abs(fract(b)-.5);float h=max(smoothstep(.3-w.x,.3+w.x,f.x),smoothstep(.3-w.y,.3+w.y,f.y));diffuseColor.rgb*=mix(.3,1.,mix(h,.62,smoothstep(.3,1.,max(w.x,w.y))));}}`}`)
      .replace('#include <emissivemap_fragment>', sway ? '#include <emissivemap_fragment>' : '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*glow*.55;')
      .replace('#include <roughnessmap_fragment>', sway ? '#include <roughnessmap_fragment>' : '#include <roughnessmap_fragment>\nif(vStuff>2.5&&vStuff<3.5)roughnessFactor=.38;');
  };
  m.customProgramCacheKey = () => 'paint-stuff' + sway; return m;
}
