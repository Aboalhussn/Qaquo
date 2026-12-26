// Which skins of one's own have been looked at in the shop: the others get a dot. Small on purpose, the start menu may use it too: news(wallet) = chests to open + skins never looked at.
const KEY = 'qaquo-skins-seen'; let seen = null;
const all = () => { if (!seen) { seen = new Set(); try { for (const id of JSON.parse(localStorage.getItem(KEY)) || []) seen.add(id); } catch { /* private mode, or something odd was saved */ } } return seen; };
export const isNew = (wallet, id) => wallet.has(id) && !all().has(id);
export function markSeen(id) { if (all().has(id)) return false; seen.add(id); try { localStorage.setItem(KEY, JSON.stringify([...seen])); } catch { /* private mode */ } return true; }
export const unseen = wallet => wallet.own.filter(id => !all().has(id));
export const news = wallet => Object.values(wallet.chests).reduce((a, n) => a + n, 0) + unseen(wallet).length;
