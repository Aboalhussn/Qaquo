# Skins: how a look reaches a weapon, a person or a kart

- `shared/skins/`: the lists (kind, of, n, tier, name). n 1..3, 0 = the original. Only looks: nothing here or in a skin may change damage, speed, size of the body, where the muzzle or the hands are, or how well somebody can be seen.
- Every maker takes `skin: n` in its options: `createWeapon(id, { skin, quality })`, `createArm(id, team, { skin, quality })`, `createCharacter(id, { skin, ... })`, `createPainter(id, { skin, ... })`, `build({ skin, quality })` of a kart. An unknown n gives the original, never an error.
- With `skin: 0` everything is exactly as before: same geometry, same materials.
- Teams must stay readable: the team colour stays where it was (scarf, cuffs, ring, paint), and no skin colours a whole person in the other team's colour.
- Weak phones: a skin adds no draw calls in quality low, at most 2 in high; triangles at most 1.3 x the original in low, 1.6 x in high; no real lights, no transparent layers over the screen, textures (if any) at most 256 px and shared by everybody who wears the skin. Geometry and materials are cached per (who, n, quality, team) and shared. Moving patterns come from one time uniform, not from rebuilding.
- Load what a skin needs only when somebody wears it, where that is easy (dynamic data), and keep the code small.
- Everything is of our own invention: no characters, logos, patterns or names from other games, films or brands, no text or real religious text on a weapon or a person, no flags of parties or armies.
- Workbench: `skins.html?show=gun-5-0,gun-5-1,gun-5-2,gun-5-3`; in scripts `window.show([...])`.

