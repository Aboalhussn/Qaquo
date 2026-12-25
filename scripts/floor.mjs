// The drawn floor of every arena against groundAt(): paving, lawns, kerbs and rock lie on top of the plain terrain, and people walk on what is drawn.
// readFloors runs inside the page (world-view.html). -> { id: [cm above or below groundAt, one number every half metre, null = nothing known] }
export async function readFloors(ids) {
  const { ARENAS } = await import('/shared/battle/config.js'), { groundAt } = await import('/shared/layout.js'), S = 0.5, out = {}, root = world.root; root.updateMatrixWorld(true);
  const ground = [], solid = []; root.traverse(o => { if (!o.isMesh || o.isInstancedMesh || !o.geometry?.attributes?.position) return; if (/(road|ground|paving|terrain|cut|boosts)$/.test(o.name || '')) ground.push(o); else if (/(solid|brick)$/.test(o.name || '')) solid.push(o); });
  for (const id of ids) {
    const A = ARENAS[id], n = Math.ceil(A.r / S) + 1, W = 2 * n + 1, base = new Float32Array(W * W), top = new Float32Array(W * W).fill(-99), flat = new Float32Array(W * W).fill(-99), X = i => A.x + (i - n) * S, Z = j => A.z + (j - n) * S;
    for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) base[j * W + i] = groundAt(X(i), Z(j)).y;
    const scan = (m, into, up) => {
      const pos = m.geometry.attributes.position, ix = m.geometry.index, cnt = ix ? ix.count : pos.count, e = m.matrixWorld.elements, a = [0, 0, 0], b = [0, 0, 0], c = [0, 0, 0];
      const V = (k, o) => { const t = ix ? ix.getX(k) : k, x = pos.getX(t), y = pos.getY(t), z = pos.getZ(t); o[0] = e[0] * x + e[4] * y + e[8] * z + e[12]; o[1] = e[1] * x + e[5] * y + e[9] * z + e[13]; o[2] = e[2] * x + e[6] * y + e[10] * z + e[14]; };
      for (let k = 0; k < cnt; k += 3) {
        V(k, a); V(k + 1, b); V(k + 2, c); const i0 = Math.max(0, Math.ceil((Math.min(a[0], b[0], c[0]) - A.x) / S + n)), i1 = Math.min(W - 1, Math.floor((Math.max(a[0], b[0], c[0]) - A.x) / S + n)), j0 = Math.max(0, Math.ceil((Math.min(a[2], b[2], c[2]) - A.z) / S + n)), j1 = Math.min(W - 1, Math.floor((Math.max(a[2], b[2], c[2]) - A.z) / S + n)); if (i0 > i1 || j0 > j1) continue;
        const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], ny = uz * vx - ux * vz, l = Math.hypot(uy * vz - uz * vy, ny, ux * vy - uy * vx), D = -ny; if (!l || ny / l < 0.2) continue; // looks up, however steep
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const px = X(i) - a[0], pz = Z(j) - a[2], u = (px * vz - pz * vx) / D, w = (ux * pz - uz * px) / D; if (u < -1e-6 || w < -1e-6 || u + w > 1.000001) continue; const y = a[1] + uy * u + vy * w, o = j * W + i; if (y > base[o] - 1.5 && y < base[o] + up && y > into[o]) into[o] = y; }
      } };
    for (const m of ground) scan(m, top, 14); for (const m of solid) scan(m, flat, 0.5);
    // slabs and flower beds count when they are wide enough to stand on, not a rim or a pebble
    const v = Array.from(top, (y, o) => (y < -50 ? null : y)); for (let j = 1; j < W - 1; j++) for (let i = 1; i < W - 1; i++) { const o = j * W + i, y = flat[o]; if (y < -50 || (v[o] !== null && y <= v[o] + 0.02)) continue; let same = 0; for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) if (Math.abs(flat[o + q * W + p] - y) < 0.1) same++; if (same >= 6) v[o] = y; }
    out[id] = v.map((y, o) => (y === null ? null : Math.round((y - base[o]) * 100)));
  }
  return out;
}
// Fills the gaps from the neighbours and packs equal numbers in a row: [value, how many, value, how many, ...]
export function packFloor(list) {
  const W = Math.sqrt(list.length); let v = list.slice(), left = true;
  for (let k = 0; k < 40 && left; k++) { left = false; const n = v.slice(); for (let o = 0; o < v.length; o++) if (v[o] === null) { let best = null; for (const d of [-1, 1, -W, W]) { const q = v[o + d]; if (q !== null && q !== undefined && (best === null || Math.abs(q) < Math.abs(best))) best = q; } if (best === null) left = true; else n[o] = best; } v = n; }
  v = v.map(q => (q === null || Math.abs(q) < 3 ? 0 : q)); for (let o = 1; o < v.length; o++) if (Math.abs(v[o] - v[o - 1]) === 1) v[o] = v[o - 1]; // a centimetre is nothing
  const out = []; for (const q of v) { if (out.length && out[out.length - 2] === q) out[out.length - 1]++; else out.push(q, 1); } return out;
}
