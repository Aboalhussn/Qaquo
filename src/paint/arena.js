// The paint arena: everything one sees of a map, and the painted sheet. createArena({ quality, renderer, map, look }) -> see shared/paint/README.md
// Layout only from shared/paint/maps/<id>.js; the look of each place from ./places/<id>.js, loaded only when it is played; what all places share from ./arena/*.js.
import * as THREE from 'three';
import { createGrid, readDrop, DROP } from '../../shared/paint/grid.js';
import { TEAMS } from '../../shared/paint/config.js';
import { createSheet } from './arena/sheet.js';
import { noiseTexture, planTexture, signTexture } from './arena/textures.js';
import { floorGeometry, floorMaterial, paintUniforms } from './arena/floor.js';
import { stuffMaterial, Build } from './arena/build.js';
import { createSky, environment } from './arena/scene.js';
const looks = import.meta.glob('./places/*.js');
// The look of a map, by id
export const loadPlace = id => looks[`./places/${id}.js`]().then(m => m.default);
const TOP_FOV = 24; // the view from above is nearly flat

export function createArena({ quality = 'high', renderer = null, map, look } = {}) {
  const SUN = new THREE.Vector3(...look.sun).normalize(), FOG = look.fog, [NEAR, FAR] = look.reach || [45, 360], BOX = map.box, R = Math.ceil(Math.hypot(BOX.x1, BOX.z1)) + 4, GATE = map.solids.find(s => s.kind === 'gate' && !s.team);
  const low = quality === 'low', root = new THREE.Group(); root.name = 'paint-arena'; const grid = createGrid(map), sheet = createSheet(grid, renderer), noise = noiseTexture(), plan = planTexture(map, low, look.plan?.draw, look.plan?.shores), signs = signTexture(look.boards);
  const U = { uSheet: { value: sheet.texture }, uNoise: { value: noise }, uPlan: { value: plan }, uSize: { value: new THREE.Vector2(sheet.width, sheet.height) }, uTime: { value: 0 }, uTop: { value: 0 }, uSun: { value: SUN }, ...paintUniforms() };
  const add = m => { m.updateMatrix(); root.add(m); return m; };
  // ---- the shapes
  const floor = new THREE.Mesh(floorGeometry(grid, sheet, look.look), floorMaterial(U, low, { wet: look.wet, bare: look.bare, line: look.line, second: look.second, glow: look.glow, key: map.id })); floor.name = 'floor'; floor.castShadow = floor.receiveShadow = true; add(floor);
  const D = look.dress(map, low), stuff = stuffMaterial(U, low), leafMat = stuffMaterial(U, low, { sway: true, side: THREE.DoubleSide }), boatMat = stuffMaterial(U, low, { side: THREE.DoubleSide });
  const near = add(D.near.mesh(stuff, { cast: true, name: 'dressing' })), high = add(D.high.mesh(stuff, { cast: true, name: 'overhead' })), leaves = add(D.leaf.mesh(leafMat, { cast: true, name: 'leaves' })), boats = add(D.boat.mesh(boatMat, { name: 'boats' })), far = add(look.far(low, map).mesh(leafMat2(), { receive: false, name: 'skyline' }));
  function leafMat2() { return new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); }
  const paneMat = new THREE.MeshBasicMaterial({ color: 0xd8f1f2, transparent: true, opacity: 0.17, side: THREE.DoubleSide, depthWrite: false }), panes = D.pane.tris ? add(D.pane.mesh(paneMat, { receive: false, name: 'panes' })) : null; if (panes) panes.renderOrder = 3; // clear panes, if the dressing has any
  // signs and emblems, one mesh
  const S = { p: [], u: [], i: [] }, card = (team, pts, u0, v0, u1, v1) => { const b = S.p.length / 3, k = team ? -1 : 1; for (const [x, y, z] of pts) S.p.push(x * k, y, z * k); S.u.push(u0, v0, u1, v0, u1, v1, u0, v1); S.i.push(b, b + 1, b + 2, b, b + 2, b + 3); };
  for (const d of D.decal) if (d.m === 'emblem') { const { x, y, z, s } = d, o = d.team * 0.5; card(d.team, [[x - s, y, z + s], [x + s, y, z + s], [x + s, y, z - s], [x - s, y, z - s]], o, 0.5, o + 0.5, 1); }
    else { const v = [[0.2813, 0.5], [0.1406, 0.2813], [0, 0.1406]][d.board], { x, y, z, w, h } = d; card(d.team, [[x + w / 2, y - h / 2, z], [x - w / 2, y - h / 2, z], [x - w / 2, y + h / 2, z], [x + w / 2, y + h / 2, z]], 0, v[0], 1, v[1]); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(S.p, 3)); sg.setAttribute('uv', new THREE.Float32BufferAttribute(S.u, 2)); sg.setIndex(S.i); sg.computeVertexNormals(); const signMat = new THREE.MeshLambertMaterial({ map: signs, alphaTest: 0.5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), signMesh = new THREE.Mesh(sg, signMat); signMesh.receiveShadow = true; signMesh.name = 'signs'; add(signMesh);
  // the soft shields in front of the two decks
  const gb = new Build(); for (const s of map.solids) if (s.kind === 'gate') { gb.box(s.x0, s.x1, s.y0, s.y1, s.z0, s.z1, TEAMS[s.team].color, s.team); }
  const gateMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTime: U.uTime, uOwn: { value: 0 }, uAt: { value: new THREE.Vector3((GATE.x0 + GATE.x1) / 2, GATE.y0, GATE.z1 - 0.1) } }, vertexShader: 'attribute vec3 color;attribute float stuff;varying vec3 vW,vC,vN;varying float vT;void main(){vW=position;vC=color;vN=normal;vT=stuff;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 vW,vC,vN;varying float vT;uniform float uTime,uOwn;uniform vec3 uAt;
    float starry(vec2 p){p=abs(fract(p)-.5);float a=max(p.x,p.y),b=(p.x+p.y)*.7071;return min(a,b);}
    void main(){if(abs(vN.y)>.5||abs(vW.z)>uAt.z)discard;float mx=vW.x-uAt.x*(1.-2.*vT);vec2 q=abs(vN.z)>.5?vW.xy:vec2(vW.z,vW.y);float h=clamp((vW.y-uAt.y)/7.,0.,1.);vec2 g=q/1.15;float s=starry(g),w=fwidth(s)+.001;float line=1.-smoothstep(.018,.018+w,abs(s-.30));float own=step(abs(vT-uOwn),.5);
    float sweep=smoothstep(.9,1.,sin(vW.y*1.1-uTime*1.4+q.x*.12)),foot=pow(1.-h,3.),edge=smoothstep(.35,.0,abs(abs(mx)-6.2))*step(.5,abs(vN.z));float a=(.10+.30*foot+line*(.16+.35*sweep)+edge*.25+smoothstep(.9,1.,h)*.25)*mix(1.,.38,own);gl_FragColor=vec4(mix(vC,vec3(1.),line*.35+edge*.2)*1.05,min(a,.75));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }` }), gates = add(gb.mesh(gateMat, { receive: false, name: 'gates' })); gates.renderOrder = 4;
  const ground = look.ground(U, low, map), sky = createSky(U, look.sky, look.disc), moving = look.things?.(U, low, map, D) || null; add(ground); root.add(sky); if (moving) root.add(moving);
  // ---- light: one sun with a shadow that walks with the view, and soft light from all sides
  const sun = new THREE.DirectionalLight(look.light.sun[0], look.light.sun[low ? 2 : 1]), hemi = new THREE.HemisphereLight(look.light.hemi[0], look.light.hemi[1], look.light.hemi[low ? 3 : 2]), size = low ? 1024 : 2048; sun.castShadow = true; sun.shadow.mapSize.set(size, size); sun.shadow.bias = -0.0004; sun.shadow.normalBias = low ? 0.08 : 0.04; sun.shadow.radius = 1; sun.shadow.intensity = 0.82; root.add(sun, sun.target, hemi);
  const env = !low && renderer ? environment(renderer, U, look) : null, fog = new THREE.Fog(FOG, NEAR, FAR), was = {}; let shadowHalf = 0, own = 0, from = 0;
  const centre = new THREE.Vector3(), dir = new THREE.Vector3(), q = new THREE.Quaternion(), pos = new THREE.Vector3(), right = new THREE.Vector3(), up = new THREE.Vector3(), basis = new THREE.Matrix4(), O = new THREE.Vector3(), rx = new THREE.Vector3(), up2 = new THREE.Vector3(0, 1, 0), top = new THREE.Matrix4();
  basis.lookAt(SUN, O, new THREE.Vector3(0, 1, 0)); right.setFromMatrixColumn(basis, 0); up.setFromMatrixColumn(basis, 1);
  const aimSun = (x, z, half) => { if (half !== shadowHalf) { shadowHalf = half; const c = sun.shadow.camera; c.left = c.bottom = -half; c.right = c.top = half; c.near = 20; c.far = 240; c.updateProjectionMatrix(); } const t = half * 2 / size, a = x * right.x + z * right.z, b = x * up.x + z * up.z, da = Math.round(a / t) * t - a, db = Math.round(b / t) * t - b; centre.set(x, 0, z).addScaledVector(right, da).addScaledVector(up, db); sun.target.position.copy(centre); sun.position.copy(centre).addScaledVector(SUN, 120); }; // whole shadow dots, so edges do not swim
  aimSun(0, 0, R);
  const drop = b => { grid.splat(b, sheet.changed); };
  return {
    root, grid, sun, sheet, map, look, sunDir: SUN,
    apply(scene) { was.fog = scene.fog; was.bg = scene.background; was.env = scene.environment; was.k = scene.environmentIntensity; scene.fog = fog; scene.background = null; scene.environment = env ? env.texture : null; scene.environmentIntensity = look.light.env ?? 0.55; },
    restore(scene) { scene.fog = was.fog ?? null; scene.background = was.bg ?? null; scene.environment = was.env ?? null; scene.environmentIntensity = was.k ?? 1; },
    splat: drop, addDrops(bytes) { const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength); for (let o = 0; o + DROP <= bytes.byteLength; o += DROP) drop(readDrop(v, o)); },
    setSheet(packed) { grid.unpack(packed); sheet.reset(); }, clear() { grid.clear(); sheet.reset(); },
    setOwn(team) { own = team; gateMat.uniforms.uOwn.value = team; },
    update(dt, camera) {
      const t = U.uTime.value += dt; sheet.update(dt); look.move?.(t, { boat: boats, things: moving }, dt); if (!camera) return; sky.position.copy(camera.position); U.uTop.value = from; // no sun glare on the map from above
     
      if (from > 0.02) { aimSun(0, 0, R); from = 0; high.visible = false; if (moving) moving.visible = !moving.userData.overhead; return; } high.visible = true; if (moving) moving.visible = true; fog.near = NEAR; fog.far = FAR; camera.getWorldDirection(dir); const l = Math.hypot(dir.x, dir.z) || 1, half = low ? 30 : 36, k = half * 0.62; aimSun(camera.position.x + dir.x / l * k, camera.position.z + dir.z / l * k, half);
    },
    // Call after setting the usual camera, every frame: moves it towards the view from above, k 0..1. At 1 the whole arena fills the screen, the own team left (wide) or below (tall). Changes camera.fov: set it back when done. Call before update().
    overview(camera, k = 1) {
      const e = k * k * (3 - 2 * k), wide = camera.aspect >= 1, hx = BOX.x1 + 1.6, hz = BOX.z1 + 3.5, w = wide ? hz : hx, h = wide ? hx : hz, half = Math.tan(TOP_FOV * Math.PI / 360), y = 3 + Math.max(h / half, w / (half * camera.aspect)), side = own ? -1 : 1; from = e;
      dir.set(wide ? -side : 0, 0, wide ? 0 : -side); rx.crossVectors(dir, up2); top.makeBasis(rx, dir, up2); q.setFromRotationMatrix(top); camera.position.lerp(pos.set(0, y, 0), e); camera.quaternion.slerp(q, e); camera.fov += (TOP_FOV - camera.fov) * e; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); fog.near = NEAR + e * 400; fog.far = FAR + e * 700;
    },
    dispose() { root.removeFromParent(); root.traverse(o => { o.geometry?.dispose(); if (o.material) o.material.dispose(); }); sheet.dispose(); noise.dispose(); plan.dispose(); signs.dispose(); env?.dispose(); sun.shadow.map?.dispose(); },
  };
}
