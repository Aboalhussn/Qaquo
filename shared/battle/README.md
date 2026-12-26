# War mode: how the parts meet

All code is plain ES modules. `shared/battle` runs in Node and the browser (no three.js, no DOM). Metres, seconds unless a name ends in Ms, Y up. `yaw` is rotation about Y with 0 facing -Z (forward = (-sin yaw, 0, -cos yaw), right = (cos yaw, 0, -sin yaw)); positive `pitch` looks up. Positions are the feet.

## shared/battle/config.js
`WEAPONS[id]` for ids 0..9 (0 the pistol «برق» is always held; 1 sniper «صقر», 2 launcher «بركان», 3 shotgun «سبع», 4 shock «عاصفة», 5 rifle «ذيب», 6 frost «صقيع», 7 ricochet «صدى», 8 blade «هلال», 9 smg «زنبور» come from crates); the grenade «رمانة» is `BALLOON` (the old name stays in code, key `balloon`), id 15, so always write `BALLOON.id` and read numbers with `shotSpec(w)`. Optional fields of a weapon:
- `slow`: ms somebody walks at `SLOWED` of the normal speed, without sprint, after a hit (splash too).
- `bounce`, `keep`: how often a shot jumps off solids and ground before it ends, and the share of speed left each time.
- `turn`: m/s2 back the way it was thrown: it flies out `speed² / (2 turn)` metres, stops, comes home on the same line and can hit on both ways.
- `fat`: extra reach of a hit in metres.
- `instant`: the guns (pistol, sniper, shotgun, rifle, smg). The whole way, `speed * life` metres, is worked out at the moment of the shot: call `stepShot(shot, 1, ...)` once. Whoever is under the crosshair is hit, however they run. The bolt of light that follows (`BOLT` in src/battle/index.js) is only a picture.
- `help`: degrees beside a body that a thumb may miss by (touch screens only, see aim.js).

## shared/battle/aim.js
Where the shooter's page sends a shot: `solve(spec, m, point)` -> yaw, pitch; `meet(spec, m, point, vx, vz)` -> where a walking target will be when a flying shot arrives; `helped(spec, o, d, people)` -> the person a thumb just missed. The server only sees the yaw and pitch and checks the hit as before. The bots aim an instant shot at where somebody was a moment ago (`LATE`, `WILD` in bots.js); without that they would be about half as deadly again.

## shared/battle/arenas.js  (sim agent)
`getArena(id)` -> `{ id, name, x, z, r, walls, spawns: [{x,y,z,yaw}], crates: [{ id, kind: 'ammo'|'health'|'balloon', x, y, z }], covers: [{x,y,z}] }`. Data comes from a generated file `arenas-data.js` (made by `scripts/arenas.mjs` from the real world), so the server knows the same solids as the browser. `walls` = `{ x, z, hx, hz, rot, y0, y1 }`.

## shared/battle/sim.js  (sim agent)
- `newWalker(spawn)` -> `{ x, y, z, vx, vy, vz, yaw, pitch, ground: true, flags: 0 }`
- `stepWalker(w, input, dt, arena)`; `input = { mx, mz, yaw, pitch, jump, sprint, aim }`, mx right, mz forward, both -1..1. Handles ground height, slopes, steps, walls, standing on low solids, the arena edge, water as slow ground. Never lets a walker sink, stick or pass through a wall, also at dt 0.1 and with knockback.
- The slide (numbers: `SLIDE` in config.js): `input.slide` = the button is down; a new press starts one when `canSlide(w)` (on the ground, dry, faster than `from`, rested), also up to `buffer` seconds early. `w.slide` = seconds so far (0 = not sliding), `w.slideRest` = seconds until the next may start. It ends by itself (slow, `max`, water, a step too high, an edge, too steep a hill, a wall) or with a jump; `endSlide(w)` ends it from outside. While it lasts the walker has `WF.SLIDE`, can shoot but not use the sights, and is only `tallOf(flags)` high: hits, heads (`SLIDE.head`), splashes and `muzzle` follow. Walls are tested with the full height, so one can always stand up again. On the flat it covers no more ground than sprinting.
- The server (`lowNow` in netlify/server/battle.js) takes WF.SLIDE only as long and as often as the rules allow, and remembers for each moment in `hist` whether somebody was low.
- `push(w, x, y, z)` adds a knockback velocity.
- `knock(w, h)` gives a walker the `px, py, pz` of a hurt event or of `damageAt`, the same as `push`.
- `rayHit(arena, ox, oy, oz, dx, dy, dz, max)` -> `null | { t, x, y, z, nx, ny, nz }` against solids and ground (unit direction).
- `aimDirs(weaponId, yaw, pitch, seed, aim)` (aim = taken with the sights: `STEADY` of the spread) -> array of unit vectors, one per pellet, same result everywhere for the same seed.
- `muzzle(w)` -> `{x,y,z}` where a shot starts (beside the head, never inside a wall).
- `stepShot(shot, dt, arena, targets)`; `shot = { w, x, y, z, vx, vy, vz, age, from }`, `targets = [{ id, x, y, z, team, flags }]` -> `null` while flying, else `{ x, y, z, nx, ny, nz, target: id | -1, head: bool }`. Swept, so fast shots cannot skip a person or a thin wall. The flight is cut in fixed pieces of 0.02 s from the start or the last bounce, so the end is the same for every dt. The shot keeps its own notes (`t0`, `bounced`, `tx ty tz`): make a new object per shot, pass the same one every time. A bounce returns `null`, adds 1 to `shot.bounced` and leaves the place in `shot.bx, by, bz` and the normal in `shot.bnx, bny, bnz`; when `bounced` changed, show it (several bounces in one long step leave only the last).
- `damageAt(spec, hit, target)` -> `{ dmg, px, py, pz }` for direct hit plus splash falloff, blocked by solids.

