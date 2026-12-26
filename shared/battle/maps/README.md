# The war maps that are places of their own

`<id>.js` here is the plan (ground, solids, places to come back, crates) in plain numbers; `src/battle/maps/<id>.look.js` draws that same plan. The server, the computer players and the drawing all read it, so what is seen is what is stood on.

A new one: a plan file, a look file, a line in `index.js`, one in `ARENAS` (`shared/battle/config.js`, `own: true`), one in `shared/places/war.js`, a 640x360 picture in `src/app/places/war/<id>.webp`, then `node scripts/maps.mjs`. That script checks that every place can be walked to and left again, that both sides have the same chances, and writes `covers.js`, where the computer players take cover.

`map-view.html?map=<id>` (with `npm run dev`) shows a map alone.
