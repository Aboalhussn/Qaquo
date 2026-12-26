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
// The Android app knows where the camera hole is but cannot set env(), so it sets --app-top and so on. The larger one counts.
const wide = s => s.replace(/env\(\s*safe-area-inset-(top|right|bottom|left)\s*(?:,(?:[^()]|\([^()]*\))*)?\)(?!,var\(--app-)/g, 'max(env(safe-area-inset-$1,0px),var(--app-$1,0px))');
const safeArea = { name: 'safe-area', enforce: 'pre', transformIndexHtml: { order: 'pre', handler: wide },
  transform(code, id) { if (/\.(css|js|html)(\?|$)/.test(id) && !id.includes('/node_modules/') && code.includes('env(safe-area-inset-')) return { code: wide(code), map: null }; } };
// Pages get src/app/ws-shim.js as `ws`: rooms.js also runs in the Android app. This file and npm start run in node, with the real one.
const alias = [{ find: /^ws$/, replacement: fileURLToPath(new URL('./src/app/ws-shim.js', import.meta.url)) }];
const pages = Object.fromEntries(['index', 'pad'].map(p => [p, fileURLToPath(new URL(`./${p}.html`, import.meta.url))]).filter(([, f]) => fs.existsSync(f)));
// Before anything is drawn: src/app/side.js, which lays the game on its side in a phone's browser
const side = { name: 'side', transformIndexHtml: { order: 'pre', handler: s => wide(s.replace('<!-- side.js -->', () => `<script>${fs.readFileSync(new URL('./src/app/side.js', import.meta.url), 'utf8').replace(/^\s*\/\/.*\n/gm, '')}</script>`)) } };
export default defineConfig({ plugins: [rooms, safeArea, side], resolve: { alias }, server: { host: true }, preview: { host: true }, build: { target: 'es2022', rollupOptions: { input: pages } } });
