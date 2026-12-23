import { defineConfig } from 'vite';
import { Hub } from './netlify/server/rooms.js';
// `npm run dev` also runs the rooms, with the same code as online.
const rooms = { name: 'rooms', configureServer(s) { if (s.httpServer) { const hub = new Hub(); hub.attach(s.httpServer); s.httpServer.on('close', () => hub.close()); } } };
export default defineConfig({ plugins: [rooms], build: { target: 'es2022' } });
