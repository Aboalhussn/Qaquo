// The moving picture behind the start menu: the camera goes round a whole place, and only then slides over into the next one.
// The island comes first (a full lap over its road, it is in memory anyway), then the four war maps that are places of their own (a full
// circle each): the next one is built in small pieces near the end of a round while nobody presses anything, and thrown away after its turn.
//   const tour = createTour({ stage, world, quality });
//   tour.update(dt)   every frame while the menu shows; gives the point the island should be detailed around
//   tour.stop()       before anything else is shown: the island is back at once
//   tour.away         true while another place than the island shows
import { getArena } from '../../shared/battle/arenas.js';
// r: how far from the middle the circle is; y: how high; look: the height it watches; from: where it starts, in turns
const PLACES = { ziggurat: { r: 37, y: 13, look: 5, from: 0.12 }, marsh: { r: 34, y: 10, look: 1, from: 0.12 }, station: { r: 36, y: 14, look: 2, from: 0.6 }, funfair: { r: 35, y: 16, look: 3, from: 0.12 } };
const IDS = Object.keys(PLACES), HOME = 'island';
const ROAD = 19, ROUND = 5.6, // metres a second over the road, and round a map
  SOFT = 2.4, SLOW = 0.12, FADE = 1.8, EARLY = 14, CALM = 1500; // seconds to gather speed or lose it, the speed while places change, seconds of the change, seconds before the end when the next place is built, milliseconds without a press before that

export function createTour({ stage, world, quality }) {
  const { scene, camera, renderer } = stage, track = world.track.data, still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  // The last picture of a place lies over the next one and fades away
  const last = document.createElement('canvas'); last.className = 'tour-last'; last.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:4;pointer-events:none;opacity:0'; document.body.append(last);
  let id = HOME, n = 0, way = 0, start = 60, speed = 0, leaving = false, drawn = -1, place = null, next = null, coming = null, no = 0, busy = 0; const eye = { x: 0, y: 0, z: 0 }; // n: which map is next; way: metres gone in this round; start: where the lap over the road begins, past the arch of the start line
  for (const e of ['pointerdown', 'keydown', 'pointermove']) addEventListener(e, () => { busy = performance.now(); }, { capture: true, passive: true });
  const own = i => i !== HOME, frame = () => new Promise(r => requestAnimationFrame(r)), soon = () => (own(id) && n === 0 ? HOME : IDS[n]);
  const round = () => (own(id) ? PLACES[id].r * 2 * Math.PI : track.length), pace = () => (own(id) ? ROUND : ROAD);

  async function fetchPlace(id) {
    const mine = ++no, rest = async () => { do { await frame(); if (mine !== no) throw 0; } while (performance.now() - busy < CALM); };
    try { await rest(); const arena = getArena(id); await rest(); const { createPlace } = await import('../battle/maps/index.js'), p = await createPlace(arena, { quality, renderer, rest }); if (mine !== no) return p.dispose(); next = p; }
    catch (e) { if (e) { console.warn(e); n = (n + 1) % IDS.length; } } // left meanwhile, or not to be had: another round, and then the one after it
    if (mine === no) coming = null;
  }
  const drop = () => { if (!place) return; place.leave(scene); place.dispose(); place = null; world.show(true); };
  function change() {
    const c = renderer.domElement, to = soon(); last.width = c.width; last.height = c.height; renderer.render(scene, camera); last.getContext('2d').drawImage(c, 0, 0); last.style.transition = 'none'; last.style.opacity = 1; drawn = renderer.info.render.frame;
    if (id === HOME) start = (start + way) % track.length; drop(); id = to; if (own(id)) { n = (n + 1) % IDS.length; place = next; next = null; world.root.visible = false; place.enter(scene); } way = 0; speed = SLOW; leaving = false;
  }
  function aim() {
    camera.fov = 62; camera.updateProjectionMatrix();
    if (place) { const p = PLACES[id], a = (p.from + way / round()) * 2 * Math.PI, x = Math.cos(a), z = Math.sin(a); camera.position.set(x * p.r, p.y + Math.sin(a * 2) * 1.5, z * p.r); return camera.lookAt(-x * 6 - z * 8, p.look, -z * 6 + x * 8); } // a little sideways: the middle stands to the right of the menu
    const a = track.at(start + way), b = track.at(start + way + 30); camera.position.set(a.x, a.y + 5.6, a.z); camera.lookAt(b.x, b.y + 3.6, b.z); // low enough for every gate and the tunnel
    Object.assign(eye, { x: a.x, y: a.y, z: a.z });
  }
  return {
    get away() { return !!place; }, get at() { return id; }, get ready() { return next?.id ?? null; }, get way() { return way / round(); },
    update(dt) {
      if (drawn >= 0 && renderer.info.render.frame > drawn + 2) { drawn = -1; last.style.transition = `opacity ${FADE}s ease-in-out`; last.style.opacity = 0; }
      if (!still) {
        const left = round() - way, to = soon(); if (left < EARLY * pace() && own(to) && !next && !coming) coming = fetchPlace(to);
        if (!leaving && left < pace() * SOFT * 0.56 && (!own(to) || next)) leaving = true; // not ready yet: it simply goes on round
        speed = leaving ? Math.max(SLOW, speed - dt / SOFT) : Math.min(1, speed + dt / SOFT); way += dt * pace() * speed * speed * (3 - 2 * speed);
        if (leaving && speed <= SLOW && drawn < 0) change();
      }
      aim(); place?.update(dt); return eye;
    },
    // for pictures: straight to a place, and to a part (0..1) of its round
    async jump(to) { this.stop(); if (own(to)) { const { createPlace } = await import('../battle/maps/index.js'); place = await createPlace(getArena(to), { quality, renderer }); world.root.visible = false; place.enter(scene); n = (IDS.indexOf(to) + 1) % IDS.length; } id = to; way = 0; speed = 1; return id; }, seek(u) { way = u * round(); speed = 1; leaving = false; },
    stop() { if (id === HOME && !next && !coming && drawn < 0 && !leaving) return; no++; coming = null; drop(); next?.dispose(); next = null; if (id !== HOME) way = 0; id = HOME; leaving = false; speed = SLOW; drawn = -1; last.style.transition = 'none'; last.style.opacity = 0; },
  };
}
