// Car states travel as small binary packets; everything else is JSON.
// h = rotation about Y in radians, 0 facing -Z (same as the cars and startSlots).
export const UP_BYTES = 24, CAR_BYTES = 28;
export const norm = a => { a %= Math.PI * 2; return a > Math.PI ? a - Math.PI * 2 : a < -Math.PI ? a + Math.PI * 2 : a; };
const i16 = v => Math.max(-32767, Math.min(32767, Math.round(v) || 0)), i8 = v => Math.max(-127, Math.min(127, Math.round(v) || 0));
export function packUp(race, t, c) {
  const b = new DataView(new ArrayBuffer(UP_BYTES));
  b.setUint8(0, 1); b.setUint8(1, c.item | 0); b.setInt8(2, i8(c.steer * 100)); b.setUint8(3, race & 255); b.setInt32(4, Math.round(t));
  b.setFloat32(8, c.x); b.setFloat32(12, c.z); b.setInt16(16, i16(c.y * 100)); b.setInt16(18, i16(norm(c.h) * 10000)); b.setInt16(20, i16(c.v * 100)); b.setUint16(22, c.flags & 255);
  return b.buffer;
}
export function readUp(b) {
  if (b.byteLength !== UP_BYTES || b.getUint8(0) !== 1) return null;
  const o = { item: b.getUint8(1), steer: b.getInt8(2) / 100, race: b.getUint8(3), t: b.getInt32(4), x: b.getFloat32(8), z: b.getFloat32(12), y: b.getInt16(16) / 100, h: b.getInt16(18) / 10000, v: b.getInt16(20) / 100, flags: b.getUint16(22) & 255 };
  return Number.isFinite(o.x) && Number.isFinite(o.z) ? o : null;
}
export function packSnap(race, t, cars) {
  const b = new DataView(new ArrayBuffer(8 + cars.length * CAR_BYTES)); b.setUint8(0, 2); b.setUint8(1, cars.length); b.setUint8(2, race & 255); b.setInt32(4, t);
  cars.forEach((c, k) => {
    const o = 8 + k * CAR_BYTES; b.setUint8(o, c.id); b.setUint8(o + 1, c.pos); b.setInt8(o + 2, i8(c.steer * 100)); b.setUint8(o + 3, c.item | 0); b.setInt32(o + 4, c.t); b.setFloat32(o + 8, c.x); b.setFloat32(o + 12, c.z);
    b.setInt16(o + 16, i16(c.y * 100)); b.setInt16(o + 18, i16(norm(c.h) * 10000)); b.setInt16(o + 20, i16(c.v * 100)); b.setUint16(o + 22, c.flags); b.setFloat32(o + 24, c.prog);
  });
  return b.buffer;
}
export function readSnap(buf) {
  const b = buf instanceof ArrayBuffer ? new DataView(buf) : new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  if (b.byteLength < 8 || b.getUint8(0) !== 2 || b.byteLength !== 8 + b.getUint8(1) * CAR_BYTES) return null; const cars = [];
  for (let k = 0, n = b.getUint8(1); k < n; k++) { const o = 8 + k * CAR_BYTES; cars.push({ id: b.getUint8(o), pos: b.getUint8(o + 1), steer: b.getInt8(o + 2) / 100, item: b.getUint8(o + 3), t: b.getInt32(o + 4), x: b.getFloat32(o + 8), z: b.getFloat32(o + 12), y: b.getInt16(o + 16) / 100, h: b.getInt16(o + 18) / 10000, v: b.getInt16(o + 20) / 100, flags: b.getUint16(o + 22), prog: b.getFloat32(o + 24) }); }
  return { race: b.getUint8(2), t: b.getInt32(4), cars };
}
