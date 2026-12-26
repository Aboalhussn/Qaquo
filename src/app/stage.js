// The one canvas, scene, camera and loop that both modes share.
import * as THREE from 'three';
import { createAutoResolution, createWarmer } from './perf.js';
export function createStage({ quality }) {
  const still = new URLSearchParams(location.search).has('shot'), most = Math.min(devicePixelRatio || 1, quality === 'high' ? 2 : 1.5);
  const renderer = new THREE.WebGLRenderer({ antialias: quality !== 'low', powerPreference: 'high-performance', preserveDrawingBuffer: still });
  renderer.setPixelRatio(most); renderer.toneMapping = THREE.NeutralToneMapping; renderer.shadowMap.enabled = true; document.body.prepend(renderer.domElement);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(62, 1, 0.2, 2600);
  const size = () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }; addEventListener('resize', size); size();
  const least = Math.min(0.75, most), auto = still ? null : createAutoResolution(renderer, { min: least, max: most });
  // A divided screen: views = [{ camera, rect: { x, y, w, h } in 0..1 from the top left, before() }]. null = the one camera, the whole window.
  // Several views cost about the same pixels as one, but more of everything else, so their pixels get a budget and may drop lower.
  let parts = 0, ratio = most, area = 0;
  const divide = n => {
    const all = innerWidth * innerHeight; if (n === parts && (!n || all === area)) return; area = all; if (parts < 2) ratio = renderer.getPixelRatio();
    const to = n > 1 ? Math.min(most, Math.sqrt((n > 2 ? 2.3e6 : 2.9e6) / all)) : 0; if (!n) { renderer.setScissorTest(false); renderer.setViewport(0, 0, innerWidth, innerHeight); }
    if (to) auto ? auto.limit(Math.min(0.6, to), to) : renderer.setPixelRatio(to); else if (parts > 1) auto ? auto.limit(least, most, ratio) : renderer.setPixelRatio(most); parts = n;
  };
  let other = null; // a scene that is drawn instead of the game's own: the skin shop
  const draw = (views = null) => {
    if (other) views = null; divide(views?.length ?? 0); if (!views) return renderer.render(other?.scene ?? scene, other?.camera ?? camera);
    const { width: W, height: H } = renderer.domElement, r = renderer.getPixelRatio(); renderer.setScissorTest(true);
    for (const { rect: q, camera: c, before } of views) {
      const x = Math.round(q.x * W), y = Math.round((1 - q.y - q.h) * H), w = Math.round((q.x + q.w) * W) - x, h = Math.round((1 - q.y) * H) - y;
      renderer.setViewport(x / r, y / r, w / r, h / r); renderer.setScissor(x / r, y / r, w / r, h / r); before?.(h); renderer.render(scene, c);
    }
  };
  let lost = false; renderer.domElement.addEventListener('webglcontextlost', () => { lost = true; }); renderer.domElement.addEventListener('webglcontextrestored', () => { lost = false; auto?.skip(); });
  const stage = { renderer, scene, camera, quality, auto, draw, covered: false, // covered: something opaque is over the whole canvas
    // show(scene, camera): draw this instead of the game's world, with the same canvas; show(null): the world again. Shadows of the world wait meanwhile.
    show(s, c) { other = s ? { scene: s, camera: c } : null; auto?.skip(); }, get showing() { return other?.scene ?? null; },
    // frame(dt) runs before every picture; it may return the views of a divided screen (race.views).
    run(frame) {
      let last = 0; const warmer = createWarmer(renderer, scene, camera), loop = now => {
        if (document.hidden) return; const ms = last ? Math.max(0, now - last) : 0; last = now; // time spent away does not count: the race clock online comes from the room
        const views = frame(Math.min(0.1, ms / 1000)) ?? null; window.frames_ = (window.frames_ || 0) + 1;
        if (window.noRender || lost || stage.covered) return warmer.forget(); if (!other && warmer.hold(now)) return auto?.skip(); auto?.tick(ms); draw(views);
      };
      // A hidden page stops completely and starts again without a jump.
      const awake = () => { last = 0; auto?.skip(); renderer.setAnimationLoop(document.hidden ? null : loop); }; document.addEventListener('visibilitychange', awake); awake();
    } }; return stage;
}
