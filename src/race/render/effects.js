// All driving effects for all karts. State says what is going on, events say what just happened.
// Draw calls: particles 1, skid marks 1, decals 1, flames 1, speed lines 1; ribbons 1 more while a kart in a skin boosts (fx-skins.js).
import * as THREE from 'three';
import { DRIFT, STEP } from '../sim/config.js';
import { createParticles, SHAPE } from './fx-particles.js';
import { createSkids, createDecals } from './fx-surface.js';
import { createFlames, createSpeedLines } from './fx-boost.js';
import { createSkinFx } from './fx-skins.js';
import { pictures } from './fx-pictures.js';

const LEVEL = DRIFT.levels.map(l => l.color), WHITE = 0xfffaf0, YELLOW = 0xffd23f;
const HOT = [0, 0x064a40, 0x9a6a08, 0xa82462]; // colour of fresh rubber by drift level, darker = fainter
const FAR = 75;
const BOOST_COLOR = { item: 0xff6a1f, strip: 0x35b6ff, trick: 0x19e3c2, rocket: 0xff4a3a };
// What the wheels throw up. chunk: solid bits, dust: cloud colour, rate: per second at full speed
const DIRT = {
  grass: { dust: 0xb9cf86, chunk: 0x4fa82e, chunk2: 0xb4e86a, rate: 70, alpha: 0.42 }, dirt: { dust: 0xc79a6a, chunk: 0x8a5a34, chunk2: 0xa87446, rate: 48, alpha: 0.72 },
  sand: { dust: 0xeed59c, chunk: 0xd9b873, chunk2: 0xf4e2b4, rate: 46, alpha: 0.78 }, rock: { dust: 0xc4c0ba, chunk: 0x7d7a78, chunk2: 0xa5a19c, rate: 44, alpha: 0.5 },
  ice: { dust: 0xeaf8ff, chunk: 0xc9ecff, chunk2: 0xffffff, rate: 14, alpha: 0.35 },
  water: { dust: 0xdff6ff, chunk: 0x8fdcff, chunk2: 0xffffff, rate: 46, alpha: 0.6 }, shoulder: { dust: 0xd6cabb, chunk: 0x9b8f86, chunk2: 0xb8ada2, rate: 5, alpha: 0.4 },
};
// Kart-space anchors (+x side), used when a vehicle brings no rig of its own
const RIG = { exhaust: [0.32, 0.42, 1.05], rearWheel: [0.62, 0.3, 0.62], halfWidth: 0.75, length: 2.1, height: 1.5 };
const rnd = (a, b) => a + (b - a) * Math.random(), clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// skins: somebody wears one that brings effects (view.boost, from src/skins/boost.js); without it nothing of theirs is made.
export function createEffects({ scene, camera, env, quality = 'high', eyes = null, skins = false }) { // eyes: [{ id, camera }] on a divided screen; then call view(i) before each is drawn
  const low = quality === 'low', amount = low ? 0.5 : 1;
  const parts = createParticles(scene, { max: low ? 700 : 1400, fixed: low ? 60 : 96, pics: skins ? pictures() : null });
  const skids = createSkids(scene, { max: low ? 420 : 900, life: low ? 5 : 7 });
  const decals = createDecals(scene, 24), flames = createFlames(scene, skins ? 24 : 16, skins), lines = createSpeedLines(scene);
  const still = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  const mem = new Map(), q0 = new THREE.Quaternion(), v = new THREE.Vector3(), looks = (eyes ?? [{ camera }]).map(e => ({ camera: e.camera, id: e.id, last: new THREE.Vector3(NaN, 0, 0), vel: new THREE.Vector3(), rush: 0, tint: undefined }));
  let time = 0;
  const view = i => { const l = looks[i]; parts.uniforms.uCamVel.value.copy(l.vel); lines.set(time, still.matches ? 0 : l.rush, l.tint); };

  const memory = k => {
    let m = mem.get(k.id);
    if (!m) {
      const wheel = () => ({ on: false, has: false, x: 0, y: 0, z: 0, a: 0, b: 0, c: 0, d: 0 });
      mem.set(k.id, m = { k, p: new THREE.Vector3(), q: new THREE.Quaternion(), up: new THREE.Vector3(0, 1, 0), right: new THREE.Vector3(1, 0, 0), back: new THREE.Vector3(0, 0, 1), vx: 0, vz: 0, floor: 0, near: true,
        wheels: [wheel(), wheel()], spark: 0, smoke: 0, dirt: 0, fire: 0, flame: 0, air: 0, look: null, party: 0, ring: 1, ringSize: 1, ringColor: WHITE, tint: YELLOW, ex: 0, ey: 0, ez: 0, wx: 0, wz: 0, hw: 0, len: 0, top: 0, seed: mem.size * 2.4 + 1, seen: 0 });
    }
    return m;
  };
  const fit = (m, rig) => { const e = rig?.exhaust ?? RIG.exhaust, w = rig?.rearWheel ?? RIG.rearWheel; m.ex = Math.abs(e[0]); m.ey = e[1]; m.ez = e[2]; m.wx = Math.abs(w[0]); m.wz = w[2]; m.hw = rig?.halfWidth ?? RIG.halfWidth; m.len = rig?.length ?? RIG.length; m.top = rig?.height ?? RIG.height; };
  // Local kart point -> world, into v
  const at = (m, x, y, z) => v.set(x, y, z).applyQuaternion(m.q).add(m.p);
  const due = (m, key, rate, dt) => { m[key] = (m[key] || 0) + rate * amount * dt; const n = Math.floor(m[key]); m[key] -= n; return Math.min(n, 12); };
  const count = n => Math.max(1, Math.round(n * amount));

  const puff = (m, x, y, z, vx, vy, vz, life, s0, s1, color, alpha) => parts.emit(x, y, z, vx, vy, vz, life, s0, s1, color, alpha, SHAPE.puff, 0, 2.2, -0.6, m.floor - 0.05, 0, 1);
  // Ring of dust around the kart
  const dustRing = (m, n, speed, size, color, alpha) => {
    n = count(n);
    for (let i = 0; i < n; i++) { const a = (i + Math.random() * 0.6) / n * 6.283, c = Math.cos(a), s = Math.sin(a); puff(m, m.p.x + c * m.hw * 1.2, m.floor + 0.18, m.p.z + s * m.hw * 1.2, m.vx * 0.55 + c * speed, rnd(0.3, 0.9), m.vz * 0.55 + s * speed, rnd(0.35, 0.6), size * 0.45, size, color, alpha); }
  };
  // Sparks flying out of a point in all directions
  const burst = (m, x, y, z, n, speed, size, color, up = 1, keep = 0.75) => {
    n = count(n);
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, s = speed * rnd(0.45, 1); parts.emit(x, y, z, m.vx * keep + Math.cos(a) * s, rnd(0.4, 1.2) * speed * 0.55 * up, m.vz * keep + Math.sin(a) * s, rnd(0.25, 0.5), size, size * 0.4, i % 4 ? color : WHITE, 1, SHAPE.streak, 0.35, 1.2, 14, m.floor + 0.04, 0.035); }
  };
  const own = skins ? createSkinFx(scene, { parts, flames, at, due, count, low }) : null;
  const ring = (m, size, color) => { m.ring = 0; m.ringSize = size; m.ringColor = color; };

  function driftSparks(m, k, dt) {
    const lv = k.drift.level, side = k.drift.side, r = m.right, b = m.back;
    // level 0: light tyre smoke; it stays under the higher levels, tinted
    let n = due(m, 'smoke', lv ? 22 : 34, dt);
    while (n--) {
      const w = Math.random() < 0.5 ? -1 : 1; at(m, w * m.wx, 0, m.wz + 0.3);
      puff(m, v.x, m.floor + 0.2, v.z, m.vx * 0.7 - r.x * side * 1.4 + rnd(-0.6, 0.6), rnd(0.4, 1), m.vz * 0.7 - r.z * side * 1.4 + rnd(-0.6, 0.6), rnd(0.4, 0.65), 0.14, lv === 3 ? 0.62 : 0.5, m.look?.smoke ?? (lv === 3 ? 0xffc4e2 : lv === 2 ? 0xfff0cf : 0xf3f4f7), lv ? 0.34 : 0.46);
    }
    if (!lv) return;
    const col = LEVEL[lv - 1];
    n = due(m, 'spark', lv === 1 ? 60 : lv === 2 ? 95 : 150, dt);
    while (n--) {
      const w = Math.random() < 0.5 ? -1 : 1; at(m, w * (m.wx + 0.06), 0, m.wz + 0.24);
      const out = rnd(-0.9, 1) * w * (lv === 1 ? 2 : lv === 2 ? 3.2 : 4.4) - side * (lv === 1 ? 0.8 : 1.6), away = rnd(1.5, 4) + lv * 1.3, up = lv === 1 ? rnd(0.6, 2.2) : lv === 2 ? rnd(1.2, 3.8) : rnd(1.6, 5.2);
      const vx = m.vx * 0.86 + r.x * out + b.x * away, vz = m.vz * 0.86 + r.z * out + b.z * away, roll = Math.random();
      if (m.look && roll > 0.8 && roll < 0.93) { own.drift(m, v, lv, col, vx, up * 0.8 + 0.5, vz); continue; }
      if (lv > 1 && roll < (lv === 2 ? 0.16 : 0.12)) parts.emit(v.x, m.floor + 0.16, v.z, vx, up * 0.9, vz, rnd(0.3, 0.5), lv === 2 ? 0.17 : 0.2, 0.05, roll < 0.05 ? WHITE : col, 1, SHAPE.star, 0.2, 1.5, 7, m.floor + 0.05);
      else {
        const s = lv === 1 ? rnd(0.026, 0.042) : lv === 2 ? rnd(0.036, 0.064) : rnd(0.042, 0.08);
        parts.emit(v.x, m.floor + 0.12, v.z, vx, up, vz, rnd(0.2, lv === 3 ? 0.5 : 0.38), s, s * 0.35, lv === 3 && roll > 0.8 ? 0xffa3dc : lv === 2 && roll > 0.8 ? 0xff8a1a : col, 1, SHAPE.streak, 0.3, 1, 13, m.floor + 0.03, lv === 1 ? 0.022 : lv === 2 ? 0.034 : 0.052);
      }
    }
    // Glow at the wheels, then a beating flare
    const beat = 0.5 + 0.5 * Math.sin(time * 26 + m.seed);
    for (let w = -1; w <= 1; w += 2) {
      at(m, w * (m.wx + 0.05), 0.16, m.wz + 0.3);
      if (lv === 1) parts.place(v.x, v.y, v.z, 0.3 + 0.05 * beat, 0, col, 0.6, SHAPE.glow, 0.8, m.floor - 0.05);
      else if (lv === 2) { parts.place(v.x, v.y, v.z, 0.66 + 0.1 * beat, 0, col, 0.85, SHAPE.glow, 0.75, m.floor - 0.1); parts.place(v.x, v.y, v.z, 0.24 + 0.08 * beat, time * 5 * w, YELLOW, 1, SHAPE.star, 0.4, m.floor - 0.1); }
      else { parts.place(v.x, v.y, v.z, 1.05 + 0.3 * beat, 0, col, 0.9, SHAPE.glow, 0.7, m.floor - 0.1); parts.place(v.x, v.y, v.z, 0.62 + 0.34 * beat, time * 3.1 * w + w, col, 1, SHAPE.flare, 0.55, m.floor - 0.3); }
    }
  }

  function boostTrail(m, k, dt) {
    const on = k.boost.time > 0 && k.spin <= 0;
    m.flame += ((on ? 1 : 0) - m.flame) * (1 - Math.exp(-(on ? 16 : 9) * dt));
    if (on) {
      m.tint = BOOST_COLOR[k.boost.kind] ?? YELLOW;
      if (k.boost.kind === 'drift') { m.tint = LEVEL[0]; for (let i = 0; i < 3; i++) if (k.boost.mult >= DRIFT.levels[i].mult - 0.001) m.tint = LEVEL[i]; }
    }
    if (m.flame < 0.03) return;
    const p = m.flame * clamp((k.boost.mult - 1) / 0.36, 0.55, 1.1), hiss = 0.93 + 0.07 * Math.sin(time * 61 + m.seed);
    if (m.look) own.boost(m, dt, p, on, hiss);
    for (const [x, y, z, size = 1] of m.look?.from ?? []) for (let w = x ? -1 : 1; w <= 1; w += 2) { at(m, w * x, y, z + 0.15); parts.place(v.x, v.y, v.z, 0.62 * p * size, 0, m.tint, 0.6 * m.flame, SHAPE.glow, 0.85, m.floor - 0.05); }
    if (!m.look?.from) for (let w = -1; w <= 1; w += 2) {
      if (!m.look) { at(m, w * m.ex, m.ey, m.ez); flames.add(v.x, v.y, v.z, m.q, 0.25 * (0.6 + 0.4 * p), 1.5 * p * hiss, Math.min(1, m.flame * 1.3), m.tint, m.seed + w); }
      at(m, w * m.ex, m.ey, m.ez + 0.15); parts.place(v.x, v.y, v.z, 0.62 * p, 0, m.tint, 0.6 * m.flame, SHAPE.glow, 0.85, m.floor - 0.05);
    }
    if (!on || !m.near || m.look) return; // a skin brings bits of its own
    let n = due(m, 'fire', 46, dt);
    while (n--) { // embers and little stars torn off the flame
      const w = Math.random() < 0.5 ? -1 : 1, s = rnd(0.025, 0.045); at(m, w * m.ex + rnd(-0.1, 0.1), m.ey + rnd(-0.08, 0.1), m.ez + 0.45);
      parts.emit(v.x, v.y, v.z, m.vx * 0.72 + rnd(-1.2, 1.2), rnd(-0.4, 1.8), m.vz * 0.72 + rnd(-1.2, 1.2), rnd(0.2, 0.42), s, 0.02, Math.random() < 0.4 ? YELLOW : m.tint, 1, SHAPE.streak, 0.5, 1.4, 4, m.floor, 0.022);
    }
  }

  function offRoad(m, k, dt) {
    const d = DIRT[k.surface]; if (!d || !k.grounded) return;
    const sp = clamp(Math.abs(k.speed) / 18, 0, 1); if (sp < 0.12) return;
    let n = due(m, 'dirt', d.rate * (0.35 + 0.65 * sp), dt);
    while (n--) {
      const w = Math.random() < 0.5 ? -1 : 1; at(m, w * m.wx, 0, m.wz + 0.32);
      if (Math.random() < (k.surface === 'grass' || k.surface === 'water' ? 0.62 : k.surface === 'shoulder' ? 0.1 : 0.4)) {
        const s = rnd(0.05, k.surface === 'grass' ? 0.12 : 0.09), side = rnd(-1.3, 1.3);
        parts.emit(v.x, m.floor + 0.12, v.z, m.vx * 0.72 + m.right.x * side + m.back.x * 1.5, rnd(1.8, 4.6) * (0.5 + 0.5 * sp), m.vz * 0.72 + m.right.z * side + m.back.z * 1.5, rnd(0.45, 0.75), s, s * 0.8, Math.random() < 0.5 ? d.chunk : d.chunk2, 1, SHAPE.chunk, 0, 0.6, 14, m.floor + 0.03);
      } else puff(m, v.x, m.floor + 0.2, v.z, m.vx * 0.74 + rnd(-0.8, 0.8), rnd(0.5, 1.3), m.vz * 0.74 + rnd(-0.8, 0.8), rnd(0.45, 0.8), 0.2, rnd(0.55, 0.95) * (0.6 + 0.4 * sp), d.dust, d.alpha);
    }
  }

  function dizzy(m, k) {
    if (k.spin <= 0) return;
    const show = clamp(k.spin * 5, 0, 1), y = m.p.y + m.top + 0.24, wide = clamp(m.hw * 0.83, 0.5, 0.9);
    for (let i = 0; i < 5; i++) {
      const a = time * 6.2 + i * 1.2566, x = m.p.x + Math.cos(a) * wide, z = m.p.z + Math.sin(a) * wide;
      parts.place(x, y + Math.sin(a * 2 + 1) * 0.09, z, (i % 2 ? 0.15 : 0.22) * show, Math.sin(a) * 0.5, i % 2 ? 0x35b6ff : YELLOW, 1, SHAPE.toon);
      if (!low) for (let j = 1; j < 3; j++) { const b = a - j * 0.24; parts.place(m.p.x + Math.cos(b) * wide, y + Math.sin(b * 2 + 1) * 0.09, m.p.z + Math.sin(b) * wide, 0.11 - j * 0.03, 0, WHITE, 0.7 * show / j, SHAPE.glow, 0.3); }
    }
  }

  function happened(ev) {
    const m = mem.get(ev.kart); if (!m || !m.near) return;
    const k = m.k, dust = DIRT[k.surface]?.dust ?? 0xeef0f4;
    switch (ev.type) {
      case 'hop': dustRing(m, 6, 1.6, 0.34, dust, 0.5); break;
      case 'land': {
        const p = clamp(m.air / 0.8, 0.25, 1); dustRing(m, 8 + 10 * p, 2 + 3.2 * p, 0.4 + 0.5 * p, dust, 0.42 + 0.2 * p);
        if (p > 0.45) { ring(m, 1.5 + 1.5 * p, WHITE); burst(m, m.p.x, m.floor + 0.1, m.p.z, 8, 4.5, 0.05, YELLOW, 0.7, 0.8); } break;
      }
      case 'driftLevel': {
        const c = LEVEL[clamp(ev.level, 1, 3) - 1], L = ev.level;
        for (let w = -1; w <= 1; w += 2) {
          at(m, w * (m.wx + 0.05), 0.2, m.wz + 0.3); const x = v.x, y = v.y, z = v.z;
          burst(m, x, y, z, 5 + L * 5, 3 + L * 1.5, 0.045 + L * 0.018, c, 1, 0.9);
          parts.emit(x, y, z, m.vx * 0.98, 0, m.vz * 0.98, 0.26, 0.15, 0.55 + L * 0.28, c, 1, SHAPE.ring, 0.3, 0.1, 0, m.floor, 0, 1);
          parts.emit(x, y, z, m.vx * 0.98, 0, m.vz * 0.98, 0.2, 0.4 + L * 0.2, 0.1, WHITE, 1, SHAPE.flare, 0.5, 0.1, 0, m.floor);
        } break;
      }
      case 'boost': {
        const c = ev.kind === 'drift' ? m.tint : BOOST_COLOR[ev.kind] ?? YELLOW; at(m, 0, m.ey, m.ez + 0.25); const x = v.x, y = v.y, z = v.z;
        parts.emit(x, y, z, m.vx * 0.9, 0, m.vz * 0.9, 0.3, 0.3, 1.5, c, 0.9, SHAPE.ring, 0.3, 0.1, 0, m.floor, 0, 1); burst(m, x, y, z, 14, 5, 0.075, c, 0.8, 0.7); if (m.look) own.pop(m, ev.kind);
        for (let i = count(ev.kind === 'rocket' ? 14 : 6); i--;) puff(m, x + rnd(-0.5, 0.5), m.floor + rnd(0.15, 0.5), z + rnd(-0.5, 0.5), m.vx * 0.4 + m.back.x * rnd(1, 4) + rnd(-1.5, 1.5), rnd(0.3, 1.2), m.vz * 0.4 + m.back.z * rnd(1, 4) + rnd(-1.5, 1.5), rnd(0.4, 0.7), 0.3, rnd(0.6, 1), 0xf5f1ea, 0.6);
        break;
      }
      case 'finish': if (m.look?.show && ev.place <= 3) m.party = 2.6; break;
      case 'trick':
        if (m.look?.show) own.trick(m); else
        for (let i = count(16); i--;) { const a = i / 16 / amount * 6.283, s = rnd(2, 3.6); parts.emit(m.p.x, m.p.y + 0.8, m.p.z, m.vx * 0.97 + m.right.x * Math.cos(a) * s, Math.sin(a) * s + 0.6, m.vz * 0.97 + m.right.z * Math.cos(a) * s, rnd(0.4, 0.7), rnd(0.14, 0.26), 0.05, [YELLOW, 0x35b6ff, WHITE, 0x19e3c2][i & 3], 1, i % 3 ? SHAPE.star : SHAPE.toon, 0, 1.6, 2.5); }
        parts.emit(m.p.x, m.p.y + 0.7, m.p.z, m.vx * 0.98, m.k.vy * 0.5, m.vz * 0.98, 0.35, 0.5, 1.9, YELLOW, 0.9, SHAPE.ring, 0.2, 0.1, 0, -1e6, 0, 1); break;
      case 'bump': case 'wall': {
        const p = clamp((ev.power || 4) / 14, 0.25, 1), wall = ev.type === 'wall', y = Math.max((ev.y ?? m.p.y) + (wall ? 0.6 : 0.95), m.floor + 0.3);
        burst(m, ev.x, y, ev.z, 5 + 11 * p, 3 + 4 * p, 0.05 + 0.03 * p, wall ? 0xffa42e : YELLOW, 1.1, 0.6);
        parts.emit(ev.x, y, ev.z, m.vx * 0.8, 0, m.vz * 0.8, 0.18, 0.35 + 0.65 * p, 0.12, WHITE, 1, SHAPE.star, 0.2, 0.1);
        if (wall) for (let i = count(4 * p + 1); i--;) puff(m, ev.x, y, ev.z, m.vx * 0.4 + rnd(-1.5, 1.5), rnd(0.2, 1.4), m.vz * 0.4 + rnd(-1.5, 1.5), 0.5, 0.2, 0.6, 0xe9e2d6, 0.6);
        break;
      }
      case 'spin': burst(m, m.p.x, m.p.y + 0.6, m.p.z, 14, 5, 0.07, YELLOW, 1, 0.4); dustRing(m, 10, 2.6, 0.7, 0xf0eee9, 0.6); break;
      case 'respawn': dustRing(m, 10, 2, 0.7, 0xffffff, 0.7); ring(m, 2.2, 0x35b6ff); break;
      case 'stall': at(m, 0, m.ey, m.ez); for (let i = count(9); i--;) puff(m, v.x, v.y, v.z, rnd(-0.8, 0.8) + m.back.x, rnd(0.6, 1.8), rnd(-0.8, 0.8) + m.back.z, rnd(0.7, 1.1), 0.2, rnd(0.5, 0.8), 0x59606e, 0.7); break;
    }
  }

  function ground(m, k) {
    let h = 0;
    if (k.grounded) { m.up.set(0, 1, 0).applyQuaternion(m.q); m.floor = m.p.y; m.rx = m.right.x; m.ry = m.right.y; m.rz = m.right.z; m.bx = m.back.x; m.by = m.back.y; m.bz = m.back.z; } else {
      // In the air: read the ground below, level with its slope
      const g = env.ground(m.p.x, m.p.z, k.hint), s = Math.sin(k.heading), c = Math.cos(k.heading), a = env.ground(m.p.x + s, m.p.z + c, g.i).y - g.y, b = env.ground(m.p.x + c, m.p.z - s, g.i).y - g.y;
      m.floor = Math.min(g.y, m.p.y); h = m.p.y - m.floor; m.rx = c; m.ry = clamp(b, -0.5, 0.5); m.rz = -s; m.bx = s; m.by = clamp(a, -0.5, 0.5); m.bz = c;
    }
    const f = 1 / (1 + h * 0.55), w = (m.hw + 0.23) * f, l = (m.len / 2 + 0.27) * f, y = m.floor + 0.03;
    decals.add(0, m.p.x, y, m.p.z, m.rx * w, m.ry * w, m.rz * w, m.bx * l, m.by * l, m.bz * l, 0x0b1022, 0.62 * f);
    if (k.drift.on && k.drift.level > 1 && k.grounded) {
      const s = (k.drift.level === 3 ? 2 + 0.35 * Math.sin(time * 26 + m.seed) : 1.4), o = m.wz + 0.35;
      decals.add(1, m.p.x + m.bx * o, y + m.by * o, m.p.z + m.bz * o, m.rx * s, m.ry * s, m.rz * s, m.bx * s, m.by * s, m.bz * s, LEVEL[k.drift.level - 1], k.drift.level === 3 ? 0.75 : 0.5);
    } else if (m.flame > 0.1) { const s = 1.5, o = m.ez + 0.65; decals.add(1, m.p.x + m.bx * o, y + m.by * o, m.p.z + m.bz * o, m.rx * s, m.ry * s, m.rz * s, m.bx * s, m.by * s, m.bz * s, m.tint, 0.55 * m.flame); }
    if (m.ring < 1) { const s = m.ringSize * (0.35 + 0.65 * (1 - (1 - m.ring) ** 2)); decals.add(2, m.p.x, y, m.p.z, m.rx * s, m.ry * s, m.rz * s, m.bx * s, m.by * s, m.bz * s, m.ringColor, 0.85 * (1 - m.ring), m.ring); }
  }

  return {
    update(dt, state, views, events, localId) {
      dt = clamp(dt, 0, 0.1); time += dt;
      if (!eyes) looks[0].id = localId;
      if (dt > 0) for (const { camera: { position: cp }, last, vel } of looks) { if (last.distanceToSquared(cp) < 400) vel.copy(cp).sub(last).divideScalar(Math.max(dt, STEP / 2)).clampLength(0, 60); else vel.set(0, 0, 0); last.copy(cp); }
      own?.begin(time); parts.begin(time); skids.begin(time); decals.begin(); flames.begin(time);

      for (const l of looks) l.want = 0;
      for (const k of state.karts) {
        const m = memory(k), view = views?.get?.(k.id), p = view?.position ?? k.position; m.k = k; m.look = view?.boost ?? null; fit(m, view?.model?.rig); m.p.set(p.x, p.y, p.z);
        const q = view?.group?.quaternion ?? k.quaternion; m.q.copy(q ? q0.set(q.x, q.y, q.z, q.w) : q0.setFromAxisAngle(v.set(0, 1, 0), k.heading));
        m.right.set(1, 0, 0).applyQuaternion(m.q); m.back.set(0, 0, 1).applyQuaternion(m.q);
        m.vx = -Math.sin(k.travel) * k.speed + (k.push?.x || 0); m.vz = -Math.cos(k.travel) * k.speed + (k.push?.z || 0);
        m.near = looks.some(l => m.p.distanceToSquared(l.camera.position) < FAR * FAR); m.ring = Math.min(1, m.ring + dt / 0.42);
        ground(m, k);
        const down = k.grounded && k.respawn <= 0;
        if (m.near) { if (k.drift.on && down) driftSparks(m, k, dt); offRoad(m, k, dt); dizzy(m, k); }
        boostTrail(m, k, dt); if (m.look && m.near) own.frame(m, dt);
        // Rubber: drifting, spinning or braking hard, on anything paved
        const paved = k.surface === 'road' || k.surface === 'shoulder' || !k.surface, slide = down && paved && (k.drift.on || k.spin > 0) && Math.abs(k.speed) > 3;
        for (let i = 0; i < 2; i++) { at(m, (i ? 1 : -1) * m.wx, 0.022, m.wz); skids.draw(m.wheels[i], slide, v.x, v.y, v.z, 0.15, k.drift.on ? 0.62 : 0.5, k.drift.on ? HOT[k.drift.level] : 0); }
        if (k.boost.time > 0 && k.spin <= 0 && !still.matches) for (const l of looks) if (l.id === k.id) { l.want = clamp((k.boost.mult - 1) / 0.36, 0.55, 1); l.tint = m.tint; }
      }
      for (const ev of events) happened(ev);
      for (const k of state.karts) { const m = mem.get(k.id); m.air = k.grounded ? 0 : Math.max(m.air + dt, k.airTime || 0); }
      for (const l of looks) l.rush += (l.want - l.rush) * (1 - Math.exp(-(l.want > l.rush ? 12 : 4) * dt)); if (!eyes) view(0);
      parts.end(); skids.end(); decals.end(); flames.end();
    },
    view, still: v => { parts.uniforms.uGo?.value.copy(v); own?.ribbons.uniforms.uGo.value.copy(v); parts.uniforms.uCamVel.value.copy(v); }, // the karts are shown standing: everything they leave behind moves away with this speed instead
    dispose() { for (const o of [parts, skids, decals, flames, lines, own]) o?.dispose(); mem.clear(); },
  };
}
