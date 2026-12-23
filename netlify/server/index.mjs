// Entry point on Netlify Server: one long-lived process that holds every room.
import { createServer } from 'node:http';
import { onShutdown } from '@netlify/server';
import { Hub } from './rooms.js';
const hub = new Hub();
const server = createServer((req, res) => { res.writeHead(req.url === '/healthz' ? 200 : 404, { 'content-type': 'text/plain' }); res.end(req.url === '/healthz' ? 'ok' : 'not found'); });
hub.attach(server);
onShutdown(() => hub.close(1012));
export default server;
export const config = { path: ['/ws', '/healthz'], region: 'fra', scale: { min: 0, max: 1 } };
