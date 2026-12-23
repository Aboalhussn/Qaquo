// event.code is the place of the key, so an Arabic layout works the same.
const KEYS = {
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'gas', KeyW: 'gas', ArrowDown: 'brake', KeyS: 'brake',
  ShiftLeft: 'drift', ShiftRight: 'drift', Space: 'drift', KeyE: 'item', KeyX: 'item', Enter: 'item', NumpadEnter: 'item', KeyR: 'reset',
};
const HOLD = new Set(['left', 'right', 'gas', 'brake']);
export function createKeyboard(latch) {
  const mine = new Set(); let active = false;
  const clear = () => { for (const code of mine) latch.release(KEYS[code], code); mine.clear(); };
  const down = e => {
    const c = KEYS[e.code];
    if (!active || !c || e.ctrlKey || e.metaKey || e.altKey || e.target?.closest?.('input,textarea,select,[contenteditable],.qr-screen')) return;
    e.preventDefault(); // no page scroll, no click on a focused button
    if (mine.has(e.code) || (e.repeat && !HOLD.has(c))) return; // a wheel or gas key already held when the race starts still counts
    mine.add(e.code); latch.press(c, e.code);
  };
  const up = e => {
    if (e.key === 'Meta') return clear(); // macOS sends no keyup for keys held with Cmd
    if (mine.delete(e.code)) latch.release(KEYS[e.code], e.code);
  };
  addEventListener('keydown', down); addEventListener('keyup', up);
  // Off outside a race: the front screens, the rooms and the war mode need Space, Enter and the arrows themselves.
  return { clear, setActive(on) { active = on; }, dispose() { clear(); removeEventListener('keydown', down); removeEventListener('keyup', up); } };
}
