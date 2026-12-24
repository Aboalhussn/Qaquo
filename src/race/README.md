# Racing mode

Arcade kart racing for up to 6 karts: cars, driving, controls, items, laps and CPU drivers.
How the parts fit together is in `CONTRACT.md`. Every feel number is in `sim/config.js`.

- `npm run dev`, then open `/race-test.html` (`?online` = rooms with friends, `?cars` = the kart studio)
- `sim/` is the rules only. It has no rendering and no DOM, so the rooms server can run it.

- Rule tests: `node src/race/dev/test-drive.mjs`, `test-items.mjs`, `test-race.mjs`, `test-online.mjs`, `test-input.mjs`, `test-split.mjs`
- Online, the colour picked in the lobby chooses the vehicle: red ليث, yellow زرّوفة, sky دحّام, lime نور, orange نعسان, purple عنتر

## Using it in the game (src/main.js)

```js
const race = await createRaceMode({ renderer, scene, camera, world, quality, net }); // from src/race/index.js
race.menu();                            // solo menu; online races start by themselves
// every frame: race.frame(dt); world.update(dt, race.focus); renderer.render(scene, camera);
```

## Several people on one screen

```js
race.start({ laps, seed, players, couch: { locals: ['s0', 's1'], read: id => input, view: id => 'first' | 'third', onFrame(state, events, dt) {}, onFinish(results) {} } });
race.pause(true);                                          // race and sound stand still; no pause screen of its own
stage.run(dt => { race.frame(dt); world.update(dt, race.focus); return race.views; });
race.stop();                                               // after onFinish too: until then the karts keep rolling behind the results
```

- 1 to 6 locals. `onFrame` runs once per drawn frame (dt 0 while paused), `read` once per person per physics step. Keyboard and touch are not used.
- `view` is asked once per person per frame, so each cell can change its view during the race. Without it everybody gets 'third'.
- `race.views` is null, or `[{ camera, rect: { x, y, w, h }, focus, before(h) }]`: rect in 0..1 from the top left, h = height in pixels.
  `stage.draw(views)` sets viewport and scissor and calls `before` just ahead of each picture: what the world shows that camera, wind lines, name tags.
- `render/split.js` has the cells, cameras and HUDs, `ui/board.js` the spare cell (3 or 5 people), `src/world/core/split.js` everything that makes a view cheap:
  lighter copies and shorter distances as on phones, nearer haze, and ONE shadow picture of the whole track, drawn once at the start (things that move throw only painted shadows).
  From 3 people on the karts and effects are the low ones. The pixel ratio may drop to 0.6 (`app/perf.js` `limit`).

## First and third person

- `src/app/view.js` holds the one choice for every mode, kept on the device as `qaquo.view`: `getView()`, `setView('first' | 'third')`, `toggleView()`, `onView(f)` (returns the unsubscribe). The HUD button and the V key call `toggleView`. On a divided screen `couch.view(id)` decides instead.
- `render/seat.js` `createRaceCamera(camera)` is both views: `render/camera.js` behind the kart, or the driver's seat. `kartView.cockpit(on)` hides the driver's own head and does not show spins and flips; on a divided screen it is set just before each picture, so the others still see them.
- A new kart needs a line in `EYES` (`render/seat.js`), or it gets the eyes of `sagr`: `at` = eyes in the kart's own space, metres, forward is -Z; `down` = tilt in radians, negative looks down. Set it by looking: hands on the wheel and the nose at the bottom, road in the rest.
- If the driver's body still stands in the way (a long neck), give the driver `tall(x, y, z)`, true for the points of the `body` mesh, in its own space, that go with the head. See `drivers/jamal.js`.

| Feature | How |
|---|---|
| Karts | 6 original vehicles, small to huge, each with its own driver. All drive exactly the same |
| Drift | Hop into it; 3 charge levels, teal, gold, pink; stronger boost each |
| Items | Boxes in rows, short roulette, weights by place: boost, slow, shield, bomb. The leader's bomb goes backwards |
| Start | Rocket start on the right gas timing, stall when far too early |
| Road | Boost strips, ramps with air tricks, light bumping |
| Camera | Low chase view or the driver's seat, wider on boost, speed lines |
| Race | 2, 3 or 5 laps, positions, results, rematch, CPU drivers |
| Screens | Arabic (Iraqi) by default, English switch, touch and keyboard |
