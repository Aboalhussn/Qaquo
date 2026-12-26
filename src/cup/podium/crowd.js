// The people at the podium: they jump up onto their step and cheer; those at the side clap. The painters of the paint mode move them, the clapping hands are set here.
import * as THREE from 'three';
import { createPainter } from '../../paint/people.js';
const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), X = V(), Y = V(), Z = V(), dir = V(), u = V(), d1 = V(), d2 = V(), t = V(), pole = V(), qa = Q(), qb = Q(), qe = Q(), M = new THREE.Matrix4(), JUMP = 0.72;
const sm = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
// upper and lower arm so that the hand is at (x, y, z) from the shoulder, all in the space of the chest; k = how much
function hold(b, s, x, y, z, k) {
  const arm = s > 0 ? b.armR : b.armL, fore = s > 0 ? b.foreR : b.foreL, hand = s > 0 ? b.handR : b.handL, l1 = -fore.position.y, l2 = -hand.position.y; t.set(x, y, z); const L = Math.min(t.length(), (l1 + l2) * 0.99); dir.copy(t).normalize(); const ca = Math.min(1, Math.max(-1, (l1 * l1 + L * L - l2 * l2) / (2 * l1 * L)));
  pole.set(s * 0.9, -0.75, 0.15); u.copy(pole).addScaledVector(dir, -pole.dot(dir)).normalize(); d1.copy(dir).multiplyScalar(ca).addScaledVector(u, Math.sqrt(1 - ca * ca)); d2.copy(dir).multiplyScalar(L).addScaledVector(d1, -l1).normalize(); X.crossVectors(dir, u).negate().normalize();
  Y.copy(d1).negate(); Z.crossVectors(X, Y); qa.setFromRotationMatrix(M.makeBasis(X, Y, Z)); Y.copy(d2).negate(); Z.crossVectors(X, Y); qb.setFromRotationMatrix(M.makeBasis(X, Y, Z));
  Y.set(-s * 0.12, -0.86, 0.5).normalize(); X.set(1, 0, 0).addScaledVector(Y, -Y.x).normalize(); Z.crossVectors(X, Y); qe.setFromRotationMatrix(M.makeBasis(X, Y, Z)); // fingers up, the palms look at each other
  qe.premultiply(t1.copy(qb).invert()); qb.premultiply(t1.copy(qa).invert()); arm.quaternion.slerp(qa, k); fore.quaternion.slerp(qb, k); hand.quaternion.slerp(qe, k);
}
const t1 = Q();
export class Person {
  // at: where they stand, from: seconds when they jump up (null = they are there from the start), clap: at the side
  constructor(row, { x, y, z, turn = 0, from = null, clap = false, quality, color, seed }) {
    const c = this.c = createPainter(row.pchar ?? 0, { teamColor: color, quality, ring: false, seed }); this.b = {}; c.root.traverse(o => { if (o.isBone) this.b[o.name] = o; if (o.isLOD && !clap) o.levels[1].distance = 60; }); // the camera is far away but looks through a long lens
    Object.assign(this, { row, x, y, z, turn, from, clap, seed, s: { speed: 0, air: false, cheer: false }, k: 0, up: from === null }); c.root.rotation.y = Math.PI + turn; this.place(this.up ? 1 : 0); c.root.visible = this.up;
  }
  place(p) { const e = this.clap ? 1 : p, r = this.c.root; r.position.set(this.x, this.clap ? this.y : e < 1 ? this.y * sm(0, 0.8, e) + Math.sin(Math.PI * Math.min(1, e * 1.02)) * 0.75 * (1 - e * 0.2) : this.y, this.clap ? this.z : this.z - 1.5 * (1 - e)); }
  // time: of the whole show
  update(dt, time, calm) {
    const s = this.s, on = this.from === null ? time : time - this.from; if (this.from !== null) { this.c.root.visible = on > 0; if (on <= 0) return; const p = Math.min(1, on / JUMP); if (!this.up) this.place(p); s.air = p < 0.97; this.up = p >= 1; }
    // cheering comes and goes, everybody in their own rhythm
    const beat = (time * 0.31 + this.seed * 0.37) % 1; s.cheer = !calm && !s.air && on > JUMP + 0.12 && (this.clap ? beat > 0.72 : beat < (this.row.place === 1 ? 0.74 : 0.46) || on < 2.4); this.c.update(dt, s);
    if (this.clap || calm) { this.k += ((s.cheer ? 0 : 1) - this.k) * (1 - Math.exp(-9 * dt)); if (this.k > 0.01 && this.clap) { const a = calm ? 0.35 : Math.abs(Math.sin(time * 8.2 + this.seed * 1.9)), w = this.b.armR.position.x; for (const k of [1, -1]) hold(this.b, k, k * (0.032 + a * 0.12) - k * w, 0.02 + a * 0.02, -0.27, this.k); } }
  }
  dispose() { this.c.dispose(); }
}
export const LANDED = JUMP;
