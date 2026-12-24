// The one canvas, scene, camera and loop that both modes share.
import * as THREE from 'three';
import { createAutoResolution, createWarmer } from './perf.js';
export function createStage({ quality }) {
  const still = new URLSearchParams(location.search).has('shot'), most = Math.min(devicePixelRatio || 1, quality === 'low' ? 1.5 : 2);
  const renderer = new THREE.WebGLRenderer({ antialias: quality !== 'low', powerPreference: 'high-performance', preserveDrawingBuffer: still });
  renderer.setPixelRatio(most); renderer.toneMapping = THREE.NeutralToneMapping; renderer.shadowMap.enabled = true; document.body.prepend(renderer.domElement);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(62, 1, 0.2, 2600);
  const size = () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }; addEventListener('resize', size); size();
  const auto = still ? null : createAutoResolution(renderer, { min: Math.min(0.75, most), max: most });
  let lost = false; renderer.domElement.addEventListener('webglcontextlost', () => { lost = true; }); renderer.domElement.addEventListener('webglcontextrestored', () => { lost = false; auto?.skip(); });
  const stage = { renderer, scene, camera, quality, auto, covered: false, // covered: something opaque is over the whole canvas
    run(frame) {
      let last = 0; const warmer = createWarmer(renderer, scene, camera), loop = now => {
        if (document.hidden) return; const ms = last ? Math.max(0, now - last) : 0; last = now; // time spent away does not count: the race clock online comes from the room
        frame(Math.min(0.1, ms / 1000)); window.frames_ = (window.frames_ || 0) + 1;
        if (window.noRender || lost || stage.covered) return warmer.forget(); if (warmer.hold(now)) return auto?.skip(); auto?.tick(ms); renderer.render(scene, camera);
      };
      // A hidden page stops completely and starts again without a jump.
      const awake = () => { last = 0; auto?.skip(); renderer.setAnimationLoop(document.hidden ? null : loop); }; document.addEventListener('visibilitychange', awake); awake();
    } }; return stage;
}
