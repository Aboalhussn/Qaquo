# Skins: how a look reaches a weapon, a person or a kart

- `shared/skins/`: the lists (kind, of, n, tier, name). n 1..3, 0 = the original. Only looks: nothing here or in a skin may change damage, speed, size of the body, where the muzzle or the hands are, or how well somebody can be seen.
- Every maker takes `skin: n` in its options: `createWeapon(id, { skin, quality })`, `createArm(id, team, { skin, quality })`, `createCharacter(id, { skin, ... })`, `createPainter(id, { skin, ... })`, `build({ skin, quality })` of a kart. An unknown n gives the original, never an error.
- With `skin: 0` everything is exactly as before: same geometry, same materials.
- Teams must stay readable: the team colour stays where it was (scarf, cuffs, ring, paint), and no skin colours a whole person in the other team's colour.
- Weak phones: a skin adds no draw calls in quality low, at most 2 in high; triangles at most 1.3 x the original in low, 1.6 x in high; no real lights, no transparent layers over the screen, textures (if any) at most 256 px and shared by everybody who wears the skin. Geometry and materials are cached per (who, n, quality, team) and shared. Moving patterns come from one time uniform, not from rebuilding.
- Load what a skin needs only when somebody wears it, where that is easy (dynamic data), and keep the code small.
- Everything is of our own invention: no characters, logos, patterns or names from other games, films or brands, no text or real religious text on a weapon or a person, no flags of parties or armies.
- Workbench: `skins.html?show=gun-5-0,gun-5-1,gun-5-2,gun-5-3`; in scripts `window.show([...])`.

## Paint mode
- People: `src/paint/people/dress/`. A skin is `{ mats, remat, hide, press, iris, build(table, rig) }` (see index.js there). `sew.js` is the tailor: shapes (net, spin, rope, leaf, cloth, slab) that are sewn onto the baked body at run time, on the same bones, so a dressed person is one mesh as before. Nothing has to be loaded and `createPainter` stays synchronous. `press` flattens hair under a hat, `sway` lets cloth flutter in the shader. Patterns are numbers (`p`) in `look.js`; skin 0 never sees that shader.
- Weapons: `src/paint/arms/skins.js`, `SKINS[id][n](low)` gives the same parts as `models.js`. New surfaces are kinds 7 to 20 in `kit.js`. Muzzle, hands, joint, drum radius and tuft length must stay those of the original.
- To look at them: `paint-people.html` takes `skin` and `ws` (skin of the weapon) in `window.shot`, `paint-arms.html` takes `n`.
