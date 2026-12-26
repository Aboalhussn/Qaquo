// What the computer's QR says: http://HOST:PORT/j?k=1234, with &l=en when that computer plays in English. Only computers at home count, so a code on a wall cannot send the app elsewhere.
export const latin = s => s.replace(/[٠-٩]/g, d => d.charCodeAt(0) - 0x660).replace(/[۰-۹]/g, d => d.charCodeAt(0) - 0x6f0);
const home = h => {
  if (/^([a-z0-9-]{1,63}\.)+local$/i.test(h)) return true; const p = h.split('.');
  if (p.length !== 4 || !p.every(n => /^(0|[1-9]\d{0,2})$/.test(n) && n < 256)) return false; const [a, b] = p.map(Number);
  return a === 10 || (a === 172 && b > 15 && b < 32) || (a === 192 && b === 168);
};
// 'http://192.168.1.7:5173' or without http -> '192.168.1.7:5173', null when it is not an address at home
export function homeAt(url) {
  const m = /^(?:http:\/\/)?([a-z0-9.-]+)(?::(\d{1,5}))?\/?$/i.exec(url || ''), port = m && Number(m[2] ?? 80);
  return m && home(m[1]) && port > 0 && port < 65536 ? `${m[1]}:${port}` : null;
}
export function readCode(text) {
  const m = /^(http:\/\/[^/?#]+)\/j\?k=(\d{4})(?:&l=en)?$/i.exec(String(text).trim()), at = m && homeAt(m[1]);
  return at ? { k: m[2], at } : null;
}
export const padPage = ({ k, at }) => `pad.html?k=${k}&at=${at}`;
