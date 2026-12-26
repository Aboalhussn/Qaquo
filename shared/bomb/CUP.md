# A round with the bomb inside the cup

**In a room** (`netlify/server/rooms.js`). The kind is `'bomb'`; `start()` begins it like war and paint (`startBomb`). Its settings are fields of the room, so `Cup.settings` can carry them and `fit()` puts them in:

```js
{ yard: places.bomb, fill: 6, bombAt: 1 }   // kind: 'bomb'
```

- `yard`: the drawn place, `drawPlace('bomb', RANDOM.id, last.bomb)`; the key is `PLACE_KEY.bomb`.
- `fill`: computer players fill the round up to this many (0, 4, 6). The least that makes sense with two friends is 4.
- `bombAt`: the level, 1 to 5. Above 0 it replaces the room's own level, and the round does not count for that. 0 = the room's own again. 1 is right for a cup; 4 and 5 have two bombs.
- `setCup` has to keep the host's own values of these three as well: add `'yard', 'fill', 'bombAt'` to its list. `lift()` then brings `bombAt: 0` back.
- Where a cup is chosen or left: the list `['race', 'war', 'paint']` in `cfg` needs `'bomb'`.
- `here.length < 2 && !fill` does not start.

**Alone**: `createBombSolo({ name, char, yard, bots: 5, level: 1 })` from `src/bomb/solo.js`, through `soloWar(o, 'bomb', true)` in `src/main.js`. `char` is one of `TOYS` (0 to 5), not of the war's or the paint's people. Friends in a room have theirs as `bchar` in `room.players` (`char` while the kind is `'bomb'`).

**The results** (`net.on('results', list)`, `net.lastKind === 'bomb'`, `net.lastWar = { kind: 'bomb', level }`), winners first:

| field | |
|---|---|
| `win` | the hand was empty at the bang. All of them are equal and have `pos` 1 |
| `lost` | it went off here. `pos` = the number of the others + 1. Two of them on levels 4 and 5 |
| `away` | the line was gone at the end: neither won nor lost, `pos` 1. Give nothing for it |
| `stars` | picked up in this round, about 0 to 10: a good way to tell the winners apart |
| `passes`, `held` | times handed over; seconds with a bomb in the hand |
| `bot`, `id`, `name`, `color`, `char`, `look` | who |

`win` is false for everybody when the round was stopped (nobody has `lost`). Friends who only watched are not in the list. For `award()`: better = `(a, b) => !!a.win > !!b.win || (a.win === b.win && a.stars > b.stars)`.

**The podium** can stand in the map just played: `getYard(id, layout).podium` = `{ x, y, z, yaw, r }`, an even round place; `yaw` is the way the winners look. `layout` = `LEVELS[level - 1].layout`. The map itself: `createPlace(yard, { quality, renderer })` from `src/bomb/maps/index.js`, `enter(scene)`, `leave(scene)`, `dispose()`.

**The dance**: `createToy(char, { look, quality })` from `src/bomb/cast/index.js`, `toy.root` at the feet and looking to -Z, `toy.update(dt, { win: true })` every frame, `toy.dispose()`. `{ lost: true }` sits there, black from the smoke.

**The loading behind the table** (`onAhead`): `startWar(net, 'bomb', true)` works as for the others; the client reads `net.room.yard` and `net.room.level` until the round begins.
