// Opening a chest, the big moment: it falls in, waits for a press, shakes harder and harder with light in its gaps, bursts, and gives its prizes one by one.
//   const o = createOpening({ stage, room, wallet, quality, parent, demo, onWear, onEnd }); o.run('reed'); o.update(dt) every frame while o.on; o.back() like the skip button; o.redraw() after a change of language
// wallet.open() has already drawn and saved the prizes before anything moves, so whatever happens on the way (skip, back, a closed game) nothing is lost.
import * as THREE from 'three';
import { T } from '../lang/index.js';
import { chest as chestOf, skin, tierOf, TIERS } from '../../shared/skins/index.js';
import { createChest, createPillar } from './chest.js';
import { Bag, bagMaterial, mix } from './kit.js';
import { effectName, hasEffect } from './effects.js';
import { bagIcon, beadIcon, chestIcon, SIGN, TIER_MARK, tierName } from './icons.js';
import { loadModel, warm } from './pose.js';
import { skinPic } from './pics.js';
import { sound } from './sound.js';

const STOP = {}, lerp = (a, b, k) => a + (b - a) * k, clamp = v => Math.max(0, Math.min(1, v)), out3 = k => 1 - (1 - k) ** 3, back = k => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2, soft = k => k * k * (3 - 2 * k);
const BEAD = 0x2adccf, hex = c => '#' + c.toString(16).padStart(6, '0'), FLAKES = [0xffc531, 0x18b7a6, 0xff6b57, 0xfff3d0, 0x7a5cff], el = (tag, o = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(o)) k in e ? (e[k] = v) : e.setAttribute(k, v); e.append(...kids.filter(Boolean)); return e; };
const icon = (html, cls = '') => { const i = el('i', { className: cls, 'aria-hidden': 'true' }); i.innerHTML = html; return i; };

// The bead as a thing: a glazed ball with seven holes on each side
let beadGeo = null; function bigBead() { if (beadGeo) return beadGeo; const b = new Bag(), up = new THREE.Vector3(0, 0, 1), one = new THREE.Vector3(1, 1, 1); b.add(new THREE.SphereGeometry(0.62, 40, 28), (x, y) => mix(0x067f92, 0x16bdb8, clamp(y * 0.8 + 0.55)), null, 0, 0.1);
  for (const z of [1, -1]) for (let i = 0; i < 7; i++) { const a = i / 6 * Math.PI * 2 + 0.52, r = i < 6 ? 0.6 : 0, d = new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, z * Math.sqrt(1 - r * r)), q = new THREE.Quaternion().setFromUnitVectors(up, d), at_ = k => new THREE.Matrix4().compose(d.clone().multiplyScalar(k), q, one); b.add(new THREE.CircleGeometry(0.098, 20), 0x01262e, at_(0.622), 0, 1); b.add(new THREE.TorusGeometry(0.1, 0.018, 6, 22), 0x74efe2, at_(0.612), 0, 0.2); }
  return beadGeo = b.geometry(); }

