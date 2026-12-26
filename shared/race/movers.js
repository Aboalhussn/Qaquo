// Things that move over the road by the race clock alone, so every phone and the rooms see them at the same place.
//   { kind, r, hit, tall, p, reach, period, phase, wait }        goes across the road at p, from -reach to +reach and back
//   { kind, r, hit, tall, p0, p1, d, sway, period, phase }        runs along the road from p0 to p1, then starts again
// at(clock) -> { x, y, z, s, d, h, turn, on }: h = the way it moves, turn = metres rolled so far, on = false while it is away
export function buildMovers(list, T, S) {
  return list.map((m, id) => {
    const out = { x: 0, y: 0, z: 0, s: 0, d: 0, h: 0, turn: 0, on: true }, phase = m.phase ?? 0;
    const at = m.p !== undefined ? t => {
      const s = S(m.p), u = (((t / m.period + phase) % 1) + 1) % 1, back = u >= 0.5, k = back ? 2 - u * 2 : u * 2, w = m.wait ?? 0.1, e = Math.min(1, Math.max(0, (k - w) / (1 - 2 * w)));
      const d = (e * 2 - 1) * m.reach, a = T.at(s, d); return Object.assign(out, { x: a.x, y: a.y, z: a.z, s, d, h: a.h + (back ? Math.PI / 2 : -Math.PI / 2), turn: d, on: Math.abs(d) < T.wall + 1 });
    } : t => {
      const s0 = S(m.p0); let len = S(m.p1) - s0; if (len < 0) len += T.length; const u = (((t / m.period + phase) % 1) + 1) % 1, s = s0 + u * len;
      const d = (m.d ?? 0) + (m.sway ?? 0) * Math.sin(u * len * 0.05 + phase * 6), a = T.at(s, d), g = Math.min(u, 1 - u) * len; return Object.assign(out, { x: a.x, y: a.y, z: a.z, s: ((s % T.length) + T.length) % T.length, d, h: a.h, turn: u * len, on: g > 6 });
    };
    return { id, ...m, tall: m.tall ?? 2.5, at };
  });
}
