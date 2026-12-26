// Workbench for the boosts of the kart skins: boost.html. For scripts: await window.show([[of, n], ...], { q, times: [seconds, ...], yaw, pitch, dist, speed, bg }): one picture for each kart and time. Gives [name, draw calls, triangles] that the effects add.
import * as THREE from 'three';
import { makeModel } from './model.js';
import { createBoostShow } from './boost.js';
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(innerWidth, innerHeight); r.toneMapping = THREE.NeutralToneMapping; r.setScissorTest(true); document.body.append(r.domElement); const chance = Math.random;
window.show = async (list, { q = 'high', times = [1], yaw = 0, pitch = 0.3, dist = 5.6, speed = 22, bg = 0x9fc4dd } = {}) => {
  r.setScissorTest(false); r.clear(); r.setScissorTest(true); const all = list.length * times.length, c = times.length > 1 ? times.length : Math.ceil(Math.sqrt(all * 0.7 * innerWidth / innerHeight)), rows = Math.ceil(all / c), w = innerWidth / c | 0, h = innerHeight / rows | 0, info = []; let i = 0;
  for (const [of, n] of list) {
    const scene = new THREE.Scene(), sun = new THREE.DirectionalLight(0xfff1dc, 2.4), floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 80).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x6f7280, roughness: 1 })), m = await makeModel('racer', of, n, { quality: q }), cam = new THREE.PerspectiveCamera(58, w / h, 0.1, 200);
    scene.background = new THREE.Color(bg); sun.position.set(-3, 5, 4); scene.add(new THREE.HemisphereLight(0xdfeaff, 0xb9a99a, 2), sun, floor, m.root); cam.position.set(Math.sin(yaw) * dist * Math.cos(pitch), 0.8 + Math.sin(pitch) * dist, Math.cos(yaw) * dist * Math.cos(pitch)); cam.lookAt(0, 0.9, 0);
    r.setViewport(0, 0, w, h); r.setScissor(0, 0, w, h); r.compile(scene, cam); r.render(scene, cam); const calls = r.info.render.calls, tri = r.info.render.triangles; let seed = 7, t = 0; Math.random = () => (seed = seed * 16807 % 2147483647) / 2147483647; // the same picture every time
    const show = createBoostShow(scene, { quality: q, speed }); show.play(m, of, n, 2.4);
    for (const at of times) { for (; t < at; t += 1 / 60) show.update(1 / 60); const x = i % c * w, y = innerHeight - (Math.floor(i / c) + 1) * h; r.setViewport(x, y, w, h); r.setScissor(x, y, w, h); r.render(scene, cam); info.push([`${of}-${n}`, r.info.render.calls - calls, r.info.render.triangles - tri]); i++; }
    show.dispose(); m.dispose(); floor.geometry.dispose(); floor.material.dispose(); Math.random = chance;
  }
  return info;
};
window.ready = true;
