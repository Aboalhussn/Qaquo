# War mode: how the parts meet

All code is plain ES modules. `shared/battle` runs in Node and the browser (no three.js, no DOM). Metres, seconds unless a name ends in Ms, Y up. `yaw` is rotation about Y with 0 facing -Z (forward = (-sin yaw, 0, -cos yaw), right = (cos yaw, 0, -sin yaw)); positive `pitch` looks up. Positions are the feet.

## shared/battle/arenas.js  (sim agent)
`getArena(id)` -> `{ id, name, x, z, r, walls, spawns: [{x,y,z,yaw}], crates: [{ id, kind: 'weapon'|'health'|'balloon', weapon?, x, y, z }], covers: [{x,y,z}] }`. Data comes from a generated file `arenas-data.js` (made by `scripts/arenas.mjs` from the real world), so the server knows the same solids as the browser. `walls` = `{ x, z, hx, hz, rot, y0, y1 }`.

## shared/battle/sim.js  (sim agent)
- `newWalker(spawn)` -> `{ x, y, z, vx, vy, vz, yaw, pitch, ground: true, flags: 0 }`
- `stepWalker(w, input, dt, arena)`; `input = { mx, mz, yaw, pitch, jump, sprint, aim }`, mx right, mz forward, both -1..1. Handles ground height, slopes, steps, walls, standing on low solids, the arena edge, water as slow ground. Never lets a walker sink, stick or pass through a wall, also at dt 0.1 and with knockback.
- `push(w, x, y, z)` adds a knockback velocity.
- `rayHit(arena, ox, oy, oz, dx, dy, dz, max)` -> `null | { t, x, y, z, nx, ny, nz }` against solids and ground (unit direction).
- `aimDirs(weaponId, yaw, pitch, seed)` -> array of unit vectors, one per pellet, same result everywhere for the same seed.
- `muzzle(w)` -> `{x,y,z}` where a shot starts (beside the head, never inside a wall).
- `stepShot(shot, dt, arena, targets)`; `shot = { w, x, y, z, vx, vy, vz, age, from }`, `targets = [{ id, x, y, z, team, flags }]` -> `null` while flying, else `{ x, y, z, nx, ny, nz, target: id | -1, head: bool }`. Swept, so fast shots cannot skip a person or a thin wall.
- `damageAt(spec, hit, target)` -> `{ dmg, px, py, pz }` for direct hit plus splash falloff, blocked by solids.

## shared/battle/bots.js  (sim agent)
`createBot(id, arena, skill 0..1, seed)` -> `{ think(self, others, dt, now) -> { input, fire, balloon, reload, wantWeapon } }`. Used for playing alone.

## netlify/server/battle.js + rooms.js + src/net/net.js + lobby.js + src/battle/solo.js  (server agent)
The room gets `kind: 'race' | 'war'`, and for war `mode`, `arena`, `minutes`, and each player `team`, `char`. The host sets them with `net.config({ kind, mode, arena, minutes })`, a player with `net.set({ team, char })`.
Movement uses the existing binary packets with the walker in the car's fields: h = yaw, v = pitch, steer = 0, item = weapon id, flags = WF bits. Everything else is an event. The server decides hits' effects, lives, score and crates:
- `net.on('start', race)` also fires for war, with `race.kind === 'war'`, `race.mode`, `race.arena`, `race.endAt` (ms after the start), `race.spawn` (own), `race.states: [{ id, team, char, hp, score, outs, spawn }]`, `race.crates: [ids present]`. `race.at`, `net.raceTime()`, countdown as in racing. On return mid-match `joined` carries the same.
- client -> server: `net.war.shoot({ w, x, y, z, yaw, pitch, seed })`, `net.war.hit({ shot, target, x, y, z, head })` (sent by the shooter, `target` -1 for a splash on the ground; the server works out splash itself), `net.war.crate(id)`, `net.war.reload()`.
- server -> all, through `net.on('war', e)`: `{ k: 'shot', id, from, w, x, y, z, yaw, pitch, seed, at }` · `{ k: 'hurt', id, from, w, hp, dmg, px, py, pz, x, y, z }` · `{ k: 'out', id, by, w, back }` (back = when they return) · `{ k: 'spawn', id, x, y, z, yaw }` · `{ k: 'crate', c, by }` / `{ k: 'crateBack', c }` · `{ k: 'gain', id, weapon?, hp?, balloon? }` · `{ k: 'heal', id, hp }` · `{ k: 'score', teams?: [a, b], players: [[id, score, outs]] }`.
- `net.on('results', list)` for war: `{ id, name, color, team, char, pos, score, outs, win }` and `net.lastKind === 'war'`.
- `src/battle/solo.js`: `createSolo({ name, char, mode, arena, minutes, bots, skill })` -> an object with the same members the war client uses from net (`on, war, send, cars, raceTime, now, me, room, race, leave, start, isHost, standings`), running the same `battle.js` rules in the browser with bots.

## src/battle/characters.js  (character agent)
`createCharacter(charId, { teamColor = null, quality })` -> `{ root, update(dt, s), hand, height }`. root origin at the feet, facing -Z. `s = { speed, forward, side, air, aim, fire, reload, out, safe, pitch, hurt }` drives the animation. `hand` is an Object3D for the weapon grip (weapon forward = -Z).

## src/battle/weapons.js, src/battle/fx.js  (weapon agent)
`createWeapon(weaponId | 9)` -> `{ root, muzzle: Object3D, kick(), update(dt), icon }` (icon = small inline SVG string). `createFx(scene, { quality, groundAt })` -> `{ shot(shot, spec, own), move(shotObj, x, y, z, vx, vy, vz), end(shotObj, hit), splash(kind, x, y, z, nx, ny, nz), out(x, y, z, color), spawnRing(x, y, z, color), crate(kind, weapon) -> Object3D, number(x, y, z, dmg, head), update(dt, camera), clear() }`.
`src/battle/sound.js`: `createSound()` -> `{ unlock(), play(name, { x, y, z, vol }), listener(x, y, z, yaw), mute(bool) }`, all sounds made with WebAudio, no files.

## src/battle/index.js, input.js, hud.js, hud.css  (client agent)
`createBattle({ scene, camera, renderer, world, net, quality })` -> `{ update(dt), dispose() }`. Camera over the shoulder, controls, prediction, shots, HUD.
