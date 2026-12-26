// The end of the cup: a podium inside the map of the last round. The best three jump up and dance, the winner beside the golden cup.
// createPodium({ stage: { renderer, scene, camera }, tracks, quality, on: { again, home, table }, parent }) -> { ready, show(view, { kind, id, kept }), update(dt), hide(), draw(), dispose(), shown }
// show() gives a promise: the map may have to be built first (./ground.js). While it is shown, show(view) only updates the words and the buttons: whoever leaves the room afterwards keeps their place in the picture.
import * as THREE from 'three';
import { T } from '../lang/index.js';
import '../net/lobby.css';
import './podium.css';
import { COLORS } from '../../shared/config.js';
import { STAR } from '../app/modes.js';
import { Build } from '../paint/arena/build.js';
import { createGround } from './ground.js';
import { beatAt, crewStyles } from './dance.js';
import { createTrophy } from './podium/trophy.js';
import { createDisc, starPlate, TOP } from './podium/disc.js';
import { createConfetti } from './podium/confetti.js';
import { Person } from './podium/crowd.js';
const SLOT = 0.94, CUP_AT = 1.1, FLOOR = TOP, FRONT = 0.55, HIGH = [0, 1.12, 0.76, 0.48], METAL = [0, 0xffc63a, 0xd3dcec, 0xd98545], REST = 4.5; // REST: the show is over and the camera stands
const hex = n => '#' + (n ?? 0xa7a9bd).toString(16).padStart(6, '0'), calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches, clamp = x => Math.min(1, Math.max(0, x)), ease = x => { x = clamp(x); return x * x * x * (x * (x * 6 - 15) + 10); };
const el = (tag, o = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(o)) k in e ? (e[k] = v) : e.setAttribute(k, v); e.append(...kids); return e; };
const points = n => (n === 1 ? T('نقطة وحدة') : n === 2 ? T('نقطتين') : n % 100 > 2 && n % 100 < 11 ? T`${n} نقاط` : T`${n} نقطة`), own = s => `\u2068${s}\u2069`; // a name in the other script must not turn the sentence around
const gap = s => (document.documentElement.dir === 'ltr' || /^[\u0600-\u06ff]/.test(s) ? '' : '\u00a0'); // "و Ali", not "وAli"