## shared/battle/bots.js  (sim agent)
`createBot(id, arena, skill 0..1, seed)` -> `{ think(self, others, dt, now) -> { input, fire, balloon, reload, wantWeapon } }`. Used for playing alone. They slide (`worth` = the moment, `roomToSlide` and `runway` = the way): under fire on a path, across somebody's sight, closing in with a shotgun or smg, good ones also sideways in a fight; never at a wall, over an edge, up a step or into water, and then not again for 3 to 17 seconds depending on skill. When somebody goes low their aim follows `NOTICE` seconds later. `botBuys(money, own, plan)` says what it buys next.

## netlify/server/battle.js + rooms.js + src/net/net.js + lobby.js + src/battle/solo.js  (server agent)
The room gets `kind: 'race' | 'war'`, and for war `mode`, `arena`, `minutes`, and each player `team`, `char`. The host sets them with `net.config({ kind, mode, arena, minutes })`, a player with `net.set({ team, char })`.
Movement uses the existing binary packets with the walker in the car's fields: h = yaw, v = pitch, steer = 0, item = weapon id, flags = WF bits. Everything else is an event. The server decides hits' effects, lives, score and crates:
- `net.on('start', race)` also fires for war, with `race.kind === 'war'`, `race.mode`, `race.arena`, `race.endAt` (ms after the start), `race.spawn` (own), `race.states: [{ id, team, char, hp, score, outs, spawn }]`, `race.crates: [ids present]`. `race.at`, `net.raceTime()`, countdown as in racing. On return mid-match `joined` carries the same.
- client -> server: `net.war.shoot({ w, x, y, z, yaw, pitch, seed, aim })`, `net.war.hit({ shot, target, x, y, z, head })` (sent by the shooter, also after bounces and on the blade's way back; the place must lie on the shot's real way and not before it can be there; `target` -1 for a splash on the ground; the server works out splash itself), `net.war.crate(id)`, `net.war.reload()`.
- server -> all, through `net.on('war', e)`: `{ k: 'shot', id, from, w, x, y, z, yaw, pitch, seed, aim, at }` · `{ k: 'hurt', id, from, w, hp, dmg, px, py, pz, x, y, z, head, slow? }` (slow = ms, only from a weapon that slows) · `{ k: 'out', id, by, w, back }` (back = when they return) · `{ k: 'spawn', id, x, y, z, yaw }` · `{ k: 'crate', c, by }` / `{ k: 'crateBack', c }` · `{ k: 'gain', id, ammo?, hp?, balloon? }` · `{ k: 'heal', id, hp }` · `{ k: 'score', teams?: [a, b], players: [[id, score, outs]] }`.
- `net.on('results', list)` for war: `{ id, name, color, team, char, pos, score, outs, win }` and `net.lastKind === 'war'`.
- `src/battle/solo.js`: `createSolo({ name, char, mode, arena, minutes, bots, skill })` -> an object with the same members the war client uses from net (`on, war, send, cars, raceTime, now, me, room, race, leave, start, isHost, standings`), running the same `battle.js` rules in the browser with bots.

## src/battle/characters.js  (character agent)
`createCharacter(charId, { teamColor = null, quality })` -> `{ root, update(dt, s), hand, height }`. root origin at the feet, facing -Z. `s = { speed, forward, side, air, aim, fire, reload, out, safe, pitch, hurt }` drives the animation. `hand` is an Object3D for the weapon grip (weapon forward = -Z).

## src/battle/weapons.js, src/battle/fx.js  (weapon agent)
`createWeapon(weaponId | BALLOON.id)` -> `{ root, muzzle: Object3D, kick(), update(dt), icon }` (icon = small inline SVG string). `createFx(scene, { quality, groundAt })` -> `{ shot(shot, spec, own), move(shotObj, x, y, z, vx, vy, vz), end(shotObj, hit), splash(kind, x, y, z, nx, ny, nz), out(x, y, z, color), spawnRing(x, y, z, color), crate(kind, weapon) -> Object3D, number(x, y, z, dmg, head), update(dt, camera), clear() }`.
`src/battle/sound.js`: `createSound()` -> `{ unlock(), play(name, { x, y, z, vol }), listener(x, y, z, yaw), mute(bool) }`, all sounds made with WebAudio, no files.

## src/battle/index.js, input.js, hud.js, hud.css  (client agent)
`createBattle({ scene, camera, renderer, world, net, quality })` -> `{ update(dt), dispose() }`. Camera over the shoulder, controls, prediction, shots, HUD.

## The shop
`SHOP` in config.js: money at the start and for putting somebody out, prices by weapon id, spare clips. `net.war.buy(id)`, `undo()` (before the green light), `ready()`. The match answers only that player: `{ k: 'wallet', money, own, arms, balloons, bought?, back? }` and `{ k: 'cash', money, add }`. A room waits `RULES.buyMs`; `{ k: 'go', at }` moves the start forward once everybody is ready. Ammo crates fill up what one has bought. Alone, the clock stands still while the shop is open. Screen: `src/battle/shop.js`.
