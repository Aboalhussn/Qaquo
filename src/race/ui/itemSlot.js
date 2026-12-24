// The star that holds the item, with its roulette. Used by the HUD and by the touch button;
// the HUD feeds every slot that exists, so the two need no wiring between them.
import { el, play, setClass } from './dom.js';
import { ITEM, star } from './icons.js';

const slots = new Set();
const ORDER = ['boost', 'bomb', 'shield', 'slow'];

export function createItemSlot(parent, { own = false } = {}) { // own = not fed with the rest: one of several people on this screen
  const root = el('span', 'qr-slot', star('qr-slot-star'), parent);
  const view = el('span', 'qr-slot-view', '', root);
  const reel = el('span', 'qr-reel', [...ORDER, ORDER[0]].map(i => ITEM[i]).join(''), view);
  const icon = el('span', 'qr-slot-icon', '', view);
  let spin = null, held = null, rate = 0;
  const slot = {
    el: root,
    set(item, roulette) {
      const rolling = !item && roulette > 0;
      setClass(root, 'is-rolling', rolling); setClass(root, 'is-held', !!item);
      if (rolling) {
        spin ??= reel.animate([{ transform: 'translateY(-80%)' }, { transform: 'translateY(0)' }], { duration: 420, iterations: Infinity });
        const r = roulette > 0.7 ? 1 : roulette > 0.35 ? 0.6 : 0.35; // slows down before it lands
        if (r !== rate) { rate = r; spin.playbackRate = r; }
      } else if (spin) { spin.cancel(); spin = null; rate = 0; }
      if (item !== held) {
        held = item;
        if (item) { icon.innerHTML = ITEM[item] ?? ITEM.boost; play(icon, [{ transform: 'scale(.3)' }, { transform: 'scale(1.3)', offset: 0.45 }, { transform: 'scale(1)' }], { duration: 340, easing: 'ease-out' }); }
      }
    },
    dispose() { spin?.cancel(); slots.delete(slot); root.remove(); },
  };
  if (!own) slots.add(slot);
  return slot;
}
export function feedItemSlots(item, roulette) { for (const s of slots) s.set(item, roulette); }
