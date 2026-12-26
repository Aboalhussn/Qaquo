// Keeps net.race of a bomb round up to date from the match's events; src/net/net.js and src/bomb/solo.js both use it.
export function learnBomb(R, e) {
  const s = R.states.find(q => q.id === e.id), b = R.bombs.find(q => q.n === e.n), cut = (k, i) => { R[k] = R[k].filter(v => v !== i); };
  if (e.k === 'spawn') { const { k, ...o } = e; if (s) Object.assign(s, o); else R.states.push(o); }
  else if (e.k === 'gone') R.states = R.states.filter(q => q.id !== e.id);
  else if (e.k === 'bomb') { R.boomAt = e.boomAt; R.bombs = [...R.bombs.filter(q => q.n !== e.n), { n: e.n, id: e.id, guard: -1, guardTill: 0 }]; }
  else if (e.k === 'pass') { if (b) Object.assign(b, { id: e.to, guard: e.why ? -1 : e.from, guardTill: e.at + 2400, fly: null }); if (e.boomAt) R.boomAt = e.boomAt; const f = R.states.find(q => q.id === e.from); if (f && !e.why) f.passes++; }
  else if (e.k === 'throw') { if (b) b.fly = e; } else if (e.k === 'back') { if (b) b.fly = null; }
  else if (e.k === 'boom') { if (s) s.out = true; } else if (e.k === 'over') { R.over = true; R.lost = e.lost; }
  else if (e.k === 'star') R.stars.push(e.i); else if (e.k === 'box') R.boxes.push(e.i); else if (e.k === 'starGone') cut('stars', e.i); else if (e.k === 'boxGone') cut('boxes', e.i);
  else if (e.k === 'gotStar') { cut('stars', e.i); if (s) s.stars = e.stars; } else if (e.k === 'gotBox') { cut('boxes', e.i); if (s) s.item = e.item; }
  else if (e.k === 'use') { if (s) s.item = 0; if (e.till) R.clouds.push({ x: e.x, y: e.y, z: e.z, r: 3.6, till: e.till }); }
}
