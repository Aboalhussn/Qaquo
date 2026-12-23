// Keyboard and touch in one input object, see emptyInput in sim/state.js.
// Call read() once per physics step (or only in frames that run a step): each read uses up the short taps.
import { emptyInput } from '../sim/state.js';
import { touchDevice } from '../ui/dom.js';
import { createKeyboard } from './keyboard.js';
import { createLatch } from './latch.js';
import { createTouch } from './touch.js';

export function createInput({ root = document.body, touch: isTouch = touchDevice() } = {}) {
  const latch = createLatch(), keys = createKeyboard(latch), touch = isTouch ? createTouch(root, latch) : null;
  const clear = () => { keys.clear(); touch?.clear(); latch.clear(); };
  const hidden = () => { if (document.hidden) clear(); };
  addEventListener('blur', clear); addEventListener('pagehide', clear); document.addEventListener('visibilitychange', hidden);
  return {
    isTouch,
    read() {
      const i = emptyInput(), l = latch.take('left'), r = latch.take('right');
      i.steer = l && r ? (latch.newest('left', 'right') === 'left' ? -1 : 1) : l ? -1 : r ? 1 : 0; // both held: the newer wins
      i.throttle = latch.take('gas') ? 1 : 0; i.brake = latch.take('brake') ? 1 : 0;
      i.drift = latch.take('drift'); i.item = latch.take('item'); i.reset = latch.take('reset');
      return i;
    },
    setTouchVisible(on) { latch.forget(); keys.setActive(!!on); touch?.setVisible(!!on); },
    clear,
    dispose() { clear(); keys.dispose(); touch?.dispose(); removeEventListener('blur', clear); removeEventListener('pagehide', clear); document.removeEventListener('visibilitychange', hidden); },
  };
}