export function createPodium({ stage, tracks, quality = 'high', on = {}, parent = document.body }) {
  const { renderer, scene, camera } = stage, low = quality === 'low', root = new THREE.Group(), ground = createGround({ stage, tracks, quality }); root.name = 'podium';
  let view = null, shown = false, time = 0, still = false, set = null, cup = null, paper = null, numbers = null, glints = null, steps = null, people = [], cupX = 0, cupY = 0, cupAt = 0, bounds = null, rested = false, gone = false, coming = null, want = 0, frozen = false, yaw = 0, fov = 30, war = false;
  // ---- the words
  const title = el('h2', { dir: 'auto' }), line = el('p', { className: 'pod-line' }), prize = el('p', { className: 'pod-prize' }), head = el('p', { className: 'pod-head' }), again = el('button', { type: 'button', className: 'big go', onclick: () => on.again?.() }), list = el('button', { type: 'button', className: 'big', onclick: () => on.table?.() }), home = el('button', { type: 'button', className: 'link', onclick: () => on.home?.() }), wait = el('p', { className: 'wait', role: 'status' });
  const panel = el('div', { className: 'pod-panel' }, head, title, line, prize, again, wait, el('div', { className: 'pod-two' }, list, home)), tags = el('div', { className: 'pod-tags' }), dom = el('section', { className: 'qq pod', hidden: true }, tags, panel); parent.append(dom);
  function draw() {
    if (!view) return; const { rows } = view, best = people.filter(p => p.row.place === 1).map(p => p.row), me = people.find(p => p.row.id === view.me)?.row; dom.setAttribute('aria-label', T('منصة الفايزين')); head.innerHTML = STAR; head.append(T('كأس قاقو'));
    const names = best.map(r => own(r.name)); title.textContent = names.length === 1 ? T`الفايز: ${names[0]}` : names.length === 2 ? T`الفايزين: ${T`${names[0]} و${gap(best[1].name) + names[1]}`}` : T`تعادل، ${names.length} فايزين`;
    line.textContent = !me ? '' : me.place === 1 ? T('الكأس إلك، مبروك!') : `${T`مكانك ${me.place}`} · ${points(me.total)}`; line.hidden = !me; gift();
    again.textContent = T('كأس ثاني'); again.hidden = !view.host || view.alone; wait.hidden = view.host; wait.textContent = view.hostName ? T`ننتظر المضيف ${own(view.hostName)}` : T('ننتظر المضيف'); list.textContent = T('النقاط'); home.textContent = view.solo ? T('رجوع') : view.host ? T('رجوع للغرفة') : T('اطلع من الغرفة');
    for (const p of people) { p.name.textContent = p.row.name; p.pts.textContent = points(p.row.total); p.tag.classList.toggle('pod-me', p.row.id === view.me); } layout();
  }
  // What this cup gave for the skin shop. The pictures are the shop's own.
  function gift() {
    const p = view.prize, shop = globalThis.qaquoWallet?.show; prize.hidden = !p || !shop; if (prize.hidden) return; const box = p.chest ? shop(p.chest) : null, bead = (box || shop('copper'))?.beads, pic = svg => { const i = el('i'); i.innerHTML = svg || ''; return i; };
    prize.replaceChildren(...(box ? [el('span', {}, pic(box.svg), el('b', { textContent: box.name }))] : []), el('span', {}, pic(bead), el('b', { dir: 'ltr', textContent: `+${p.beads}` }))); prize.setAttribute('aria-label', T`جائزتك: ${[box?.name, T`${p.beads} خرزة`].filter(Boolean).join(T('، '))}`);
  }
  // ---- the scene
  const ready = (async () => {
    await Promise.race([document.fonts?.load('900 90px Cairo', '123')?.catch(() => {}), new Promise(r => setTimeout(r, 1500))]); if (gone) return;
    set = createDisc({ quality }); cup = createTrophy({ quality }); paper = createConfetti({ quality }); cup.root.scale.setScalar(0.9); root.add(set.root, cup.root, paper.mesh);
    const c = el('canvas', { width: 384, height: 128 }), g = c.getContext('2d'); g.font = '900 104px Cairo, system-ui, sans-serif'; g.textAlign = 'center'; g.lineJoin = 'round'; for (const n of [1, 2, 3]) { const m = g.measureText(n), y = 64 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2, x = n * 128 - 64; g.lineWidth = 16; g.strokeStyle = '#2a3160'; g.strokeText(n, x, y); g.fillStyle = '#fffdf6'; g.fillText(n, x, y); }
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; numbers = { map, mat: new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2 }) };
    // stars that light up on the gold for a moment
    const s = new THREE.BufferGeometry(); s.setAttribute('position', new THREE.Float32BufferAttribute([-0.33, 0.95, 0.12, 0.24, 1.2, 0.08, 0.1, 0.62, 0.3, -0.2, 0.18, 0.24, 0.55, 0.75, 0.05], 3)); s.setAttribute('id', new THREE.Float32BufferAttribute([0, 1, 2, 3, 4], 1));
    glints = new THREE.Points(s, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: set.U.uTime, uSize: { value: 300 } }, vertexShader: 'attribute float id;uniform float uTime,uSize;varying float vK;void main(){vK=pow(max(0.,sin(uTime*1.7+id*2.4)),14.);vec4 p=modelViewMatrix*vec4(position,1.);p.z+=.4;gl_Position=projectionMatrix*p;gl_PointSize=max(1.,uSize*.42*vK/-p.z);}', fragmentShader: 'varying float vK;void main(){vec2 p=abs(gl_PointCoord-.5)*2.;float a=max(0.,1.-length(p)),s=a*a*.6+a*smoothstep(.10,.0,min(p.x,p.y));gl_FragColor=vec4(vec3(1.,.95,.8)*s*vK*1.5,1.);\n#include <colorspace_fragment>\n}' })); glints.frustumCulled = false; glints.renderOrder = 4; cup.root.add(glints);
  })();
  // One block for each place; who shares a place shares the block. First in the middle, then left, then right
  function build(rows) {
    const up = rows.filter(r => r.place <= 3), side = rows.filter(r => r.place > 3), groups = [...up.reduce((m, r) => m.set(r.place, [...(m.get(r.place) || []), r]), new Map()).values()], b = new Build(), quads = { p: [], u: [], i: [] }, wide = g => g.length * SLOT + (g[0].place === 1 ? CUP_AT : 0) + 0.06; crew = crewStyles(3, seedOf(rows)); let left = 0, right = 0; people = [];
    const person = (row, o) => { const p = new Person(row, { war, quality, color: COLORS[row.color], seed: people.length + 1, ...o }); p.mid = o.mid; p.name = el('b', { dir: 'auto' }); p.pts = el('span'); p.tag = el('div', { className: 'pod-tag' }, ...(o.clap ? [el('i', { textContent: row.place })] : []), p.name, p.pts); p.tag.style.setProperty('--p', hex(COLORS[row.color])); tags.append(p.tag); root.add(p.c.root); people.push(p); };
    groups.forEach((g, k) => {
      const place = g[0].place, w = wide(g), h = HIGH[place], x0 = k === 0 ? -w / 2 : k % 2 ? left - w : right, x1 = x0 + w, m = (x0 + x1) / 2, y = FLOOR + h, z = FRONT, from = still ? null : 2.6 - k * (groups.length > 2 ? 1.05 : 1.3); if (k === 0) { left = x0; right = x1; } else if (k % 2) left = x0; else right = x1;
      b.box(x0 + 0.015, x1 - 0.015, FLOOR - 0.02, y - 0.1, -z, z, 0xf3dcb4, 0, 0.03); b.box(x0, x1, y - 0.12, y, -z - 0.03, z + 0.04, METAL[place], 0, 0.035); b.box(x0 + 0.08, x1 - 0.08, y - 0.01, y + 0.006, -z + 0.06, z - 0.05, [0, 0x16a79b, 0x4a55b0, 0xb14a66][place]); b.box(x0 + 0.01, x1 - 0.01, y - 0.2, y - 0.14, z - 0.02, z + 0.012, 0x16a79b); b.box(x0, x1, FLOOR, FLOOR + 0.07, z - 0.02, z + 0.025, 0x33408f, 0, 0.01);
      const r = Math.min(0.27, h * 0.29), cy = FLOOR + 0.07 + (h - 0.27) / 2; starPlate(b, m, cy, z - 0.01, r * 1.22, 0x33408f, 0.035); starPlate(b, m, cy, z - 0.01, r * 1.06, METAL[place], 0.06);
      const q = r * 0.86, o = quads.p.length / 3; quads.p.push(m - q, cy - q, z + 0.056, m + q, cy - q, z + 0.056, m + q, cy + q, z + 0.056, m - q, cy + q, z + 0.056); quads.u.push((place - 1) / 3, 0, place / 3, 0, place / 3, 1, (place - 1) / 3, 1); quads.i.push(o, o + 1, o + 2, o, o + 2, o + 3);
      // on the top block the cup stands in the row with the winners
      const first = place === 1, seats = first ? [...g.slice(0, Math.ceil(g.length / 2)), null, ...g.slice(Math.ceil(g.length / 2))] : g; let x = x0 + 0.03; seats.forEach((row, i) => { const s = row ? SLOT : CUP_AT, alone = first && g.length === 1; if (row) person(row, { mid: g.length === 1 ? m : x + s / 2, x: alone ? -0.4 : x + s / 2, y: y + 0.004, z: alone ? 0.2 : 0.08, turn: first && g.length < 3 ? (i ? -0.12 : 0.12) : -m * 0.05, winner: first, style: first ? null : crew[k % 3], from: from === null ? null : from + (i > 1 ? 0.18 : i * 0.18) }); else { cupX = g.length === 1 ? 0.6 : x + s / 2; cupY = y + 0.004; } x += s; });
    });
    cupAt = still ? -9 : 3.25; side.forEach((row, i) => { const s = i % 2 ? 1 : -1, x = (s < 0 ? left : right) + s * (0.55 + (i >> 1) * 0.78); person(row, { mid: x, x, y: FLOOR + 0.02, z: 0.2 + (i >> 1) * 0.12, turn: -s * 0.32, clap: true }); });
    const xs = people.map(p => p.x); bounds = [Math.min(left, ...xs.map(x => x - 0.45)), Math.max(right, ...xs.map(x => x + 0.45))];
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(quads.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(quads.u, 2)); g.setIndex(quads.i); steps = new THREE.Group(); const block = b.mesh(set.mat, { cast: true, name: 'steps' }), digits = new THREE.Mesh(g, numbers.mat); digits.renderOrder = 2; steps.add(block, digits); root.add(steps);
  }
  let side = 1, crew = []; const seedOf = rows => rows.reduce((n, r) => n * 7 + r.total, 3); // the same dances on every phone
  // ---- the camera: a slow walk from the side to one good picture, with room for the words beside it
  const pose = { D: 9, sx: 0, sy: 0 }, C = new THREE.Vector3(), R = new THREE.Vector3(), U = new THREE.Vector3(), F = new THREE.Vector3(), P = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  function aim(k) {
    const yaw = (0.62 * (1 - k) + 0.04) * side, pitch = -(0.02 * (1 - k) + 0.105), D = pose.D * (0.8 + 0.2 * k), cp = Math.cos(pitch); F.set(-Math.sin(yaw) * cp, Math.sin(pitch), -Math.cos(yaw) * cp); R.crossVectors(F, UP).normalize(); U.crossVectors(R, F); C.set(bounds ? (bounds[0] + bounds[1]) / 2 * k : 0, 1.45, 0);
    camera.position.copy(C).addScaledVector(F, -D).addScaledVector(R, pose.sx * k).addScaledVector(U, pose.sy * k); P.copy(camera.position).add(F); root.localToWorld(camera.position); root.localToWorld(P); camera.up.copy(UP); camera.lookAt(P); camera.updateMatrixWorld();
  }
  const project = (x, y, z) => root.localToWorld(P.set(x, y, z)).project(camera);
  function layout() {
    if (!shown || !bounds) return; const W = innerWidth, H = innerHeight, q = panel.getBoundingClientRect(), beside = q.width < W * 0.62, s = getComputedStyle(dom), pad = k => parseFloat(s[k]) || 0; let x0 = pad('paddingLeft'), x1 = W - pad('paddingRight'), y0 = pad('paddingTop'), y1 = H - pad('paddingBottom') - (H > 560 ? 62 : 50);
    if (beside) q.left > W / 2 ? (x1 = q.left - 10) : (x0 = q.right + 10); else y1 = q.top - (H > 560 ? 66 : 54);
    camera.aspect = W / H; const top = FLOOR + HIGH[1] + 2; // the free part of the picture as -1..1, then nearer and sideways until the people fill it
    const l = x0 / W * 2 - 1, r = x1 / W * 2 - 1, t = 1 - y0 / H * 2, b = 1 - y1 / H * 2;
    // A long lens looks best, but the camera must not stand in a wall: where there is less room the lens is wider
    const fit = f => { camera.fov = mine[FOV_AT] = fov = f; camera.updateProjectionMatrix(); const tan = Math.tan(f * Math.PI / 360); pose.D = 9; pose.sx = pose.sy = 0;
    for (let i = 0; i < 7; i++) { aim(1); let a = 9, c = -9, d = 9, e = -9; for (const x of bounds) for (const y of [FLOOR, top]) { project(x, y, FRONT); a = Math.min(a, P.x); c = Math.max(c, P.x); d = Math.min(d, P.y); e = Math.max(e, P.y); } const k = Math.max((c - a) / (r - l), (e - d) / (t - b)); pose.D = 0.6 + (pose.D - 0.6) * k; aim(1); a = 9; c = -9; d = 9; e = -9; for (const x of bounds) for (const y of [FLOOR, top]) { project(x, y, FRONT); a = Math.min(a, P.x); c = Math.max(c, P.x); d = Math.min(d, P.y); e = Math.max(e, P.y); } pose.sx += ((a + c) / 2 - (l + r) / 2) * tan * camera.aspect * pose.D; pose.sy += (d - b - Math.max(0, t - b - (e - d)) * (beside ? 0.22 : 0)) * tan * pose.D; } return pose.D; }; const most = Math.max(5, (ground.spot?.back ?? 12) - 0.4); for (let n = 0, f = 30, d; n < 4 && (d = fit(f)) > most; n++) f = Math.min(52, Math.atan(Math.tan(f * Math.PI / 360) * d / most * 1.02) * 360 / Math.PI);
    aim(1); let y = 0; const at = people.map(p => { project(p.mid, FLOOR, p.clap ? p.z + 0.2 : FRONT + 0.03); y = Math.max(y, (1 - P.y) / 2 * H); return (P.x + 1) / 2 * W; });
    people.forEach((p, i) => { const w = Math.min(H > 560 ? 190 : 150, 1.94 * (at[i] - 4), 1.94 * (W - at[i] - 4), ...at.map((a, j) => (j === i ? 999 : Math.abs(a - at[i]) - 5))); p.tag.classList.toggle('slim', w < 74); p.tag.style.width = `${w}px`; p.tag.style.translate = `${Math.round(at[i] - w / 2)}px ${Math.round(y + 5)}px`; }); aim(rested ? 1 : ease(time / REST)); const dots = H * renderer.getPixelRatio(); glints.material.uniforms.uSize.value = dots;
  }
  // ---- what belongs to the game's scene, and what it had. Other parts may put theirs back while the podium is shown: then that is what comes back at the end
  const FOV_AT = 6, slots = [[scene, 'fog'], [scene, 'background'], [scene, 'environment'], [scene, 'environmentIntensity'], [renderer, 'toneMappingExposure'], [camera, 'near'], [camera, 'fov']], mine = Array(7), was = Array(7), hidden = new Set(), place = new THREE.Vector3(), turn = new THREE.Quaternion();
  const note = to => slots.forEach(([o, k], i) => { to[i] = o[k]; });
  const take = () => { let lens = false; for (let i = 0; i < 7; i++) { const [o, k] = slots[i]; if (o[k] !== mine[i]) { was[i] = o[k]; o[k] = mine[i]; lens ||= i > 4; } } if (lens) camera.updateProjectionMatrix(); for (const o of scene.children) if (o !== root && o.visible && !ground.holds(o)) { hidden.add(o); o.visible = false; } };
  const skip = () => { if (time < REST) time = REST; }, onKey = e => { if (time < REST && (e.code === 'Space' || e.code === 'Enter')) { e.preventDefault(); skip(); } };
  function rest() { rested = true; dom.classList.add('on'); }
  dom.addEventListener('pointerdown', () => skip());
  // The map first, then the podium in it. The clock of the show waits until the graphics card knows everything: the loading picture is still up
  async function rise(where, no) { // no: another show() or hide() may come meanwhile
    await ready; if (gone || no !== want) return void where.kept?.dispose(); note(was); place.copy(camera.position); turn.copy(camera.quaternion);
    if (!await ground.stand({ ...where, before: () => note(was) })) return; if (!ground.map) note(was); note(mine); mine[5] = 0.3; mine[6] = fov; const at = ground.spot; war = where.kind === 'war'; side = at.side ?? 1; yaw = at.yaw; root.position.set(at.x, at.y, at.z); root.rotation.y = yaw; root.updateMatrixWorld(true); cup.face(yaw);
    shown = frozen = true; time = 0; rested = false; still = calm(); tags.replaceChildren(); build(view.rows.slice(0, 6)); hidden.clear(); take(); scene.add(root);
    dom.classList.remove('on'); dom.classList.toggle('calm', still); dom.hidden = false; draw(); addEventListener('resize', layout); addEventListener('keydown', onKey, true); ground.settle(); if (still) { time = REST; rest(); } api.update(0);
    await Promise.race([renderer.compileAsync(scene, camera).catch(() => {}), new Promise(r => setTimeout(r, 6000))]); if (no === want) frozen = false;
  }
  const api = {
    ready, ground, get shown() { return shown; }, draw, skip,
    show(v, where = {}) {
      view = v; if (gone) { where.kept?.dispose(); return Promise.resolve(); } if (shown) draw(); if (shown || coming) return coming || Promise.resolve(); const mine = coming = rise(where, ++want).finally(() => { if (coming === mine) coming = null; }); return mine;
    },
    update(dt) {
      if (!shown) return; dt = frozen ? 0 : Math.min(dt, 0.1); time += dt; take(); if (!rested && time >= REST) rest(); set.U.uTime.value += dt;
      const beat = beatAt(time); for (const p of people) p.update(dt, time, beat, still); const t = time - cupAt, a = clamp(t / 0.62), fall = a < 0.62 ? 1 - (a / 0.62) ** 2 : 0.13 * Math.sin(Math.PI * (a - 0.62) / 0.38); cup.root.visible = t > 0; cup.root.position.set(cupX, cupY + fall * 2.6, people[0].row.place === 1 && cupX > 0.3 ? -0.2 : -0.06); cup.root.rotation.y = still ? 0.2 : 0.22 * Math.sin(time * 0.8) + (1 - ease(t / 1.3)) * 5; cup.glow(still ? 0 : 0.7 * Math.exp(-3 * Math.max(0, t - 0.36)) * (t > 0.36 ? 1 : 0));
      paper.set(still ? 60 : time - cupAt - 0.38, time, still); aim(ease(time / REST)); ground.update(dt);
    },
    hide() {
      want++; coming = null; if (!shown) return void ground.leave(); shown = false; dom.hidden = true; removeEventListener('resize', layout); removeEventListener('keydown', onKey, true); root.removeFromParent(); for (const o of hidden) o.visible = true; hidden.clear(); const back = slots.map(([o, k], i) => (o[k] === mine[i] ? was[i] : o[k])); ground.leave(); slots.forEach(([o, k], i) => { o[k] = back[i]; }); camera.position.copy(place); camera.quaternion.copy(turn); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
      for (const p of people) p.dispose(); people = []; view = null; tags.replaceChildren(); steps.children.forEach(o => o.geometry.dispose()); steps.removeFromParent(); steps = null; free();
    },
    dispose() { gone = true; api.hide(); dom.remove(); free(); },
  };
  // Nothing stays on the graphics card while the podium is away; the shapes stay in memory for the next cup
  function free() { if (!numbers) return; set.free(); cup.mesh.geometry.dispose(); cup.mesh.material.dispose(); glints.geometry.dispose(); glints.material.dispose(); paper.free(); numbers.map.dispose(); numbers.mat.dispose(); }
  return api;
}
