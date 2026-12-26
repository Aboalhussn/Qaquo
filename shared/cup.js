// The Qaquo cup: every mode once, in an order that is drawn round by round, each at a drawn place. The points add up, the best three stand on the podium.
// Another mode joins by its name in CUP.modes, its places in shared/places and, if it isn't ranked by `pos`, its line in award().
// Rules only, no page and no sockets: the room server and src/cup/solo.js use the same class.
import { PLACES, PLACE_KEY, RANDOM, drawPlace } from './places/index.js';

export const CUP = {
  modes: ['race', 'war', 'paint', 'bomb'],
  points: [10, 7, 5, 3, 2, 1],   // by the place in a round; the same result shares the place and its points
  teamBonus: 3,                  // for everybody in the team that wins the paint match
  bomb: 4,                       // pass the bomb: everybody it spares gets this much, and whoever holds it loses as much from the total, never below zero
  bombLevel: 2,                  // of LEVELS in shared/bomb/config.js: not the first one, not yet two bombs
  stars: 3,                      // and one more for each star somebody spared has collected, up to this many
  lengths: ['short', 'long'], length: 'short',
  laps: { short: 2, long: 3 }, minutes: { short: 2, long: 3 }, // of the war and of the paint match
  size: 3,                       // paint: three against three, the computer fills up
  tableMs: 12000,                // a room looks at the points this long, or until the host goes on; then the draw comes
  spinMs: 4400, revealMs: 1700,  // the draw runs over the modes that are left and lands; a single one is only shown
  showMs: 2800, retryMs: 2000,   // from the landing to the start; again when nobody was connected
  backMs: 8000,                  // everybody was away: from the first who is back to the next draw
  least: 2,                      // friends in a room; alone the computer players take part
};
const ROW = ['name', 'color', 'char', 'pchar', 'bchar', 'look']; // look: the skins somebody wears, if the game has them; passed on as it is

// What one round gives. rows: the results of that mode, only of those who take part. -> [{ id, place, pts, bonus }]
export function award(kind, rows, win = -1) {
  if (kind === 'bomb') return rows.map(r => ({ id: r.id, place: r.lost ? 2 : 1, pts: r.lost ? -CUP.bomb : r.away ? 0 : CUP.bomb, bonus: r.lost || r.away ? 0 : Math.max(0, Math.min(CUP.stars, r.stars | 0)) })); // rows: { id, lost, stars } with lost for the one in whose hand it went off
  const better = kind === 'war' ? (a, b) => a.score > b.score : kind === 'paint' ? (a, b) => a.points > b.points : (a, b) => a.pos < b.pos;
  return rows.map(r => { const place = 1 + rows.filter(q => better(q, r)).length, bonus = kind === 'paint' && win >= 0 && r.team === win ? CUP.teamBonus : 0; return { id: r.id, place, pts: CUP.points[place - 1] ?? 0, bonus }; });
}
// The total after these rounds. A loss never takes it below zero, so it has to be added up in order
export const totalOf = rounds => rounds.reduce((n, r) => Math.max(0, n + (r ? r.pts + r.bonus : 0)), 0);
// Best first. Equal points: more first places, then more second places and so on (the bomb has no places), then the better last round; still equal: they share the place.
// rows: [{ id, rounds }], order: the modes played, in that order. -> the same rows with total, wins, place. For an older order: the rounds cut short.
export function standings(rows, order) {
  const count = (r, p) => r.rounds.filter((q, i) => q?.place === p && order[i] !== 'bomb').length, n = Math.max(0, ...rows.map(r => r.rounds.length));
  const l = rows.map(r => { const q = r.rounds[n - 1]; return { r: { ...r, total: totalOf(r.rounds), wins: count(r, 1) }, tie: [1, 2, 3, 4, 5].map(p => count(r, p)), last: q ? q.pts + q.bonus : 0 }; });
  const cmp = (a, b) => { const i = a.tie.findIndex((t, k) => t !== b.tie[k]); return b.r.total - a.r.total || (i < 0 ? b.last - a.last : b.tie[i] - a.tie[i]); };
  return l.sort((a, b) => cmp(a, b) || a.r.id - b.r.id).map(a => ({ ...a.r, place: 1 + l.filter(b => cmp(b, a) < 0).length }));
}
export const cupPlaces = (last = {}, random = Math.random) => Object.fromEntries(CUP.modes.map(k => [k, drawPlace(k, RANDOM.id, PLACES[k].length > 1 ? last[k] : null, random)])); // a mode with one place always gets it