export function createOpening({ stage, room, wallet, quality, parent, demo, onWear = () => {}, onEnd = () => {} }) {
  const calm = room.calm; let shy = false, on = false, ended = 0, no = 0, speed = 1, slow = 1, skipped = 0, waiting = [], tweens = [], tap = null, box = null, model = null, step = '', id = '', prizes = [], shown = -1, bounce = null, hop = 0, time = 0, spin = 0, bead = null; const pillar = createPillar(); room.scene.add(pillar.root);
  // ---- what lies over the picture
  const flash = el('div', { className: 'so-flash' }), press = el('button', { type: 'button', className: 'so-tap' }), hint = el('p', { className: 'so-hint', 'aria-hidden': 'true' }), skipB = el('button', { type: 'button', className: 'so-skip' }), left = el('div', { className: 'so-left', hidden: true }), leftN = el('b'), say = el('div', { className: 'so-say', hidden: true }), end = el('div', { className: 'so-end', hidden: true }), live = el('p', { className: 'sk-sr', role: 'status' });
  const root = el('section', { className: 'so', hidden: true }, press, flash, left, say, hint, skipB, end, live); parent.append(root);
  const strike = (color, a = 0.9, ms = 420) => { if (calm) return; flash.style.background = `radial-gradient(circle at 50% 46%,#fff,${hex(color)} 46%,transparent 92%)`; flash.getAnimations().forEach(q => q.cancel()); flash.animate([{ opacity: a }, { opacity: 0 }], { duration: ms, easing: 'ease-out' }); };

  // ---- time: everything waits on the game's own clock, so skipping makes it all quicker and nothing runs behind a hidden page
  const later = f => { const p = new Promise(f); p.catch(() => {}); return p; }; // some are not waited for: stopping them is no error
  const sleep = s => later((ok, no_) => waiting.push({ left: s, ok, no: no_ })), tween = (s, f, ease = soft) => later((ok, no_) => tweens.push({ t: 0, s, f, ease, ok, no: no_ }));
  const pressed = () => later((ok, no_) => { tap = { ok: () => { tap = null; ok(); }, no: no_, auto: skipped ? 0.42 : Infinity }; });
  const cancel = () => { no++; for (const m of spare) m.dispose(); spare.clear(); const all = [...waiting, ...tweens, ...(tap ? [tap] : [])]; waiting = []; tweens = []; tap = null; for (const w of all) w.no(STOP); };
  press.onclick = () => { sound.wake(); if (tap) { sound.play('tap', { vol: 0.5 }); tap.ok(); } else speed = Math.max(speed, 1.9); };
  skipB.onclick = () => { sound.wake(); if (skipped++) return finish(); speed = 3.4; if (tap) tap.auto = 0; };

  const tierColor = p => (p.skin ? tierOf(skin(p.skin)).color : BEAD), best = () => { const t = prizes.filter(p => p.skin).map(p => TIERS.indexOf(tierOf(skin(p.skin)))); return Math.max(0, ...t); };
  const HUG = { tall: 3.5, wide: 3.7, mid: 0.98 }, whole = { x: 0.5, y: 0.5, w: 1, h: 1 };
  const kick = (v = -9) => { bounce = bounce || { s: 0, v: 0 }; bounce.v += v; }; // a squash that springs back

  async function play() {
    const mine = no, check = () => { if (mine !== no) throw STOP; }, top = best(); room.frame(whole, HUG.tall, HUG.wide, HUG.mid); room.tone(0x6f8cff, 0.35, 0.3); room.dark(0.35);
    const c = box.root; let ready = next(0); c.rotation.set(0, -0.34, 0); c.scale.setScalar(1); step = 'drop'; room.shade(1.2, 0.2);
    if (calm) { c.position.set(0, 0, 0); room.shade(2.9); await sleep(0.4); }
    else { c.position.set(0, 5.2, 0); c.visible = true; await tween(0.4, k => { c.position.y = 5.2 * (1 - k); c.rotation.z = 0.12 * (1 - k); room.shade(1 + 1.9 * k, 0.2 + 0.6 * k); }, k => k * k); c.position.y = 0; c.rotation.z = 0; kick(-10); room.shake(1); sound.play('land'); room.burst('dust', { n: 26, y: 0.12, speed: 3.1, up: 0.16, spread: 1.5, size: 0.75, life: 0.9, grow: 1.6, a: 0.55, color: [0xe9cfae, 0xcdb1a0] }); room.burst('spark', { n: 14, y: 0.15, speed: 4, up: 0.5, size: 0.18, life: 0.5, light: 1, color: [0xffd98a] }); await sleep(0.45); }
    step = 'wait'; hintSay(); if (matchMedia('(pointer:fine)').matches) press.focus({ preventScroll: true }); await pressed(); hint.hidden = true;
    // three waves of shaking; the light goes from the plainest tier up to the best one inside
    const waves = calm ? 1 : 3; for (let i = 0; i < waves; i++) { const tier = Math.min(top, calm ? top : i), col = TIERS[tier].color; step = 'shake'; room.tone(col, 0.55 + i * 0.25, 0.4 + i * 0.3); room.dark(0.35 + i * 0.16); if (!calm) { sound.play('shake', { rate: 0.92 + i * 0.16, vol: 0.7 + i * 0.15 }); kick(-3 - i * 2); }
      const from = i ? 0.22 + i * 0.22 : 0.1, till = 0.44 + i * 0.28; await tween(calm ? 0.9 : 0.62 - i * 0.05, k => { const a = (0.35 + i * 0.4) * Math.sin(k * Math.PI) ** 0.6; if (!calm) { c.rotation.z = Math.sin(k * (26 + i * 9)) * 0.055 * a; c.rotation.y = -0.34 + Math.sin(k * (19 + i * 7)) * 0.07 * a; c.position.y = Math.abs(Math.sin(k * Math.PI * (3 + i))) * 0.1 * a; box.open(Math.abs(Math.sin(k * (17 + i * 6))) * 0.045 * a); room.shake(0.12 + a * 0.25); } box.light(col, lerp(from, till, k)); }, k => k);
      if (!calm) { room.burst('spark', { n: 8 + i * 7, y: 0.9, speed: 2.4 + i, up: 0.7, size: 0.16, life: 0.55, light: 1, color: [col, 0xffffff] }); await sleep(0.13); } }
    // open
    const col = TIERS[top].color; c.rotation.z = 0; c.position.y = 0; step = 'open'; room.tone(col, 1, 1); if (!calm) { sound.play('burst'); strike(col, 0.95); kick(12); room.shake(1); room.wave(); room.burst('star', { n: 26, y: 1.1, speed: 4.6, up: 1.2, size: 0.26, life: 1.5, g: 5, spin: 4, flip: 6, color: [col, ...FLAKES] }); room.burst('bead', { n: 20, y: 1, speed: 4.4, up: 1.3, size: 0.2, life: 1.5, g: 7, color: [BEAD, 0x35dccb], floor: 0.1 }); room.burst('spark', { n: 26, y: 1, speed: 5, up: 1, size: 0.24, life: 0.7, light: 1, color: [0xffffff, col] }); }
    tween(0.5, k => box.light(col, 1 - k, k)); await tween(calm ? 0.8 : 0.42, k => box.open(k), calm ? soft : back); await sleep(calm ? 0.2 : 0.35);
    // the chest moves down to the front edge and makes room for what comes out of it
    drawLeft(prizes.length); left.hidden = false; await tween(0.36, k => { c.position.set(0, -0.34 * k, 2.1 * k); box.open(1 + 0.8 * k); c.scale.setScalar(1 - 0.38 * k); c.rotation.y = -0.34 * (1 - k); room.shade(2.9 * (1 - k) + 0.01, 0.75 * (1 - k)); });
    for (let i = 0; i < prizes.length; i++) { shown = i; const p = prizes[i]; const m = await ready; check(); spare.delete(m); ready = next(i + 1); drawLeft(prizes.length - i - 1); if (!calm) { bounce = { s: 0, v: -5 }; sound.play('whoosh', { rate: 0.95 + i * 0.06 }); } p.skin ? await showSkin(p, m) : await showBeads(p); step = 'next'; hintSay(i === prizes.length - 1 ? 'last' : 'next'); showOff(p, m); await pressed(); step = 'put'; demo.stop(); hint.hidden = true; await putAway(); }
    finish();
  }
  // The next prize is made ready while the one before it is looked at; it is drawn once too small to see
  const spare = new Set(), next = async i => { const p = prizes[i]; if (!p?.skin) return null; const k = skin(p.skin), token = no; try { const m = await loadModel({ stage, room, quality }, k.kind, k.of, k.n); if (token !== no) { m.dispose(); return null; } warm(m, room); spare.add(m); return m; } catch (e) { console.warn(e); return null; } };
  const frameFor = m => room.frame(whole, Math.max(3.2, m.tall * 1.3), m.wide * 1.3, m.mid - 0.3);
  // Out of the chest in a bow, small and turning quickly, up to its place on the stand
  const flyOut = (o, y0, s = 1) => tween(calm ? 0.35 : 0.5, k => { const e = out3(k); if (calm) { o.position.set(0, y0, 0); o.scale.setScalar(s * (0.92 + 0.08 * k)); return; } o.position.set(0, (1 - e) * -0.1 + Math.sin(k * Math.PI) * 0.5 + y0, (1 - e) * 2.2); o.scale.setScalar(Math.max(1e-3, s * lerp(0.12, 1, e))); }, k => k);

  const makeBead = () => { bead ||= new THREE.Mesh(bigBead(), bagMaterial(quality === 'low')); bead.scale.setScalar(1e-3); room.holder.add(bead); };
  async function showBeads(p) {
    step = 'beads'; room.tone(BEAD, 0.8, 0.7); room.dark(0.5); box.light(BEAD, 0, 0.7); makeBead(); room.frame(whole, 3.2, 3.2, 0.74); room.shade(1.3, 0.5); spin = 1; sayBeads(0, p.beads);
    if (!calm) for (let i = 0; i < (quality === 'low' ? 14 : 30); i++) { const a = Math.random() * 6.3; room.fly.add({ kind: 0, x: 0, y: 0.15, z: 2.1, vx: Math.cos(a) * 1.7, vy: 3.4 + Math.random() * 2.6, vz: -0.6 + Math.random(), size: 0.13 + Math.random() * 0.12, life: 0.75 + Math.random() * 0.75, color: i % 3 ? BEAD : 0x4fe3d4, to: [0, 1.05, 0], g: 3, fade: 0.08, spin: 5 }); }
    await flyOut(bead, 1.02); let last = 0; room.shake(0.3); await tween(calm ? 0.6 : 1, k => { const n = Math.round(p.beads * k); if (n !== last) { say.querySelector('.n').textContent = `+${n}`; if (Math.floor(k * 14) !== Math.floor((last / p.beads) * 14)) sound.play('bead', { rate: 0.9 + k * 0.5, vol: 0.65 }); last = n; } bead.scale.setScalar(1 + (calm ? 0 : Math.sin(k * 44) * 0.035 * (1 - k))); }, out3);
    if (!calm) { room.burst('bead', { n: 16, y: 1.1, speed: 3, up: 0.8, size: 0.17, g: 6, life: 1, color: [BEAD, 0x4fe3d4], floor: 0.1 }); room.wave(); } sound.play('rare', { vol: 0.6, rate: 1.1 }); live.textContent = T`${p.beads} خرزة`;
  }
  async function showSkin(p, m) {
    const k = skin(p.skin), t = tierOf(k), rank = TIERS.indexOf(t), dim = mix(0x090516, t.color, 0.09); model = m; step = 'dark'; spin = 1; if (m) { frameFor(m); m.group.position.set(0, 0, 0); m.group.scale.setScalar(1e-3); m.group.rotation.y = m.yaw; } room.shade(m?.shade ?? 1.4, 0.55); say.hidden = true;
    if (rank < 2 || calm) {
      room.tone(t.color, 0.9 + rank * 0.25, 0.8); room.dark(0.6); box.light(t.color, 0, 0.8); room.veil(1, dim); if (m) await flyOut(m.group, 0); sayTier(t); await sleep(calm ? 0.5 : rank ? 0.95 : 0.35);
      if (!calm && rank) { room.shake(0.5); tween(0.3, q => { spin = 1 + q * 2; }); await sleep(0.2); }
      if (!calm) { strike(t.color, rank ? 0.85 : 0.5, rank ? 480 : 300); room.wave(); room.burst('star', { n: rank ? 30 : 12, y: m?.mid ?? 1, speed: rank ? 4.6 : 3.4, up: 0.7, size: rank ? 0.27 : 0.2, life: rank ? 1.4 : 0.9, g: 3, spin: 4, flip: 6, color: rank ? [t.color, 0xe9c4ff, 0xffc531] : [t.color, 0xd6f0ff] }); room.burst('spark', { n: rank ? 22 : 10, y: m?.mid ?? 1, speed: 4, up: 0.8, size: 0.22, life: 0.6, light: 1, color: [0xffffff, t.color] }); }
      sound.play(t.id === 'legend' ? 'legend' : t.id); sayName(k, t, p); m?.cheer(3); room.tone(t.color, 0.75 + rank * 0.25, 0.7 + rank * 0.3); if (rank && !calm) { slow = 0.35; tween(0.35, q => { slow = 0.35 + 0.65 * q; }); } await tween(calm ? 0.7 : rank ? 0.55 : 0.28, q => { room.veil(1 - q, dim); spin = lerp(1 + rank, 0.16, q); }, out3);
    } else { // legendary: the lights go out, something heavy comes, a pillar of gold, and it shows itself slowly
      room.tone(t.color, 0, 0); room.dark(1); box.light(t.color, 0, 0.12); left.classList.add('off'); await sleep(0.55); sound.play('rise'); room.veil(1, dim);
      await tween(1.45, q => { room.shake(0.15 + q * 0.55); box.light(t.color, 0, 0.12 + q * 0.9); pillar.set(t.color, q * q * 0.75); room.tone(t.color, q * 0.4, q * 0.3); if (Math.random() < 0.5) room.burst('spark', { n: 1, y: -0.2 + Math.random() * 0.6, spread: 5, speed: 0.7, up: 3, size: 0.17, life: 0.9, light: 1, color: [t.color, 0xfff0b8] }); }, k => k);
      if (m) { spin = 2.4; room.tone(t.color, 1.15, 1); sound.play('whoosh', { rate: 0.7 }); await flyOut(m.group, 0); } sayTier(t); await tween(1.15, q => { spin = 2.4 - q * 1.9; pillar.set(t.color, 0.75 + q * 0.4); room.shake(0.2 + q * 0.3); }, k => k);
      strike(0xffd766, 1, 900); room.shake(1); room.wave(); sound.play('legend'); sayName(k, t, p); m?.cheer(4.5); confetti(1); slow = 0.3; tween(0.55, q => { slow = 0.3 + 0.7 * q; }); await tween(0.95, q => { room.veil(1 - q, dim); pillar.set(t.color, 1.15 * (1 - q) + 0.28); spin = lerp(0.9, 0.16, q); room.dark(1 - q * 0.35); }, out3); left.classList.remove('off'); room.wave(); tween(1.6, () => { if (Math.random() < 0.4) confetti(0.06, true); }, k => k);
    }
    room.veil(0); live.textContent = [T(k.name), tierName(t)].join(' - ');
    if (p.again) { await sleep(0.75); sound.play('buy'); say.classList.add('twice'); if (!calm) { strike(BEAD, 0.4, 300); room.burst('bead', { n: 34, y: m?.mid ?? 1, speed: 3.6, up: 0.9, size: 0.19, life: 1.2, g: 6, color: [BEAD, 0x4fe3d4], floor: 0.1 }); } if (m) await tween(0.3, q => m.group.scale.setScalar(Math.max(1e-3, 1 - q)), q => q * q); room.tone(BEAD, 0.8, 0.7); makeBead(); bead.position.set(0, 0.98, 0); tween(0.3, q => bead.scale.setScalar(Math.max(1e-3, 0.8 * q)), calm ? soft : back); const s = say.querySelector('.n'); if (s) await tween(0.5, q => { s.textContent = `+${Math.round(p.again * q)}`; }, out3); live.textContent = T`عندك إياه، صار ${p.again} خرزة`; }
  }
  // a skin with an effect of its own shows it once while one looks at it; the next press goes on as always
  function showOff(p, m) { if (!m || p.again || calm || skipped || !hasEffect(m.kind, m.of, m.n)) return; sleep(0.75).then(() => { if (step === 'next' && model === m && demo.play(m, { color: tierColor(p), done: () => room.tone(tierColor(p), 1, 1) })) room.tone(tierColor(p), 0.45, 0.15); }, () => {}); }
  const confetti = (k, rain = false) => { if (calm) return; for (const [what, n, size, colors] of [['star', 34, 0.24, FLAKES], ['palm', 24, 0.4, [0x46b85f, 0x2f8f4e, 0x8fd16a]], ['bead', 26, 0.2, [BEAD, 0x4fe3d4, 0xffc531]], ['rosette', 14, 0.26, [0xfff3d0, 0xffd98a]]]) if (rain) { if (Math.random() < 0.6) room.burst(what, { n: 1, x: (Math.random() - 0.5) * 6, y: 3.3, z: 0.6, speed: 0.6, up: -1, size, life: 2.6, g: 0.5, spin: 2, flip: 4, wave: 0.7, color: colors, drag: 1 }); } else room.burst(what, { n: n * k, y: 1.2, speed: 5.4, up: 1.15, spread: 1.15, size, life: 2.6, g: 2.6, spin: 3, flip: 5, wave: 0.5, color: colors, drag: 1.3 }); };
  async function putAway() { const m = model, b = bead?.parent ? bead : null, o = b || m?.group; say.hidden = true; say.classList.remove('twice'); pillar.set(0xffb81f, 0); if (o) await tween(0.17, q => { o.scale.setScalar(Math.max(1e-3, (1 - q) * (prizes[shown].again ? 0.8 : 1))); }, q => q * q); m?.dispose(); if (model === m) model = null; b?.removeFromParent(); }

  // ---- words
  const tag = t => el('span', { className: `sk-tier t-${t.id}` }, icon(TIER_MARK[t.id]), el('span', { textContent: tierName(t) }));
  const drawLeft = n => { left.replaceChildren(icon(SIGN.chest), leftN); leftN.textContent = n; left.classList.toggle('none', !n); left.setAttribute('aria-label', n ? T`باقي ${n}` : T('خلص الصندوق')); if (!calm) left.animate([{ scale: 1.35 }, { scale: 1 }], { duration: 240, easing: 'ease-out' }); };
  const pop = (o = 0) => { if (!calm) say.animate([{ transform: 'scale(.6)', opacity: 0 }, { transform: 'scale(1.08)', opacity: 1, offset: 0.6 }, { transform: 'none' }], { duration: 330, delay: o, easing: 'ease-out', fill: 'backwards' }); };
  const sayBeads = (n, all) => { say.className = 'so-say beads'; say.replaceChildren(el('strong', { className: 'n', dir: 'ltr', textContent: `+${n}`, 'aria-label': all }), el('span', { className: 'w' }, icon(beadIcon()), T('خرز'))); say.hidden = false; pop(); };
  const sayTier = t => { say.className = `so-say t-${t.id}`; say.replaceChildren(tag(t)); say.hidden = false; pop(); };
  const sayName = (k, t, p) => { say.className = `so-say t-${t.id} full`; say.replaceChildren(tag(t), el('strong', { textContent: T(k.name) }), el('small', { textContent: names(k) }), p.again ? el('span', { className: 'dup' }, el('span', { textContent: T('عندك إياه، صار خرز') }), el('b', {}, icon(beadIcon()), el('span', { className: 'n', dir: 'ltr', textContent: '+0' }))) : el('em', { textContent: T('سكن جديد!') }), hasEffect(k.kind, k.of, k.n) ? el('span', { className: 'sk-fx' }, icon(k.kind === 'racer' ? SIGN.flame : SIGN.burst), el('span', { textContent: effectName(k.kind) })) : ''); say.hidden = false; pop(); };
  let hinted = ''; const hintSay = (what = 'open') => { hinted = what; hint.textContent = { open: T('دوس حتى تفتح الصندوق'), next: T('دوس وشوف الباقي'), last: T('دوس حتى تكمل') }[what]; press.setAttribute('aria-label', hint.textContent); hint.classList.toggle('low', what !== 'open'); hint.hidden = false; };
  let names = () => '', home = () => ''; // home: 'bag' when it was opened from the inventory and goes back there

  function finish() {
    cancel(); demo.stop(); step = 'end'; ended = time; model?.dispose(); model = null; bead?.removeFromParent(); pillar.set(0xffb81f, 0); room.veil(0); slow = 1; speed = 1; for (const o of [...room.holder.children]) if (o !== box?.root) o.removeFromParent(); const c = box.root; bounce = null; c.position.set(0, 0, 0); c.rotation.set(0, -0.34, 0); c.scale.set(1, 1, 1); box.open(1); const t = TIERS[best()]; box.light(t.color, 0, 0.5); room.tone(t.color, 0.6, 0.6); room.dark(0.72); room.shade(2.9); room.frame(whole, 4.2, 4, 1.3);
    hint.hidden = left.hidden = say.hidden = press.hidden = skipB.hidden = true; drawEnd(); end.hidden = false; if (!calm) end.animate([{ opacity: 0, transform: 'translateY(24px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'ease-out' }); end.querySelector('.so-ok')?.focus({ preventScroll: true });
  }
  function drawEnd() { // early: the last quick taps of the opening must not press what has just appeared under the finger
    const early = () => time - ended < 0.4, now = Object.entries(wallet.chests), again = wallet.chests[id] ? id : now[0]?.[0], many = now.reduce((a, [, n]) => a + n, 0);
    const card = p => { if (p.beads) return el('li', { className: 'so-card beads' }, icon(beadIcon(), 'pic'), el('strong', { dir: 'ltr', textContent: `+${p.beads}` }), el('small', { textContent: T('خرز') }));
      const k = skin(p.skin), t = tierOf(k), worn = wallet.wornBy(k.kind, k.of) === k.n, wear = !p.again && el('button', { type: 'button', className: 'so-wear', onclick: () => { if (early() || wallet.wornBy(k.kind, k.of) === k.n) return; wallet.wear(k.kind, k.of, k.n); sound.play('wear'); onWear(k); drawEnd(); end.querySelector(`[data-id="${k.id}"] .so-wear`)?.focus({ preventScroll: true }); } }, worn && icon(SIGN.tick), el('span', { textContent: worn ? T('مستخدم') : T('استخدمه هسه') })); if (wear && worn) wear.setAttribute('aria-disabled', 'true');
      return el('li', { className: `so-card t-${t.id}`, 'data-id': k.id }, el('img', { src: skinPic(k.kind, k.of, k.n), alt: '', draggable: false, className: `pic k-${k.kind}` }), tag(t), el('strong', { textContent: T(k.name) }), el('small', { textContent: names(k) }), wear || el('span', { className: 'so-dup' }, icon(beadIcon()), el('b', { dir: 'ltr', textContent: `+${p.again}` }))); };
    end.replaceChildren(el('h2', { textContent: T('طلعلك من الصندوق') }), el('ul', { className: `n${prizes.length}` }, ...prizes.map(card)), el('p', { className: 'so-where' }, icon(bagIcon()), el('span', { textContent: T('كل سكناتك تلگاهن بالمخزون، وتلبسهن من هناك') })), el('div', { className: 'so-go' }, home() === 'bag' && !again ? '' : el('button', { type: 'button', className: 'small', textContent: home() === 'bag' ? T('للمخزون') : T('للمتجر'), onclick: () => early() || close() }), again ? el('button', { type: 'button', className: 'big go so-ok', onclick: () => early() || run(again) }, icon(chestIcon(again)), el('span', { textContent: T('افتح واحد ثاني') }), el('b', { className: 'so-many', dir: 'ltr', textContent: `×${many}` })) : el('button', { type: 'button', className: 'big go so-ok', textContent: T('تمام'), onclick: () => early() || close() })));
  }
  function clear() { cancel(); demo.stop(); model?.dispose(); model = null; box?.dispose(); box = null; bead?.removeFromParent(); room.holder.clear(); room.fly.clear(); room.veil(0); pillar.set(0xffb81f, 0); bounce = null; slow = speed = 1; }
  function close() { clear(); on = false; root.hidden = true; step = ''; onEnd(); }
  function run(which) {
    const got = wallet.open(which); if (!got) return false; clear(); id = which; prizes = got; shown = -1; skipped = 0; on = true; time = 0; root.hidden = press.hidden = skipB.hidden = false; end.hidden = left.hidden = say.hidden = hint.hidden = true; redraw(); box = createChest(which, { quality }); box.root.visible = true; room.holder.add(box.root); live.textContent = T(chestOf(which).name);
    play().catch(e => { if (e !== STOP) { console.error(e); if (on) finish(); } }); return true;
  }
  function redraw() { skipB.replaceChildren(el('span', { textContent: T('أسرع') }), icon(SIGN.fast)); skipB.setAttribute('aria-label', T('سرّع فتح الصندوق')); root.setAttribute('aria-label', T('فتح الصندوق')); if (!on) return; if (step === 'end') drawEnd(); else { if (!hint.hidden) hintSay(hinted); const p = prizes[shown]; if (!say.hidden && p) { if (p.skin) { const k = skin(p.skin); sayName(k, tierOf(k), p); const n = say.querySelector('.n'); if (n) n.textContent = `+${p.again}`; } else sayBeads(p.beads, p.beads); } } }
  const api = {
    root, run, redraw, quit() { clear(); on = false; root.hidden = true; step = ''; }, // without a word: the page is going away
    get on() { return on; }, get step() { return step; }, get prizes() { return prizes; }, set names(f) { names = f; }, set home(f) { home = f; },
    back() { if (!on) return false; if (step === 'end') close(); else skipB.onclick(); return true; },
    update(real) {
      if (!on) return; const dt = Math.min(0.1, real) * speed; time += real; for (const w of [...waiting]) if ((w.left -= dt) <= 0) { waiting.splice(waiting.indexOf(w), 1); w.ok(); } for (const w of [...tweens]) { w.t += dt; const k = clamp(w.t / w.s); w.f(w.ease(k)); if (k >= 1) { tweens.splice(tweens.indexOf(w), 1); w.ok(); } }
      if (tap && tap.auto !== Infinity && (tap.auto -= real) <= 0) tap.ok();
      if (box) { box.update(real); const c = box.root; if (bounce) { const n = Math.ceil(real * 120) || 1, q = real / n; for (let i = 0; i < n; i++) { bounce.v += (-bounce.s * 330 - bounce.v * 13) * q; bounce.s += bounce.v * q; } const s = Math.max(-0.36, Math.min(0.3, bounce.s)), base = step === 'drop' || step === 'wait' || step === 'shake' || step === 'open' ? 1 : 0.62; if (step !== 'end') c.scale.set(base * (1 - s * 0.5), base * (1 + s), base * (1 - s * 0.5)); if (Math.abs(bounce.s) < 0.001 && Math.abs(bounce.v) < 0.01) bounce = null; }
        // it cannot wait: a little hop and a rattle every now and then, with a glimpse of light
        if (step === 'wait') { const q = (time * 0.62) % 1, a = q < 0.36 ? Math.sin(q / 0.36 * Math.PI) : 0; box.light(0xfff0c0, 0.1 + a * 0.3); if (!calm) { c.rotation.z = Math.sin(q * 90) * 0.032 * a; c.position.y = a * 0.09; box.open(Math.max(0, Math.sin(q * 60)) * 0.03 * a); if (hop && q < 0.05) { hop = 0; sound.play('shake', { vol: 0.28, rate: 1.1 }); } if (q > 0.5) hop = 1; } }
        c.updateMatrixWorld(); }
      demo.update(real); if (model && step !== 'end') { if (demo.yaw === null) model.group.rotation.y += real * slow * (calm ? 0.12 : spin * 3.1); else { const d = demo.yaw - model.group.rotation.y; model.group.rotation.y += Math.atan2(Math.sin(d), Math.cos(d)) * (1 - Math.exp(-real * 7)); } if (demo.on || shy) { shy = demo.on; model.group.visible = demo.size > 0; model.group.scale.setScalar(Math.max(1e-3, demo.size)); } model.update(real * slow); } if (bead?.parent) { bead.rotation.set(0.2, calm ? 0.3 : Math.sin(time * 1.9) * 0.55, 0); } pillar.update(real);
    }, slow: () => slow, dispose() { clear(); pillar.dispose(); root.remove(); },
  };
  return api;
}
