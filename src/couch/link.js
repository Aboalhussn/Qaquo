// The computer's line to the phones. status: 'connecting' | 'on' | 'reconnecting' | 'elsewhere' (this party was opened in another tab) | 'off'
// 'pads' also fires after every (re)connection, so whoever listens to it alone always has the whole list.
import { PADS, readSeat, isKey } from '../../shared/pads.js';
import { createLine, emitter, keep, tokenIn } from '../pad/link.js';

export function createScreenLink({ url = `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}${PADS.path}` } = {}) {
  const { fire, on } = emitter(), me = tokenIn(keep('sessionStorage', 'qaquo-couch')), last = keep('sessionStorage', 'qaquo-couch-key'); let key = null, pads = [];
  const line = createLine({
    url, status: s => fire('status', s), hello: () => ({ t: 'screen', token: me, key: isKey(key) ? key : last.get() ?? undefined }), // the old key, in case the server was restarted
    bin(b) { const i = readSeat(b); if (i) fire('input', i); },
    text(m) {
      if (m.t === 'party') { key = m.key; last.set(key); pads = m.pads; line.ready(); fire('party', { key, pads }); fire('pads', pads); }
      else if (m.t === 'pads') { pads = m.pads; fire('pads', pads); } else if (m.t === 'up') fire('up', { seat: m.seat, m: m.m });
      else if (m.t === 'err') line.again(3000);
    },
  });
  return { on, get key() { return key; }, get pads() { return pads; }, get status() { return line.status; }, down(m, seat) { return line.say({ t: 'down', seat, m }); }, kick(seat) { return line.say({ t: 'kick', seat }); }, close: line.stop };
}
