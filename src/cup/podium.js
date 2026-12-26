// The end of the cup: the best three jump up onto the podium, the winner beside the golden cup. A place of its own in the game's scene, like the paint arena.
// createPodium({ stage: { renderer, scene, camera }, quality, on: { again, home, table }, parent }) -> { ready, show(view), update(dt), hide(), draw(), dispose(), shown }
// show() while it is shown only updates the words and the buttons: whoever leaves the room afterwards keeps their place in the picture.
import * as THREE from 'three';
import { T } from '../lang/index.js';
import '../net/lobby.css';
import './podium.css';
import { COLORS } from '../../shared/config.js';
import { STAR } from '../app/modes.js';
import { Build, stuffMaterial, GLOW } from '../paint/arena/build.js';
import { createTrophy } from './podium/trophy.js';
import { createSetting, starPlate } from './podium/setting.js';
import { createConfetti } from './podium/confetti.js';
import { Person } from './podium/crowd.js';
const SLOT = 0.92, CUP_AT = 1.12, FLOOR = 0.165, FRONT = 0.55, HIGH = [0, 1.12, 0.76, 0.48], METAL = [0, 0xffc63a, 0xd3dcec, 0xd98545], FOV = 30, REST = 4.5, BASE = 0.1; // REST: the show is over and the camera stands
const hex = n => '#' + (n ?? 0xa7a9bd).toString(16).padStart(6, '0'), calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches, clamp = x => Math.min(1, Math.max(0, x)), ease = x => { x = clamp(x); return x * x * x * (x * (x * 6 - 15) + 10); };
const el = (tag, o = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(o)) k in e ? (e[k] = v) : e.setAttribute(k, v); e.append(...kids); return e; };
const points = n => (n === 1 ? T('نقطة وحدة') : n === 2 ? T('نقطتين') : n % 100 > 2 && n % 100 < 11 ? T`${n} نقاط` : T`${n} نقطة`), own = s => `\u2068${s}\u2069`; // a name in the other script must not turn the sentence around

