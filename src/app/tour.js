// The moving picture behind the start menu: the camera travels through the game's places, one after the other, with a soft change between them.
// The island is in memory anyway. Between its areas come the four war maps that are places of their own: one at a time, built in small
// pieces while nobody presses anything, and thrown away right after its turn.
//   const tour = createTour({ stage, world, quality });
//   tour.update(dt)   every frame while the menu shows; gives the point the island should be detailed around
//   tour.stop()       before anything else is shown: the island is back at once
//   tour.away         true while another place than the island shows
import { getArena } from '../../shared/battle/arenas.js';
// from, to: where the camera goes; look: what it watches at the start and at the end [x, y, z]
const PLACES = {
  ziggurat: { from: [-33, 9, 34], to: [30, 17, 33], look: [[0, 6, 0], [0, 7, 0]] },
  marsh: { from: [34, 12, 30], to: [-20, 9, 35], look: [[0, 1, 0], [0, 1.5, 0]] },
  station: { from: [-34, 15, -32], to: [32, 13, -33], look: [[0, 2, 0], [0, 2, 0]] },
  funfair: { from: [35, 10, 32], to: [-30, 14, 34], look: [[0, 4, 0], [0, 4, 0]] },
};
const ORDER = ['city', 'ziggurat', 'mountain', 'marsh', 'oldtown', 'station', 'forest', 'funfair', 'meadow'];
const LONG = 9, FADE = 0.7, CALM = 1500; // seconds in a place, seconds of a change, milliseconds without a press before something is built

export function createTour({ stage, world, quality }) {
  const { scene, camera, renderer } = stage, track = world.track.data, still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const veil = document.createElement('div'); veil.className = 'tour-veil'; veil.style.cssText = `position:fixed;inset:0;z-index:4;pointer-events:none;background:#1b2140;opacity:0;transition:opacity ${FADE}s`; document.body.append(veil);
  // where the road passes the middle of each area
  const mid = {}; { const n = Math.floor(track.length / 20), at = Array.from({ length: n }, (_, i) => { const p = track.at(i * 20); return world.layout?.areaAt?.(p.x, p.z) ?? null; }); let i = 0; while (i < n) { let j = i; while (j + 1 < n && at[j + 1] === at[i]) j++; if (at[i] && (!mid[at[i]] || j - i > mid[at[i]][1])) mid[at[i]] = [(i + j) * 10, j - i]; i = j + 1; } }
  let shot = 0, t = 0, place = null, next = null, coming = null, no = 0, busy = 0, changing = false; const eye = { x: 0, y: 0, z: 0 };
  for (const e of ['pointerdown', 'keydown', 'pointermove']) addEventListener(e, () => { busy = performance.now(); }, { capture: true, passive: true });
  const idOf = i => ORDER[i % ORDER.length], own = id => id in PLACES, frame = () => new Promise(r => requestAnimationFrame(r));

  async function fetchPlace(id) {
    const mine = ++no, rest = async () => { do { await frame(); if (mine !== no) throw 0; } while (performance.now() - busy < CALM); };
    try { await rest(); const arena = getArena(id); await rest(); const { createPlace } = await import('../battle/maps/index.js'), p = await createPlace(arena, { quality, renderer, rest }); if (mine !== no) return p.dispose(); next = p; }
    catch (e) { if (e) console.warn(e); } // left meanwhile, or not to be had: then the island goes on
    if (mine === no) coming = null;
  }
  const show = on => { if (on) { world.root.visible = false; place.enter(scene); } else if (place) { place.leave(scene); place.dispose(); place = null; world.show(true); } };
  function change() {
    show(false); shot = (shot + 1) % ORDER.length;
    if (own(idOf(shot))) { if (next) { shot = ORDER.indexOf(next.id); place = next; next = null; show(true); } else shot = (shot + 1) % ORDER.length; } t = 0; // not ready yet: the island's next area, and the late one comes after it
  }
  return {
    get away() { return !!place; }, get at() { return idOf(shot); }, get ready() { return next?.id ?? null; },
    update(dt) {
      if (!still) t += dt; const id = idOf(shot), soon = idOf(shot + 1);
      if (!still && t > 2.5 && own(soon) && !next && !coming) coming = fetchPlace(soon);
      if (t > LONG - FADE && !changing) { changing = true; veil.style.opacity = 1; }
      if (t > LONG) { change(); changing = false; requestAnimationFrame(() => requestAnimationFrame(() => { veil.style.opacity = 0; })); return this.update(0); }
      camera.fov = 62; if (place) {
        const p = PLACES[place.id], u = t / LONG, k = u * u * (3 - 2 * u) * 0.35 + u * 0.65, mix = (a, b) => a + (b - a) * k, [a, b] = p.look; camera.position.set(...p.from.map((v, i) => mix(v, p.to[i]))); camera.lookAt(...a.map((v, i) => mix(v, b[i]))); place.update(dt);
      } else { const s = (mid[id]?.[0] ?? 0) - LONG * 5.5 + t * 11, a = track.at(s), b = track.at(s + 34); camera.position.set(a.x, a.y + 10, a.z); camera.lookAt(b.x, b.y + 4, b.z); Object.assign(eye, { x: a.x, y: a.y, z: a.z }); }
      camera.updateProjectionMatrix(); return eye;
    },
    // for pictures: straight to a place, and to a moment in it
    async jump(id) { this.stop(); if (own(id)) { const arena = getArena(id), { createPlace } = await import('../battle/maps/index.js'); place = await createPlace(arena, { quality, renderer }); show(true); } shot = ORDER.indexOf(id); t = 0.01; return this.at; }, seek(s) { t = s; },
    stop() { if (!place && !next && !coming && !t) return; no++; coming = null; show(false); next?.dispose(); next = null; changing = false; veil.style.opacity = 0; t = 0; if (own(idOf(shot))) shot++; },
  };
}
