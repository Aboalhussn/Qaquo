# First person arms and rig
Two modelled arms (one draw call, 5000 to 6700 triangles for both) that hold any object, and all the movement: breath, steps, running, turning, jumping, aiming, kick, reload, change, throw, being hit.
Depends only on `three` and, for painted guns, `../arms/parts.js`. No rules, no HUD.

| file | what |
|---|---|
| `rig.js` | `createRig(parent, { look, team, calm })`, the part to use |
| `arms.js` | the arms, `LOOKS[0..5]` = tea seller, goalkeeper, bibi, baker, mechanic, gamer; an own look object works too |
| `material.js` | one material for arms and weapons: own depth slice (never in a wall, never cut), own angle of view, light of the shot |
| `burst.js` | the flash at the end of the barrel, `view.burst` = its size in metres, 0 = none, colour = `tint` |
| `skeleton.js`, `poses.js`, `hand-data.js` | bones, hand shapes, baked skin |
| `guns.js`, `details.js`, `holds.js`, `grips.js` | only for the ten war weapons: good examples |
| `../firstperson.js` | how the war mode puts it together |
| `view.js` + `/fp-test.html` | workbench: `sheet([{ kind: 'rig', w: 5, look: 2, do: 'reload', at: 0.4 }], 4, 400, 225)` in the console |

## Use
```js
const rig = createRig(scene, { look: 0, team: 0xff6b57, calm: reducedMotion });
const item = {
  root,                    // Object3D: grip at the origin, muzzle to -Z, up +Y, metres. Meshes need color + aMat (rough, metal; 2 = glows), as P() of parts.js makes them; userData.ownMaterial = true keeps an own material
  muzzle,                  // Object3D at the end of the barrel, inside root
  moves: [mesh, ...],      // moving parts a hand can ride on (may be empty)
  state: { shot: 9, re: 1, left: 1 }, // seconds since the last shot, reload 0..1 (1 = done), share left; you keep it up to date in update(dt)
  update(dt) {}, rest() {},           // rest = put away
  holds: { R: { p, q, a }, L: { p, q, a }, mag: { ..., on: 1 } }, // place, quaternion, 20 finger angles, in the space of root; on = rides on moves[1]
  view: { hip: [0.13, -0.2, -0.37], eye: [0, 0.18, 0.02], gap: 0.3, back: 0.03, up: 0.04, burst: 0.12, long: 1 }, // see the top of guns.js; everything has a default; long = has a stock
  reload: { left: [[0, 'L'], [0.1, 'mag'], [0.7, 'mag'], [1, 'L']], body: [[0, 0,0,0, 0,0,0], [0.5, 0,0.05,0, 0.3,0.1,-0.4], [1, 0,0,0, 0,0,0]] }, // optional
  trigger: true, tint: 0xff4fc8,
};
rig.show(item);                       // changes with the old one going down first
rig.update(dt, camera, { speed, sprint, air, zoom, yaw, pitch, veil }); // every frame, after the camera is placed; zoom 0..1 = aiming
rig.fire(); rig.hit(0.5, side); rig.toss(object3d); // LET seconds after toss() the hand is at the top
rig.tip(vector, camera);              // where the shot leaves, in the world
rig.hide(); rig.dress(look, team); rig.dispose();
```
The weapon must not tip or kick by itself: the rig does it (`item.inner`, if given, is held still).

## Grips
Add the weapon to `scripts/fp/holds.js` (where the palm goes, where the trigger is) and run `node scripts/fp/bake-grips.mjs key`: the fingers close until they touch and nothing goes through anything. It writes `grips.js` (`hand` and, for the goalkeeper, `glove`). `node scripts/fp/bake-hand.mjs` makes the hands anew.
