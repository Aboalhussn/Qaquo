// The face at run time: soft changes of mood, blinks on top, eyes that wander. Moods: 0 calm, 1 blink, 2 focus, 3 joy, 4 hurt.
export class Visage {
  constructor(meshes, eyes) { this.w = [0, 0, 0, 0]; this.mood = 0; this.shut = 0; this.look = eyes; this.t = 0; this.next = 1; this.x = this.y = this.tx = this.ty = 0; for (const m of meshes) m.morphTargetInfluences = this.w; }
  set(e) { if (e === 1) this.shut = 1; else { this.shut = 0; this.mood = e; } }
  update(dt) {
    const w = this.w, k = 1 - Math.exp(-15 * dt), b = 1 - Math.exp(-42 * dt); for (const [i, e] of [[1, 2], [2, 3], [3, 4]]) w[i] += ((this.mood === e ? 1 : 0) - w[i]) * k; w[0] += ((this.shut && this.mood < 3 ? 1 - w[1] * 0.2 : 0) - w[0]) * b;
    this.t += dt; if (this.t > this.next) { this.t = 0; const r = Math.random; this.next = 0.7 + r() * 2.6; const on = r() < 0.55; this.tx = on ? 0 : (r() - 0.5) * 0.36; this.ty = on ? 0 : (r() - 0.5) * 0.18; } const q = 1 - Math.exp(-28 * dt), a = this.mood ? 0 : 1; this.x += (this.tx * a - this.x) * q; this.y += (this.ty * a - this.y) * q; const h = w[0] * (1 - w[0]) + w[3] * (1 - w[3]); this.look.set(this.x, this.y, Math.min(1, h * 4));
  }
}
