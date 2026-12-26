# The drawn world of a race track

One folder per track, loaded only when somebody picks it. The road, its rules and the ground height are numbers in
`shared/race/tracks/<id>.js` (format: `shared/race/layout.js`). `index.js` here exports:

| | |
|---|---|
| `look` | colours and light: `sky`, `haze`, `fog`, `haze2` (fog per number of split views), `clouds` (null = none), `light`, `floor`, `reflect`, `exposure`, `road` (core/road.js), `fx` (shortcuts and ramps, core/fx.js), `water` (core/ground.js) |
| `tint(x, z, y, slope, road, L)` | ground colour (hex number) at a point; `road` = metres to the middle of the nearest road |
| `default async build(k)` | everything that stands there. `k` is a `Kit` (core/kit.js): `add` (merged), `scatter` (many copies), `along` (a profile along the road), `solid` (a wall box), `animate(fn(dt, time))` |
| `moverModel(kind)` | `{ object, update(p, clock, dt)?, dispose()? }` for the things in `movers`. `object` stands at p, its y rotation is set to p.h before `update`; it looks along -Z |

- `k.T.at(s, d)` = place on the lap; `k.L.S(p)` = metres at control point p; `L.DECKS`, `L.onDeck(s)`; `L.terrainY(x, z)`; `k.roadDist(x, z)`; `L.cutDist(x, z)`. Karts are held inside `T.wall`, so show an edge there (rail, wall, rope, bank), also on bridges; leave it open where a shortcut joins.
- `buildDeck` (core/deck.js) makes the body of a bridge. Without it a road in the air is only a thin skin.
- Things must not stand on any road, also not on one below or above, and not in shortcuts (`k.add` drops those by itself).
- Moving things are own meshes in `k.group` with `userData.bystander = true` when they should not be switched off by distance.
- Phones: `k.quality === 'low'`, scale counts with `k.dense`. Aim: under 350k triangles and 150 draw calls per picture on low, 700k on high.
- Look at it: `/world-view.html?track=<id>&s=metres&d=0&up=4&back=9`, `&cam=x,y,z,tx,ty,tz`, `&top=x,z,height` (no haze), `&t=seconds` for the movers.
- Check the numbers: `node scripts/check-track.mjs <id>`, `node src/race/dev/test-tracks.mjs <id>`.
