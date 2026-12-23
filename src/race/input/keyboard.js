// event.code is the place of the key, so an Arabic layout works the same.
const KEYS = {
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'gas', KeyW: 'gas', ArrowDown: 'brake', KeyS: 'brake',
  ShiftLeft: 'drift', ShiftRight: 'drift', Space: 'drift', KeyE: 'item', KeyX: 'item', Enter: 'item', NumpadEnter: 'item', KeyR: 'reset',
};
export function createKeyboard(latch) {
  const mine = new Set();
  const clear = () => { for (const code of mine) latch.release(KEYS[code], code); mine.clear(); };
  const down = e => {
    const c = KEYS[e.code];
    if (!c || e.ctrlKey || e.metaKey || e.altKey || e.target?.closest?.('input,textarea,select,[contenteditable],.qr-screen')) return;
    e.preventDefault(); // no page scroll, no click on a focused button
    if (e.repeat || mine.has(e.code)) return;
    mine.add(e.code); latch.press(c, e.code);
  };
  const up = e => {
    if (e.key === 'Meta') return clear(); // macOS sends no keyup for keys held with Cmd
    if (mine.delete(e.code)) latch.release(KEYS[e.code], e.code);
  };
  addEventListener('keydown', down); addEventListener('keyup', up);
  return { clear, dispose() { clear(); removeEventListener('keydown', down); removeEventListener('keyup', up); } };
}
