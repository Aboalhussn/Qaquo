// What the own body does to the ground: a real shadow (a rough figure that only casts, with the outline of this toy), and a soft round mark where a jump comes down.
import * as THREE from 'three';
import { Body, M, ball, loft, lathe } from './kit.js';
import { BODY } from '../../../shared/bomb/config.js';
import { floorOf } from '../../../shared/bomb/sim.js';
export function createMark(calm) {
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, uniforms: { uA: { value: 0 }, uT: { value: 0 }, uFar: { value: 0 }, uC: { value: new THREE.Color(0xffffff) } }, vertexShader: 'varying vec2 vU;void main(){vU=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 vU;uniform float uA,uT,uFar;uniform vec3 uC;void main(){float d=length(vU),w=fwidth(d);if(d>1.)discard;float a=atan(vU.y,vU.x)+uT*.9,R=.74+.05*sin(uT*7.);
float ring=smoothstep(.075+w,.075-w*.5,abs(d-R))*smoothstep(.0,.10,abs(fract(a*.9549+.5)-.5)-.09),dot=smoothstep(.13+w,.13-w,d),dark=(1.-smoothstep(.0,.98,d))*.55;
float l=max(ring,dot*.9);vec3 c=mix(vec3(.03,.03,.09),uC,l);float al=max(l*.95,dark);gl_FragColor=vec4(c,al*uA);\n#include <colorspace_fragment>\n}` });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), mat); mesh.visible = false; mesh.renderOrder = 3; mesh.frustumCulled = false; let a = 0, x = 0, y = 0, z = 0;
  return { mesh,
    // flies the next moment ahead with the numbers of the walker: where do the feet come down?
    update(dt, yard, w, v, shape) {
      let on = 0; if (yard && w && !w.ground && !w.climb && !v.out) {
        let px = v.x, py = v.y, pz = v.z, vy = w.vy, f = floorOf(yard, px, pz, py, shape); const h = 0.045, lim = (shape ? Math.min(shape.r, yard.r) : yard.r) - BODY.radius; for (let i = 0; i < 44; i++) { vy -= BODY.gravity * (vy < 0 ? BODY.fall : 1) * h; py += vy * h; const nx = px + w.vx * h, nz = pz + w.vz * h; if (Math.hypot(nx, nz) < lim) { const g = floorOf(yard, nx, nz, py + 3, shape); if (g <= py + BODY.step + 0.05) { px = nx; pz = nz; f = floorOf(yard, px, pz, py, shape); } } if (vy <= 0 && py <= f) break; }
        const k = a > 0.05 ? 1 - Math.exp(-22 * dt) : 1; if (Math.abs(f - y) > 0.4) { x = px; z = pz; } else { x += (px - x) * k; z += (pz - z) * k; } y = f; on = Math.min(1, Math.max(0, (Math.max(v.y - f, w.vy * 0.12) - 0.15) / 0.5)); }
      a += (on - a) * (1 - Math.exp(-(on > a ? 16 : 11) * dt)); mesh.visible = a > 0.02; if (!mesh.visible) return; const s = 0.52 + 0.05 * Math.min(4, Math.max(0, v.y - y)); mesh.position.set(x, y + 0.025, z); mesh.scale.setScalar(s); mat.uniforms.uA.value = a; mat.uniforms.uT.value += calm ? 0 : dt; },
    hide() { a = 0; mesh.visible = false; }, dispose() { mesh.removeFromParent(); mesh.geometry.dispose(); mat.dispose(); } };
}
// bones: 0 trunk and head, 1 2 thighs, 3 4 shins with shoes, 5 6 arms
export function createShade(P) {
  const B = new Body(), o = b => ({ bone: b }), up = M(0, 0, 0, Math.PI / 2, 0, 0), k = P.hand.kind, head = { tin: 0.23, rubber: 0.26, paper: 0.22, copper: 0.22, wood: 0.27, plush: 0.28 }[k] || 0.24;
  B.add(lathe([[0.02, 0.05], [0.17, 0], [0.22, -0.2], [0.18, -0.44], [0.06, -0.52]], 9), up.clone().setPosition(0, 0.76, 0), o(0)); B.add(ball(head, 10, 7), M(0, 1.44, 0), o(0)); const E2 = (x, y, r, sx = 1) => B.add(ball(r, 7, 5), M(x, y, 0, 0, 0, 0, [sx, 1, 0.5]), o(0));
  if (k === 'plush') { E2(-0.2, 1.66, 0.1); E2(0.2, 1.66, 0.1); } else if (k === 'rubber') { E2(-0.32, 1.36, 0.09); E2(0.32, 1.36, 0.09); E2(-0.38, 1.2, 0.07); E2(0.38, 1.2, 0.07); } else if (k === 'copper') { E2(-0.27, 1.46, 0.11, 0.6); E2(0.27, 1.46, 0.11, 0.6); E2(0, 1.66, 0.12, 1.3); } else if (k === 'paper') B.add(loft([{ z: 0.02, rx: 0.42, n: 1 }, { z: -0.02, rx: 0.42, n: 1 }], 8), M(0, 1.42, 0.12), o(0)); else if (k === 'wood') E2(0, 1.74, 0.06); else { E2(0, 1.68, 0.09, 0.4); E2(0.1, 0.98, 0.14); }
  for (const s of [0, 1]) { B.add(lathe([[0.06, 0.02], [0.065, -0.3], [0.04, -0.36]], 6), null, o(1 + s)); B.add(lathe([[0.05, 0.02], [0.05, -0.36]], 6), null, o(3 + s)); B.add(loft([{ z: 0.09, rx: 0.06, ry: 0.05 }, { z: -0.1, rx: 0.085, ry: 0.055 }, { z: -0.24, rx: 0.05, ry: 0.03 }], 7), M(0, 0, -0.36, -Math.PI / 2, 0, 0).multiply(M(0, 0, 0, 0, 0, 0)), o(3 + s)); B.add(lathe([[0.05, 0.02], [0.055, -0.25], [0.08, -0.46], [0.02, -0.56]], 6), null, o(5 + s)); }
  const g = B.build(); for (const n of ['color', 'aMat', 'aRest']) g.deleteAttribute(n); const mat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), mesh = new THREE.SkinnedMesh(g, mat), sk = new THREE.Skeleton(Array.from({ length: 7 }, () => new THREE.Bone())); sk.update = () => { if (sk.boneTexture) sk.boneTexture.needsUpdate = true; }; mesh.bindMode = 'detached'; mesh.bind(sk, new THREE.Matrix4()); mesh.castShadow = true; mesh.frustumCulled = false; mesh.renderOrder = -5;
  const e = new THREE.Euler(), q = new THREE.Quaternion(), p = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), W = new THREE.Matrix4(), m = new THREE.Matrix4(), m2 = new THREE.Matrix4(), set = (i, x) => x.toArray(sk.boneMatrices, i * 16), place = (out, x, y, z, rx) => out.compose(p.set(x, y, z), q.setFromEuler(e.set(rx, 0, 0)), one), D = -Math.PI / 2;
  return { mesh, // s: x y z yaw, ph (steps), run, air, slide, climb 0..1
    update(s) { mesh.visible = s.on; if (!s.on) return; W.compose(p.set(s.x, s.y, s.z), q.setFromEuler(e.set(0, s.yaw, 0)), one); const lie = s.slide * 1.05, hip = 0.76 - 0.56 * s.slide; set(0, m.multiplyMatrices(W, place(m2, 0, hip - 0.76 * Math.cos(lie), -0.76 * Math.sin(lie) * 1 + 0.1 * s.slide, lie)));
      for (const i of [0, 1]) { const f = i ? 1 : -1, a = Math.sin(s.ph) * f * 0.75 * s.run * (1 - s.air) * (1 - s.slide), th = D + a + s.air * (0.75 - i * 0.55) + s.slide * (1.35 + i * 0.35), kn = -(0.25 + 0.6 * s.run) * (1 - s.slide) * (0.6 + 0.4 * Math.cos(s.ph) * f) - s.air * 0.6 - s.slide * (i ? 0.15 : 0.9); place(m2, f * 0.09, hip, 0, th); m.multiplyMatrices(W, m2); set(1 + i, m); m.multiply(place(m2, 0, 0, -0.36, kn)); set(3 + i, m); const ar = D - Math.sin(s.ph) * f * 0.8 * s.run * (1 - s.slide) + s.air * 1.2 + s.climb * 2.4 + s.hold * 1.1 + s.slide * 0.4; m.multiplyMatrices(W, place(m2, f * 0.22, 1.2 - 0.75 * s.slide, 0.45 * s.slide, ar)); set(5 + i, m); } },
    dispose() { mesh.removeFromParent(); g.dispose(); mat.dispose(); sk.dispose(); } };
}
