// Remembers presses between two reads, so a tap shorter than a frame is still seen, exactly once.
// Several sources (keys, fingers) can hold the same control.
export function createLatch() {
  const held = new Map();   // control -> Set of sources
  const tapped = new Set(); // pressed since the last read
  const again = new Set();  // let go and pressed again since the last read
  const seen = new Set();   // reported as down by the last read
  const order = [];         // held left/right, newest last
  const is = c => (held.get(c)?.size ?? 0) > 0;
  return {
    is,
    press(c, src) {
      let s = held.get(c); if (!s) held.set(c, s = new Set());
      if (s.has(src)) return;
      if (!s.size) { if (seen.has(c)) again.add(c); tapped.add(c); order.push(c); }
      s.add(src);
    },
    release(c, src) {
      const s = held.get(c);
      if (s?.delete(src) && !s.size) order.splice(order.lastIndexOf(c), 1);
    },
    forget() { tapped.clear(); again.clear(); }, // drop taps nobody read, e.g. made in the menu
    clear() { held.clear(); tapped.clear(); again.clear(); order.length = 0; },
    // Call once per read for every control.
    take(c) {
      let v = is(c) || tapped.has(c);
      if (again.delete(c)) v = false;          // show the gap first; the new press comes with the next read
      else tapped.delete(c);
      v ? seen.add(c) : seen.delete(c);
      return v;
    },
    newest(a, b) { return order.lastIndexOf(a) > order.lastIndexOf(b) ? a : b; },
  };
}