## Weapons of the war mode (src/battle/arms/skins/)
- One file per gun with its three skins as data; `index.js` says what a skin may say and builds it, `dress.js` puts styles on the parts of the original model (the numbers are the order of the parts in guns/*.js, `merge()` remembers them: **adding or removing a part in guns/*.js shifts them**), `forms.js` = cheap shapes for new parts, `paint.js` = the painted pictures, `material.js` = the one shader of all skins.
- Pictures: 256 px in high, 128 px in low, at most four per skin, layers of one array texture; its alpha is light. Moving light and drifting patterns run on the one time uniform.
- Shots, flashes and marks keep the colour of the weapon (TINT), whatever its skin glows like.
## The war people (src/battle/chars)

- `skins/<person>.js`: three `[dress, art]` each, put together in `skins.js`. `dress(M)` lays the person on the Clay with the pieces of `people.js` and `skins/kit.js`; the face always comes from `people.js`.
- `art`: up to three drawings, white on black, that repeat at the edges; `cloth.js` puts them in the red, green and blue of one 256 px picture. A piece wears one with `pat: { ch, c, size, mode, only }`: drawing, colour (also 'T'), metres of a tile, 1 dye / 2 gold thread / 3 light / 4 light that climbs. So patterns cost no triangles and look the same in low.
- Gloss of a piece: up to 1 shine, 1.2 (`METAL`) metal, 2 (`LIGHT`) light, 3 (`PULSE`) light that breathes.
- Skin 0 has none of this: its geometry has no `pat` and it keeps its old material.
- Pictures: `characters.html`, `window.shot('c=0,0,0,0&sk=0,1,2,3&st=run&team=1&yaw=2.7')`.
## Paint mode
- People: `src/paint/people/dress/`. A skin is `{ mats, remat, hide, press, iris, build(table, rig) }` (see index.js there). `sew.js` is the tailor: shapes (net, spin, rope, leaf, cloth, slab) that are sewn onto the baked body at run time, on the same bones, so a dressed person is one mesh as before. Nothing has to be loaded and `createPainter` stays synchronous. `press` flattens hair under a hat, `sway` lets cloth flutter in the shader. Patterns are numbers (`p`) in `look.js`; skin 0 never sees that shader.
- Weapons: `src/paint/arms/skins.js`, `SKINS[id][n](low)` gives the same parts as `models.js`. New surfaces are kinds 7 to 20 in `kit.js`. Muzzle, hands, joint, drum radius and tuft length must stay those of the original.
- To look at them: `paint-people.html` takes `skin` and `ws` (skin of the weapon) in `window.shot`, `paint-arms.html` takes `n`.
## Knock-outs of the war guns (src/skins/ko.js, src/skins/ko/)
- Every royal and legendary gun (n 2 and 3) has its own act for the one it puts out; rare ones and skin 0 keep `fx.out`. `worn(killer.look, 'gun', w)` chooses it, so everybody in the room sees the same.
- An act is `{ len, make(kit), start(e), step(e, t, dt) }` in `acts-a.js` (guns 0-4) and `acts-b.js` (5-9). `make` sews one geometry of at most 32 parts, `step` places the parts, throws bits (`bits.js`, one draw call for all effects) and dresses the victim (`e.coat`, `e.cover`, `e.gone`, `e.b`, `e.pose`). The pictures are those of the gun (`skinPictures`). At most 2.4 s: after that the match hides the body.
- Costs: one mesh per effect plus one for all bits; the body is drawn as before, with another material. 3 at once in low, 4 in high, the oldest ends early. The code, two shaders and the coat's shader are loaded only when somebody in the match wears such a skin.
- Never blood, never pieces of a body. `clearView` turns an effect to glass while somebody who still plays is behind it. prefers-reduced-motion: only the coat and a fade.
- To look: `ko.html` (a press plays the next), in scripts `window.strip({ of, n, q, char, yaw, frames, from, to })`.

## Splat effects of the paint weapons (src/skins/ko-paint.js, ko-paint/)
- Whoever is splatted by a royal or legendary paint weapon leaves in the skin's own way. Only looks, 1.7 to 2 s, the ink of the scorer's team stays the main colour. How to call it stands at the top of `ko-paint.js`; the match does it in `leaves()` of `src/paint/index.js`, loaded only when somebody has such a skin. A bomb or a special counts for the weapon in the hand.
- `acts.js`: one `{ time, build(k, low), step(o, t, s) }` for each skin. `build` puts shapes (`shapes.js`) into at most 64 pieces of one geometry, `step` places the pieces from the time alone. One draw call for each effect and one for the soft lights of all of them.
- An effect in front of a living foe turns thin round that foe; nobody behind a wall or hidden in paint is given away. With `prefers-reduced-motion` things grow and fade in their place (`s.calm`).
- Workbench: `paint-splat.html`, `window.strip({ list: [2, 12], times: [0.3, 0.8], team: 1, floor: 'own', q: 'low', calm: true })`.
## Boosts of the karts (src/skins/boost.js)
- `boostOf(of, n)`: the recipe of a kart skin (flame, ribbons, trail, drift bits, the shows of a legend), only data; the words of a recipe are explained there. `src/race/render/fx-skins.js` draws it: flame forms in `fx-flames.js`, ribbons in `fx-ribbons.js`, the small pictures in `fx-pictures.js` (one sheet, 512 x 256).
- What tells something stays: the light at the pipes, the pool on the road and the ring of a new boost keep the colour of the boost, a bigger boost gives a longer flame and more bits, drift sparks keep the colour of their level.
- One more draw call (ribbons) for all karts together, only while one of them boosts. With nobody in a skin none of it is made, not even compiled.
- For a stage: `createBoostShow(scene, { quality, speed })`, `play(await makeModel('racer', of, n), of, n, seconds)`, `update(dt)`. Show the kart from behind (yaw about 0.7), its trail flows away behind it. Workbench: `boost.html`.
## The shop (src/skins)
- `shelf.js` is the one table of what is sold: a line for each kind (section, how it stands, names, headings). A new kind needs that line, its list in `shared/skins`, its model in `model.js` and its pictures; the page of all skins, the sections and the stand follow.
- `shop.js`: the page of all skins is built once for each visit and then only touched where something changed; every row of it is equally high, so cards out of sight cost nothing (`content-visibility`).
- `effects.js`: skins with an effect of their own. `ko.js`, `ko-paint.js` and `boost.js` are loaded through `import.meta.glob` when the shop opens; without them no skin has a badge or a button. `createDemo` shows an effect on the stand and, once, after a skin came out of a chest; `loadModel(...).raw` is what the effects get (`who`, `kart`, `rig`, `root`).
