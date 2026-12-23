import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import { Hub } from './netlify/server/rooms.js';
import { lanJson } from './scripts/lan.mjs';
// `npm run dev` also runs the rooms, with the same code as online, and tells the page its wifi address.
function join(s) {
  if (!s.httpServer) return; const hub = new Hub(); hub.attach(s.httpServer); s.httpServer.on('close', () => hub.close());
  s.middlewares.use('/lan.json', async (q, r) => { r.setHeader('content-type', 'application/json'); r.setHeader('cache-control', 'no-store'); r.end(JSON.stringify(await lanJson(s.httpServer.address().port))); });
}
const rooms = { name: 'rooms', configureServer: join, configurePreviewServer: join };
// The Android app knows where the camera hole is but cannot set env(), so it sets --app-top and so on. The larger one counts.
const wide = s => s.replace(/env\(\s*safe-area-inset-(top|right|bottom|left)\s*(?:,(?:[^()]|\([^()]*\))*)?\)(?!,var\(--app-)/g, 'max(env(safe-area-inset-$1,0px),var(--app-$1,0px))');
const safeArea = { name: 'safe-area', enforce: 'pre', transformIndexHtml: { order: 'pre', handler: wide },
  transform(code, id) { if (/\.(css|js|html)(\?|$)/.test(id) && !id.includes('/node_modules/') && code.includes('env(safe-area-inset-')) return { code: wide(code), map: null }; } };
// Pages get src/app/ws-shim.js as `ws`: rooms.js also runs in the Android app. This file and npm start run in node, with the real one.
const alias = [{ find: /^ws$/, replacement: fileURLToPath(new URL('./src/app/ws-shim.js', import.meta.url)) }];
export default defineConfig({ plugins: [rooms, safeArea], resolve: { alias }, server: { host: true }, preview: { host: true }, build: { target: 'es2022' } });
