// Skins that do something of their own: a weapon's way of knocking somebody out (ko.js for the war, ko-paint.js for the paint mode) and a car's own boost (boost.js), and how the stand shows them.
//   await loadEffects(); hasEffect('gun', 5, 3); effectName('gun')
//   const demo = createDemo({ stage, room, quality }); demo.play(model) with a model of pose.js; demo.update(dt) every frame; demo.stop()
//   while demo.on its owner uses demo.size (how big the shown model is, 0..1), demo.yaw (where it turns to, or null), demo.view (what the camera should see, or null) and demo.dark
// A file that is not there, or one that fails, means only that nothing has an effect.
import * as THREE from 'three';
import { T } from '../lang/index.js';
import { KINDS } from '../../shared/skins/index.js';
import { TEAMS } from '../../shared/paint/config.js';
import { loadModel } from './pose.js';
import { sound } from './sound.js';
const FILES = import.meta.glob(['./ko.js', './ko-paint.js', './boost.js']);
const KIND = {
  gun: { file: './ko.js', has: (m, of, n) => m.hasKo('gun', of, n), make: (m, g, o) => m.createKo(g, o), ready: (o, of, n) => o.ready?.('gun', of, n), yaw: y => y, victim: 'hero' },
  arm: { file: './ko-paint.js', has: (m, of, n) => m.hasSplat(of, n), make: (m, g, o) => m.createSplat(g, o), ready: (o, of, n) => o.warm?.(of, n), yaw: y => y - Math.PI, // its front is +Z
   victim: 'painter' },
  racer: { file: './boost.js', has: (m, of, n) => m.boostOf(of, n), make: (m, g, o) => m.createBoostShow(g, o), ready() {} },
};
const got = {}; let job = null;
export const loadEffects = () => (job ||= Promise.all([...new Set(Object.values(KIND).map(k => k.file))].map(f => FILES[f]?.().then(m => { got[f] = m; }, e => console.warn(e)))));
export function hasEffect(kind, of, n) { const k = KIND[kind], m = k && n && got[k.file]; try { return !!m && !!k.has(m, of, n); } catch { return false; } }
export const effectName = kind => (kind === 'racer' ? T('بوست خاص') : T('حركة خاصة'));

