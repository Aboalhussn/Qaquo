// The waterfall that starts the river: horseshoe cliff, two falls, pool rocks and mist.
import * as THREE from 'three';
import { Facets, noise, h1, sm, cl } from './surf.js';
import { rockGeo } from './plants.js';
const CX = 127, CZ = -92.4, UX = 0.936, UZ = 0.351, LV = 9;
export function buildFall(k) {
  const { L, PAL: P } = k, low = k.quality === 'low', F = new Facets();
  const at = (r, lat) => [CX + UX * r - UZ * lat, CZ + UZ * r + UX * lat]; // r metres upstream, lat sideways
  // horseshoe cliff in polar form
  const nA = low ? 22 : 40, Rs = low ? [9.6, 11.2, 13, 15.4, 18.5, 23, 30, 37] : [9.4, 10.4, 11.4, 12.4, 13.6, 15, 16.6, 18.6, 21, 24.5, 29, 34, 39], A = 2.05, V = [];
  const steps = v => { if (v <= 0) return v; const f = v / 5.5, i = Math.floor(f), t = f - i; return 5.5 * (i + sm(0, 0.45, t) * 0.82 + t * 0.18); };
  for (let i = 0; i <= nA; i++) for (let j = 0; j < Rs.length; j++) {
    const a = -A + (2 * A * i) / nA + (h1(i, j, 4) - 0.5) * 0.05, r = Rs[j] + (j ? (h1(i, j, 6) - 0.5) * 0.7 : 0), lat = Math.sin(a) * r, up = Math.cos(a) * r, [x, z] = at(up, lat), t = L.terrainY(x, z);
    const e = 1 - sm(0.75, 2, Math.abs(a)), top = 9 + 26.5 * e + noise(x / 9, z / 9) * 2.2 * e;
    let y = Math.min(top, LV - 2.6 + steps((r - 10.2 - noise(a * 4, 2) * 1.1) * 4.6 + noise(x / 5, z / 5) * 2.4));
    const w = 1 - sm(3.6, 6.2, Math.abs(lat)); if (up > 0) y += ((up < 12 ? LV - 2.4 : up < 15.6 ? 19.4 : 32.2 + (up - 15.6) * 0.09) - y) * w; // chute
    if (r > 27) y = Math.max(t - 0.4, y + (t - 0.8 - y) * sm(27, 38, r)); V.push([x, Math.max(y, t - 1.2), z, y > t - 0.3]);
  }
  const q = Rs.length; for (let i = 0; i < nA; i++) for (let j = 0; j + 1 < q; j++) { const a = V[i * q + j], b = V[i * q + j + 1], c = V[(i + 1) * q + j], d = V[(i + 1) * q + j + 1]; if (!(a[3] || b[3] || c[3] || d[3])) continue; const wet = Math.abs(i - nA / 2) < 3 ? 0.35 : 0; if ((i + j) & 1) { F.rock(a, c, b, wet); F.rock(b, c, d, wet); } else { F.rock(a, d, b, wet); F.rock(a, c, d, wet); } }
  F.flush(k);
  for (let i = -3; i <= 3; i++) { const a = i * 0.55, [x, z] = at(Math.cos(a) * 14.5, Math.sin(a) * 14.5); k.solid(x, z, 5, 8, Math.atan2(UX * Math.cos(a) - UZ * Math.sin(a), UZ * Math.cos(a) + UX * Math.sin(a)) + Math.PI / 2, LV - 2, 16); }
  // boulders in and around the pool, in one ring
  const rk = []; for (let i = 0; i < 17; i++) { const a = -2.3 + (i / 16) * 4.6, r = 8.6 + h1(i, 1) * 2.4, lat = Math.sin(a) * r, u = Math.cos(a) * r; if (Math.abs(lat) < 3.4 && u > 0) continue; const [x, z] = at(u, lat), s = 0.8 + h1(i, 2) * 1.5; rk.push([x, Math.max(LV - 0.7, L.terrainY(x, z) - 0.3), z, h1(i, 3) * 6, [s * 1.25, s, s * 1.1], h1(i, 4) > 0.5 ? 0xffffff : 0xdcd2ea]); }
  for (const [u, l, s] of [[4.5, 3.6, 1.1], [6.5, -4.6, 1.5], [1, -6.2, 1], [10.6, 5.2, 1.7], [23.6, 0.9, 1.5], [22.8, -1.9, 1.1], [22, 3, 0.8]]) { const [x, z] = at(u, l); rk.push([x, u > 20 ? 32.3 : LV - 0.8, z, l, [s * 1.3, s, s]]); }
  k.scatter(rockGeo(3, 1), rk, 'ground', { cell: 999 });
  // Water: colour attribute carries (across 0..1, metres along, kind). Drawn with my one extra material.
  const pos = [], col = [], idx = [], strip = (path, w, kind, lift = 0) => {
    const b = pos.length / 3, n = 6; let len = 0;
    path.forEach(([r, y, ww], i) => { if (i) len += Math.hypot(r - path[i - 1][0], y - path[i - 1][1]); for (let j = 0; j <= n; j++) { const u = j / n, c = (u - 0.5) * 2, wd = (ww || w) * c * 0.5, [x, z] = at(r - (1 - c * c) * 0.45 * (kind === 0 ? 1 : 0), wd + (kind === 0 ? Math.sin(len * 0.21) * 0.25 : 0)); pos.push(x, y + lift, z); col.push(u, len, kind); if (i && j) { const q = b + i * (n + 1) + j; idx.push(q - n - 2, q - 1, q - n - 1, q - n - 1, q - 1, q); } } });
  };
  strip([[23, 33.1, 3], [20, 32.95, 5], [16.6, 32.6, 5.8], [15.1, 31.9, 6], [14.4, 30.2, 6.2], [14.1, 26, 6.6], [13.9, 20.2, 7.2], [13, 19.9, 7.6], [11.9, 19.8, 7.8], [11, 19, 7.8], [10.5, 17, 8], [10.2, 13, 8.4], [10, 8.7, 9]], 6, 0);
  // foam on the pool, then mist cards
  { const b = pos.length / 3, [x, z] = at(7, 0); pos.push(x, LV + 0.02, z); col.push(0, 0, 1); for (let i = 0; i <= 20; i++) { const a = (i / 20) * 6.2832, [X, Z] = at(6 + Math.cos(a) * 8.5, Math.sin(a) * 10.4); pos.push(X, LV + 0.02, Z); col.push(1, a, 1); if (i) idx.push(b, b + i + 1, b + i, b, b + i, b + i + 1); } }
  const puff = (r, l, y, s, tw) => { const b = pos.length / 3; for (const [u, v] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const w = (u - 0.5) * s * 1.5, [x, z] = at(r + w * Math.sin(tw), l + w * Math.cos(tw)); pos.push(x, y + (v - 0.35) * s, z); col.push(u, v, 2 + h1(r, l) * 0.9); } idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); };
  for (const m of [[8.6, 0, 9.6, 7, 0.1], [7.6, 3.6, 9.4, 5.5, 0.5], [7.4, -3.8, 9.4, 5.5, -0.5], [5.4, 0.8, 9.2, 5, 0.9], [6, -1, 9.2, 5, -0.9], [11.2, 1.8, 20.3, 3.6, 0.2], [11.2, -2, 20.3, 3.6, -0.2]]) puff(...m);
  const time = { value: 0 }, mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: true, uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { a: { value: new THREE.Color(P.river) }, b: { value: new THREE.Color(P.foam) } }]),
    vertexShader: `attribute vec3 color; varying vec3 v;
      #include <fog_pars_vertex>
      void main(){ v=color; vec4 mvPosition=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mvPosition;
      #include <fog_vertex>
      }`,
    fragmentShader: `uniform vec3 a,b; uniform float t; varying vec3 v;
      #include <fog_pars_fragment>
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){ vec3 k; float o;
        if(v.z<.5){ float e=abs(v.x-.5)*2.; float s=n(vec2(v.x*9.,v.y*.22-t*1.5))*.6+n(vec2(v.x*22.,v.y*.4-t*2.4))*.4; k=mix(a*1.05,b,smoothstep(.24,.72,s+e*.3)); o=(1.-smoothstep(.72,1.,e+(s-.5)*.7))*.96; }
        else if(v.z<1.5){ vec2 d=vec2(cos(v.y),sin(v.y)); float r=v.x*6.-t*.8; float s=n(d*2.2*(1.+v.x)+r)*.5+n(d*(3.+v.x*7.)-vec2(t*.3,r*.4))*.5; float f=smoothstep(.4,.66,s+(.4-v.x)*.7); k=mix(a*.86,b,f); o=max(.95*(1.-smoothstep(.8,1.,v.x)),f*.8); }
        else { vec2 p=v.xy-.5; float s=n(v.xy*3.+vec2(v.z*9.,-t*.5)); k=b; o=smoothstep(.5,.05,length(p)+(s-.5)*.22)*.5; }
        if(o<.01) discard; gl_FragColor=vec4(k,o);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }` });
  mat.uniforms.t = time; k.mats.fall = mat;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeBoundingSphere();
  const m = new THREE.Mesh(g, mat); m.name = 'mountain:fall'; m.renderOrder = 3; k.group.add(m); k.animate((dt, t) => { time.value = t; });
}
