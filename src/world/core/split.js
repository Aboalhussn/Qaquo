// The world on a divided screen (2 to 6 views): the same place, drawn cheaply enough to draw it several times a frame.
//   split.set(n)               n views from now on, 0 = one picture again, everything as it was
//   split.view(camera, i, h)   just before view i is drawn; h = its height in pixels. Picks what this camera sees, and how fine.
// What gets cheaper: far things use lighter copies and small ones sink away (as on phones), the haze is a little nearer,
// the clouds are of fewer triangles, and one shadow picture of the whole track is drawn once instead of one per frame.
import * as THREE from 'three';
import { levels } from './lod.js';
import { sinking, sight } from './materials.js';

const HAZE = { 2: [150, 800], 3: [140, 700], 4: [140, 700], 5: [125, 600], 6: [125, 600] }, SMALL = [90, 140, 200, 300, 420];
const kindOf = o => (o.material.isMeshBasicMaterial || o.material.map ? 'glow' : o.userData.mat || o.name.split(':')[1] || (o.material.side === THREE.DoubleSide ? 'leafcard' : 'solid'));

export function createSplit({ root, cull, light, renderer, scene, haze = HAZE }) {
  let n = 0, list = null, sinks = null, ready = false, stale = false, fog = null, puffs = null; const nowhere = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 1); nowhere.position.y = -5000; nowhere.rotation.x = -Math.PI / 2; nowhere.updateMatrixWorld();
  const m4 = new THREE.Matrix4(), v = new THREE.Vector3(), vp = new THREE.Vector4();

  // Made at the first divided race: about a tenth of a second.
  function build() {
    list = []; sinks = []; root.updateMatrixWorld(); const known = new Map(cull.map(q => [q.o, q]));
    root.traverse(o => {
      if (!o.isMesh || o.userData.bystander || !o.frustumCulled || o.material.isShaderMaterial) return;
      for (let p = o; p !== root; p = p.parent) { if (p.matrixAutoUpdate) p.updateMatrix(); if (!p.matrix.equals(m4.identity())) return; } // things that move stay as they are
      const was = known.get(o), kind = kindOf(o), g = was?.full ?? o.geometry; let far = was?.far ?? Infinity, sink = null; if (o.isInstancedMesh) o.boundingBox || o.computeBoundingBox(); else g.boundingBox || g.computeBoundingBox(); const { min: a, max: b } = o.isInstancedMesh ? o.boundingBox : g.boundingBox;
      if (far === Infinity && kind !== 'road' && o.name !== 'terrain') {
        if (!o.isInstancedMesh) { const f = Math.max(220, (b.y - a.y) * 200); if (f < 880) far = f; }
        else {
          g.boundingBox || g.computeBoundingBox(); const e = o.instanceMatrix.array; let s = 0; for (let i = 0; i < o.count; i++) for (let j = 0; j < 3; j++) s = Math.max(s, Math.hypot(e[i * 16 + j * 4], e[i * 16 + j * 4 + 1], e[i * 16 + j * 4 + 2]));
          g.boundingBox.getSize(v); const big = Math.max(v.y, v.x * 0.7, v.z * 0.7) * s; far = SMALL.find(f => big * 150 <= f) ?? Infinity;
          if (far < Infinity) sinks.push(sink = { o, was: o.material, now: sinking(o.material, far) });
        }
      }
      const lod = was?.lod ?? o.userData.lighter?.() ?? levels(o, kind, 'low', 50); if (far === Infinity && !lod && o.name === 'terrain') return;
      list.push({ o, x0: a.x, y0: a.y, z0: a.z, x1: b.x, y1: b.y, z1: b.z, far, lod, full: g, tall: b.y > 45 || o.name === 'terrain', at: new Int8Array(6).fill(-1) });
    });
    const c = root.getObjectByName('clouds'); if (c && c.geometry.attributes.position.count > 300) puffs = { o: c, full: c.geometry, light: c.userData.lighter() };
    // the shaders that let things sink are made in the background; until then those things simply stay whole
    if (!sinks.length || !renderer?.extensions.has('KHR_parallel_shader_compile')) ready = true; else {
      const box = new THREE.Group(), seen = new Set(); for (const { o, now } of sinks) { const key = now.customProgramCacheKey() + !!o.instanceColor + o.receiveShadow; if (seen.has(key)) continue; seen.add(key); const d = new THREE.InstancedMesh(o.geometry, now, 1); d.instanceColor = o.instanceColor; d.receiveShadow = o.receiveShadow; box.add(d); }
      renderer.compileAsync(box, new THREE.PerspectiveCamera(), scene).catch(() => {}).then(() => { ready = true; if (n) wear(true); });
    }
  }
  const wear = on => { if (ready) for (const s of sinks) s.o.material = on ? s.now : s.was; };

  return {
    get on() { return n > 0; }, redraw() { stale = true; },
    set(k) {
      k = k > 1 ? k : 0; if (k === n) return; if (k && !list) build();
      if (!n) fog = [scene.fog.near, scene.fog.far]; [scene.fog.near, scene.fog.far] = k ? haze[k] : fog;
      if (!!k !== !!n) { light.whole(!!k, renderer?.shadowMap, renderer?.capabilities.maxTextureSize); stale = !!k; if (puffs) puffs.o.geometry = k ? puffs.light : puffs.full; }
      n = k; wear(!!n); for (const q of list) { q.at.fill(-1); if (!n) { q.o.visible = true; q.o.geometry = q.full; } } if (!n) for (const q of cull) q.at = -1;
    },
    view(camera, i, h) {
      if (!n) return;
      if (stale && renderer) { // the whole island's shadows, once; the picture itself goes to a single pixel and shows nothing
        stale = false; for (const q of list) { q.o.visible = true; q.o.geometry = q.full; } renderer.getViewport(vp); renderer.shadowMap.needsUpdate = true;
        renderer.setViewport(0, 0, 1, 1); renderer.render(scene, nowhere); renderer.setViewport(vp);
      }
      // a view of 560 pixels sees what a phone sees; bigger ones a little more, smaller ones less
      const k = sight.value = Math.min(1.35, Math.tan(camera.fov * Math.PI / 360) / 0.6009) * Math.min(1.5, Math.max(n > 4 ? 1.35 : n > 2 ? 1.2 : 0.8, (620 / h) ** 0.7)), p = camera.position, end = scene.fog.far + 20;
      for (const q of list) {
        const x = Math.max(q.x0 - p.x, 0, p.x - q.x1), y = Math.max(q.y0 - p.y, 0, p.y - q.y1), z = Math.max(q.z0 - p.z, 0, p.z - q.z1), r = Math.sqrt(x * x + y * y + z * z), d = r * k; q.o.visible = d < q.far && (q.tall || r < end); if (!q.lod || !q.o.visible) continue;
        let a = q.at[i], m = -1; while (m + 1 < q.lod.length && d > q.lod[m + 1][0] + (m + 1 > a ? 6 : -6)) m++; q.at[i] = m; q.o.geometry = m < 0 ? q.full : q.lod[m][1];
      }
    },
    dispose() { this.set(0); list?.forEach(q => q.lod?.forEach(l => l[1].dispose())); sinks?.forEach(s => s.now.dispose()); puffs?.light.dispose(); list = sinks = puffs = null; },
  };
}