const clamp = v => Math.max(0, Math.min(1, v)), back = k => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2, soft = k => k * k * (3 - 2 * k), PERSON = { tall: 3.45, wide: 4.1, mid: 1.25 }, BOOST = 2;
export function createDemo({ stage, room, quality }) {
  let on = false, no = 0, t = 0, step = '', model = null, dummy = null, show = null, from = null, long = 0, hit = 0, tier = 0xffffff, fx = null, spun = 0, onEnd = null, base = 0, wide = null; const shows = {};
  const go = s => { step = s; t = 0; };
  // the effects are written in the metres of the game, the stand is a little bigger: their group sits where the person's or the kart's own does
  const showOf = kind => { const k = KIND[kind]; if (!shows[kind]) { const g = new THREE.Group(); shows[kind] = { g, o: k.make(got[k.file], g, { quality }) }; } return shows[kind]; };
  const seconds = (r, or) => { const s = typeof r === 'number' ? r : r?.seconds ?? got[KIND[model.kind].file].SECONDS; return Number.isFinite(s) ? Math.max(0.3, Math.min(5, s)) : or; };
  const safely = f => { try { return f(); } catch (e) { console.warn(e); return undefined; } };
  const settle = () => { if (model?.kind === 'racer') { model.inner.position.z = base; model.inner.rotation.x = 0; model.group.position.x = 0; } };
  function clear() { settle(); if (fx) { safely(() => fx.o.clear()); fx.g.removeFromParent(); } fx = null; dummy?.dispose(); dummy = null; }
  function end() { const f = onEnd; no++; clear(); on = false; step = ''; model = null; onEnd = null; f?.(); }
  async function victim(kind) {
    const mine = no, who = (model.of * 5 + model.n + 1) % KINDS[kind].count; let m = null; try { m = await loadModel({ stage, room, quality }, kind, who, 0, { team: 1 }); } catch (e) { console.warn(e); } if (mine !== no) return m?.dispose(); if (!m) return end();
    m.group.rotation.y = 0; m.group.scale.setScalar(1e-3); room.holder.add(m.group); dummy = m; m.inner.add(fx.g); if (step === 'wait') go('come');
  }
  const api = {
    get on() { return on; }, get step() { return step; }, get kind() { return model?.kind; }, get dummy() { return dummy; },
    get size() { return !on || model.kind === 'racer' ? 1 : step === 'away' ? 1 - soft(clamp(t / 0.24)) : step === 'back' ? Math.max(0, room.calm ? 1 : back(clamp(t / 0.34))) : 0; },
    get yaw() { return on && model.kind === 'racer' && step !== 'back' ? 0.92 : null; }, get view() { return !on || step === 'back' ? null : model.kind === 'racer' ? wide : PERSON; }, get dark() { return !on || step === 'back' ? 0 : step === 'run' ? 0.5 : 0.25; },
    play(m, { color = 0xffffff, done = null } = {}) {
      if (on) api.stop(); if (!m || !hasEffect(m.kind, m.of, m.n)) return false; const s = safely(() => showOf(m.kind)); if (!s) return false; no++; on = true; model = m; fx = s; tier = color; onEnd = done; hit = 0; sound.play('whoosh', { vol: 0.7 });
      if (m.kind === 'racer') { wide = { tall: m.tall * 1.2, wide: 4.3, mid: m.mid }; m.inner.add(fx.g); base = m.inner.position.z; spun = 0; go('turn'); } else { safely(() => KIND[m.kind].ready(s.o, m.of, m.n)); go('away'); victim(KIND[m.kind].victim); } return true;
    },
    // the model is back at once, nothing is told
    stop() { if (!on) return; onEnd = null; end(); },
    update(dt) {
      if (!on) return; t += dt; const c = dummy;
      if (step === 'away' && t > 0.24) go(c ? 'come' : 'wait');
      else if (step === 'come') { // walks onto the stand, looks at us, and there it comes
        const k = clamp(t / 0.62), w = k < 1; c.group.scale.setScalar(Math.max(1e-3, clamp(t / 0.16))); c.raw.root.position.x = room.calm ? 0 : -1.15 * (1 - k); c.raw.root.rotation.y = w && !room.calm ? -Math.PI / 2 : Math.PI + 0.28 + (Math.PI / 2 - 0.28) * Math.max(0, 1 - (t - 0.62) / 0.16); c.update(dt, w && !room.calm ? { speed: 2.6, forward: 1 } : { cheer: t > 0.8 });
        if (!hit && t > 1.32) { hit = 1; room.burst('spark', { n: 1, x: 0, y: 1.1, speed: 0, size: 0.1, life: 0.1, light: 1, color: [tier] }); for (let i = 0; i < 9; i++) room.fly.add({ kind: 4, x: 1.9 + i * 0.09, y: 1.5 + i * 0.02, z: 2.6 + i * 0.12, vx: 0, vy: 0, vz: 0, size: 0.34 - i * 0.026, life: 0.2, light: 1, color: i < 3 ? 0xffffff : tier, to: [0, 1.15, 0.2], drag: 0 }); }
        if (t > 1.5) { room.shake(0.45); sound.play('burst', { vol: 0.4, rate: 1.35 }); const y = Math.PI + 0.28; long = seconds(safely(() => fx.o.play({ kind: model.kind, of: model.of, n: model.n, x: 0, y: 0, z: 0, yaw: KIND[model.kind].yaw(y), color: model.kind === 'arm' ? TEAMS[0].color : tier, ch: c.raw.who, victim: c.raw.who })), 1.8); go('run'); }
      } else if (step === 'run' && model.kind !== 'racer') { c.update(dt, { out: true }); safely(() => fx.o.update(dt)); if (t > long) c.group.scale.setScalar(Math.max(1e-3, 1 - (t - long) / 0.2)); if (t > long + 0.2) { clear(); go('back'); room.wave(); sound.play('whoosh', { vol: 0.5, rate: 1.2 }); } }
      else if (step === 'turn') { model.group.position.x = -0.5 * soft(clamp(t / 0.55)); spun += (15 - spun) * Math.min(1, dt * 5); model.raw.kart?.roll(spun * dt); if (t > 0.55) { long = seconds(safely(() => fx.o.play(model.raw, model.of, model.n, BOOST)), BOOST); room.shake(0.5); sound.play('burst', { vol: 0.35, rate: 0.8 }); go('run'); } }
      else if (step === 'run') { spun += ((t < long ? 26 : 0) - spun) * Math.min(1, dt * (t < long ? 4 : 2.5)); model.raw.kart?.roll(spun * dt); if (!room.calm) { const a = clamp(t / 0.15) * clamp((long - t) / 0.3); room.shake(0.16 * a); model.inner.position.z = base - 0.24 * a; model.inner.rotation.x = 0.035 * a + Math.sin(t * 57) * 0.004 * a; } safely(() => fx.o.update(dt)); if (t > long + 1.1) { clear(); model.group.position.x = -0.5; go('back'); } } // the last sparks may fall
      else if (step === 'back' && t > 0.36) end();
      if (step === 'back' && model?.kind === 'racer') { model.group.position.x = -0.5 * (1 - soft(clamp(t / 0.36))); spun *= Math.exp(-dt * 6); model.raw.kart?.roll(spun * dt); }
    },
    dispose() { api.stop(); for (const s of Object.values(shows)) safely(() => s.o.dispose()); },
  };
  return api;
}
