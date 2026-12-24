import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import { Hub } from './netlify/server/rooms.js';
import { PadHub } from './netlify/server/pads.js';
import { lanJson } from './scripts/lan.mjs';
// `npm run dev` also runs the rooms and the joystick phones, with the same code as online, and tells the page its wifi address.
function join(s) {
  if (!s.httpServer) return; const hub = new Hub(), pads = new PadHub(); hub.attach(s.httpServer); pads.attach(s.httpServer); s.httpServer.on('close', () => { hub.close(); pads.close(); });
  s.middlewares.use('/lan.json', async (q, r) => { r.setHeader('content-type', 'application/json'); r.setHeader('cache-control', 'no-store'); r.end(JSON.stringify(await lanJson(s.httpServer.address().port))); });
  s.middlewares.use((q, r, next) => { q.url = q.url.replace(/^\/j(?=\?|$)/, '/pad.html'); next(); }); // what the QR code opens
}
const rooms = { name: 'rooms', configureServer: join, configurePreviewServer: join };
const pages = Object.fromEntries(['index', 'pad'].map(p => [p, fileURLToPath(new URL(`./${p}.html`, import.meta.url))]).filter(([, f]) => fs.existsSync(f)));
export default defineConfig({ plugins: [rooms], server: { host: true }, preview: { host: true }, build: { target: 'es2022', rollupOptions: { input: pages } } });
