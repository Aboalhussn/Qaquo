// The screens of the cup: the points between the rounds, the draw of the next mode, and the podium at the end. The same for a room and for a cup alone.
// createCupScreens({ net, stage(), tracks(), handOver(), quality, onChange(), onAhead(kind) }) -> { open(source, kept), close(), update(dt), back(), draw(), shown, covers }
// source: { view(), next(), again(), leave(), home() }. onAhead: the next round's mode may be loaded meanwhile. kept: the map of the last round, see handOver in main.js.
import { T } from '../lang/index.js';
import { loading } from '../app/loading.js';
import { createCupTable } from './table.js';
import { createCupDraw } from './draw.js';
import { cupPrize } from './prize.js';

export function createCupScreens({ net, stage, tracks, handOver, quality, onChange, onAhead }) {
  let from = null, podium = null, asked = 0, last = null, soon = 0, turn = 0, full = false, map = null, prize = null, cupId = '', run = 0; // run: counts cups and visits, so that a podium that was still loading for an old one does nothing; full: the whole list on top of the podium; turn: the timer from the points to the draw
  const act = k => () => from?.[k]();
  const table = createCupTable({ on: { next: act('next'), leave: act('leave'), back() { if (!podium?.shown) return from?.home(); full = false; table.hide(); onChange(); } } }), draw = createCupDraw();
  const load = () => (podium ? podium.ready : import('./podium.js').then(m => { podium ||= m.createPodium({ stage: stage(), tracks: tracks(), quality, on: { again: act('again'), home: act('home'), table() { full = true; table.show(look()); onChange(); } } }); return podium.ready; }));
  const look = () => ({ ...from.view(), prize });
  // Another cup began, maybe while the podium of the one before stands: nothing of that one stays
  function begin(v) { if (v.id === cupId) return; cupId = v.id; run++; asked = 0; full = false; prize = null; if (podium?.shown) podium.hide(); if (v.over) return; map?.dispose(); map = null; if (v.round) return; last = null; if (from === room) early(); }
  function show() {
    clearTimeout(turn); begin(from.view()); const v = look(); if (v.over) return end(v); const t = v.drawAt - v.now();
    if (v.drawAt && (t <= 0 || (!v.round && t < 1000))) { table.hide(); draw.show(v); } else { draw.hide(); table.show(v); if (v.drawAt) turn = setTimeout(() => from && show(), t + 5); } onChange();
  }
  function end(v) {
    draw.hide(); if (podium?.shown) { podium.show(v); if (full) table.show(v); return onChange(); } if (asked < 0) { if (table.shown) table.show(v); return; } // on its way, or it could not load and the list has to do
    prize = cupPrize(v); asked = -1; const mine = run, stale = () => run !== mine, kind = v.order.at(-1); loading.busy(T('نجهّز منصة التتويج')); table.hide(); onChange();
    load().then(() => { const kept = map; map = null; if (stale()) return void kept?.dispose(); return podium.show(look(), { kind, id: v.places[kind], kept }); }).then(() => { loading.busy(null); if (stale()) { podium.hide(); if (from) show(); } onChange(); }, e => { console.warn(e); loading.busy(null); if (stale()) return; map?.dispose(); map = null; if (from) { table.show(look()); onChange(); } });
  }
  const api = {
    get shown() { return !!from; }, get covers() { return table.shown || draw.shown; }, get podium() { return podium; }, /* where the strip with a round's beads may stand, see app/prize.js */ get spot() { return !from ? null : draw.shown ? 'gone' : table.shown && !full ? table.side : podium?.shown && !full ? 'pod' : 'wait'; }, table, draws: draw,
    open(source, kept = null) { if (from !== source) { run++; asked = 0; } from = source; full = false; map?.dispose(); map = kept; const v = from.view(); show(); if (!v.over && v.round === v.modes.length - 1) load().catch(() => {}); },
    close() { if (!from) return; from = null; run++; asked = 0; clearTimeout(soon); clearTimeout(turn); table.hide(); draw.hide(); if (podium?.shown) podium.hide(); onChange(); },
    update(dt) { if (!podium?.shown) return false; if (!full) podium.update(dt); return true; },
    // One step back: from the list to the podium, or out of a cup alone (the table asks once more). false: a room, which asks by itself.
    back() { if (full) { full = false; table.hide(); onChange(); return true; } if (draw.shown) return true; if (from === room) return false; if (podium?.shown) from.home(); else table.out(); return true; },
    draw() { if (!from) return; if (table.shown) table.draw(); if (draw.shown) draw.draw(); if (podium?.shown) podium.draw(); },
  };
  const room = {
    view() { const r = net.room, { table: rows, ...c } = r.cup; return { ...c, rows, me: net.me, alone: net.canStart === false, host: net.isHost, solo: false, hostName: r.players.find(p => p.id === r.host)?.name || '', now: net.now, last }; },
    next: () => net.start(), again: () => net.start(), leave: () => net.leave(), home: () => (net.isHost ? net.backToLobby() : net.leave()),
  };
  // The next round's arena is built behind the table; the race has its own way to wait for its track
  function early() { const { round, over, order } = net.room.cup, k = order[round]; clearTimeout(soon); if (!over && k !== 'race') soon = setTimeout(() => from === room && onAhead(k), round ? 1500 : 200); }
  const start = () => { const { over, order } = net.room.cup; api.open(room, over ? handOver(order.at(-1)) : null); early(); };
  net.on('results', rows => { if (!net.room?.cup?.on) return; last = { kind: net.lastKind, rows, win: net.lastWar?.win, share: net.lastWar?.share, round: net.room.cup.round }; start(); });
  net.on('room', r => { const on = r.state === 'results' && r.cup?.on; if (from === room) { if (on) show(); else api.close(); } else if (on && !from && !r.cup.round) start(); }); // the results of a round come with their own message
  net.on('left', () => { if (from === room) api.close(); });
  return api;
}
