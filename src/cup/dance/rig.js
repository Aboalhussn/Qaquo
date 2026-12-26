// Puts a dance pose on the bones of either skeleton: feet planted by IK, hands kept out of the head and the body, tails and skirts that follow late.
// Lengths of a pose: feet and hips in legs (R.L), hands in metres from their shoulder (written in arms, see armOf), angles in radians.
import * as THREE from 'three';
import { clamp, sm, mix, TAU } from './tracks.js';
import { SH, ELB, WR, HIP, THI, SHI, ANK } from '../../battle/chars/body.js';
import { spring } from '../../paint/people/anim.js';
const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), E = new THREE.Euler(), M = new THREE.Matrix4(), X = V(), Y = V(), Z = V(), dir = V(), u = V(), d1 = V(), d2 = V(), qa = Q(), qb = Q(), qi = Q(), qT = Q(), qA = Q(), t1 = V(), t2 = V(), pole = V(), qH = Q(), qS = Q(), qC = Q(), qN = Q(), qHd = Q(), hp = V(), cp = V(), hc = V(), an = [V(), V()], FD = V(), PD = V(), BZ = V(), wl = V(), q0 = V(), hq = Q(), qK = Q(), th = [V(), V()];
const eul = (q, x, y, z, o = 'YXZ') => q.setFromEuler(E.set(x, y, z, o));
// two bones to a target; sg +1 bends like an elbow (pole behind), -1 like a knee (pole in front). k: how much the end turns to qEnd
function reach(A, B, C, joint, target, polev, l1, l2, sg, qEnd, k, first) {
  dir.subVectors(target, joint); const L = clamp(dir.length(), 0.06, (l1 + l2) * 0.997); dir.normalize(); const ca = clamp((l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), -1, 1), sa = Math.sqrt(1 - ca * ca);
  u.copy(polev).addScaledVector(dir, -polev.dot(dir)); if (u.lengthSq() < 1e-6) u.set(0, 0, sg); u.normalize(); d1.copy(dir).multiplyScalar(ca).addScaledVector(u, sa); d2.copy(dir).multiplyScalar(L).addScaledVector(d1, -l1).normalize();
  X.crossVectors(dir, u).multiplyScalar(-sg).normalize(); Y.copy(d1).negate(); Z.crossVectors(X, Y); qa.setFromRotationMatrix(M.makeBasis(X, Y, Z)); Y.copy(d2).negate(); Z.crossVectors(X, Y); qb.setFromRotationMatrix(M.makeBasis(X, Y, Z));
  A.quaternion.copy(qa); B.quaternion.copy(qa).invert().multiply(qb); if (qEnd && k > 0) { C.quaternion.copy(qb).slerp(qEnd, k).premultiply(qb.invert()); } else C.quaternion.identity(); if (first) first.copy(d1);
}
// what the head and the trunk take up, measured from the meshes: [half width, half height, half depth] round [y over the head bone, z]
const HEADS = { zain: [0.27, 0.27, 0.27, 0.2, 0], sama: [0.27, 0.27, 0.26, 0.2, 0], jad: [0.29, 0.27, 0.28, 0.2, 0], dima: [0.27, 0.27, 0.25, 0.2, 0] }, TRUNK = { zain: [0.155, 0.15], sama: [0.155, 0.15], jad: [0.25, 0.2], dima: [0.15, 0.15] };
export function rigOf(character, kind) {
  const { mover, id = 0 } = character.dancer, war = kind === 'war', S = mover.R, key = war ? 'war' + id : mover.p.key;
  const R = war ? { HIP, THI, SHI, ANK, SH, ELB, WR, SP: 0.93, CH: 1.07, NK: 1.28, HD: 1.335, toe: 0.11, back: 0.055, hand: 0.13 } : { ...S, toe: 0.14, back: 0.075, hand: 0.15 };
  const fat = [0, 0, 0.02, 0.035, 0, 0.02][id] || 0; return { ...R, war, key, id, wide: war ? 0 : S.wide || 0, L: R.THI + R.SHI, A: R.ELB + R.WR, head: war ? [0.19, 0.22, 0.19, 0.2, 0] : HEADS[key] || HEADS.zain, trunk: war ? [0.18 + fat, 0.145 + fat] : TRUNK[key] || TRUNK.zain, stand: war ? 1.25 : 1.12, sway: mover.w || {} };
}
// an arm as numbers: at [out, up, back] in arms from the shoulder; mid: out counts from the middle of the body; f where the fingers point, p where the palm looks (without them the hand follows the arm); c how far the hand is closed; pole where the elbow goes
export const armOf = R => (at, { mid = false, pole: q = [0.7, -0.8, 0.45], f = null, p = null, c = 0.5 } = {}) => [mid ? at[0] * R.A - R.SH[0] : at[0] * R.A + R.wide * 0.4, at[1] * R.A, at[2] * R.A, ...q, ...(f || [0, -1, 0]), ...(p || [-1, 0, 0]), f ? 1 : 0, c];
export const newPose = () => ({ hx: 0, hy: 0, hz: 0, hr: [0, 0, 0], cr: [0, 0, 0], hd: [0, 0, 0], shR: 0, shL: 0, spin: 0, air: 0, mood: 3, lid: 0, wag: 0, armR: new Array(14).fill(0), armL: new Array(14).fill(0), footR: { twist: 0 }, footL: { twist: 0 } });
export class Puppet {
  constructor(character, R) {
    this.R = R; this.c = character; this.m = character.dancer.mover; this.vis = character.dancer.vis; const b = this.b = this.m.b; this.list = Object.values(b); this.from = this.list.map(o => o.quaternion.clone()); this.fromHip = b.hips.position.clone(); this.sh0 = b.armR.position.y;
    this.JA = [new THREE.Vector3(R.SH[0], this.sh0, 0), new THREE.Vector3(-R.SH[0], this.sh0, 0)]; this.JL = [new THREE.Vector3(R.HIP[0], 0, 0), new THREE.Vector3(-R.HIP[0], 0, 0)]; for (const k of ['tail', 'tailV', 'sway', 'swayV', 'cR', 'cL']) this[k] = 0; this.lx = this.ly = null; this.blink = 1.5;
  }
  keep() { this.list.forEach((o, i) => this.from[i].copy(o.quaternion)); this.fromHip.copy(this.b.hips.position); }
  // how the bones were before (k = 0) to the dance (k = 1)
  blend(k) { if (k < 1) { this.list.forEach((o, i) => { qT.copy(o.quaternion); o.quaternion.slerpQuaternions(this.from[i], qT, k); }); this.b.hips.position.lerpVectors(this.fromHip, t1.copy(this.b.hips.position), k); this.b.hips.position.y += Math.sin(k * Math.PI) * 0.026; } } // half way between two poses the legs are a little longer than either
  free() { this.b.armR.position.y = this.b.armL.position.y = this.sh0; this.b.chest.scale.setScalar(1); }
  // pushes a point out of the ellipsoid round the head
  offHead(v, o, r) { const H = this.R.head, a = H[0] + r, b = H[1] + r, c = H[2] + r; X.copy(v).sub(o).applyQuaternion(qK.copy(qHd).invert()); const k = Math.sqrt((X.x / a) ** 2 + (X.y / b) ** 2 + (X.z / c) ** 2); if (k >= 1) return 0; X.x = X.x / Math.max(k, 0.2); X.z = X.z / Math.max(k, 0.2); X.y *= mix(1, 1 / Math.max(k, 0.2), 0.6); return v.copy(X.applyQuaternion(qHd)).add(o), 1; }
  set(P, dt, beat) {
    const { R, b } = this, L = R.L, spin = P.spin * TAU, F = [P.footR, P.footL];
    // the weight goes over the foot that stands
    let wx = 0, wz = 0, ws = 0; for (let i = 0; i < 2; i++) { const f = F[i], sd = i ? -1 : 1, a = f.turn * TAU, x = sd * (R.HIP[0] * R.stand + R.wide * 0.3) + f.x * L, z = f.z * L, c = Math.cos(a), s = Math.sin(a), k = 0.16 + f.w; f.px = x * c + z * s; f.pz = -x * s + z * c; f.fy = a + f.yaw - sd * 0.24; if (f.twist) { f.px -= (Math.sin(f.fy) - Math.sin(f.fy + f.twist)) * R.toe; f.pz -= (Math.cos(f.fy) - Math.cos(f.fy + f.twist)) * R.toe; f.fy += f.twist; } wx += f.px * k; wz += f.pz * k; ws += k; }
    const cs = Math.cos(spin), sn = Math.sin(spin); hp.set(wx / ws * 0.72 + (P.hx * cs + P.hz * sn) * L, R.HIP[1] + (P.hy + P.air) * L, wz / ws * 0.8 + (-P.hx * sn + P.hz * cs) * L);
    eul(qH, -P.hr[0], spin + P.hr[1], P.hr[2]); eul(qC, -P.cr[0], spin + P.cr[1], P.cr[2]); qS.copy(qH).slerp(qC, 0.5); eul(qHd, -P.hd[0], spin + P.hd[1], P.hd[2]); qN.copy(qC).slerp(qHd, 0.45);
    for (let i = 0; i < 2; i++) { const f = F[i], hs = Math.max(0, f.heel), ts = Math.max(0, -f.heel), up = (f.y + P.air) * L, sf = hs ? R.toe - R.toe * Math.cos(hs) + R.ANK * Math.sin(hs) : 0; an[i].set(f.px - Math.sin(f.fy) * sf, up + (hs ? R.ANK * Math.cos(hs) + R.toe * Math.sin(hs) : R.ANK * Math.cos(ts) + R.back * Math.sin(ts)), f.pz - Math.cos(f.fy) * sf); }
    for (let i = 0; i < 2; i++) { t1.copy(this.JL[i]).applyQuaternion(qH); const dx = hp.x + t1.x - an[i].x, dz = hp.z + t1.z - an[i].z, m = 0.985 * L, top = an[i].y + Math.sqrt(Math.max(0.01, m * m - dx * dx - dz * dz)) - t1.y; if (hp.y > top && F[i].w > 0) hp.y = mix(hp.y, top, F[i].w); }
    b.hips.position.copy(hp); b.hips.quaternion.copy(qH); b.spine.quaternion.copy(qH).invert().multiply(qS); b.chest.quaternion.copy(qS).invert().multiply(qC); b.neck.quaternion.copy(qC).invert().multiply(qN); b.head.quaternion.copy(qN).invert().multiply(qHd);
    cp.set(0, R.SP - R.HIP[1], 0).applyQuaternion(qH).add(hp).add(t1.set(0, R.CH - R.SP, 0).applyQuaternion(qS)); hc.set(0, R.NK - R.CH, 0).applyQuaternion(qC).add(cp).add(t1.set(0, R.HD - R.NK, 0).applyQuaternion(qN)).add(t1.set(0, R.head[3], R.head[4]).applyQuaternion(qHd));
    for (let i = 0; i < 2; i++) { const f = F[i], sd = i ? -1 : 1; eul(qA, -f.heel, f.fy, 0); qi.copy(qH).invert(); qT.copy(qi).multiply(qA); t1.copy(an[i]).sub(hp).applyQuaternion(qi); const ky = f.fy * 0.7 + (spin + P.hr[1]) * 0.3; pole.set(-Math.sin(ky) + sd * 0.12 * Math.cos(ky), 0, -Math.cos(ky) - sd * 0.12 * Math.sin(ky)).applyQuaternion(qi); reach(i ? b.thiL : b.thiR, i ? b.shiL : b.shiR, i ? b.footL : b.footR, this.JL[i], t1, pole, R.THI, R.SHI, -1, qT, 1, th[i]); an[i].copy(t1).sub(this.JL[i]); }
    if (b.skFR) { const g = (v, back) => { const q = Math.atan2(-v.z, -v.y); return back ? Math.min(0, q) : Math.max(0, q); }, F0 = g(th[0]), F1 = g(th[1]), B0 = Math.min(g(th[0], 1), g(an[0], 1)), B1 = Math.min(g(th[1], 1), g(an[1], 1)), o = 0.4, s0 = Math.max(0, Math.atan2(th[0].x, -th[0].y)), s1 = Math.max(0, Math.atan2(-th[1].x, -th[1].y)); b.skFR.rotation.x = Math.max(F0, F1 * o) * 0.92; b.skFL.rotation.x = Math.max(F1, F0 * o) * 0.92; b.skBR.rotation.x = Math.min(B0, B1 * o) * 1.02; b.skBL.rotation.x = Math.min(B1, B0 * o) * 1.02; b.skFR.rotation.z = b.skBR.rotation.z = s0 * 0.7; b.skFL.rotation.z = b.skBL.rotation.z = -s1 * 0.7; }
    // arms, in the frame of the chest
    q0.copy(hc).sub(cp).applyQuaternion(qi.copy(qC).invert()); hq.copy(qHd); qHd.premultiply(qi);
    for (let i = 0; i < 2; i++) {
      const sd = i ? -1 : 1, a = i ? P.armL : P.armR, J = this.JA[i], sh = i ? P.shL : P.shR; J.y = this.sh0 + sh; (i ? b.armL : b.armR).position.y = J.y; t1.set(sd * a[0], a[1], a[2]).add(J); FD.set(a[6] * sd, a[7], a[8]).normalize(); PD.set(a[9] * sd, a[10], a[11]); PD.addScaledVector(FD, -PD.dot(FD)).normalize(); const k = clamp(a[12], 0, 1); pole.set(sd * a[3], a[4], a[5]);
      // the hand past the wrist: along the arm, or where it is told to point
      dir.subVectors(t1, J); const l = dir.length(), m = R.A * 0.99; if (l > m) t1.copy(J).addScaledVector(dir, m / l); dir.normalize().lerp(FD, k).normalize(); const hl = R.hand * mix(1, 0.62, clamp(a[13], 0, 1)); for (const [w, r] of [[1, 0.05], [0.45, 0.055], [0, 0.04]]) { t2.copy(t1).addScaledVector(dir, hl * w); wl.copy(t2); if (this.offHead(t2, q0, r)) t1.add(t2).sub(wl); }
      { const [ax, az] = R.trunk, y0 = R.HIP[1] - R.CH - 0.05, low = t1.y, r = 0.045; if (low > y0 && low < J.y + 0.03) { const e = Math.hypot(t1.x / (ax + r), t1.z / (az + r)); if (e < 1) { t1.x /= Math.max(e, 0.3); t1.z /= Math.max(e, 0.3); } } }
      PD.multiplyScalar(-sd); FD.negate(); BZ.crossVectors(PD, FD); qA.setFromRotationMatrix(M.makeBasis(PD, FD, BZ)); reach(i ? b.armL : b.armR, i ? b.foreL : b.foreR, i ? b.handL : b.handR, J, t1, pole, R.ELB, R.WR, 1, qA, k);
      if (b.f1R) { const c = this[i ? 'cL' : 'cR'] = a[13], d = i ? 1 : -1; (i ? b.f1L : b.f1R).rotation.z = d * 1.32 * (c - 0.5); (i ? b.f2L : b.f2R).rotation.z = d * 1.72 * (c - 0.5); (i ? b.thL : b.thR).rotation.set(0.22 * c, 0, d * 1.12 * c); }
    }
    qHd.copy(hq);
    // what follows late
    const vy = this.ly === null || !dt ? 0 : clamp((hp.y - this.ly) / dt, -2, 2), vx = this.lx === null || !dt ? 0 : clamp((hp.x - this.lx) / dt, -2, 2); this.ly = hp.y; this.lx = hp.x; if (dt) { spring(this, 'tail', 'tailV', 95, 7, dt, -0.6, 0.8, vy * 60); spring(this, 'sway', 'swayV', 80, 7, dt, -0.7, 0.7, -vx * 45 - P.cr[2] * 20); }
    if (R.war) { b.prop.rotation.x = clamp(-this.tail * 0.2, -0.06, 0.08); b.prop.position.y = 0.05; b.tail.rotation.set(-Math.max(-0.4, this.tail) * 0.8, 0, this.sway * 0.5); this.blink -= dt; if (this.blink < -0.16) this.blink = 1.4 + (Math.sin(beat * 91.7) + 1); b.lids.rotation.x = -1.12 * Math.max(this.blink < 0 ? Math.sin(-this.blink / 0.16 * Math.PI) : 0, P.lid); }
    else { const { tail: kt = 1, hair: kh = 1, ear: ke = 1 } = R.sway, s = this.sway, t = this.tail, g = P.wag; b.t1.rotation.set(t * 0.42 * kt, (s * 0.5 + g * 0.6) * kt, 0); b.t2.rotation.set(t * 0.3 * kt, (s * 0.5 + g) * kt, 0); b.t3.rotation.set(t * 0.3 * kt, (s * 0.5 + g * 1.1) * kt, 0); b.c1.rotation.set(-t * 0.2 * kh, 0, s * 0.24 * kh); b.c2.rotation.set(-t * 0.45 * kh, 0, s * 0.5 * kh); b.earR.rotation.set(t * 0.3 * ke, 0, (-t * 0.2 + s * 0.2) * ke); b.earL.rotation.set(t * 0.3 * ke, 0, (t * 0.2 + s * 0.2) * ke); this.m.p.face(P.mood); }
  }
}
