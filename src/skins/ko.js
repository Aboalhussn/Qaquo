// What a royal or legendary skin does to somebody it puts out. Only looks: the rules, the time until somebody is back and everybody who still plays stay as they are.
//   hasKo('gun', of, n) -> is there an effect
//   const ko = createKo(group, { quality }); ko.play({ kind: 'gun', of, n, x, y, z, yaw, ch, floor }) -> seconds; ko.update(dt) every frame, after the update of the people; ko.clearView(eye, alive, dt) in a match
// yaw: the front (-Z) of the effect, best towards the one who did it. ch: the character of the victim (createCharacter); the effect moves and dresses it, hides it at the end and
// gives it back 2.6 s after the start, or at once with free(ch). floor: height of the ground under somebody who was in the air. color is not used: the coat of the skin counts.
// ready(kind, of, n) builds the shapes beforehand and warm(renderer, camera, scene, chs) the shaders, so nothing jerks at the first knock-out.
// An act (ko/acts-*.js) is { len, make(kit), start(e), step(e, t, dt) }; everything it draws is one mesh plus the shared bits (ko/bits.js). See src/skins.md.
import * as THREE from 'three';
import { skinPictures } from '../battle/arms/skins/index.js';
import { Kit, TAU, clamp } from './ko/kit.js';
import { blank, bodyMaterial, bodyUniforms, propMaterial } from './ko/shade.js';
import { createBits, BIT } from './ko/bits.js';
import { ACTS as A } from './ko/acts-a.js';
import { ACTS as B } from './ko/acts-b.js';
const ACTS = { ...A, ...B }, BACK = 2.6; // 'gun-0-2': act
const key = (kind, of, n) => `${kind}-${of}-${n}`;
export const hasKo = (kind, of, n) => key(kind, of, n) in ACTS;
const geos = new Map(), M = new THREE.Matrix4(), V = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler(), Z = new THREE.Vector3(); let none = null;
function shape(k, high) { const id = k + high; if (!geos.has(id)) { const kit = new Kit(high); ACTS[k].make?.(kit); geos.set(id, kit.done()); } return geos.get(id); }

