// race-test.html              menu, then a race against the CPU
// race-test.html?online       lobby and rooms, then a race against friends (needs `npm run dev`)
// race-test.html?cars         the kart studio (dev/showroom.js)
// Phones use low quality by themselves; add &q=low | medium | high to choose.
// For tests: &manual = no loop, call window.advance(seconds); &norender = run without drawing; &auto = the CPU drives for you.
// &track=marsh starts there; window.on('marsh', { kart, laps, people }) starts another one, people 2..6 = divided screen driven by the CPU.
import * as THREE from 'three';
const q = new URLSearchParams(location.search);
if (q.has('cars')) (await import('./showroom.js')).showroom(); else {
  const { createRaceMode } = await import('../index.js'), { createWorld } = await import('../../world/index.js'), { createTracks } = await import('../../world/tracks.js'), manual = q.has('manual'), online = q.has('online');
  const quality = q.get('q') ?? (matchMedia('(pointer: coarse)').matches ? 'low' : 'high');
  const r = new THREE.WebGLRenderer({ antialias: quality !== 'low', preserveDrawingBuffer: manual || q.has('norender') });
  r.setPixelRatio(manual ? 1 : Math.min(devicePixelRatio, quality === 'low' ? 1.5 : 2)); r.toneMapping = THREE.NeutralToneMapping; r.shadowMap.enabled = true; document.body.prepend(r.domElement);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(62, 1, 0.2, 2600);
  const size = () => { r.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }; addEventListener('resize', size); size();
  let net = null, lobby = null;
  if (online) {
    const [{ createNet }, { createLobby }, { createResults }] = await Promise.all([import('../../net/net.js'), import('../../net/lobby.js'), import('../../net/results.js')]);
    net = createNet(); lobby = createLobby(net); createResults(net); window.net = net;
  }
  const world = await createWorld(scene, { quality, renderer: r });
  const tracks = createTracks({ scene, renderer: r, quality, island: world }), race = await createRaceMode({ renderer: r, scene, camera, world, tracks, quality, net });
  if (online) {
    const show = () => lobby.visible(!race.online); for (const e of ['start', 'joined', 'left', 'room']) net.on(e, show); net.on('results', () => lobby.visible(false));
    net.resume();
  } else if (q.get('track')) setTimeout(() => window.on(q.get('track')).then(() => { window.started = true; })); else race.menu();
  if (q.has('auto')) { const { cpuInput } = await import('../sim/cpu.js'); race.input.read = () => { const st = race.sim.state, k = st.karts.find(o => o.id === race.localId); return cpuInput(k, st, race.env); }; }
  let tour = 0; const eye = new THREE.Vector3();
  const frame = dt => {
    race.frame(dt);
    if (!race.sim) { const T = tracks.world.track.data; tour += dt * 9; const a = T.at(tour), b = T.at(tour + 30); camera.position.set(a.x, a.y + 11, a.z); camera.lookAt(b.x, b.y + 4, b.z); eye.copy(camera.position); }
    tracks.world.update(dt, race.sim ? race.focus : eye);
  };
  const draw = () => { const V = race.views; if (!V) return r.render(scene, camera); const h = innerHeight, w = innerWidth; r.setScissorTest(true); for (const v of V) { const q = v.rect, a = [q.x * w, (1 - q.y - q.h) * h, q.w * w, q.h * h]; r.setViewport(...a); r.setScissor(...a); v.before(q.h * h); r.render(scene, v.camera); } r.setScissorTest(false); r.setViewport(0, 0, w, h); };
  Object.assign(window, { race, r, scene, camera, world, tracks, draw, async on(track, { kart = 'sagr', laps = 3, people = 1, seed = 7 } = {}) { const ks = ['sagr', 'zarafa', 'fil', 'tuktuk', 'jamal', 'antar'], me = [kart, ...ks.filter(k => k !== kart)]; await (people > 1 ? race.start({ track, laps, seed, players: me.map((k, i) => ({ id: (i < people ? 's' : 'cpu-') + i, kart: k, name: k, cpu: true })), couch: { locals: me.slice(0, people).map((_, i) => 's' + i), read: () => ({}) } }) : race.start({ track, laps, seed, localId: 'me', players: me.map((k, i) => ({ id: i ? 'cpu-' + k : 'me', kart: k, name: k, cpu: !!i })) })); return race.world.id; }, advance(sec) { const n = Math.round(sec * 60); for (let i = 0; i < n; i++) frame(1 / 60); draw(); } });
  if (manual) { frame(1 / 60); r.render(scene, camera); }
  else { let last = performance.now(); r.setAnimationLoop(now => { const dt = Math.min(0.1, (now - last) / 1000); last = now; frame(dt); if (!q.has('norender')) r.render(scene, camera); }); }
}
window.ready = true;
