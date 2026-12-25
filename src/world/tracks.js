// Which race track is standing. The island stays in memory, because the first screen and the war live on it; of the others only the
// chosen one is loaded, and the one before it is thrown away.
//   const tracks = createTracks({ scene, renderer, quality, island });
//   tracks.world            the world that shows now (createWorld's result)
//   tracks.has(id)          true when that one shows already
//   await tracks.use(id)    fetch, build and show it. A newer call wins: then the older one gives false.
//   tracks.home()           the island again, at once
import { createWorld } from './index.js';
import { layoutOf, ISLAND } from '../../shared/race/index.js';

export function createTracks({ scene, renderer, quality, island }) {
  let world = island, other = null, want = ISLAND, line = Promise.resolve(); const subs = [], real = id => layoutOf(id).id;
  const put = w => { if (world === w) return; world.show(false); world = w; w.show(true); subs.forEach(f => f(w)); };
  return {
    get world() { return world; }, has: id => world.id === real(id), onChange: f => subs.push(f),
    use(id) {
      want = id = real(id); if (id === ISLAND) { put(island); return Promise.resolve(true); } if (other?.id === id) { put(other); return Promise.resolve(true); }
      const run = line.then(async () => { // one at a time
        if (want !== id) return false; if (other?.id === id) { put(other); return true; }
        if (other) { put(island); other.dispose(); other = null; }                   // never three worlds in memory
        other = await createWorld(scene, { quality, renderer, track: id, behind: island }); // built out of sight
        if (want !== id) return false; put(other); return true;
      });
      line = run.catch(() => {}); return run;
    },
    home() { want = ISLAND; put(island); },
  };
}