// The times of one break: the draw begins after `wait`, lands, and the round starts. The same numbers for everybody, on the clock of the room.
export const breakTimes = (now, left, wait = 0) => { const drawAt = now + wait, landAt = drawAt + (left > 1 ? CUP.spinMs : CUP.revealMs); return { drawAt, landAt, nextAt: landAt + CUP.showMs }; };

export class Cup {
  // places: { race, war, paint } as drawn; without it they are drawn here, never the ones in `last`
  constructor({ length = CUP.length, places = null, last = {}, random = Math.random } = {}) {
    this.length = CUP.lengths.includes(length) ? length : CUP.length; this.random = random; this.places = places || cupPlaces(last, random); this.on = false; this.round = 0; this.list = new Map(); // round: how many are over
    this.modes = [...CUP.modes]; this.order = []; this.id = ''; this.times = { drawAt: 0, landAt: 0, nextAt: 0 };
  }
  redraw() { this.places = cupPlaces(this.places, this.random); }
  get over() { return this.on && this.round >= this.modes.length; }
  get kind() { return this.on ? this.order[Math.min(this.round, this.order.length - 1)] : this.modes[0]; } // the round that runs or comes next; the last one stays
  get settings() { const { length: l, places } = this; return { laps: CUP.laps[l], minutes: CUP.minutes[l], pminutes: CUP.minutes[l], size: CUP.size, mode: 'ffa', ...Object.fromEntries(this.modes.map(k => [PLACE_KEY[k], places[k]])) }; }
  // The whole order is drawn here; the others hear of each round only when its draw begins
  begin() { const l = [...this.modes]; this.order = []; while (l.length) this.order.push(l.splice(Math.floor(this.random() * l.length) % l.length, 1)[0]); this.on = true; this.round = 0; this.list.clear(); this.id = Math.floor(this.random() * 2 ** 40).toString(36) + Date.now().toString(36); }
  // The break before the next round. wait: ms until its draw begins
  rest(now, wait) { return (this.times = breakTimes(now, this.modes.length - this.round, wait)); }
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
    for (const e of this.list.values()) { const g = e.gone ? null : got.find(q => q.id === e.id); e.rounds[this.round] = g ? { place: g.place, pts: g.pts, bonus: g.bonus } : null; } this.round++; if (this.over) this.times = { drawAt: 0, landAt: 0, nextAt: 0 };
  }
  table() { return standings([...this.list.values()].filter(e => !e.gone).map(e => ({ id: e.id, ...Object.fromEntries(ROW.map(k => [k, e[k]])), rounds: Array.from({ length: this.round }, (_, i) => e.rounds[i] ?? null) })), this.order); }
  // Two teams as equal as they can be: the first with the fourth and fifth, the second with the third and sixth. -> Map id -> 0 | 1
  // here: ids of those who can play now; they are shared out first, so an absent friend leaves no hole
  teams(here = null) { const t = this.table(), rows = here ? [...t.filter(r => here.includes(r.id)), ...t.filter(r => !here.includes(r.id))] : t; return new Map(rows.map((r, i) => [r.id, [0, 1, 1, 0, 0, 1][i % 6]])); }
  info() { return { on: this.on, id: this.id, round: this.round, over: this.over, length: this.length, places: this.places, modes: this.modes, order: this.on ? this.order.slice(0, this.round + 1) : [], ...this.times, table: this.on ? this.table() : [] }; }
}
