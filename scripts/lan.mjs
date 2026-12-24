// Which address can a phone on the same wifi open? Used by `npm start` and by `npm run dev`.
import os from 'node:os';
import dgram from 'node:dgram';

const FAKE = /vethernet|wsl|virtualbox|vbox|vmware|vmnet|docker|^br-|^veth|virbr|hyper-v|loopback|hamachi|tailscale|zerotier|radmin|wireguard|nordlynx|openvpn|\bvpn\b|^(tun|tap|utun|wg|ppp|awdl|llw|bridge|anpi)\d*/i;
const FAKE_MAC = /^(0a:00:27|08:00:27|00:50:56|00:0c:29|00:05:69|00:15:5d|02:42|7a:79)/i; // VirtualBox, VMware, Hyper-V, Docker, Hamachi
const WIFI = /wi-?fi|wlan|wireless|^wl|لاسلكي/i;
const isPrivate = a => /^192\.168\./.test(a) ? 30 : /^10\./.test(a) ? 20 : /^172\.(1[6-9]|2\d|3[01])\./.test(a) ? 15 : 0;

// The address this computer uses to reach the internet. Nothing is sent: connecting a UDP socket only picks the way out.
const wayOut = () => new Promise(done => {
  const s = dgram.createSocket('udp4'), end = a => { clearTimeout(limit); try { s.close(); } catch { /* closed */ } done(a); }, limit = setTimeout(() => end(null), 500);
  s.on('error', () => end(null)); try { s.connect(53, '1.1.1.1', () => { try { end(s.address().address); } catch { end(null); } }); } catch { end(null); }
});

// Best first: [{ address, name, real }]. real = looks like a true wifi or cable address.
export function rank(interfaces, out = null) {
  const list = [];
  for (const [name, all] of Object.entries(interfaces)) for (const i of all || []) {
    if (i.internal || !(i.family === 'IPv4' || i.family === 4) || /^(169\.254|127)\./.test(i.address)) continue;
    const local = isPrivate(i.address), leads = i.address === out, vpn = /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./.test(i.address), fake = FAKE.test(name) || FAKE_MAC.test(i.mac || '') || vpn || (!local && !leads); // some big networks give public addresses
    // A Hyper-V "external switch" carries the true address under a virtual name; the way out tells.
    list.push({ address: i.address, name, real: !fake || (leads && local > 0 && /vethernet/i.test(name)), score: local + (WIFI.test(name) ? 10 : 0) + (leads ? 60 : 0) - (fake ? 100 : 0) });
  }
  return list.sort((a, b) => Number(b.real) - Number(a.real) || b.score - a.score).map(({ address, name, real }) => ({ address, name, real }));
}
export const lanAddresses = async () => rank(os.networkInterfaces(), await wayOut());

// GET /lan.json: the page asks for it when it was opened on localhost, so the invitation link works on the friends' phones.
// pads: this server also seats phones as joysticks (netlify/server/pads.js).
export async function lanJson(port, extra = {}) {
  const l = await lanAddresses(), url = a => `http://${a.address}:${port}`;
  return { app: 'qaquo', pads: true, url: l[0]?.real ? url(l[0]) : null, others: l.slice(l[0]?.real ? 1 : 0).map(url), ...extra };
}
