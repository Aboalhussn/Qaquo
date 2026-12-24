# Racing mode: how the parts fit

Arcade kart racing. Small chunky karts, big wheels, visible original drivers. Fun over realism.
Nothing may copy another game's characters, karts, items, tracks, names, logos, icons or sounds.

Metres, Y up, forward -Z. `heading` is about Y, 0 = -Z, + turns left. `steer` and `d` are + to the right.
Forward = (-sin heading, 0, -cos heading). Right = (cos heading, 0, -sin heading).

`sim/` has no three.js and no DOM, and runs in Node. All state is plain JSON. Randomness only through
`random(state)`. No Date, no Math.random. Read `sim/config.js`, `sim/state.js`, `sim/env.js`,
`sim/features.js` and `sim/index.js` first: they are shared and only the lead edits them.

| File | Exports |
|---|---|
| sim/drive.js | `stepKart(k, input, dt, state, env, events)` |
| sim/collide.js | `stepCollisions(state, dt, env, events)` |
| sim/items/index.js | `initItems(state, env)`, `stepItems(state, inputs, dt, env, events)`, `ITEM_DEFS` { id: { id, name: {ar, en}, weight(place, total), use(k, state, env, events) } } |
| sim/race.js | `initRace(state, env)`, `beforeStep(state, inputs, dt, env, events)` returns the inputs really used, `afterStep(state, dt, env, events)` |
| sim/cpu.js | `cpuInput(k, state, env)` returns an input; its memory lives in the plain object `k.ai` |
| input/index.js | `createInput({ root })` -> `{ read(), setTouchVisible(on), isTouch, dispose() }` |
| ui/hud.js | `createHud({ root, lang, on })` -> `{ update(state, localId, dt, events), show(screen, data), setLang(l), dispose() }` |
| render/camera.js | `createChaseCamera(camera)` -> `{ update(dt, k, env, { x, y, z, heading }), snap(k), shake(amount) }` |
| render/effects.js | `createEffects({ scene, camera, env, root, quality })` -> `{ update(dt, state, views, events, localId), dispose() }` |
| render/itemViews.js | `createItemViews({ scene, env, quality })` -> `{ update(dt, state, events, time), dispose() }` |
| render/featureViews.js | `createFeatureViews({ scene, env, quality })` -> `{ update(dt, time), dispose() }` |
| render/kartView.js | (lead) `views` is a Map id -> { group, model, position } used by effects |

| sim/online.js | our kart as `net.send` data, other karts from `net.cars()`, room events |
| online.js | connects the race to `src/net/net.js` |
| render/nameTags.js | friends' names above their karts |
| render/split.js | `createSplit({ locals, ... })` -> `{ views, eyes, frame(dt, state, events), dispose() }`: several people on one screen (README) |

Online: `net.emit` events are `{ k: 'box', i }`, `{ k: 'use', it, a }` (a = aim, for the bomb) and `{ k: 'hit', w, by }`.
Every device judges only its own kart (state.js `hit()`), and item effects start when the event comes back from the room.
`flags`: bits 0-1 drift level, 2 drifting, 3 boost, 4 shield, 5 spin, 6 slowed, 7 in the air. `item`: 0 none, 1.. held, 255 roulette.

Item ids: `boost`, `slow`, `shield`, `bomb`.

## Events (`{ type, kart, ... }`)
hop, land, driftStart {side}, driftLevel {level}, driftEnd {level}, boost {kind: drift|item|strip|trick|rocket},
trick, bump {other, power, x, y, z}, wall {power, x, y, z}, respawn, spin {by}, slow {by}, shieldOn, shieldBreak {by},
boxHit {box}, itemReady {item}, itemUse {item}, bombThrow {id}, bombBlast {id, x, y, z, radius},
countdown {n: 3|2|1|0}, stall, rocket, lap {lap, time}, finalLap, finish {place, time}, raceEnd
