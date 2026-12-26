// STAND-IN: runs straight at people or away from them. The real one is being written.
export function createBot(id, yard, skill, seed) {
  let k = 0; return { think(v, dt) { k += dt; const w = v.me; let best = null, d = 1e9; for (const o of v.others) { if (v.bomb ? o.holds || o.id === v.guard : !o.holds) continue; const e = Math.hypot(o.x - w.x, o.z - w.z); if (e < d) { d = e; best = o; } } const goal = best && (v.bomb || d < 9) ? best : v.stars[id % Math.max(1, v.stars.length)] || { x: 0, z: 8 }; let yaw = Math.atan2(-(goal.x - w.x), -(goal.z - w.z)); if (best && !v.bomb && d < 9) yaw += Math.PI; yaw += Math.sin(k + id) * 0.5; return { mx: 0, mz: 1, yaw, pitch: 0, jump: (k * 1.3 + id) % 1 < 0.3, slide: false, pass: v.bomb && best && d < 2 ? best.id : undefined }; } };
}
