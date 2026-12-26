// The other people of a bomb round (and my own body once the camera has left my head): toys from cast/, a ring in their colour at their feet, the bomb in their hand, the loser flying away.
// createPeople({ root, make, quality, floor(x, y, z), fx, say }) -> { list, get(id), add(state, me), drop(id), cars(list, dt), draw(p, dt, o), launch(p, from, dir), clear(), dispose() }
import * as THREE from 'three';
import { T } from '../lang/index.js';
import { COLORS } from '../../shared/config.js';
import { BF, BODY } from '../../shared/bomb/config.js';
const damp = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt), css = n => '#' + (n ?? 0xa7a9bd).toString(16).padStart(6, '0'), clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function createPeople({ root, make, quality, floor, fx, say }) {
  const list = new Map(), ringG = new THREE.RingGeometry(0.4, 0.5, quality === 'low' ? 24 : 40).rotateX(-Math.PI / 2), discG = new THREE.CircleGeometry(0.42, quality === 'low' ? 20 : 32).rotateX(-Math.PI / 2);
  function add(s, mine) {
    let p = list.get(s.id); if (p) return p; const color = COLORS[s.color] ?? 0xa7a9bd, toy = make('createToy', s.char ?? 0, { look: s.look ?? null, quality });
    const m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), dm = m.clone(), ring = new THREE.Group(), a = new THREE.Mesh(ringG, m), b = new THREE.Mesh(discG, dm); dm.opacity = 0.16; ring.add(a, b); a.renderOrder = b.renderOrder = 1;
    p = { id: s.id, me: mine, name: (s.bot ? T(s.name) : s.name) || T('لاعب'), color, css: css(color), char: s.char ?? 0, look: s.look ?? null, bot: !!s.bot, watch: !!s.watch, out: !!s.out, stars: s.stars || 0, toy, ring, ringM: m, discM: dm, seen: false, here: false, x: 0, y: 0, z: 0, h: 0, v: 0, px: 0, py: 0, pz: 0, vx: 0, vy: 0, vz: 0, flags: 0, holds: false, stunTill: -1e9, throwN: 0, climbT: 0, stepD: 0, dust: 0, gapD: 99, fly: null, hidden: false, clear: false, sx: 0, sy: 0, sh: 0,
      anim: { speed: 0, forward: 0, side: 0, vy: 0, air: false, slide: false, climb: false, carry: false, reach: 0, throwing: 0, stunned: false, scared: false, win: false, lost: false, pitch: 0, land: 0 } };
    toy.root.visible = ring.visible = false; root.add(toy.root, ring); list.set(s.id, p); return p;
  }
  function drop(id) { const p = list.get(id); if (!p) return; list.delete(id); p.toy.root.removeFromParent(); p.ring.removeFromParent(); p.ringM.dispose(); p.discM.dispose(); p.toy.dispose?.(); }
  // where the packets say they are
  function cars(l, dt) {
    for (const p of list.values()) p.here = false;
    for (let i = 0; i < l.length; i++) { const c = l[i], p = list.get(c.id); if (!p || p.me) continue; p.here = true; p.x = c.x; p.y = c.y; p.z = c.z; p.h = c.h; p.v = c.v || 0;
      if (!p.seen || Math.hypot(p.x - p.px, p.z - p.pz) > 3) { p.vx = p.vy = p.vz = 0; p.seen = true; } else if (dt > 0) { p.vx = damp(p.vx, (p.x - p.px) / dt, 14, dt); p.vz = damp(p.vz, (p.z - p.pz) / dt, 14, dt); p.vy = damp(p.vy, (p.y - p.py) / dt, 18, dt); }
      p.px = p.x; p.py = p.y; p.pz = p.z; const was = p.flags; p.flags = c.flags; p.off = !!c.offline; signs(p, was, dt); }
    for (const p of list.values()) if (!p.here && !p.me && !p.fly) { p.seen = false; p.toy.root.visible = p.ring.visible = false; }
  }
  // what their moves leave behind: dust, steps, the puff of a tyre
  function signs(p, was, dt) {
    const f = p.flags, d = Math.hypot(p.vx, p.vz); p.anim.land = 0; if (p.out || p.hidden) return;
    if (was & BF.AIR && !(f & BF.AIR)) { p.anim.land = Math.max(1, -p.vy); if (p.gapD < 22) { fx.land(p.x, p.y, p.z, Math.min(1, p.anim.land / 12)); say('land', p, 0.5); } }
    if (!(was & BF.AIR) && f & BF.AIR && !(f & BF.BOUNCE) && p.vy > 1 && p.gapD < 14) say('jump', p, 0.35);
    if (!(was & BF.BOUNCE) && f & BF.BOUNCE && p.vy > 1.5) fx.spring(p.x, p.y, p.z);
    if (f & BF.SLIDE && !(f & BF.AIR) && d > 3) { if ((p.dust -= dt) <= 0) { p.dust = 0.07; fx.dust(p.x, p.y, p.z, p.vx, p.vz, 0.7); } }
    else if (!(f & (BF.AIR | BF.CLIMB)) && p.gapD < 13) { p.stepD += d * dt; if (p.stepD > (p.holds ? 1.9 : 2.2)) { p.stepD = 0; say('step', p, p.holds ? 0.75 : 0.4); } }
  }
  // o: { t (race time), scared, reach, win, lost, show }
  function draw(p, dt, o) {
    const a = p.anim, r = p.toy.root, sy = -Math.sin(p.h), cy = -Math.cos(p.h); a.speed = Math.hypot(p.vx, p.vz); a.forward = p.vx * sy + p.vz * cy; a.side = p.vx * -cy + p.vz * sy; a.vy = p.vy; a.pitch = p.v; a.air = !!(p.flags & BF.AIR); a.slide = !!(p.flags & BF.SLIDE); if (p.flags & BF.CLIMB) p.climbT = Math.min(1, p.climbT + dt / 0.34); else p.climbT = 0; a.climb = p.flags & BF.CLIMB ? p.climbT : false;
    a.carry = p.holds; a.reach = damp(a.reach, o.reach || 0, 12, dt); a.throwing = p.throwN; a.stunned = o.t < p.stunTill; a.scared = !!o.scared; a.win = !!o.win; a.lost = !!o.lost; const show = o.show !== false && !(p.watch && !p.fly);
    r.visible = show; if (show) { r.position.set(p.x, p.y, p.z); r.rotation.set(0, p.h, 0); r.scale.setScalar(1); }
    if (p.fly) soar(p, dt); if (show) p.toy.update(dt, a);
    const g = show && !p.fly && !p.hidden ? floor(p.x, p.y, p.z) : 0, up = p.y - g; p.ring.visible = show && !p.fly && !p.hidden && !p.me && up < 6; if (p.ring.visible) { const beat = p.holds ? 1 + 0.16 * Math.sin(o.t * 0.012) : 1; p.ring.position.set(p.x, g + 0.03, p.z); p.ring.scale.setScalar(beat * (p.holds ? 1.25 : 1) * (1 - clamp(up, 0, 4) * 0.13)); }
  }
  // the bang throws the loser into the sky, turning, smaller and smaller, until one last twinkle. to = where that is, dur in seconds
  function launch(p, x, y, z, tx, ty, tz, dur = 3, again = false) { p.fly = { t: 0, x, y, z, tx, ty, tz, dur, puff: 0, gone: false, again }; }
  function soar(p, dt) {
    const f = p.fly, r = p.toy.root; f.t += dt; const u = Math.min(1, f.t / f.dur), k = 1 - (1 - u) ** 2.1; p.x = f.x + (f.tx - f.x) * k; p.z = f.z + (f.tz - f.z) * k; p.y = f.y + (f.ty - f.y) * (1 - (1 - u) ** 2.7); r.position.set(p.x, p.y, p.z); r.rotation.set(f.t * 6.5, p.h + f.t * 3.2, Math.sin(f.t * 5) * 0.8); r.scale.setScalar(Math.max(0.001, 1 - u * u * 0.3));
    if (u < 1) { if ((f.puff -= dt) <= 0) { f.puff = 0.04; fx.tail(p.x, p.y, p.z, p.color, u); } } else if (!f.gone) { f.gone = true; if (r.visible || f.again) { fx.twinkle(p.x, p.y, p.z); say('star', null, 0.6); } } if (f.gone) r.visible = false;
  }
  return { list, get: id => list.get(id), add, drop, cars, draw, launch, clear() { for (const id of [...list.keys()]) drop(id); }, dispose() { this.clear(); ringG.dispose(); discG.dispose(); } };
}
export const bodyTop = p => (p.flags & BF.SLIDE ? BODY.low : BODY.height);
