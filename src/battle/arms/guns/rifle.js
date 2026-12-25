// «ذيب»: assault rifle. Long raked body, handguard slashed by four claw cuts with the coral light behind them, raked magazine, bare short stock.
import { merge, plate, block, box, pipe, P, INK, GRAPH, STEEL, PALE, matte, satin, metal, glow } from './kit.js';
const RED = 0xf0301f, MID = 0x676a78, BRIGHT = 0xc3cad8, S = [-1, 1]; // RED is deeper than the tint: the light lifts it to coral
// A thin plate on both flanks, x = distance from the middle.
const sides = (pts, x, t, colour, o = {}, b = 0.002) => S.map(s => plate(pts, t, colour, { ...o, x: s * x }, b));
// The claw cuts: where each starts at the bottom edge; dark ribs between them lean forward.
const CUT = [0.3, 0.354, 0.408, 0.462], W = 0.031, LEAN = 0.046, LO = 0.07, HI = 0.126;
const rib = ([a, b]) => plate([[a, LO], [b, LO], [b + LEAN, HI], [a + LEAN, HI]], 0.056, GRAPH, matte, 0.002);
const MAG = [0.142, 0.05], BOLT = [0.13, 0.129];
export default function (close) { // close = for the owner's eyes: the window of the sight is clear
  const body = merge([
    // receiver: lower with a raked magazine well, long upper with cut ends
    plate([[-0.07, 0.036], [-0.088, 0.096], [0.262, 0.096], [0.256, 0.062], [0.218, 0.03], [0.21, 0.008], [0.1, 0.014], [0.084, 0.036]], 0.05, MID, matte, 0.007),
    plate([[-0.122, 0.096], [-0.13, 0.124], [-0.085, 0.153], [0.262, 0.153], [0.296, 0.132], [0.276, 0.09]], 0.056, INK, satin, 0.009),
    // pale flank, one calm blade with a notch where the bolt runs
    ...sides([[-0.112, 0.112], [-0.084, 0.14], [0.014, 0.14], [0.034, 0.111], [0.158, 0.111], [0.18, 0.141], [0.246, 0.141], [0.276, 0.126], [0.206, 0.068], [0.084, 0.068], [0.056, 0.092], [0.04, 0.097], [-0.092, 0.097]], 0.031, 0.01, PALE, satin, 0.003),
    ...sides([[0.196, 0.078], [0.204, 0.078], [0.242, 0.109], [0.234, 0.109]], 0.0365, 0.002, RED, glow, 0.0005), // thin light on the edge of the blade
    ...sides([[-0.064, 0.05], [-0.052, 0.05], [-0.052, 0.062], [-0.064, 0.062]], 0.031, 0.006, STEEL, metal, 0.002), // pins
    ...sides([[0.064, 0.05], [0.076, 0.05], [0.076, 0.062], [0.064, 0.062]], 0.031, 0.006, STEEL, metal, 0.002),
    // handguard: roof, keel and raked ribs around the light; it opens like a jaw at the front
    plate([[0.27, 0.12], [0.264, 0.153], [0.5, 0.147], [0.584, 0.122], [0.575, 0.114]], 0.052, MID, satin, 0.008),
    plate([[0.25, 0.05], [0.262, 0.077], [0.53, 0.08], [0.566, 0.066], [0.5, 0.046], [0.34, 0.04]], 0.048, GRAPH, matte, 0.007),
    plate([[0.25, LO], [CUT[0], LO], [CUT[0] + LEAN, HI], [0.25, HI]], 0.056, GRAPH, matte, 0.002), ...CUT.map((c, i) => rib([c + W, i < 3 ? CUT[i + 1] : 0.516])),
    P(box(0.034, 0.05, 0.22), RED, { y: 0.099, z: -0.41, ...glow }),
    // barrel and cut muzzle
    P(pipe([[0.0, 0.52], [0.0195, 0.52], [0.0195, 0.61], [0.0, 0.61]], 10), STEEL, { y: 0.1, ...metal }),
    plate([[0.602, 0.083], [0.602, 0.117], [0.612, 0.123], [0.672, 0.12], [0.694, 0.104], [0.676, 0.08]], 0.04, INK, satin, 0.006),
    ...[0.62, 0.644].flatMap(f => sides([[f, 0.09], [f + 0.012, 0.113], [f + 0.024, 0.113], [f + 0.012, 0.09]], 0.0205, 0.003, STEEL, metal, 0.0008)),
    // short stock with an open window
    plate([[-0.1, 0.1], [-0.1, 0.136], [-0.24, 0.142], [-0.24, 0.116]], 0.034, INK, satin, 0.006),
    plate([[-0.074, 0.05], [-0.084, 0.082], [-0.225, 0.034], [-0.225, 0.0]], 0.026, GRAPH, matte, 0.005),
    plate([[-0.21, -0.012], [-0.222, 0.05], [-0.215, 0.15], [-0.262, 0.15], [-0.272, 0.09], [-0.256, -0.022]], 0.046, MID, matte, 0.007),
    plate([[-0.135, 0.144], [-0.145, 0.158], [-0.262, 0.162], [-0.262, 0.15]], 0.036, PALE, satin, 0.004), // cheek rest
    // grip and guard
    plate([[-0.042, 0.038], [0.026, 0.038], [0.008, -0.03], [-0.018, -0.122], [-0.07, -0.114], [-0.046, -0.03]], 0.04, INK, matte, 0.008),
    plate([[0.018, 0.036], [0.03, -0.022], [0.076, -0.022], [0.1, 0.02], [0.088, 0.02], [0.07, -0.012], [0.038, -0.012], [0.03, 0.036]], 0.016, INK, matte, 0.002),
    // broken rail, low sight with two posts, front blade
    block(0.026, 0.01, 0.12, GRAPH, { y: 0.166, z: -0.035, ...matte }, 0.003),
    ...[0.13, 0.164, 0.198, 0.232].map(f => plate([[f, 0.158], [f + 0.006, 0.17], [f + 0.022, 0.17], [f + 0.022, 0.158]], 0.026, GRAPH, matte, 0.002)),
    ...S.map(s => plate([[-0.022, 0.168], [-0.004, 0.2], [0.06, 0.196], [0.092, 0.168]], 0.007, INK, { ...satin, x: s * 0.017 }, 0.002)),
    P(box(0.03, 0.004, 0.05), INK, { y: 0.199, z: -0.028, ...satin }),
    ...(close ? [] : [P(box(0.026, 0.022, 0.003), RED, { y: 0.184, z: -0.05, ...glow })]),
    plate([[0.44, 0.154], [0.456, 0.18], [0.466, 0.18], [0.498, 0.15]], 0.01, INK, matte, 0.002),
  ]);
  const bolt = merge([block(0.071, 0.024, 0.05, BRIGHT, satin, 0.005), plate([[-0.012, -0.007], [-0.022, 0.009], [-0.002, 0.009], [0.008, -0.007]], 0.1, BRIGHT, satin, 0.002)]);
  const mag = merge([
    plate([[-0.034, 0.0], [0.034, 0.0], [0.054, -0.07], [0.094, -0.15], [0.032, -0.168], [-0.01, -0.08]], 0.034, GRAPH, satin, 0.006),
    plate([[0.026, -0.154], [0.094, -0.136], [0.102, -0.158], [0.026, -0.178]], 0.044, INK, matte, 0.005),
    ...sides([[0.004, -0.044], [0.013, -0.044], [0.057, -0.142], [0.048, -0.145]], 0.0185, 0.004, RED, glow, 0.001),
  ]);
  return {
    len: 0.97, muzzle: [0, 0.101, -0.705], fore: [0, 0.046, -0.35], recoil: [0.03, 0.022], body,
    moves: [{ geo: bolt, at: [0, BOLT[1], -BOLT[0]] }, { geo: mag, at: [0, MAG[1], -MAG[0]] }],
    act(mv, { shot, re, ease }) {
      const [b, m] = mv, part = (a, z) => Math.min(1, Math.max(0, (re - a) / (z - a)));
      // bolt: snaps back and runs home inside one shot (0.118 s apart); racked by hand at the end of a reload
      const c = shot < 0.02 ? shot / 0.02 : Math.max(0, 1 - (shot - 0.02) / 0.07), rack = re < 1 ? ease(part(0.76, 0.86)) - part(0.88, 0.94) : 0;
      b.position.z = -BOLT[0] + 0.07 * Math.max(c, rack);
      // magazine: slides out along its own rake and drops, a new one comes up and clicks home
      const out = part(0.08, 0.3), k = re === 1 ? 0 : re < 0.42 ? out * out : 1 - ease(part(0.42, 0.66));
      m.visible = re === 1 || out < 1 || re > 0.42;
      m.position.y = MAG[1] - 0.34 * k; m.position.z = -MAG[0] - 0.15 * k; m.rotation.x = 0.35 * k;
    },
  };
}
