# The bomb mode: how the parts meet

One round: people run freely while it counts from ten, then somebody holds a bomb. The holder runs after the others and **taps somebody near on the screen** (a click on a computer): the bomb is in that hand now. One minute later it goes off. Whoever holds it loses the round, everybody else wins it, all of them equally. The next round is a level harder (`LEVELS`), up to two bombs. First person, with sliding.

Metres, seconds unless a name ends in Ms, Y up. `yaw` 0 faces -Z: forward = (-sin yaw, 0, -cos yaw), right = (cos yaw, 0, -sin yaw); positive `pitch` looks up. Positions are the feet. Race time `t` = ms after people can move (below 0 during `countdownMs`); the count runs 0..10 s, the bang is at `boomAt` (70 000, later when a holder left).

| file | what |
|---|---|
| `config.js` | every number: `RULES LEVELS BODY THROW STARS ITEMS BOXES BF`, `shape(left, r)` |
| `sim.js` | `newRunner(spawn)`, `stepRunner(w, input, dt, yard, shape)`, `push`, `spring`, `standAt`, `floorOf`, `isFree`, `headRoom`, `rayHit`, `sees`. input `{ mx, mz, yaw, pitch, jump, slide, haste, still }`, buttons are "is down" |
| `map.js`, `maps/<id>.js` | `getYard(id, layout)` -> `{ r, solids, pads, stars, boxes, spawns, podium, plan, layout }`. `solids[k] = plan.items[k]`'s numbers; `wave` 1..3 = when it falls at the end, 0 = never. `tilt/along/sign` = a ramp |
| `learn.js` | keeps `net.race` up to date from the events |
| `bots.js` | `createBot(id, yard, skill, seed).think(view, dt)` -> input + `{ pass: id }`, `{ throw: { yaw, pitch } }`, `{ use: true }`; `view` = `BombMatch.view()` |
| `nav.js`, `nav/<id>-<layout>.js` | the ways of the computer players: `loadNav(yard)` -> Promise, `navOf(yard)`. Baked by `node scripts/bomb/nav.mjs [id]`: **run it after every change of a map or of BODY**, a test fails when the files are old. It also tells of stars nobody reaches and of gaps people get stuck in |
| `../../scripts/bomb/duel.mjs` | plays many rounds and counts: `node scripts/bomb/duel.mjs 40 garage --level 3 --human 0.5 --still` |
| `../../netlify/server/bomb.js` | `BombMatch`, the rules, the same code in a room and alone |
| `../../src/bomb/solo.js` | `createBombSolo({ name, char, look, yard, bots, level, onLevel })`: looks like net, with `net.bomb` |

A runner `w` also tells: `ground`, `low` (body is low), `slide` (seconds into a slide, 0 = none), `climb` ({ t, d, up, x0.. } while catching an edge), `thrown`, `land` (speed of a landing in this step), `vx vy vz`.

## The end of a round
Last 20 s (`shrinkMs`): the outer pieces fall in three waves (each shakes for `warnMs` before) and a line on the ground closes in to 15 m. `shape(boomAt - t, yard.r)` says it for any moment, the same everywhere: pass it to every sim call. Last 10 s: a tap on somebody out of reach, or anywhere, **throws** the bomb; a hit hands it over, a miss brings it home after `backMs`; the thrower stays the holder all the time. Last second (`lockMs`): it sticks to the hand, nothing works any more.

## Client -> match (`net.bomb`)
`pass(id)`, `throw(yaw, pitch)`, `use()`. Movement goes through `net.send({ x, y, z, h: yaw, v: pitch, steer: 0, item: 0, flags })` as in the other modes; `flags` = `w.flags` (the first four bits of BF). Packets of others: `item` = 0 or bomb number + 1, `prog` = stars, `flags` with HOLD, STUN, OUT.

## Events, `net.on('bomb', e)`
`{ k: 'bomb', n, id, boomAt }` lit in a hand · `{ k: 'pass', n, from, to, at, stun, how: 'tap'|'throw' }` or with `why: 'left'|'away', boomAt` when a holder went · `{ k: 'no', id }` only to the one who asked: that tap did not count · `{ k: 'throw', n, id, x, y, z, vx, vy, vz, at }` flies with `THROW.gravity` · `{ k: 'back', n, id, x, y, z, at, ms }` missed, comes home · `{ k: 'star'|'box', i }` a new one lies at `yard.stars[i]` / `yard.boxes[i]` · `{ k: 'gotStar', i, id, stars }` · `{ k: 'gotBox', i, id, item }` · `{ k: 'starGone'|'boxGone', i }` · `{ k: 'use', id, item, x, y, z, at, push?: [[id, vx, vy, vz]], till? }` (my own walker: `push()` with my numbers, `spring()` when I used the spring) · `{ k: 'fall', wave }` · `{ k: 'boom', n, id, x, y, z, push }` · `{ k: 'over', lost: [ids], at }` · `{ k: 'spawn', id, ... }` · `{ k: 'gone', id }`.

`net.race` = `{ kind: 'bomb', no, at, late, racing, spawn, me, yard, level, boomAt, over, lost, bombs: [{ n, id, guard, guardTill, fly }], stars: [i], boxes: [i], clouds, states: [{ id, name, color, char, look, bot, out, watch, stars, passes, item, spawn }] }`.

`net.on('results', list)`: `{ id, name, color, char, look, bot, pos, win, lost, away, stars, passes, held }`, winners first, all winners `pos` 1. `net.lastKind === 'bomb'`, `net.lastWar = { kind: 'bomb', level }`. This list is what the cup reads.

People are the six toys of `cast.js` (`char` = id there), not the war mode's. `MODE_NAME` in the same file is the name of the mode, the only place it is written. `look` = skin of the shop for this person, or null: whatever builds a body or a hand takes `(char, look)` and reads its colours and pieces from one table per toy, so a skin can replace entries of it.

## Sound (`src/bomb/sound.js`)
`createSound()` -> `unlock() play(name, { x, y, z, vol, rate, heavy }) loop(name, { x, y, z, vol, rate }) -> { set(o), stop() } listener(x, y, z, yaw) mute(b) dispose() ready`. No place = my own, in the middle. `heavy: true` on `step`: a holder's feet, lower, louder, heard further. Names: `SOUNDS` and `RUNS` in the file; `SAME` = names that borrow the recording of another one. One file of recordings, packed by `scripts/bomb/pack-sounds.py`, credits in `src/bomb/sound/CREDITS.md`.
