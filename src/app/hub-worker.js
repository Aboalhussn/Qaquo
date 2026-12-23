// The rooms, inside the phone of whoever hosts. A worker, so a heavy frame of the game never delays the friends.
// In: { url } connect to the app's /hub, { stop } end. Out: 'on' connected, 'ended'.
import { Hub } from '../../netlify/server/rooms.js'; // its `ws` is ws-shim.js here (vite.config.js)
import { createBridge } from './ws-shim.js';

let ws = null, url = '', timer = 0, tries = 0, stopping = false;
const bridge = createBridge(new Hub(), f => { if (ws?.readyState === 1) ws.send(f); });
const until = async (f, ms) => { for (const t = Date.now(); !f() && Date.now() - t < ms;) await new Promise(r => setTimeout(r, 20)); };
function connect() {
  const w = ws = new WebSocket(url); w.binaryType = 'arraybuffer';
  w.onopen = () => { tries = 0; self.postMessage('on'); };
  w.onmessage = e => { if (typeof e.data !== 'string') bridge.frame(e.data); };
  w.onclose = () => { bridge.drop(); if (!stopping) timer = setTimeout(connect, Math.min(2000, 150 * 2 ** tries++)); };
}
async function stop() {
  if (stopping) return; stopping = true; clearTimeout(timer);
  if (ws?.readyState === 1) { bridge.bye(); await until(() => !bridge.size && !ws.bufferedAmount, 1000); }
  bridge.close(); await until(() => !ws?.bufferedAmount, 500);
  ws?.close(); await until(() => !ws || ws.readyState === 3, 500); // closed = the app has read all of it
  self.postMessage('ended'); self.close();
}
self.onmessage = ({ data: m }) => { if (m.stop) stop(); else if (!url) { url = m.url; connect(); } };
