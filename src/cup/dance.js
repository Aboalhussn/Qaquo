// Dances for the podium, for both skeletons: the painters ('paint') and the war people ('war').
// createDance(character, { rig, style, seed, winner, color }) -> { style, update(dt, beat), stop(), dispose() }
//   character: what createPainter / createCharacter return. update() is called INSTEAD of character.update (calling both is harmless: the dance wins).
//   Until the first update() the character is untouched, so it can still run or jump to its place; the dance then grows out of that pose.
//   beat: one clock for everybody, in beats: beatAt(seconds since the music of the podium began). dt in seconds.
//   style: a name of STYLES; without one the seed picks. winner: true = the winner's own big dance.
//   color: of the cloth that a chobi dancer swings (one small mesh in character.root).
//   stop(): the dance fades out within 0.3 s; from then on character.update(dt, s) must run BEFORE update(). dispose() lets go at once.
// crewStyles(n, seed) -> n different styles for the people on the steps, the winner's not among them. 'clap' is for those who stand beside: they clap and sway.
import { Puppet, rigOf, newPose } from './dance/rig.js';
import { DANCES } from './dance/dances.js';
import { Cloth } from './dance/cloth.js';
import { sm } from './dance/tracks.js';
export const BPM = 112, beatAt = seconds => seconds * BPM / 60;
export const STYLES = ['chobi', 'hop', 'groove', 'roll', 'mashoof'];
export const crewStyles = (n, seed = 0) => Array.from({ length: n }, (_, i) => STYLES[(Math.abs(seed | 0) + i * 2) % STYLES.length]);
const other = o => { o.hx = -o.hx; o.spin = -o.spin; for (const k of ['hr', 'cr', 'hd']) { o[k][1] = -o[k][1]; o[k][2] = -o[k][2]; } let q = o.armR; o.armR = o.armL; o.armL = q; q = o.shR; o.shR = o.shL; o.shL = q; q = o.footR; o.footR = o.footL; o.footL = q; for (const f of [o.footR, o.footL]) { f.x = -f.x; f.yaw = -f.yaw; f.turn = -f.turn; f.twist = -f.twist; } o.wag = -o.wag; };
export function createDance(character, { rig = 'paint', style = null, seed = 0, winner = false, color = 0xffc63a } = {}) {
  style = DANCES[style] ? style : winner ? 'champion' : crewStyles(1, seed)[0]; const { mover, vis } = character.dancer, R = rigOf(character, rig), D = DANCES[style](R), P = newPose(), puppet = new Puppet(character, R), n = Math.abs(seed | 0);
  // people who dance the same dance are not twins: one goes left when the other goes right, some start half way
  const turned = n % 2 === 1, shift = D.beats > 4 && (n >> 1) % 2 ? D.beats / 2 : 0; let k = 0, going = true, done = false; let cloth = null, led = false;
  return {
    style,
    update(dt, beat) {
      if (done) return; if (!led) { if (!going) return this.dispose(); led = mover.led = true; mover.ran = false; puppet.keep(); if (D.cloth) cloth = new Cloth(character.root, color); } dt = Math.min(0.1, Math.max(0, dt || 0)); k += (going ? dt : -dt) / 0.3; if (k <= 0 && !going) return this.dispose(); k = Math.min(1, k); if (!going) puppet.keep();
      const b = (((beat + shift) % D.beats) + D.beats) % D.beats; P.footR.twist = P.footL.twist = 0; P.air = 0; D.feet[0](b, P.footR); D.feet[1](b, P.footL); D.pose(b, P); if (turned) other(P); puppet.set(P, dt, beat); puppet.blend(sm(0, 1, k)); cloth?.update(dt, turned ? mover.b.handL : mover.b.handR, R, sm(0, 1, k));
      if (vis && !mover.ran) vis.update(dt); mover.ran = false;
    },
    stop() { if (going) { going = false; mover.led = false; } }, dispose() { done = true; if (!led) return; led = mover.led = false; puppet.free(); cloth?.dispose(); cloth = null; },
  };
}