export function createPodium({ stage, quality = 'high', on = {}, parent = document.body }) {
  const { renderer, scene, camera } = stage, low = quality === 'low', root = new THREE.Group(); root.name = 'podium';
  let view = null, shown = false, time = 0, still = false, set = null, cup = null, paper = null, numbers = null, glints = null, steps = null, people = [], cupX = 0, cupY = 0, cupAt = 0, bounds = null, rested = false, gone = false;
  // ---- the words
  const title = el('h2', { dir: 'auto' }), line = el('p', { className: 'pod-line' }), head = el('p', { className: 'pod-head' }), again = el('button', { type: 'button', className: 'big go', onclick: () => on.again?.() }), list = el('button', { type: 'button', className: 'big', onclick: () => on.table?.() }), home = el('button', { type: 'button', className: 'link', onclick: () => on.home?.() }), wait = el('p', { className: 'wait', role: 'status' });
  const panel = el('div', { className: 'pod-panel' }, head, title, line, again, wait, list, home), tags = el('div', { className: 'pod-tags' }), dom = el('section', { className: 'qq pod', hidden: true }, tags, panel); parent.append(dom);
  function draw() {
    if (!view) return; const { rows } = view, best = people.filter(p => p.row.place === 1).map(p => p.row), me = people.find(p => p.row.id === view.me)?.row; dom.setAttribute('aria-label', T('منصة الفايزين')); head.innerHTML = STAR; head.append(T('كأس قاقو'));
    const names = best.map(r => own(r.name)); title.textContent = names.length === 1 ? T`الفايز: ${names[0]}` : names.length === 2 ? T`الفايزين: ${T`${names[0]} و${names[1]}`}` : T`تعادل، ${names.length} فايزين`;
    line.textContent = !me ? '' : me.place === 1 ? T('الكأس إلك، مبروك!') : `${T`مكانك ${me.place}`}${T('، ')}${points(me.total)}`; line.hidden = !me;
    again.textContent = T('كأس ثاني'); again.hidden = !view.host; wait.hidden = view.host; wait.textContent = view.hostName ? T`ننتظر ${own(view.hostName)} يبدي كأس ثاني` : T('ننتظر المضيف'); list.textContent = T('النقاط'); home.textContent = view.solo ? T('رجوع') : view.host ? T('رجوع للغرفة') : T('اطلع من الغرفة');
    for (const p of people) { p.name.textContent = p.row.name; p.pts.textContent = points(p.row.total); p.tag.classList.toggle('me', p.row.id === view.me); } layout();
  }
  // ---- the scene
  const ready = (async () => {
    await Promise.race([document.fonts?.load('900 90px Cairo', '123')?.catch(() => {}), new Promise(r => setTimeout(r, 1500))]); if (gone) return;
    set = createSetting({ quality }); cup = createTrophy({ quality }); paper = createConfetti({ quality }); cup.root.scale.setScalar(1.12); root.add(set.root, cup.root, paper.mesh);
    const c = el('canvas', { width: 384, height: 128 }), g = c.getContext('2d'); g.font = '900 104px Cairo, system-ui, sans-serif'; g.textAlign = 'center'; g.lineJoin = 'round'; for (const n of [1, 2, 3]) { const m = g.measureText(n), y = 64 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2, x = n * 128 - 64; g.lineWidth = 16; g.strokeStyle = '#2a3160'; g.strokeText(n, x, y); g.fillStyle = '#fffdf6'; g.fillText(n, x, y); }
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; numbers = { map, mat: new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), stone: stuffMaterial(set.U, low) };
    // stars that light up on the gold for a moment
    const s = new THREE.BufferGeometry(); s.setAttribute('position', new THREE.Float32BufferAttribute([-0.33, 0.95, 0.12, 0.24, 1.2, 0.08, 0.1, 0.62, 0.3, -0.2, 0.18, 0.24, 0.55, 0.75, 0.05], 3)); s.setAttribute('id', new THREE.Float32BufferAttribute([0, 1, 2, 3, 4], 1));
    glints = new THREE.Points(s, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: set.U.uTime, uSize: { value: 300 } }, vertexShader: 'attribute float id;uniform float uTime,uSize;varying float vK;void main(){vK=pow(max(0.,sin(uTime*1.7+id*2.4)),14.);vec4 p=modelViewMatrix*vec4(position,1.);p.z+=.4;gl_Position=projectionMatrix*p;gl_PointSize=max(1.,uSize*.42*vK/-p.z);}', fragmentShader: 'varying float vK;void main(){vec2 p=abs(gl_PointCoord-.5)*2.;float a=max(0.,1.-length(p)),s=a*a*.6+a*smoothstep(.10,.0,min(p.x,p.y));gl_FragColor=vec4(vec3(1.,.95,.8)*s*vK*1.5,1.);\n#include <colorspace_fragment>\n}' })); glints.frustumCulled = false; glints.renderOrder = 4; cup.root.add(glints);
  })();
  // One block for each place; who shares a place shares the block. First in the middle, then left, then right
  function build(rows) {
    const up = rows.filter(r => r.place <= 3), side = rows.filter(r => r.place > 3), groups = [...up.reduce((m, r) => m.set(r.place, [...(m.get(r.place) || []), r]), new Map()).values()], b = new Build(), quads = { p: [], u: [], i: [] }, wide = g => g.length * SLOT + (g[0].place === 1 ? CUP_AT : 0) + 0.06; let left = 0, right = 0; people = [];
    const person = (row, o) => { const p = new Person(row, { quality, color: COLORS[row.color], seed: people.length + 1, ...o }); p.mid = o.mid; p.name = el('b', { dir: 'auto' }); p.pts = el('span'); p.tag = el('div', { className: 'pod-tag' }, ...(o.clap ? [el('i', { textContent: row.place })] : []), p.name, p.pts); p.tag.style.setProperty('--p', hex(COLORS[row.color])); tags.append(p.tag); root.add(p.c.root); people.push(p); };
    groups.forEach((g, k) => {
      const place = g[0].place, w = wide(g), h = HIGH[place], x0 = k === 0 ? -w / 2 : k % 2 ? left - w : right, x1 = x0 + w, m = (x0 + x1) / 2, y = FLOOR + h, z = FRONT, from = still ? null : 2.6 - k * (groups.length > 2 ? 1.05 : 1.3); if (k === 0) { left = x0; right = x1; } else if (k % 2) left = x0; else right = x1;
      b.box(x0 + 0.015, x1 - 0.015, FLOOR - 0.02, y - 0.1, -z, z, 0xf3dcb4, 0, 0.03); b.box(x0, x1, y - 0.12, y, -z - 0.03, z + 0.04, METAL[place], 0, 0.035); b.box(x0 + 0.08, x1 - 0.08, y - 0.01, y + 0.006, -z + 0.06, z - 0.05, [0, 0x16a79b, 0x4a55b0, 0xb14a66][place]); b.box(x0 + 0.01, x1 - 0.01, y - 0.2, y - 0.14, z - 0.02, z + 0.012, 0x16a79b); b.box(x0, x1, FLOOR, FLOOR + 0.07, z - 0.02, z + 0.025, 0x33408f, 0, 0.01);
      const r = Math.min(0.27, h * 0.29), cy = FLOOR + 0.07 + (h - 0.27) / 2; starPlate(b, m, cy, z - 0.01, r * 1.22, 0x33408f, 0.035); starPlate(b, m, cy, z - 0.01, r * 1.06, METAL[place], 0.06);
      const q = r * 0.86, o = quads.p.length / 3; quads.p.push(m - q, cy - q, z + 0.056, m + q, cy - q, z + 0.056, m + q, cy + q, z + 0.056, m - q, cy + q, z + 0.056); quads.u.push((place - 1) / 3, 0, place / 3, 0, place / 3, 1, (place - 1) / 3, 1); quads.i.push(o, o + 1, o + 2, o, o + 2, o + 3);
      // on the top block the cup stands in the row with the winners
      const first = place === 1, seats = first ? [...g.slice(0, Math.ceil(g.length / 2)), null, ...g.slice(Math.ceil(g.length / 2))] : g; let x = x0 + 0.03; seats.forEach((row, i) => { const s = row ? SLOT : CUP_AT; if (row) person(row, { mid: g.length === 1 ? m : x + s / 2, x: x + s / 2, y: y + 0.004, z: 0.05, turn: first && g.length < 3 ? (i ? -0.2 : 0.2) : -m * 0.05, from: from === null ? null : from + (i > 1 ? 0.18 : i * 0.18) }); else { cupX = x + s / 2; cupY = y + 0.004; } x += s; });
    });
    cupAt = still ? -9 : 3.25; side.forEach((row, i) => { const s = i % 2 ? 1 : -1, x = (s < 0 ? left : right) + s * (0.6 + (i >> 1) * 0.9); person(row, { mid: x, x, y: FLOOR, z: 0.2 - (i >> 1) * 0.1, turn: -s * 0.42, clap: true }); });
    const xs = people.map(p => p.x); bounds = [Math.min(left, ...xs.map(x => x - 0.45)), Math.max(right, ...xs.map(x => x + 0.45))];
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(quads.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(quads.u, 2)); g.setIndex(quads.i); steps = new THREE.Group(); const block = b.mesh(numbers.stone, { cast: true, name: 'steps' }), digits = new THREE.Mesh(g, numbers.mat); digits.renderOrder = 2; steps.add(block, digits); root.add(steps);
  }
  // ---- the camera: a slow walk from the side to one good picture, with room for the words beside it
  const pose = { D: 9, sx: 0, sy: 0 }, C = new THREE.Vector3(), R = new THREE.Vector3(), U = new THREE.Vector3(), F = new THREE.Vector3(), P = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  function aim(k) {
    const yaw = 0.62 * (1 - k) + 0.04, pitch = -(0.02 * (1 - k) + 0.105), D = pose.D * (0.8 + 0.2 * k), cp = Math.cos(pitch); F.set(-Math.sin(yaw) * cp, Math.sin(pitch), -Math.cos(yaw) * cp); R.crossVectors(F, UP).normalize(); U.crossVectors(R, F); C.set(bounds ? (bounds[0] + bounds[1]) / 2 * k : 0, 1.45, 0);
    camera.position.copy(C).addScaledVector(F, -D).addScaledVector(R, pose.sx * k).addScaledVector(U, pose.sy * k); camera.up.copy(UP); camera.lookAt(P.copy(camera.position).add(F)); camera.updateMatrixWorld();
  }
  const project = (x, y, z) => P.set(x, y, z).project(camera);
  function layout() {
    if (!shown || !bounds) return; const W = innerWidth, H = innerHeight, q = panel.getBoundingClientRect(), beside = q.width < W * 0.62, s = getComputedStyle(dom), pad = k => parseFloat(s[k]) || 0; let x0 = pad('paddingLeft'), x1 = W - pad('paddingRight'), y0 = pad('paddingTop'), y1 = H - pad('paddingBottom') - 50;
    if (beside) q.left > W / 2 ? (x1 = q.left - 10) : (x0 = q.right + 10); else y1 = q.top - 54;
    camera.fov = mine[FOV_AT] = FOV; camera.aspect = W / H; camera.updateProjectionMatrix(); pose.D = 9; pose.sx = pose.sy = 0; const top = FLOOR + HIGH[1] + 1.95; // the free part of the picture as -1..1, then nearer and sideways until the people fill it
    const l = x0 / W * 2 - 1, r = x1 / W * 2 - 1, t = 1 - y0 / H * 2, b = 1 - y1 / H * 2, tan = Math.tan(FOV * Math.PI / 360);
    for (let i = 0; i < 7; i++) { aim(1); let a = 9, c = -9, d = 9, e = -9; for (const x of bounds) for (const y of [FLOOR, top]) { project(x, y, FRONT); a = Math.min(a, P.x); c = Math.max(c, P.x); d = Math.min(d, P.y); e = Math.max(e, P.y); } const k = Math.max((c - a) / (r - l), (e - d) / (t - b)); pose.D = 0.6 + (pose.D - 0.6) * k; aim(1); a = 9; c = -9; d = 9; e = -9; for (const x of bounds) for (const y of [FLOOR, top]) { project(x, y, FRONT); a = Math.min(a, P.x); c = Math.max(c, P.x); d = Math.min(d, P.y); e = Math.max(e, P.y); } pose.sx += ((a + c) / 2 - (l + r) / 2) * tan * camera.aspect * pose.D; pose.sy += (d - b) * tan * pose.D; }
    aim(1); let y = 0; const at = people.map(p => { project(p.mid, FLOOR, p.clap ? p.z + 0.2 : FRONT + 0.03); y = Math.max(y, (1 - P.y) / 2 * H); return (P.x + 1) / 2 * W; });
    people.forEach((p, i) => { const w = Math.min(H > 560 ? 190 : 150, 1.94 * (at[i] - 4), 1.94 * (W - at[i] - 4), ...at.map((a, j) => (j === i ? 999 : Math.abs(a - at[i]) - 5))); p.tag.classList.toggle('slim', w < 74); p.tag.style.width = `${w}px`; p.tag.style.transform = `translate(${Math.round(at[i] - w / 2)}px,${Math.round(y + 5)}px)`; }); aim(rested ? 1 : ease(time / REST)); const dots = H * renderer.getPixelRatio(); set.size(dots); glints.material.uniforms.uSize.value = dots;
  }
  // ---- what belongs to the game's scene, and what it had. Other parts may put theirs back while the podium is shown: then that is what comes back at the end
  const FOV_AT = 8, slots = [[scene, 'fog'], [scene, 'background'], [scene, 'environment'], [scene, 'environmentIntensity'], [renderer, 'toneMappingExposure'], [renderer.shadowMap, 'autoUpdate'], [camera, 'near'], [camera, 'far'], [camera, 'fov']], mine = [null, null, null, 1, 1, true, 0.3, 130, FOV], was = Array(9), hidden = new Set(), place = new THREE.Vector3(), turn = new THREE.Quaternion();
  const take = () => { let lens = false; for (let i = 0; i < 9; i++) { const [o, k] = slots[i]; if (o[k] !== mine[i]) { was[i] = o[k]; o[k] = mine[i]; lens ||= i > 5; } } if (lens) camera.updateProjectionMatrix(); for (const o of scene.children) if (o !== root && o.visible) { hidden.add(o); o.visible = false; } };
  const skip = () => { if (time < REST) time = REST; }, onKey = e => { if (time < REST && (e.code === 'Space' || e.code === 'Enter')) { e.preventDefault(); skip(); } };
  function rest() { rested = true; dom.classList.add('on'); }
  dom.addEventListener('pointerdown', () => skip());
  const api = {
    ready, get shown() { return shown; }, draw, skip,
    show(v) {
      if (!set || gone) return; view = v; if (shown) return draw(); shown = true; time = 0; rested = false; still = calm(); tags.replaceChildren(); build(v.rows.slice(0, 6)); for (let i = 0; i < 9; i++) was[i] = slots[i][0][slots[i][1]]; place.copy(camera.position); turn.copy(camera.quaternion); hidden.clear(); take(); scene.add(root);
      dom.classList.remove('on'); dom.classList.toggle('calm', still); dom.hidden = false; draw(); addEventListener('resize', layout); addEventListener('keydown', onKey, true); if (still) { time = REST; rest(); } api.update(0);
    },
    update(dt) {
      if (!shown) return; dt = Math.min(dt, 0.1); time += dt; take(); if (!rested && time >= REST) rest(); set.update(dt);
      for (const p of people) p.update(dt, time, still); const t = time - cupAt, a = clamp(t / 0.62), fall = a < 0.62 ? 1 - (a / 0.62) ** 2 : 0.13 * Math.sin(Math.PI * (a - 0.62) / 0.38); cup.root.visible = t > 0; cup.root.position.set(cupX, cupY + fall * 2.6, -0.06); cup.root.rotation.y = still ? 0.2 : 0.22 * Math.sin(time * 0.8) + (1 - ease(t / 1.3)) * 5; cup.glow(still ? 0 : 0.7 * Math.exp(-3 * Math.max(0, t - 0.36)) * (t > 0.36 ? 1 : 0));
      paper.set(still ? 60 : time - cupAt - 0.38, time, still); aim(ease(time / REST));
    },
    hide() {
      if (!shown) return; shown = false; dom.hidden = true; removeEventListener('resize', layout); removeEventListener('keydown', onKey, true); root.removeFromParent(); for (const o of hidden) o.visible = true; hidden.clear(); slots.forEach(([o, k], i) => { if (o[k] === mine[i]) o[k] = was[i]; }); camera.position.copy(place); camera.quaternion.copy(turn); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); renderer.shadowMap.needsUpdate = true;
      for (const p of people) p.dispose(); people = []; view = null; tags.replaceChildren(); steps.children.forEach(o => o.geometry.dispose()); steps.removeFromParent(); steps = null; free();
    },
    dispose() { api.hide(); gone = true; dom.remove(); free(); },
  };
  // Nothing stays on the graphics card while the podium is away; the shapes stay in memory for the next cup
  function free() { if (!numbers) return; set.free(); cup.mesh.geometry.dispose(); cup.mesh.material.dispose(); glints.geometry.dispose(); glints.material.dispose(); paper.free(); numbers.map.dispose(); numbers.mat.dispose(); numbers.stone.dispose(); }
  return api;
}
