// Beads and points after a match: a small strip over the results, for a few seconds. Real matches only (a minute of play or more), each one once.
//   const prizes = createPrizes(wallet); prizes.watch(net)      a room, or a war / paint match alone
//   prizes.race(results, ids, seconds, couch)   the end of a race that is not online: ids = the players here (phones on the couch share this wallet, the best of them counts)
import './prize.css';
import { T } from '../lang/index.js';
import { STEPS, prize } from '../../shared/skins/index.js';
import { present } from '../skins/icons.js';
const el = (cls, html = '') => { const e = document.createElement('div'); e.className = cls; e.innerHTML = html; return e; };

export function createPrizes(wallet, { now = () => performance.now(), parent = document.body } = {}) {
  let box = null, hiding = 0; const hide = () => { clearTimeout(hiding); box?.remove(); box = null; };
  function show(got, before, top) {
    hide(); const next = wallet.next, chest = got.chests[0], at = chest ? STEPS : next.points, c = present(chest || next.chest); box = el('pz' + (chest ? ' pz-chest' : '')); box.setAttribute('role', 'status');
    const beads = el('pz-beads', c.beads), b = document.createElement('bdi'); b.dir = 'ltr'; b.textContent = `+${got.beads}`; beads.append(b); beads.setAttribute('aria-label', T`+${got.beads} خرزة`);
    const way = el('pz-way', c.svg), dots = el('pz-dots'); for (let i = 0; i < STEPS; i++) dots.append(el(i < at ? (i >= before ? 'on new' : 'on') : '')); const say = document.createElement('p'); say.textContent = chest ? T`صندوق ببلاش: ${c.name}` : T`${at} من ${STEPS} للصندوق الجاي`; way.append(dots); box.append(beads, way, say);
    if (top || (document.querySelector('.fin:not([hidden])') && matchMedia('(max-height:560px) and (orientation:landscape)').matches)) box.classList.add('pz-top'); parent.append(box); hiding = setTimeout(hide, 7000);
  }
  // { place, of, won, ms }: what was played -> what was given, or null
  function give({ ms, top = false, ...how }) { const p = prize({ ...how, minutes: ms / 60000 }); if (!p) return null; const before = wallet.next.points, got = wallet.give({ ...p, why: 'match' }); if (got) show(got, before, top); return got; }
  return {
    give, hide,
    watch(net) {
      // The time really played, by the match's own clock: neither the countdown nor a pause counts. After a reload in the middle the first part still counts,
      // when this page was in the match before; somebody who comes late starts now.
      let from = null, id = null; const clock = () => (net.now ? net.now() : now()), was = v => { if (net.solo) return null; try { return v === undefined ? sessionStorage.getItem('qaquo-match') : v === null ? sessionStorage.removeItem('qaquo-match') : sessionStorage.setItem('qaquo-match', v); } catch { return null; } };
      const begin = at => { from = at; was(id = String(at)); }, over = () => { from = id = null; was(null); };
      net.on('start', r => { begin(r?.at ?? clock()); hide(); }); net.on('left', () => { over(); hide(); });
      net.on('joined', m => { if (!m?.race) return over(); const at = String(m.race.at); if (id === at) return; if (was() === at) begin(m.race.at); else { from = clock(); id = at; } }); // the same match again after a lost line: nothing changes
      net.on('results', rows => { const t = from, me = rows.find(p => p.id === net.me); over(); if (t === null || !me) return; const w = net.lastWar, teams = net.lastKind === 'bomb' || (w && (w.kind === 'paint' || w.teams)), n = rows.length;
        const won = w?.kind === 'paint' ? w.win === me.team : w ? !!me.win : me.pos === 1 && !!me.ms && n > 1; give({ ms: clock() - t, won, ...(teams || !(me.ms || w) ? {} : { place: me.pos, of: n }) }); });
      net.on('room', r => { if (r && r.state === 'lobby') { over(); hide(); } });
    },
    race(results, ids, seconds, couch = false) {
      const rows = (results || []).filter(r => ids.includes(r.id)).sort((a, b) => a.place - b.place), me = rows.find(r => r.time !== null) || rows[0]; if (!me) return null; const done = me.time !== null;
      return give({ ms: seconds * 1000, top: couch, won: done && me.place === 1 && results.length > 1, /* alone on the couch nobody is beaten */ ...(done ? { place: me.place, of: results.length } : {}) });
    },
  };
}
