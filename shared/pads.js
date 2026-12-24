// Phones as joysticks: what the pad page, the computer's screen and the server agree on. See src/couch/README.md.
export const PADS = { max: 6, path: '/pad', keepMs: 120000, screenKeepMs: 60000, beatMs: 100, idleMs: 1000, staleMs: 700 };
export const BTN = { gas: 1, brake: 2, drift: 4, item: 8, reset: 16 };
export const UP_BYTES = 3, DOWN_BYTES = 4;
// phone -> server: [1, steer -127..127, buttons]. server -> screen: [1, seat, steer, buttons]
export const packPad = (steer, buttons) => { const b = new DataView(new ArrayBuffer(UP_BYTES)); b.setUint8(0, 1); b.setInt8(1, Math.max(-127, Math.min(127, Math.round(steer * 127) || 0))); b.setUint8(2, buttons & 31); return b.buffer; };
const view = b => (b instanceof ArrayBuffer ? new DataView(b) : new DataView(b.buffer, b.byteOffset, b.byteLength));
export function readSeat(buf) { const b = view(buf); return b.byteLength === DOWN_BYTES && b.getUint8(0) === 1 ? { seat: b.getUint8(1), steer: Math.max(-1, b.getInt8(2) / 127), buttons: b.getUint8(3) & 31 } : null; }
export const isKey = s => typeof s === 'string' && /^\d{4}$/.test(s);
