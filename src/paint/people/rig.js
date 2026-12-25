// Skeleton of one painter. Everything hangs on a few lengths, so tall and short people share the same moves.
export function rig({ hip = 0.9, hipX = 0.078, thigh = 0.41, sh = [0.158, 1.318], arm = 0.252, fore = 0.232, neck = 1.385, chin = 1.412, head = 1, scale = 1, foot = 1 } = {}) {
  const ank = 0.095, r = { HIP: [hipX, hip], THI: thigh, SHI: hip - thigh - ank, ANK: ank, SH: sh, ELB: arm, WR: fore, SP: hip + 0.12, CH: hip + 0.27, NK: neck, HD: chin + 0.02, CHIN: chin, HK: head, scale, FOOT: foot };
  const w = sh[1] - arm - fore, k = hip - thigh; r.elbow = sh[1] - arm; r.wrist = w; r.knee = k;
  r.bones = [['hips', null, 0, hip, 0], ['spine', 'hips', 0, r.SP, 0], ['chest', 'spine', 0, r.CH, 0], ['neck', 'chest', 0, neck, 0.012], ['head', 'neck', 0, r.HD, 0.006], ['tail', 'head', 0, chin + 0.275 * head, 0.15], ['tail2', 'tail', 0, chin + 0.17 * head, 0.27], ['flap', 'chest', 0, neck - 0.01, 0.1],
    ...[['R', 1], ['L', -1]].flatMap(([S, s]) => [['arm' + S, 'chest', s * sh[0], sh[1], 0], ['fore' + S, 'arm' + S, s * sh[0], r.elbow, 0], ['hand' + S, 'fore' + S, s * sh[0], w, 0], ['thi' + S, 'hips', s * hipX, hip, 0], ['shi' + S, 'thi' + S, s * hipX, k, 0], ['foot' + S, 'shi' + S, s * hipX, ank, 0]])];
  r.idx = Object.fromEntries(r.bones.map((b, i) => [b[0], i])); return r;
}
