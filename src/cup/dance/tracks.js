// How a dance is written down. Time is in beats inside a loop.
export const TAU = Math.PI * 2, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
const ease = u => u * u * u * (u * (u * 6 - 15) + 10);
// down on the beat, up between: 1 at every beat (n per beat), 0 in the middle; sharp > 1 makes the hit shorter
export const pulse = (b, n = 1, sharp = 1.4) => Math.pow(0.5 + 0.5 * Math.cos(b * n * TAU), sharp);
export const wave = (b, beats, at = 0) => Math.cos((b - at) / beats * TAU); // 1 at `at`
// poses that are hit and held: keys [beat it arrives, value or [values], how long the move takes]. A soft follow-through after the arrival
export function hit(loop, keys, over = 0.07) {
  const K = keys.map(([t, v, d], i) => ({ t, v: typeof v === 'number' ? [v] : v, d: d ?? Math.min(0.7, i ? t - keys[i - 1][0] : t + loop - keys[keys.length - 1][0]) })), n = K.length, m = K[0].v.length, buf = new Array(m).fill(0);
  return (b, out = buf) => {
    b = ((b % loop) + loop) % loop; let j = 0; while (j < n && K[j].t < b) j++; const wrap = j === n; if (wrap) j = 0; const k = K[j], p = K[(j + n - 1) % n], q = K[(j + n - 2 + n) % n], to = k.t + (wrap ? loop : 0), u = ease(clamp((b - to + k.d) / k.d, 0, 1)), since = b - p.t + (j === 0 && !wrap ? loop : 0), f = over ? over * Math.sin(Math.min(1, since / 0.7) * Math.PI) * Math.exp(-since * 1.5) * (1 - u) : 0;
    for (let i = 0; i < m; i++) out[i] = mix(p.v[i] + (p.v[i] - q.v[i]) * f, k.v[i], u); return m === 1 ? out[0] : out;
  };
}
// a path that never stops: a smooth curve through the keys [beat, value or [values]]
export function flow(loop, keys) {
  const K = keys.map(([t, v]) => ({ t, v: typeof v === 'number' ? [v] : v })), n = K.length, m = K[0].v.length, buf = new Array(m).fill(0);
  return (b, out = buf) => {
    b = ((b % loop) + loop) % loop; let j = 0; while (j < n && K[j].t <= b) j++; const at = i => K[(i + n * 2) % n], T = i => at(i).t + Math.floor((i + n * 2) / n - 2) * loop, t0 = T(j - 2), t1 = T(j - 1), t2 = T(j), t3 = T(j + 1), h = t2 - t1, u = (b - t1) / h, u2 = u * u, u3 = u2 * u, A = at(j - 2).v, B = at(j - 1).v, C = at(j).v, D = at(j + 1).v;
    for (let i = 0; i < m; i++) { const mb = (C[i] - A[i]) / (t2 - t0) * h, mc = (D[i] - B[i]) / (t3 - t1) * h; out[i] = (2 * u3 - 3 * u2 + 1) * B[i] + (u3 - 2 * u2 + u) * mb + (-2 * u3 + 3 * u2) * C[i] + (u3 - u2) * mc; } return m === 1 ? out[0] : out;
  };
}
// a foot: planted, but for its steps [from, to, x, z, { y, yaw, turn, lift, heel }]: x to the right and z to the back of where it stands at rest, in legs; y > 0: held in the air;
// turn: whole turns of the person so far (the place turns with it); a planted foot never moves. turns: how many the loop makes
export function foot(loop, steps, turns = 0) {
  const S = steps.map(([a, b, x, z, o = {}]) => ({ a, b, x, z, y: o.y || 0, yaw: o.yaw || 0, turn: o.turn || 0, lift: o.lift ?? 0.16, heel: o.heel || 0, stomp: !!o.stomp })), n = S.length, RAMP = 0.45;
  return (b, out) => {
    b = ((b % loop) + loop) % loop; let j = n - 1; while (j >= 0 && S[j].a > b) j--; const back = j < 0; if (back) j = n - 1; const c = S[j], p = S[(j + n - 1) % n], ct = c.turn - (back ? turns : 0), pt = p.turn - (back || j === 0 ? turns : 0), v = back || c.b <= c.a ? 1 : clamp((b - c.a) / (c.b - c.a), 0, 1), e = ease(v), arc = c.stomp ? Math.sin(Math.PI * Math.pow(v, 1.7)) : Math.sin(Math.PI * v);
    out.x = mix(p.x, c.x, e); out.z = mix(p.z, c.z, e); out.y = mix(p.y, c.y, e) + c.lift * arc; out.yaw = mix(p.yaw, c.yaw, e); out.turn = mix(n > 1 ? pt : ct, ct, e); out.heel = mix(p.heel, c.heel, e) + (c.lift ? 0.45 * Math.sin(Math.PI * Math.min(1, v * 1.25)) * (1 - v) : 0);
    if (n === 1) { out.w = 1; return out; } const nx = S[(j + 1) % n], till = nx.a + (back || j < n - 1 ? 0 : loop) - b, since = b - c.b + (back ? loop : 0); out.w = v < 1 || c.y > 0.01 ? 0 : sm(0, RAMP, since) * sm(0, RAMP, till); return out;
  };
}
