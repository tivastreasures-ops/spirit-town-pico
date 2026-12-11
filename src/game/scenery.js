/*
 * Side scenery placement. Pure data: no images, no drawing.
 * Each item: { key, lane, z0, h, flip }
 *   key  = asset key (see assets.js)
 *   lane = position of the sprite's INNER edge (the edge nearest the track), in lane units.
 *          Lanes are 0, 1, 2. Left items have lane <= -0.55, right items lane >= 2.55,
 *          so no sprite is ever drawn over the three lanes.
 *   z0   = position along a repeating stretch of track `period` units long
 *   h    = height in lane-spacing units
 *   flip = mirror the sprite; true for right-hand items
 * The renderer draws each item at z = (z0 - distance) mod period, so the scenery moves past the cart.
 * (Dec 1: briefly made still, then put back the same night. Director: "the scenery needs to move".)
 */
(function (ST) {
  'use strict';

  const PERIOD = 120;
  const CLEAR = [-0.55, 2.55]; // the three lanes plus a margin

  function build(seed) {
    const rng = ST.makeRng(seed || 1);
    const main = [];
    const alt = [];
    // Add a left item and its mirror on the right.
    const both = (list, item, leftEdge) => {
      list.push(Object.assign({}, item, { lane: leftEdge, flip: false }));
      list.push(Object.assign({}, item, { lane: 2 - leftEdge, flip: true }));
    };
    const left = (list, key, lane, z0, h) => list.push({ key, lane, z0, h, flip: false });
    const right = (list, key, lane, z0, h) => list.push({ key, lane, z0, h, flip: true });

    // Spacing loosened Nov 28 after the Director's playtest ("needs to be spaced out a bit").
    // Main track. Lamp posts every 15 units on both sides; lanterns hang toward the track.
    for (let z = 0; z < PERIOD; z += 15) both(main, { key: 'lamp', z0: z, h: 1.15 }, -0.6);
    // Low stone fence every 15 units, halfway between the lamps.
    for (let z = 7.5; z < PERIOD; z += 15) both(main, { key: 'fence', z0: z, h: 0.42 }, -0.7);
    // Blossom trees further out, staggered.
    // Three tree kinds in turn (Nov 30: more variety). The renderer falls back to 'tree' until the others load.
    const trees = ['tree', 'treeWisp', 'treeDroop'];
    let ti = 0;
    for (let z = 5; z < PERIOD; z += 30) {
      left(main, trees[ti++ % 3], -1.3 - rng() * 0.3, z + rng() * 6, 1.7);
      right(main, trees[ti++ % 3], 3.3 + rng() * 0.3, z + 15 + rng() * 6, 1.7);
    }
    // Bushes, flowers, rocks and crystals between the fence and the trees.
    const small = ['bush', 'flowers', 'rocks', 'rocksFlowers', 'rocksMossyFlowers', 'crystal'];
    // Cycled in order (not random), so every kind always appears; position and side stay seeded.
    let si = 0;
    for (let z = 2; z < PERIOD; z += 7) {
      const key = small[si++ % small.length];
      if (rng() < 0.5) left(main, key, -0.85 - rng() * 0.3, z + rng() * 2, 0.42);
      else right(main, key, 2.85 + rng() * 0.3, z + rng() * 2, 0.42);
    }

    // Alternate moonlit route: waterfalls on the left, cliffs on the right, moon trees both sides.
    for (let z = 0; z < PERIOD; z += 30) {
      left(alt, 'waterfall', -0.9, z, 1.8);
      left(alt, 'splash', -0.6, z + 1, 0.55);
      right(alt, 'cliffWide', 2.9, z + 8, 1.7);
      right(alt, 'cliffTall', 2.8, z + 20, 1.9);
      left(alt, 'treeMoon', -1.5, z + 16, 1.6);
      right(alt, 'treeMoon', 3.5, z + 26, 1.6);
    }
    // Lamp posts continue on the alternate route so it still feels lit and safe.
    for (let z = 5; z < PERIOD; z += 15) both(alt, { key: 'lamp', z0: z, h: 1.15 }, -0.6);

    return { period: PERIOD, main, alt, clear: CLEAR };
  }

  ST.Scenery = { build };
})(window.SpiritTown = window.SpiritTown || {});
