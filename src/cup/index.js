// The screens of the cup: the table between the rounds and the podium at the end. The same for a room and for a cup alone.
// createCupScreens({ net, stage(), world(), quality, onChange(), onAhead(kind) }) -> { open(source), close(), update(dt), back(), draw(), shown, covers }
// source: { view(), next(), again(), leave(), home() }. onAhead: the next round's mode may be loaded behind the table.
import { CUP } from '../../shared/cup.js';
import { createCupTable } from './table.js';

export function createCupScreens({ net, stage, world, quality, onChange, onAhead }) {
  let from = null, podium = null, asked = 0, last = null, soon = 0, full = false; // full: the whole list on top of the podium
  const act = k => () => from?.[k]();
  const table = createCupTable({ on: { next: act('next'), leave: act('leave'), back() { full = false; table.hide(); onChange(); } } });
  // Its three.js parts come when the last round begins; without them (no line) the table does it alone
  const load = () => (podium ? podium.ready : import('./podium.js').then(m => { podium ||= m.createPodium({ stage: stage(), quality, on: { again: act('again'), home: act('home'), table() { full = true; table.show(from.view()); onChange(); } } }); return podium.ready; }));
  function show() {
    const v = from.view(); if (!v.over) { table.show(v); return onChange(); }
    if (podium?.shown) { podium.show(v, { world: world() }); if (full) table.show(v); return onChange(); }
    const no = ++asked; load().then(() => { if (no !== asked || !from) return; table.hide(); podium.show(v, { world: world() }); onChange(); }, e => { console.warn(e); if (no === asked && from) { table.show(from.view()); onChange(); } });
  }
  const api = {
    get shown() { return !!from; }, get covers() { return table.shown && !podium?.shown; }, get podium() { return podium; }, table,
    open(source) { from = source; full = false; show(); const v = from.view(); if (!v.over && v.round === CUP.rounds.length - 1) load().catch(() => {}); },
    refresh() { if (from) show(); },
    close() { if (!from) return; from = null; asked++; clearTimeout(soon); table.hide(); if (podium?.shown) podium.hide(); onChange(); },
    update(dt) { if (!podium?.shown) return false; podium.update(dt); return true; },
    // One step back: from the list to the podium, or out of a cup alone. false: a room, which asks first.
    back() { if (full) { full = false; table.hide(); onChange(); return true; } if (from === room) return false; from.leave(); return true; },
    draw() { if (!from) return; if (table.shown) table.draw(); if (podium?.shown) podium.draw(); },
  };
  const room = {
    view() { const r = net.room, c = r.cup; return { rows: c.table, round: c.round, over: c.over, places: c.places, me: net.me, host: net.isHost, solo: false, hostName: r.players.find(p => p.id === r.host)?.name || '', nextAt: c.nextAt, now: net.now, last }; },
    next: () => net.start(), again: () => net.start(), leave: () => net.leave(), home: () => (net.isHost ? net.backToLobby() : net.leave()),
  };
  net.on('results', rows => { if (!net.room?.cup?.on) return; last = { kind: net.lastKind, rows, win: net.lastWar?.win, share: net.lastWar?.share }; api.open(room); const { round, over } = net.room.cup, k = CUP.rounds[round]; if (!over && k !== 'race') soon = setTimeout(() => net.room?.state === 'results' && onAhead(k), 1500); });
  net.on('room', r => { if (from !== room) return; if (r.state !== 'results' || !r.cup?.on) api.close(); else show(); });
  net.on('left', () => { if (from === room) api.close(); });
  return api;
}
