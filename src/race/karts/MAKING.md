# Making a kart and its driver

Read `kit.js` (vehicle parts), `driver.js` (heads, faces, bodies), `sagr.js` and `../drivers/layth.js` (the quality bar).

- One file `karts/<id>.js` exports `meta` and `build({ quality })`; one file `drivers/<name>.js` exports the driver spec.
- `meta = { id, name: {ar, en}, driver: {ar, en}, color }`. All vehicles drive the same, so no stats.
- Bright, lively, semi-cartoon. Appealing like a good animated film, not babyish, never crude. Many small thoughtful details.
- Everything original. No resemblance to characters, vehicles or logos from games, films or real car brands.
- Forward is -Z, wheels stand on y = 0, centre of the footprint at the origin. Width at most 1.9 m, length at most 2.7 m.
  Big vehicles look big through height and mass. Total height with driver at most 2.3 m (giraffe 2.6 m).
- The player sees the back most of the time: the back view must be the most characterful side. Keep what is behind the
  driver low enough to see over from a camera 2.1 m up and 5 m back.
- Wheels must be clear, big and chunky, never cut through the body. Hands or trunk visibly hold the steering.
- One paint colour (`paint`), everything else vertex colour (`trim`). At most 11 meshes. Budget: 24k triangles in high, 15k in low.
- Call `c.anchors({ exhaust: [x, y, z], length, height })` for the flames. Always include two exhaust pipes and brake lamps.
- Curved shapes over boxes: use `shell`, `sweep`, `sheet`, `ball`, `fender`. Avoid plain balls stuck on limbs.

# Skins of a kart and its driver

- `skins/<id>.js` holds the looks (data and small functions), `skins/wear.js` says what a look may contain and has the shared parts (metals, feathers, flowers, wool, cloth, neon, crystals).
- The kart file builds everything as always; `c.mark('name')` names the parts that follow, and `dress()` drops, recolours or bends them and adds the skin's own. `skin: 0` never gets there.
- The limits above hold for a skin too (24k high, 15k low, 11 meshes): leave parts out to pay for new ones. Glowing parts share the lamp mesh, brake lamps the brake mesh.
- Keep a clear touch of the kart's own colour on the back and the roof.
