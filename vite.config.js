import { defineConfig } from 'vite';
import { Hub } from './netlify/server/rooms.js';
import { lanJson } from './scripts/lan.mjs';
// `npm run dev` also runs the rooms, with the same code as online, and tells the page its wifi address.
function join(s) {
  if (!s.httpServer) return; const hub = new Hub(); hub.attach(s.httpServer); s.httpServer.on('close', () => hub.close());
  s.middlewares.use('/lan.json', async (q, r) => { r.setHeader('content-type', 'application/json'); r.setHeader('cache-control', 'no-store'); r.end(JSON.stringify(await lanJson(s.httpServer.address().port))); });
}
const rooms = { name: 'rooms', configureServer: join, configurePreviewServer: join };
export default defineConfig({ plugins: [rooms], server: { host: true }, preview: { host: true }, build: { target: 'es2022' } });
