// What a diving person looks like: a low, sharp wave of paint. A broad front that rolls over itself, a ridge along the middle and a long pointed end that runs into the wake.
// createDiver(teamColor, { quality }) -> { root, update(dt, { speed, inPaint, climb, nx, nz, own }), setColor, dispose }. The caller puts root at the feet and turns it by yaw, like a person.
// inPaint: in the own colour (almost flat) · own: a friend of the viewer or the viewer (a little easier to see; a foe that lies still in paint shows nothing) · climb: up a wall with normal nx, nz.
import * as THREE from 'three';
import { SUN_DIR } from '../world/core/sky.js';
import { PAINT_GLSL } from './arms/kit.js';
export const WET_GLSL = PAINT_GLSL + `
vec3 wet(vec3 c, vec3 N, vec3 V, vec3 S, vec3 up){ float l=dot(N,S)*.5+.5, nv=max(dot(N,V),0.); vec3 dark=c*c*.55+c*.18; vec3 o=mix(dark,c*1.06,smoothstep(.12,.78,l)); vec3 st=studio(N,V,up,1.); o+=st*(.05+.5*pow(1.-nv,4.)); o+=vec3(1.,.98,.93)*(pow(max(dot(N,normalize(S+V)),0.),90.)*1.1+pow(max(dot(N,normalize(S+V)),0.),14.)*.10); return o; }`;
const geos = new Map();
function sheet(low) { // u across -1..1, v along 0 (front) .. 1 (tails)
  if (geos.has(low)) return geos.get(low); const A = low ? 14 : 36, B = low ? 14 : 34, p = [], idx = []; for (let j = 0; j <= B; j++) for (let i = 0; i <= A; i++) p.push((i / A) * 2 - 1, j / B, 0);
  for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) { const a = j * (A + 1) + i; idx.push(a, a + A + 1, a + 1, a + 1, a + A + 1, a + A + 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.2, 0.2), 1.6); geos.set(low, g); return g;
}
const SHAPE = `uniform float uH,uV,uT,uA; // height, speed 0..1, time, 0 = ripple only
  vec3 shape(vec2 q){ float u=q.x,v=q.y,a=abs(u); float w=.52*pow(max(0.,sin(3.14159*pow(clamp(v*.98+.012,0.,1.),.52))),.70); w*=1.-.45*smoothstep(.40,1.,v); float len=1.45+.75*uV; float z=-.62+v*len; z+=a*a*(.42-.40*v); // swept back at the sides
    float x=u*w*(1.+.10*uV)+sin(v*7.-uT*9.)*.035*v*(.4+uV);
    float dome=pow(max(0.,1.-a*a),.75)*pow(max(0.,sin(3.14159*pow(clamp(v,0.,1.),.52))),.8); float ridge=exp(-a*a*34.)*smoothstep(.05,.28,v)*(1.-smoothstep(.55,.98,v)); float side=exp(-pow((a-.60)*6.,2.))*smoothstep(.25,.6,v)*(1.-smoothstep(.8,1.,v));
    float y=dome*.22+ridge*(.11+.08*uV)+side*.05; y+=sin(v*13.-uT*11.+a*2.)*.012*(1.+uV)*dome; float lip=smoothstep(.26,.02,v)*(1.-a*a); z-=lip*y*(.35+.5*uV); // the front leans forward
    return vec3(x,y*uH+.012+.006*sin(uT*5.+v*9.)*uH,z); }`;
let proto; function material() { proto ||= new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, uniforms: { uH: { value: 1 }, uV: { value: 0 }, uT: { value: 0 }, uA: { value: 1 }, c: { value: new THREE.Color() }, sun: { value: SUN_DIR } },
  vertexShader: `${SHAPE} varying vec3 vN,vP; varying vec2 q; void main(){ q=position.xy; vec3 p=shape(q); float e=.02; vec3 a=shape(q+vec2(e,0.))-shape(q-vec2(e,0.)),b=shape(q+vec2(0.,e))-shape(q-vec2(0.,e)); vN=normalMatrix*normalize(cross(b,a)+vec3(0.,1e-5,0.)); vec4 m=modelViewMatrix*vec4(p,1.); vP=-m.xyz; gl_Position=projectionMatrix*m; }`,
  fragmentShader: `uniform vec3 c,sun; uniform float uA,uH,uT; varying vec3 vN,vP; varying vec2 q; ${WET_GLSL}
    void main(){ vec3 V=normalize(vP),N=normalize(vN); if(dot(N,V)<0.) N=-N; vec3 S=normalize((viewMatrix*vec4(sun,0.)).xyz); vec3 o=wet(c,N,V,S,viewMatrix[1].xyz); float a=abs(q.x); o+=c*.25*exp(-a*a*40.)*smoothstep(.1,.4,q.y)*(1.-smoothstep(.5,.9,q.y));
      float edge=smoothstep(1.,.86,a)*smoothstep(0.,.05,q.y)*smoothstep(1.,.8,q.y); gl_FragColor=vec4(o,mix(1.,edge,step(uH,.6))*uA); if(gl_FragColor.a<.02) discard;
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }` }); return proto.clone(); }
const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), m4 = new THREE.Matrix4(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), k = (r, dt) => 1 - Math.exp(-r * dt);
export function createDiver(teamColor = 0xffa114, { quality = 'high' } = {}) {
  const root = new THREE.Group(), rig = new THREE.Group(), m = material(), u = m.uniforms, body = new THREE.Mesh(sheet(quality === 'low'), m); u.c.value.set(teamColor); u.sun.value = SUN_DIR; body.renderOrder = 4; root.name = 'diver'; root.add(rig); rig.add(body); let h = 1, v = 0, a = 1, first = true;
  return { root, setColor(c) { u.c.value.set(c); },
    update(dt, s = {}) {
      dt = Math.min(0.1, dt || 0); const sp = Math.min(1, Math.abs(s.speed || 0) / 11), hid = !!s.inPaint, H = hid ? 0.07 + 0.33 * sp * sp + (s.own ? 0.1 : 0) : 1, A = hid ? (s.own ? 0.8 + 0.2 * sp : sp < 0.12 ? 0 : 0.12 + 0.68 * sp) : 1, j = first ? 1 : k(14, dt); first = false;
      h += (H - h) * j; a += (A - a) * j; v += (sp - v) * k(9, dt); u.uH.value = h; u.uV.value = v; u.uA.value = a; u.uT.value = (u.uT.value + dt) % 628.3185; body.visible = a > 0.015;
      if (s.climb && (s.nx || s.nz)) { Y.set(s.nx, 0, s.nz).normalize(); Z.set(0, -1, 0); X.crossVectors(Y, Z); root.getWorldQuaternion(qa); qb.setFromRotationMatrix(m4.makeBasis(X, Y, Z)); qb.premultiply(qa.invert()); } else qb.identity(); // on a wall the front points up
      rig.quaternion.slerp(qb, k(18, dt)); rig.scale.setScalar(hid ? 0.96 : 1);
    },
    dispose() { root.removeFromParent(); m.dispose(); } };
}
