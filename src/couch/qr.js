// QR codes for the address on the screen: bytes, error correction M, versions 1 to 6 (up to 106 bytes). ISO/IEC 18004.
const TOTAL = [26, 44, 70, 100, 134, 172], EC = [10, 16, 26, 18, 24, 16], BLOCKS = [1, 1, 1, 2, 2, 4]; // per version; M has equal blocks up to 6
const EXP = new Uint8Array(512), LOG = new Uint8Array(256); for (let i = 0, x = 1; i < 255; i++) { EXP[i] = EXP[i + 255] = x; LOG[x] = i; x = x & 128 ? (x << 1) ^ 0x11d : x << 1; }
const mul = (a, b) => (a && b ? EXP[LOG[a] + LOG[b]] : 0);
function ecOf(data, n) { // the remainder of data / generator(n)
  let g = [1]; for (let i = 0; i < n; i++) { const h = [...g, 0]; g.forEach((c, j) => { h[j + 1] ^= mul(c, EXP[i]); }); g = h; }
  const r = [...data, ...Array(n).fill(0)]; for (let i = 0; i < data.length; i++) { const f = r[i]; if (f) for (let j = 1; j <= n; j++) r[i + j] ^= mul(g[j], f); } return r.slice(data.length);
}
const MASK = [(r, c) => (r + c) % 2, r => r % 2, (r, c) => c % 3, (r, c) => (r + c) % 3, (r, c) => ((r >> 1) + Math.floor(c / 3)) % 2, (r, c) => ((r * c) % 2) + ((r * c) % 3), (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2, (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2];

function codewords(bytes, v) {
  const k = BLOCKS[v - 1], n = EC[v - 1], room = TOTAL[v - 1] - k * n, bits = []; const put = (x, len) => { for (let i = len - 1; i >= 0; i--) bits.push((x >> i) & 1); };
  put(4, 4); put(bytes.length, 8); for (const b of bytes) put(b, 8); put(0, Math.min(4, room * 8 - bits.length)); while (bits.length % 8) bits.push(0);
  const data = []; for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2)); for (let p = 0xec; data.length < room; p ^= 0xec ^ 0x11) data.push(p);
  const size = room / k, parts = Array.from({ length: k }, (_, i) => data.slice(i * size, (i + 1) * size)), ec = parts.map(p => ecOf(p, n)), out = [];
  for (let i = 0; i < size; i++) for (const p of parts) out.push(p[i]); for (let i = 0; i < n; i++) for (const e of ec) out.push(e[i]); return out;
}
function penalty(m) {
  const n = m.length; let p = 0, dark = 0;
  for (const at of [(a, b) => m[a][b], (a, b) => m[b][a]]) for (let a = 0; a < n; a++) {
    let run = 0, was = null, s = ''; for (let b = 0; b < n; b++) { const x = at(a, b); s += x ? 1 : 0; if (x === was) run++; else { was = x; run = 1; } if (run === 5) p += 3; else if (run > 5) p++; }
    for (const q of ['10111010000', '00001011101']) for (let i = s.indexOf(q); i >= 0; i = s.indexOf(q, i + 1)) p += 40;
  }
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) { if (m[r][c]) dark++; if (r && c && m[r][c] === m[r - 1][c] && m[r][c] === m[r][c - 1] && m[r][c] === m[r - 1][c - 1]) p += 3; }
  return p + Math.floor(Math.abs(dark * 20 - n * n * 10) / (n * n)) * 10;
}

export function qrMatrix(text) {
  const bytes = new TextEncoder().encode(text), v = TOTAL.findIndex((t, i) => bytes.length <= t - EC[i] * BLOCKS[i] - 2) + 1; if (!v) throw new RangeError('qr: text too long');
  const n = 17 + 4 * v, m = Array.from({ length: n }, () => Array(n).fill(false)), fixed = Array.from({ length: n }, () => Array(n).fill(false)), set = (r, c, x) => { if (r >= 0 && c >= 0 && r < n && c < n) { m[r][c] = !!x; fixed[r][c] = true; } };
  for (let i = 0; i < n; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  for (const [y, x] of [[3, 3], [3, n - 4], [n - 4, 3]]) for (let r = -4; r <= 4; r++) for (let c = -4; c <= 4; c++) { const d = Math.max(Math.abs(r), Math.abs(c)); set(y + r, x + c, d !== 2 && d !== 4); }
  if (v > 1) for (let r = -2; r <= 2; r++) for (let c = -2; c <= 2; c++) set(n - 7 + r, n - 7 + c, Math.max(Math.abs(r), Math.abs(c)) !== 1);
  // Which mask was used, written twice. Level M = 00.
  const format = k => { let r = k << 10; for (let i = 14; i >= 10; i--) if ((r >> i) & 1) r ^= 0x537 << (i - 10); const f = ((k << 10) | r) ^ 0x5412, bit = i => (f >> i) & 1;
    for (let i = 0; i < 6; i++) { set(i, 8, bit(i)); set(8, 5 - i, bit(9 + i)); } set(7, 8, bit(6)); set(8, 8, bit(7)); set(8, 7, bit(8));
    for (let i = 0; i < 8; i++) set(8, n - 1 - i, bit(i)); for (let i = 8; i < 15; i++) set(n - 15 + i, 8, bit(i)); set(n - 8, 8, true); };
  format(0); const words = codewords(bytes, v); let i = 0; // two columns at a time from the right, up and down in turn
  for (let c = n - 1, up = true; c > 0; c -= 2, up = !up) { if (c === 6) c = 5; for (let k = 0; k < n; k++) for (const x of [c, c - 1]) { const r = up ? n - 1 - k : k; if (!fixed[r][x]) { m[r][x] = i < words.length * 8 && !!((words[i >> 3] >> (7 - (i & 7))) & 1); i++; } } }
  const flip = k => { for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (!fixed[r][c] && MASK[k](r, c) === 0) m[r][c] = !m[r][c]; };
  let best = 0, least = Infinity; for (let k = 0; k < 8; k++) { flip(k); format(k); const p = penalty(m); if (p < least) { least = p; best = k; } flip(k); }
  flip(best); format(best); return m;
}
export function qrSvg(text) {
  const m = qrMatrix(text), n = m.length + 8; let d = ''; m.forEach((row, r) => { for (let c = 0; c < row.length; c++) if (row[c]) { let w = 1; while (row[c + w]) w++; d += `M${c + 4} ${r + 4}h${w}v1h-${w}z`; c += w; } });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h${n}v${n}H0z"/><path fill="#000" d="${d}"/></svg>`;
}
