// The Qaquo cup: a race, then a war, then a paint match, each at another place. The points add up, the best three stand on the podium.
// Rules only, no page and no sockets: the room server and src/cup/solo.js use the same class.
import { PLACES, PLACE_KEY, RANDOM, drawPlace } from './places/index.js';

export const CUP = {
  rounds: ['race', 'war', 'paint'],
  points: [10, 7, 5, 3, 2, 1],   // by the place in a round; the same result shares the place and its points
  teamBonus: 3,                  // for everybody in the team that wins the paint match
  lengths: ['short', 'long'], length: 'short',
  laps: { short: 2, long: 3 }, minutes: { short: 2, long: 3 }, // of the war and of the paint match
  size: 3,                       // paint: three against three, the computer fills up
  nextMs: 20000, retryMs: 2000,  // the next round starts by itself after this long; again when nobody was connected
  backMs: 8000,                  // everybody was away: from the first who is back to the next round at least this long
  least: 2,                      // friends in a room; alone the computer players take part
};
const ROW = ['name', 'color', 'char', 'pchar'];

// What one round gives. rows: the results of that mode, only of those who take part. -> [{ id, place, pts, bonus }]
export function award(kind, rows, win = -1) {
  const better = kind === 'race' ? (a, b) => a.pos < b.pos : kind === 'war' ? (a, b) => a.score > b.score : (a, b) => a.points > b.points;
  return rows.map(r => { const place = 1 + rows.filter(q => better(q, r)).length, bonus = kind === 'paint' && win >= 0 && r.team === win ? CUP.teamBonus : 0; return { id: r.id, place, pts: CUP.points[place - 1] ?? 0, bonus }; });
}
export const cupPlaces = (last = {}, random = Math.random) => Object.fromEntries(CUP.rounds.map(k => [k, drawPlace(k, RANDOM.id, last[k], random)]));

export class Cup {
  // places: { race, war, paint } as drawn; without it they are drawn here, never the ones in `last`
  constructor({ length = CUP.length, places = null, last = {}, random = Math.random } = {}) {
    this.length = CUP.lengths.includes(length) ? length : CUP.length; this.random = random; this.places = places || cupPlaces(last, random); this.on = false; this.round = 0; this.list = new Map(); // round: how many are over
  }
  redraw() { this.places = cupPlaces(this.places, this.random); }
  get over() { return this.round >= CUP.rounds.length; }
  get kind() { return CUP.rounds[Math.min(this.round, CUP.rounds.length - 1)]; } // the round that runs or comes next; the last one stays
  get settings() { const { length: l, places } = this; return { laps: CUP.laps[l], minutes: CUP.minutes[l], pminutes: CUP.minutes[l], size: CUP.size, mode: 'ffa', ...Object.fromEntries(CUP.rounds.map(k => [PLACE_KEY[k], places[k]])) }; }
  begin() { this.on = true; this.round = 0; this.list.clear(); }
  // key: what stays the same when somebody leaves and comes back (a room uses the token). Their points wait for them.
  // After the last round nobody new comes into the table, and a stranger on a leaver's seat number must not look like the leaver.
  seat(key, who) {
    let e = this.list.get(key); if (this.over) { const l = [...this.list.values()], o = l.find(q => q !== e && q.id === who.id); if (o) o.id = Math.min(0, ...l.map(q => q.id)) - 1; if (!e) return null; }
    if (!e) this.list.set(key, e = { rounds: this.on ? Array(this.round).fill(null) : [] }); e.id = who.id; e.gone = false; for (const k of ROW) if (who[k] !== undefined) e[k] = who[k]; return e;
  }
  drop(key) { const e = this.list.get(key); if (e && !this.over) e.gone = true; } // who leaves the podium keeps the place on it
  // The round is over. rows as in award(); whoever took no part gets nothing for it.
  finish(rows, win = -1) {
    if (!this.on || this.over) return; const here = [...this.list.values()].filter(e => !e.gone), got = award(this.kind, rows.filter(r => here.some(e => e.id === r.id)), win);
    for (const e of this.list.values()) { const g = e.gone ? null : got.find(q => q.id === e.id); e.rounds[this.round] = g ? { place: g.place, pts: g.pts, bonus: g.bonus } : null; } this.round++;
  }
  // Best first. Equal points: more rounds won, then the better last round; still equal: they share the place.
  table() {
    const rows = [...this.list.values()].filter(e => !e.gone).map(e => ({ id: e.id, ...Object.fromEntries(ROW.map(k => [k, e[k]])), rounds: e.rounds.slice(0, this.round), total: e.rounds.reduce((n, r) => n + (r ? r.pts + r.bonus : 0), 0), wins: e.rounds.filter(r => r?.place === 1).length }));
    const last = r => { const q = r.rounds[this.round - 1]; return q ? q.pts + q.bonus : 0; }, cmp = (a, b) => b.total - a.total || b.wins - a.wins || last(b) - last(a);
    rows.sort((a, b) => cmp(a, b) || a.id - b.id); for (const r of rows) r.place = 1 + rows.filter(q => cmp(q, r) < 0).length; return rows;
  }
  // Two teams as equal as they can be: the first with the fourth and fifth, the second with the third and sixth. -> Map id -> 0 | 1
  // here: ids of those who can play now; they are shared out first, so an absent friend leaves no hole
  teams(here = null) { const t = this.table(), rows = here ? [...t.filter(r => here.includes(r.id)), ...t.filter(r => !here.includes(r.id))] : t; return new Map(rows.map((r, i) => [r.id, [0, 1, 1, 0, 0, 1][i % 6]])); }
  info() { return { on: this.on, round: this.round, over: this.on && this.over, length: this.length, places: this.places, table: this.on ? this.table() : [] }; }
}
