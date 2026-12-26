// What a cup gives for the skin shop: beads and a chest, once for each cup, on this player's own device. Without the shop nothing happens.
// See racing-game/wallet-contract.md: globalThis.qaquoWallet is there when the game has the shop.
const PRIZE = [null, { beads: 300, chest: 'babil' }, { beads: 200, chest: 'copper' }, { beads: 150, chest: 'reed' }], REST = { beads: 100 }, KEY = 'qaquo-cup-paid';
let paid = null; const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
// -> { beads, chest } that this cup gave, also when it was given before (the page came back); null: nothing for me
export function cupPrize(view) {
  const me = view.rows.find(r => r.id === view.me), shop = globalThis.qaquoWallet; if (!shop?.give || !view.over || !me?.rounds.some(Boolean)) return null; const p = PRIZE[me.place] || REST, old = paid === view.id || read().includes(view.id);
  if (!old) { paid = view.id; try { localStorage.setItem(KEY, JSON.stringify([...read(), view.id].slice(-20))); } catch { /* private mode */ } shop.give({ ...p, why: 'cup' }); } return p;
}
