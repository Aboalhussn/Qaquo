// Draws the item views on a stretch of the real road, driven by the real item rules. No loop: call itemShot(name).
import * as THREE from 'three';
import { TRACK } from '../../../shared/layout.js';
import { createEnv, roadHeading } from '../sim/env.js';
import { STEP } from '../sim/config.js';
import { createKart, createRaceState } from '../sim/state.js';
import { initItems, stepItems } from '../sim/items/index.js';
import { createItemViews } from '../render/itemViews.js';

export function itemsPreview({ quality = 'high' } = {}) {
  const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(innerWidth, innerHeight); r.toneMapping = THREE.NeutralToneMapping; document.body.append(r.domElement);
  const env = createEnv({ track: TRACK }), T = TRACK, cam = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.1, 400);
  const strip = (a, b, color, lift) => { // ribbon between two offsets from the centre line
    const p = [], ix = []; for (let i = 0; i <= T.N; i++) for (const d of [a, b]) { const q = T.at(i * T.ds, d); p.push(q.x, q.y + lift, q.z); }
    for (let i = 0; i < T.N; i++) { const v = i * 2; ix.push(v, v + 2, v + 1, v + 1, v + 2, v + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals();
    return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: 0.95, side: THREE.DoubleSide }));
  };
  const box = (c, w, h, d, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color: c, roughness: 0.5 })); m.position.set(x, y, z); return m; };
  const standIn = color => { const g = new THREE.Group(); g.add(box(color, 1.1, 0.45, 2, 0, 0.5, 0), box(0xf2d3b0, 0.5, 0.5, 0.5, 0, 1.25, 0.25), box(0x334, 0.7, 0.4, 0.5, 0, 0.85, 0.3)); for (const x of [-0.7, 0.7]) for (const z of [-0.7, 0.7]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.34, 18).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x23252c })); w.position.set(x, 0.36, z); g.add(w); } return g; };

  let scene, state, views, cars, time;
  const put = (i, s, d) => { const k = state.karts[i], p = T.at(s, d); Object.assign(k, { s, d, progress: s, heading: roadHeading(T, s) }); Object.assign(k.position, { x: p.x, y: p.y, z: p.z }); };
  function reset(at) {
    views?.dispose(); scene = new THREE.Scene(); scene.background = new THREE.Color(0x9fd8f5); scene.fog = new THREE.Fog(0x9fd8f5, 90, 320);
    const sun = new THREE.DirectionalLight(0xfff0d8, 2.8); sun.position.set(-4, 7, 3.5); scene.add(sun, new THREE.HemisphereLight(0xcfeaff, 0xb9a88a, 1.6));
    scene.add(strip(-60, 60, 0x8fc25a, -0.25), strip(-11, 11, 0xe0c48e, -0.02), strip(-7.5, 7.5, 0x6d7384, 0), strip(-0.12, 0.12, 0xf3ead6, 0.015));
    state = createRaceState({ seed: 5 }); state.phase = 'racing'; state.clock = 5; state.karts = ['a', 'b', 'c'].map(id => createKart({ id, kart: 'x' })); initItems(state, env);
    cars = [0xf0202c, 0x2f7bff, 0xffb400].map(standIn); scene.add(...cars); views = createItemViews({ scene, env, quality }); time = 3.1;
    put(0, at, 0); put(1, at + 14, 2.6); put(2, at + 19, -2.4);
  }
  function run(seconds, inputs = {}, each) {
    for (let i = 0; i < Math.round(seconds / STEP); i++) { const e = []; each?.(i); stepItems(state, i ? {} : inputs, STEP, env, e); for (const k of state.karts) k.slow = Math.max(0, k.slow - STEP); time += STEP; views.update(STEP, state, e, time); }
  }
  const USE = { a: { item: true } };
  const SCENES = {
    row: { at: 370 }, near: { at: 370, eye: [1.7, 1.75, -9.2], look: [1.6, 1.0, -13] },
    break: { at: 375, go() { put(0, 382, 1.6); run(0.12); }, eye: [0, 2.7, 1] }, back: { at: 372, go() { put(0, 382, 1.6); run(STEP); put(0, 372, 0); run(4.13); } },
    throw: { at: 430, go() { state.karts[0].held = 'bomb'; run(0.4, USE); } }, bomb: { at: 430, go() { state.karts[0].held = 'bomb'; run(0.3, USE); }, bomb: true, from: [0.6, 0.5, 2.6] }, bomb2: { at: 430, go() { state.karts[0].held = 'bomb'; run(0.55, USE); }, bomb: true, from: [-2.2, 1.2, 1.2] }, mark: { at: 430, go() { state.karts[0].held = 'bomb'; run(0.72, USE); } },
    blast1: { at: 430, go() { state.karts[0].held = 'bomb'; run(0.93, USE); } }, blast2: { at: 430, go() { state.karts[0].held = 'bomb'; run(1.07, USE); } }, blast3: { at: 430, go() { state.karts[0].held = 'bomb'; run(1.35, USE); } },
    near1: { at: 430, go() { state.karts[0].held = 'bomb'; run(0.95, USE); }, eye: [0, 2.7, -11], look: [1, 1, -24] }, near2: { at: 430, go() { state.karts[0].held = 'bomb'; run(1.12, USE); }, eye: [0, 2.7, -11], look: [1, 1, -24] }, near3: { at: 430, go() { state.karts[0].held = 'bomb'; run(1.4, USE); }, eye: [0, 2.7, -11], look: [1, 1, -24] },
    hill: { at: 1040, go() { state.karts[0].held = 'bomb'; run(0.7, USE); } },
    shield: { at: 430, go() { state.karts[0].held = 'shield'; run(1.2, USE); } }, warn: { at: 430, go() { state.karts[0].held = 'shield'; run(6.86, USE); } },
    block: { at: 430, go() { state.karts[0].shield = 5; run(0.5); state.karts[0].progress += 100; state.karts[1].held = 'slow'; run(0.13, { b: { item: true } }); } },
    slow: { at: 430, go() { state.karts[0].held = 'slow'; run(1, USE); } }, slowme: { at: 430, go() { state.karts[1].held = 'slow'; state.karts[0].progress += 100; run(1, { b: { item: true } }); } },
  };
  window.itemShot = name => {
    const c = SCENES[name]; reset(c.at); run(0.6); c.go?.();
    state.karts.forEach((k, i) => { cars[i].position.copy(k.position); cars[i].rotation.y = k.heading; });
    const b = T.at(c.at), h = roadHeading(T, c.at), V = (x, y, z) => new THREE.Vector3(x, y, z).applyAxisAngle(new THREE.Vector3(0, 1, 0), h).add(b);
    if (c.bomb) { const t = state.things[0]; cam.position.copy(t).add(new THREE.Vector3(...c.from)); cam.lookAt(t.x, t.y + 0.1, t.z); } else { cam.position.copy(V(...(c.eye ?? [0, 2.7, 6]))); cam.lookAt(V(...(c.look ?? [0, 1.1, -6]))); }
    r.render(scene, cam); let calls = 0, tris = 0; const parts = {};
    scene.getObjectByName('items').children.forEach(m => { if (!m.visible) return; const t = (m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3; calls++; tris += t * m.count; parts[m.name] = `${m.count}x${t}`; });
    return { calls, tris, parts };
  };
  window.ready = true; return Object.keys(SCENES);
}
