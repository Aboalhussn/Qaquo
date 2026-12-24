// Keeps the game smooth: slowly draws fewer pixels when frames take too long and gives them back when there is room.
// createAutoResolution(renderer, { min, max }) -> { tick(ms), skip(), ratio, tired }; tick once per drawn frame, just before drawing.
export function createAutoResolution(renderer, { min = 0.75, max = 2, set = r => renderer.setPixelRatio(r) } = {}) {
  let ratio = max, sum = 0, n = 0, wait = 2, slow = 0, fine = 0, roof = max, roofFor = 0, tried = null, rest = 0, nap = 40;
  const go = r => { r = Math.round(Math.max(min, Math.min(max, r)) * 100) / 100; if (Math.abs(r - ratio) < 0.02) return false; ratio = r; set(r); wait = 1; slow = fine = 0; return true; };
  // one look at the average of the last second
  function second(ms) {
    if (roofFor && !--roofFor) roof = max; if (rest) return void rest--;
    if (tried) { const t = tried; tried = null; // did fewer pixels help? if not, the processor is the slow part (or the phone holds 30 on purpose), so keep the picture sharp
      if (ms > t.ms * 0.95) { if (++t.no >= 2) { go(t.from); rest = nap, nap = Math.min(600, nap * 3); return; } } else t.no = 0; if (ms > 21) { const u = { ms, from: t.no ? t.from : ratio, no: t.no }; if (go(ratio * 0.86)) tried = u; else if (t.no) { go(t.from); rest = nap, nap = Math.min(600, nap * 3); } return; } }
    if (ms > 21) { fine = 0; if (++slow >= 2) { const from = ratio; if (go(ratio * 0.86)) { tried = { ms, from, no: 0 }; roof = Math.min(roof, from - 0.02); roofFor = 45; } } } // under 48 pictures a second, twice in a row
    else if (ms < 18.2) { slow = 0; if (++fine >= 8 && ratio < roof - 0.02) go(Math.min(roof, ratio * 1.1)); }
    else slow = fine = 0;
  }
  return {
    get ratio() { return ratio; }, get tired() { return ratio <= min + 0.02 && slow > 4; },
    // Other limits for a while (a divided screen); go = the ratio to start from.
    limit(lo, hi, from = hi) { min = lo; max = roof = hi; roofFor = slow = fine = rest = 0; tried = null; nap = 40; ratio = Math.max(lo, Math.min(hi, from)); set(ratio); this.skip(); },
    skip() { sum = n = 0; wait = Math.max(wait, 1); }, // after a pause or a loading hitch
    tick(ms) { if (ms > 250) return; sum += ms; n++; if (sum < 1000) return; const avg = sum / n; sum = n = 0; if (wait) wait--; else second(avg); },
  };
}

// Shaders of things that join the scene later (karts, people, launchers) are made in the background while the last picture stays up.
export function createWarmer(renderer, scene, camera) {
  const known = new WeakSet(), waiting = new Set(), side = renderer.extensions.has('KHR_parallel_shader_compile'); let busy = null, since = 0; // without it they are made at once, still before they are needed
  const materials = (o, f) => o.traverse(q => { if (q.material) for (const m of Array.isArray(q.material) ? q.material : [q.material]) f(m); });
  const added = e => { const o = e.child; watch(o); let fresh = false; materials(o, m => { if (!known.has(m)) { known.add(m); fresh = true; } }); if (fresh) waiting.add(o); };
  const watch = o => { if (o.name !== 'world' && !o.isMesh && !o.userData.watched) { o.userData.watched = true; o.addEventListener('childadded', added); } };
  scene.children.forEach(watch); materials(scene, m => known.add(m)); scene.addEventListener('childadded', added);
  return { forget() { waiting.clear(); }, // true while the picture should wait; never longer than a second
    hold(now) {
      if (waiting.size && !busy) { const l = [...waiting].filter(o => { let p = o; while (p.parent) p = p.parent; return p === scene; }); waiting.clear(); if (!side) l.forEach(o => renderer.compile(o, camera, scene)); else if (l.length) { since = now; const mine = busy = Promise.all(l.map(o => renderer.compileAsync(o, camera, scene).catch(() => {}))).then(() => { if (busy === mine) busy = null; }); } }
      if (busy && now - since > 1000) busy = null; return !!busy;
    },
  };
}
