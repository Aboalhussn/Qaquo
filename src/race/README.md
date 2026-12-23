# Racing mode

Arcade kart racing for up to 6 karts: cars, driving, controls, items, laps and CPU drivers.
How the parts fit together is in `CONTRACT.md`. Every feel number is in `sim/config.js`.

- `npm run dev`, then open `/race-test.html` (`?online` = rooms with friends, `?cars` = the kart studio)
- `sim/` is the rules only. It has no rendering and no DOM, so the rooms server can run it.

- Rule tests: `node src/race/dev/test-drive.mjs`, `test-items.mjs`, `test-race.mjs`, `test-online.mjs`, `test-input.mjs`
- Online, the colour picked in the lobby chooses the vehicle: red ليث, yellow زرّوفة, sky دحّام, lime نور, orange نعسان, purple عنتر

## Using it in the game (src/main.js)

```js
const race = await createRaceMode({ renderer, scene, camera, world, quality, net }); // from src/race/index.js
race.menu();                            // solo menu; online races start by themselves
// every frame: race.frame(dt); world.update(dt, race.focus); renderer.render(scene, camera);
```

| Feature | How |
|---|---|
| Karts | 6 original vehicles, small to huge, each with its own driver. All drive exactly the same |
| Drift | Hop into it; 3 charge levels, teal, gold, pink; stronger boost each |
| Items | Boxes in rows, short roulette, weights by place: boost, slow, shield, bomb. The leader's bomb goes backwards |
| Start | Rocket start on the right gas timing, stall when far too early |
| Road | Boost strips, ramps with air tricks, light bumping |
| Camera | Low chase view, wider on boost, speed lines |
| Race | 2, 3 or 5 laps, positions, results, rematch, CPU drivers |
| Screens | Arabic (Iraqi) by default, English switch, touch and keyboard |
