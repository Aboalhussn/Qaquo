// One screen for up to 6 people: the cells, and in each its own chase camera, HUD and way of seeing the world.
//   const split = createSplit({ locals, ... });  split.views for the stage;  split.frame(d, st, events) once per frame;  split.dispose()
import * as THREE from 'three';
import { createRaceCamera } from './seat.js';
import { createHud } from '../ui/hud.js';
import { createBoard } from '../ui/board.js';
import { el } from '../ui/dom.js';

// How n views share a window of w x h: rects in 0..1 from the top left, and the cells left over.
export function layout(n, w, h) {
  const wide = w / h, [cols, rows] = n < 2 ? [1, 1] : n === 2 ? (wide >= 1.15 ? [2, 1] : [1, 2]) : n < 5 ? (wide >= 0.55 ? [2, 2] : [1, n]) : wide >= 1 ? [3, 2] : [2, 3];
  const all = Array.from({ length: cols * rows }, (_, i) => ({ x: (i % cols) / cols, y: Math.floor(i / cols) / rows, w: 1 / cols, h: 1 / rows }));
  return { cols, rows, cells: all.slice(0, n), empty: all.slice(n) };
}
const FAR_KART = 230, BITS = 42; // metres, for a view of 560 pixels: where a kart, and its lamps and glass, are too small to see

export function createSplit({ locals, renderer, scene, world, env, root, karts, sim, views, effects, tags, viewOf = null }) {
  const n = locals.length, box = el('div', 'qr-split', '', root), size = new THREE.Vector2(), find = id => sim.state.karts.find(k => k.id === id); let W = 0, H = 0;
  const people = locals.map((id, i) => {
    const camera = new THREE.PerspectiveCamera(62, 1, 0.2, 2600), chase = createRaceCamera(camera), hud = createHud({ root: box, track: env.track, karts, cell: true }); chase.snap(find(id)); hud.show('race', {});
    const view = { id, camera, rect: { x: 0, y: 0, w: 1, h: 1 }, focus: camera.position, before(h) {
      if (!i) scene.updateMatrixWorld(); for (const v of views.values()) v.cockpit(chase.first && v === views.get(id)); if (n < 2) return; world.view?.(camera, i, h); effects().view(i); tags?.update(sim.state, views, camera, k => karts[k.kart].color, id);
      const near = 620 / h; for (const v of views.values()) v.detail(camera.position.distanceTo(v.position) * near, BITS, FAR_KART);
    } };
    return { id, camera, chase, hud, view };
  });
  const lines = el('div', 'qr-lines', '', box); let board = null;
  function arrange() { // again whenever the window changes
    renderer.getSize(size); if (size.x === W && size.y === H) return; W = size.x; H = size.y; const { cols, rows, cells, empty } = layout(n, W, H);
    people.forEach((p, i) => { Object.assign(p.view.rect, cells[i]); p.camera.aspect = cells[i].w * W / (cells[i].h * H); p.camera.updateProjectionMatrix(); p.hud.place(cells[i], W, H); });
    lines.innerHTML = Array.from({ length: cols - 1 }, (_, i) => `<i style="left:${(i + 1) / cols * 100}%;top:0;bottom:0;margin-left:-2px;width:4px"></i>`).join('') + Array.from({ length: rows - 1 }, (_, i) => `<i style="top:${(i + 1) / rows * 100}%;left:0;right:0;margin-top:-2px;height:4px"></i>`).join('');
    if (empty.length) { board ??= createBoard({ root: box, track: env.track, karts, locals }); board.place(empty[0], W, H); } else { board?.dispose(); board = null; }
  }
  arrange(); if (n > 1) { world.split?.(n); scene.matrixWorldAutoUpdate = false; }
  return {
    views: people.map(p => p.view), eyes: people.map(({ id, camera }) => ({ id, camera })),
    frame(d, st, events) {
      arrange();
      for (const { id, chase, hud } of people) { const k = find(id), v = views.get(id); chase.set(viewOf?.(id) ?? 'third'); chase.onEvents(events, k); chase.update(d, k, env, v); hud.update(st, id, d, events); }
      board?.update(st);
    },
    dispose() { for (const p of people) p.hud.dispose(); board?.dispose(); box.remove(); scene.matrixWorldAutoUpdate = true; if (n > 1) world.split?.(0); },
  };
}
