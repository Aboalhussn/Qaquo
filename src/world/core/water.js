import * as THREE from 'three';
import * as L from '../../../shared/layout.js';
import { PAL } from './palette.js';
// Water of one colour for anybody: geometry needs position, edge (1 at the shore, 0 deep) and flow (metres). Set uniforms.t every frame.
export const waterMaterial = (col, deep, foam = PAL.foam, sky = PAL.skyMid) => new THREE.ShaderMaterial({ transparent: true, fog: true, uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { c: { value: new THREE.Color(col) }, dp: { value: new THREE.Color(deep) }, fo: { value: new THREE.Color(foam) }, sk: { value: new THREE.Color(sky) } }]),
    vertexShader: `attribute float edge; varying float e; varying vec3 w; varying vec2 u; attribute vec2 flow; 
      #include <fog_pars_vertex>
      void main(){ e=edge; u=flow; vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; vec4 mvPosition=viewMatrix*p; gl_Position=projectionMatrix*mvPosition;
      #include <fog_vertex>
      }`,
    fragmentShader: `uniform vec3 c,dp,fo,sk; uniform float t; varying float e; varying vec3 w; varying vec2 u;
      #include <fog_pars_fragment>
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){ vec2 q=u; float a=n(q*.22+vec2(t*.25,t*.1)),b=n(q*.55-vec2(t*.32,-t*.18)); float far=smoothstep(60.,260.,distance(w,cameraPosition));
        vec3 k=mix(dp,c,clamp(e*1.15+.12+(a-.5)*.35,0.,1.)); vec3 N=normalize(vec3((a-.5)*.5,1.,(b-.5)*.5)); vec3 V=normalize(cameraPosition-w); float fr=pow(1.-max(dot(N,V),0.),3.); k=mix(k,sk,fr*.6);
        float sp=smoothstep(.74,.8,a*.55+b*.45)*(1.-far); k=mix(k,fo,sp*.5); float fm=smoothstep(.72,.95,e+(b-.5)*.35+sin(t*.9+a*5.)*.05); k=mix(k,fo,fm*.8);
        gl_FragColor=vec4(k,mix(.93,.8,e));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }` });
export function buildWater(group) {
  const time = { value: 0 }, mk = waterMaterial;
  const add = (pos, edge, flow, idx, m, name) => { m.uniforms.t = time; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('edge', new THREE.Float32BufferAttribute(edge, 1)); g.setAttribute('flow', new THREE.Float32BufferAttribute(flow, 2)); g.setIndex(idx); const o = new THREE.Mesh(g, m); o.name = 'water:' + name; o.renderOrder = 2; group.add(o); };
  { // sea: rings hugging the coast then a wide skirt to the horizon
    const pos = [], ed = [], fl = [], id = [], n = 96, R = [0.7, 0.86, 0.94, 1.0, 1.08, 1.3, 2, 6];
    for (let r = 0; r < R.length; r++) for (let k = 0; k <= n; k++) { const a = (k / n) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), q = Math.pow(Math.abs(c) ** 3.4 + Math.abs(s) ** 3.4, -1 / 3.4), x = L.ISLAND.x + c * q * L.ISLAND.rx * R[r], z = L.ISLAND.z + s * q * L.ISLAND.rz * R[r]; pos.push(x, L.SEA_LEVEL, z); const depth = r < 5 ? L.SEA_LEVEL - L.rawHeight(x, z) : 9; ed.push(Math.max(0, Math.min(1, 1 - depth / 6))); fl.push(x, z); if (r && k < n) { const b = r * (n + 1) + k, a0 = b - n - 1; id.push(a0, a0 + 1, b, a0 + 1, b + 1, b); } }
    add(pos, ed, fl, id, mk(PAL.sea, PAL.seaDeep), 'sea');
  }
  { // river ribbon
    const P = L.RIVER.pts, cv = new THREE.CatmullRomCurve3(P.map(p => new THREE.Vector3(p[0], 0, p[1])), false, 'centripetal'), n = 150, pos = [], ed = [], fl = [], id = [], W = 7; let len = 0, pv = null;
    for (let i = 0; i <= n; i++) { const p = cv.getPointAt(i / n), t = cv.getTangentAt(i / n), r = L.riverDist(p.x, p.z), y = L.riverLevel(r.t) - 0.05; if (pv) len += p.distanceTo(pv); pv = p.clone(); for (let j = 0; j < W; j++) { const d = (j / (W - 1) - 0.5) * 2, hw = L.RIVER.half + 2.2; pos.push(p.x - t.z * d * hw, y, p.z + t.x * d * hw); ed.push(Math.max(0, Math.abs(d) - 0.35) * 1.4); fl.push(d * hw, len * 0.6 - 0); if (i && j) { const b = i * W + j, a = b - W; id.push(a - 1, a, b - 1, a, b, b - 1); } } }
    add(pos, ed, fl, id, mk(PAL.river, 0x1787a8), 'river');
  }
  { const pos = [L.LAKE.x, L.LAKE.level, L.LAKE.z], ed = [0], fl = [0, 0], id = [], n = 48; for (let r = 1; r <= 3; r++) for (let k = 0; k <= n; k++) { const a = (k / n) * 6.2832, q = [0, 0.6, 0.88, 1.12][r], x = L.LAKE.x + Math.cos(a) * L.LAKE.rx * q, z = L.LAKE.z + Math.sin(a) * L.LAKE.rz * q; pos.push(x, L.LAKE.level, z); ed.push([0, 0.15, 0.55, 1][r]); fl.push(x, z); const b = 1 + (r - 1) * (n + 1) + k; if (k < n) r === 1 ? id.push(0, b + 1, b) : id.push(b - n - 1, b - n, b, b - n, b + 1, b); } add(pos, ed, fl, id, mk(PAL.lake, 0x1673a0), 'lake'); }
  return dt => { time.value += dt; };
}
