// Beads and points after a match: a small strip over the results, for a few seconds. Real matches only (a minute of play or more), each one once.
//   const prizes = createPrizes(wallet); prizes.watch(net)      a room, or a war / paint match alone
//   prizes.race(results, ids, seconds)   the end of a race that is not online: ids = the players here (phones on the couch share this wallet, the best of them counts)
import './prize.css';
import { T } from '../lang/index.js';
import { STEPS, prize } from '../../shared/skins/index.js';
import { present } from '../skins/icons.js';
const el = (cls, html = '') => { const e = document.createElement('div'); e.className = cls; e.innerHTML = html; return e; };

export function createPrizes(wallet, { now = () => performance.now(), parent = document.body } = {}) {
  let box = null, hiding = 0; const hide = () => { clearTimeout(hiding); box?.remove(); box = null; };
  function show(got, before) {
    hide(); const next = wallet.next, chest = got.chests[0], at = chest ? STEPS : next.points, c = present(chest || next.chest); box = el('pz' + (chest ? ' pz-chest' : '')); box.setAttribute('role', 'status');
    const beads = el('pz-beads', c.beads), b = document.createElement('bdi'); b.dir = 'ltr'; b.textContent = `+${got.beads}`; beads.append(b); beads.setAttribute('aria-label', T`+${got.beads} خرزة`);
    const way = el('pz-way', c.svg), dots = el('pz-dots'); for (let i = 0; i < STEPS; i++) dots.append(el(i < at ? (i >= before ? 'on new' : 'on') : '')); const say = document.createElement('p'); say.textContent = chest ? T`صندوق ببلاش: ${c.name}` : T`${at} من ${STEPS} للصندوق الجاي`; way.append(dots); box.append(beads, way, say);
    parent.append(box); hiding = setTimeout(hide, 7000);
  }
  // { place, of, won, ms }: what was played -> what was given, or null
  function give({ ms, ...how }) { const p = prize({ ...how, minutes: ms / 60000 }); if (!p) return null; const before = wallet.next.points, got = wallet.give({ ...p, why: 'match' }); if (got) show(got, before); return got; }
  return {
    give, hide,
    watch(net) {
      let from = 0; net.on('start', () => { from = now(); hide(); }); net.on('joined', m => { if (m?.race && !from) from = now(); }); net.on('left', () => { from = 0; hide(); });
      net.on('results', rows => { const t = from, me = rows.find(p => p.id === net.me); from = 0; if (!t || !me) return; const w = net.lastWar, teams = net.lastKind === 'bomb' || (w && (w.kind === 'paint' || w.teams)), n = rows.length;
        const won = w?.kind === 'paint' ? w.win === me.team : w ? !!me.win : me.pos === 1 && !!me.ms && n > 1; give({ ms: now() - t, won, ...(teams || !(me.ms || w) ? {} : { place: me.pos, of: n }) }); });
      net.on('room', r => { if (r && r.state === 'lobby') { from = 0; hide(); } });
    },
    race(results, ids, seconds) {
      const rows = (results || []).filter(r => ids.includes(r.id)).sort((a, b) => a.place - b.place), me = rows.find(r => r.time !== null) || rows[0]; if (!me) return null; const done = me.time !== null;
      return give({ ms: seconds * 1000, won: done && me.place === 1, ...(done ? { place: me.place, of: results.length } : {}) });
    },
  };
}