export function createKo(parent, { quality = 'high' } = {}) {
  const high = quality !== 'low', rich = quality === 'low' ? 0.45 : quality === 'medium' ? 0.75 : 1, calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion:reduce)').matches, root = new THREE.Group(), bits = createBits(high ? 900 : 360), kept = new Map(); root.name = 'ko'; root.add(bits.mesh); parent.add(root); none ||= blank();
  let seed = 9; const R = (a = 0, b = 1) => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return a + (b - a) * ((seed >>> 0) / 4294967296); };
  const slots = Array.from({ length: high ? 4 : 3 }, () => { const mat = propMaterial(), mesh = new THREE.Mesh(new THREE.BufferGeometry(), mat), box = new THREE.Group(); mesh.frustumCulled = false; mesh.renderOrder = 4; box.visible = false; box.add(mesh); root.add(box); return hand({ box, mesh, mat, P: mat.userData.u.uP.value, u: bodyUniforms(), on: false, t: 0, b: {} }); });

  // ---- what an act can do; places are its own: front -Z, the feet of the victim at 0
  function hand(e) {
    const { P, u } = e; e.high = high; e.R = R; e.pick = l => l[Math.min(l.length - 1, (R() * l.length) | 0)];
    // a part stands at x y z, turned rx ry rz, sized s (number or [x, y, z]); a: how much of it is there, f: how it flashes, to, from: the stretch of a ribbon that is drawn
    e.put = (i, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1, a = 1, f = 0, to = 1, from = 0 } = {}) => { M.compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), typeof s === 'number' ? Z.set(s, s, s) : Z.set(s[0], s[1], s[2])).toArray(P, i * 16); const o = i * 16; P[o + 3] = s === 0 ? 0 : a; P[o + 7] = f; P[o + 11] = to >= 1 ? 2 : to; P[o + 15] = from <= 0 ? -1 : from; };
    e.no = (...l) => { for (const i of l) P[i * 16 + 3] = 0; };
    // how many bits of `n` a second come in this frame
    e.few = n => { const q = n * rich * e.dt + (e.rest || 0), c = q | 0; e.rest = q - c; return c; }; e.many = n => Math.max(1, Math.round(n * rich)); e.at = t => e.t >= t && e.t - e.dt < t;
    e.bit = (cell, x, y, z, vx, vy, vz, size, c, life, { g = 0, d = 1, turn = R(0, TAU), spin = 0, add = 0, kind = 0, ex = 1, late = 0 } = {}) => bits.put(BIT[cell], e.ox + x * e.cy + z * e.sy, e.oy + y, e.oz - x * e.sy + z * e.cy, vx * e.cy + vz * e.sy, vy, -vx * e.sy + vz * e.cy, size, c, life, g, d, turn, spin, add, kind, ex, late);
    // round the middle: r how far, dr how fast that grows, w turns (radians a second), up how fast it climbs
    e.whirl = (cell, r, y, w, up, size, c, life, { dr = 0, g = 0, a = R(0, TAU), spin = 0, add = 0, flutter = false, late = 0 } = {}) => bits.put(BIT[cell], e.ox, e.oy + y, e.oz, r, dr, w, size, c, life, g, 1, a, spin, add, flutter ? 4 : 3, up, late);
    e.flat = (cell, size, c, life, { x = 0, z = 0, y = 0.05, to = 3, add = 1, spin = 0, late = 0 } = {}) => e.bit(cell, x, y, z, 0, 0, 0, size, c, life, { kind: 2, ex: to, add, spin, late });
    e.burst = (cell, n, y, speed, size, colors, life, o = {}) => { for (let i = 0, m = e.many(n); i < m; i++) { const a = (i + R()) / m * TAU, up = R(-0.3, 1), q = speed * R(0.45, 1); e.bit(cell, Math.sin(a) * 0.15, y + R(-0.4, 0.4) * (o.tall ?? 1), Math.cos(a) * 0.15, Math.sin(a) * q, up * q * 0.8 + (o.up || 0), Math.cos(a) * q, size * R(0.6, 1.2), e.pick(colors), life * R(0.6, 1), { spin: R(-6, 6), d: 2, ...o }); } };
    // the coat over the body
    e.coat = ({ t = -1, c = 0xffffff, w = t < 0 ? 0 : 1, k = 4, lit = 0, metal = 0, rim = 0, sharp = 2, edge = 0xffffff, line = 0, dir = 1, glow = 0, keep = 0 }) => { const q = new THREE.Color(c); u.kA.value.set(dir > 0 ? -1 : 9, dir, line, t); u.kC.value.set(q.r, q.g, q.b, w); q.set(rim); u.kE.value.set(q.r, q.g, q.b, sharp); u.kG.value.z = metal; u.kG.value.w = k; q.set(edge); u.kL.value.set(q.r, q.g, q.b, lit); u.kV.value.set(0, glow, keep, 0); };
    e.cover = v => { u.kA.value.x = u.kA.value.y > 0 ? -0.15 + 2.2 * v : 2.05 - 2.2 * v; }; e.gone = (v, dir = u.kG.value.y) => { u.kG.value.x = v; u.kG.value.y = dir; if (e.ch) { e.ch.parts.mesh.visible = v < 1; e.ch.parts.mesh.castShadow = v < 0.4; } }; e.swell = v => { u.kV.value.x = v; }; e.glow = v => { u.kV.value.y = v; }; e.u = u;
    e.pose = s => e.ch?.act(s ? { bare: true, ...s } : { bare: true }); e.stop = () => { if (e.ch) { e.ch.act({ hold: true }); e.ch.parts.stars.visible = false; } };
    return e;
  }
  function body(e) { const c = e.ch, b = e.b; if (!c) return; const at = c.root.position, own = c.root.parent === parent; if (own && e.t < 0.35) { e.ox = at.x; e.oz = at.z; e.box.position.set(e.ox, e.oy, e.oz); } // somebody far away still slides to the place where they were hit
    const { body, scale } = c.parts, a = e.yaw - c.root.rotation.y, s = typeof b.s === 'number' ? [b.s, b.s, b.s] : b.s; body.position.set(b.x * Math.cos(a) + b.z * Math.sin(a), b.y + e.oy + e.fall * (1 - Math.min(1, e.t / 0.2) ** 2) - (own ? at.y : e.y0), b.z * Math.cos(a) - b.x * Math.sin(a)); body.rotation.set(b.rx, b.ry, b.rz); body.scale.set(Math.max(1e-3, s[0]) * scale, Math.max(1e-3, s[1]) * scale, Math.max(1e-3, s[2]) * scale); }
  function free(ch) { const k = kept.get(ch); if (!k) return; kept.delete(ch); for (const e of slots) if (e.ch === ch) { e.ch = null; end(e); } const { mesh, body, ring, scale } = ch.parts; mesh.material = k.mat; mesh.visible = true; mesh.castShadow = k.shadow; if (ring) ring.visible = true; body.position.set(0, 0, 0); body.rotation.set(0, 0, 0); body.scale.setScalar(scale); ch.act(null); }
  function end(e) { if (!e.on) return; e.on = false; e.box.visible = false; if (e.ch) e.ch.parts.mesh.visible = false; e.ch = null; }
  const pictures = k => { const [, of, n] = k.split('-'); return skinPictures(+of, +n, high) || none; };
  // without the big movements: the coat comes, a few bits, and the person fades
  const quiet = { len: 1.1, step(e, t) { e.cover(clamp(t / 0.35)); e.gone(clamp((t - 0.5) / 0.55), 0); if (e.at(0.5)) e.burst('dot', 10, 1, 0.7, 0.07, [0xffffff, 0xffe9b0], 0.8, { add: 1 }); } };

  const api = {
    play({ kind = 'gun', of, n, x = 0, y = 0, z = 0, yaw = 0, ch = null, floor = y }) {
      const k = key(kind, of, n), act = ACTS[k]; if (!act) return 0; if (ch) free(ch); let e = slots.find(q => !q.on); if (!e) { e = slots.reduce((a, b) => (a.t > b.t ? a : b)); end(e); }
      const fall = y - floor > 0.04 && y - floor < 5 ? y - floor : 0, u = e.u, art = pictures(k); Object.assign(e, { on: true, t: 0, dt: 0, rest: 0, act: calm ? quiet : act, ch, yaw, fall, ox: x, oy: y - fall, oz: z, y0: y, cy: Math.cos(yaw), sy: Math.sin(yaw), H: ch?.height ?? 1.75, m: {} }); Object.assign(e.b, { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, s: 1 });
      e.box.position.set(x, y - fall, z); e.box.rotation.y = yaw; e.box.visible = true; e.mesh.geometry = shape(k, high); e.mesh.visible = !calm && !!act.make; e.mat.userData.u.uArt.value = u.uArt.value = art; e.P.fill(0); e.mat.userData.u.uSee.value = 1; u.kG.value.set(0, 1, 0, 4); e.coat({});
      if (ch) { const { mesh, ring, stars } = ch.parts; kept.set(ch, { mat: mesh.material, shadow: mesh.castShadow, left: BACK }); mesh.material = bodyMaterial(mesh.material, u); mesh.visible = true; if (ring) ring.visible = false; stars.visible = false; e.pose(null); }
      act.start?.(e); e.act.step(e, 0, 0); body(e); return e.act.len;
    },
    update(dt) {
      for (const e of slots) if (e.on) { e.dt = dt; e.t += dt; if (e.t >= e.act.len) { end(e); continue; } e.act.step(e, e.t, dt); body(e); }
      for (const [ch, k] of kept) if ((k.left -= dt) <= 0) free(ch); bits.tick(dt);
    },
    // Nobody who still plays may hide behind an effect: with one of `alive` (their feet) behind it, seen from `eye`, it turns to glass
    clearView(eye, alive, dt) { for (const e of slots) if (e.on) { const x = e.ox - eye.x, z = e.oz - eye.z, d = Math.hypot(x, z) || 1; let hid = false; for (const p of alive) { const a = p.x - eye.x, b = p.z - eye.z, far = (a * x + b * z) / d; if (far > d && Math.abs(a * z - b * x) / d * (d / far) < 1.35) { hid = true; break; } } const u = e.mat.userData.u.uSee; u.value += ((hid ? 0.38 : 1) - u.value) * Math.min(1, dt * 14); } },
    free, ready(kind, of, n, renderer = null) { const k = key(kind, of, n); if (ACTS[k]) { shape(k, high); renderer?.initTexture(pictures(k)); } }, // renderer: the pictures go to the card now, not at the first knock-out
    warm(renderer, camera, scene, chs = []) { // shaders and pictures reach the graphics card before they are needed
      const e = slots[0], was = [e.box.visible, bits.mesh.visible], put = []; e.box.visible = bits.mesh.visible = true; if (!e.on) { const g = [...geos.values()][0]; if (g) e.mesh.geometry = g; e.mat.userData.u.uArt.value ||= none; } e.u.uArt.value ||= none; for (const ch of chs) if (!kept.has(ch)) { const m = ch.parts.mesh; put.push([m, m.material]); m.material = bodyMaterial(m.material, e.u); }
      const done = Promise.all([root, ...put.map(q => q[0])].map(o => renderer.compileAsync(o, camera, scene).catch(() => {}))); [e.box.visible, bits.mesh.visible] = was; for (const [m, q] of put) m.material = q; return done;
    },
    clear() { for (const ch of [...kept.keys()]) free(ch); for (const e of slots) end(e); bits.clear(); },
    dispose() { api.clear(); root.removeFromParent(); bits.dispose(); for (const e of slots) e.mat.dispose(); },
    get live() { return slots.filter(e => e.on).length; }, info: (kind, of, n) => shape(key(kind, of, n), high).index.count / 3,
  };
  return api;
}
