/*
 * Art manifest and loader.
 * Only the files listed here are ever requested. A missing or broken file never stops the game:
 * get() returns null and the renderer draws the Build 01 placeholder for that piece instead.
 * Source sheets and the _to_delete folder are deliberately not listed.
 */
(function (ST) {
  'use strict';

  const TW = 'assets/track-world/';
  const PC = TW + 'tunnel/pieces/';
  const LY = TW + 'tunnel/layers/';

  ST.MANIFEST = {
    // Needed before Start (about 593 KB)
    core: {
      moon: TW + 'moon-night-sky.png',
      mist: TW + 'cloud-mist.png',
      lamp: TW + 'lamp-post-curved-v2.png',
      fence: TW + 'fence-stone-rail-v2.png',
      tree: TW + 'tree-blossom-twin.png',
      bush: TW + 'bush-flowers.png',
      flowers: TW + 'flower-clump.png',
      rocks: TW + 'rocks-moss.png',
      // Dec 2: the lanes are drawn from this picture (about 0.2 MB, so core stays under the 1 MB start budget).
      trackArt: TW + 'track-straight-large.png',
    },
    // Loaded in the background after Start is ready (about 3.4 MB)
    tunnel: {
      entrance: LY + 'tunnel-entrance.png',
      exit: LY + 'tunnel-exit.png',
      fgLeft: LY + 'tunnel-fg-left.png',
      fgRight: LY + 'tunnel-fg-right.png',
      wallLNear: PC + 'cavewall-left-near.png',
      wallLMid: PC + 'cavewall-left-mid.png',
      wallLFar: PC + 'cavewall-left-far.png',
      wallRNear: PC + 'cavewall-right-near.png',
      wallRMid: PC + 'cavewall-right-mid.png',
      wallRFar: PC + 'cavewall-right-far.png',
      arch: PC + 'cave-arch-overhead.png',
      ceiling: PC + 'cave-ceiling-strip.png',
      groundL: PC + 'cave-ground-left.png',
      groundR: PC + 'cave-ground-right.png',
      crystal: PC + 'cave-crystal.png',
      bracket: PC + 'cave-lantern-bracket.png',
    },
    // Alternate moonlit route (about 564 KB)
    alt: {
      waterfall: PC + 'waterfall.png',
      splash: PC + 'waterfall-splash.png',
      cliffWide: PC + 'cliff-wide.png',
      cliffTall: PC + 'cliff-tall.png',
      treeMoon: PC + 'tree-moon.png',
    },
    // Extra scenery variety (Nov 30, for fine-tuning). Loaded in the background after Start.
    // Until these load, or if one is missing, the renderer draws the matching core sprite instead.
    extra: {
      treeWisp: TW + 'tree-blossom-wisp.png',
      treeDroop: TW + 'tree-blossom-drooping.png',
      rocksFlowers: TW + 'rocks-flowers.png',
      rocksMossyFlowers: TW + 'rocks-mossy-flowers.png',
      crystal: TW + 'crystal-cluster.png',
    },
    // Layered ride background (12/1, from docs/ART_REQUEST_CHATGPT.md; not yet confirmed final by the Director).
    // About 5.9 MB, so loaded in the background after Start. Until each loads, or if one is missing,
    // the drawn sky, hills and ground stay. The renderer crops the blank rows under the horizon bands.
    backgrounds: {
      sky: 'assets/backgrounds/sky-night.png',
      horizonFar: 'assets/backgrounds/horizon-far.png',
      horizonNear: 'assets/backgrounds/horizon-near.png',
      ground: 'assets/backgrounds/ground-meadow.png',
    },
    // Layout rebuild (plan part E): flat top-down three-lane track, seamless top to bottom (about 0.9 MB).
    // Loaded in the background after Start; until it arrives, the lanes are drawn from trackArt (core) as before.
    track: {
      trackTile: 'assets/track/track-3lane-tile.jpg',
      // Director, Dec 3: drawn just before a tunnel arch, so the tunnel lane visibly branches off.
      junctionRight: 'assets/track/track-3lane-junction-right.jpg',
      junctionLeft: 'assets/track/track-3lane-junction-left.jpg',
    },
    // Side view on the waterfall route (plan part E5, assets/side-view/, ChatGPT, Dec 2). About 13 MB, so loaded
    // last, in the background; the side view only appears once all of it has loaded (ride.sideAllowed).
    side: {
      sideSky: 'assets/side-view/sky-moon-backdrop.png',
      sidePanorama: 'assets/side-view/waterfall-panorama.png',
      sideFence: 'assets/side-view/fence-waterfall-strip.png',
      sideFall: 'assets/side-view/waterfall-tall.png',
      sideTrack: 'assets/side-view/track-side-strip.png',
      sideCart: 'assets/side-view/cart-side-with-girl.png',
    },
    // Rhythm Ride (Build 04, Director decided Dec 2): the haunted hallway and the four floorboard tiles.
    // About 8 MB, so loaded only when the Rhythm Ride menu is first opened.
    rhythm: {
      rrHallway: 'assets/rhythm-ride/hallway.png',
      // Dec 2 hallway pair: the long hallway (window tiny and far) at the start, the window close-up at the end.
      rrHallwayLong: 'assets/rhythm-ride/hallway-long.png',
      rrWindow: 'assets/rhythm-ride/window-closeup.png',
      rrTile_amber_dim: 'assets/rhythm-ride/tiles/tile-amber-dim.png', rrTile_amber_lit: 'assets/rhythm-ride/tiles/tile-amber-lit.png',
      rrTile_teal_dim: 'assets/rhythm-ride/tiles/tile-teal-dim.png', rrTile_teal_lit: 'assets/rhythm-ride/tiles/tile-teal-lit.png',
      rrTile_pink_dim: 'assets/rhythm-ride/tiles/tile-pink-dim.png', rrTile_pink_lit: 'assets/rhythm-ride/tiles/tile-pink-lit.png',
      rrTile_violet_dim: 'assets/rhythm-ride/tiles/tile-violet-dim.png', rrTile_violet_lit: 'assets/rhythm-ride/tiles/tile-violet-lit.png',
    },
    // Music. Director, Dec 1: the main theme plays on the title screen (and, later, the Rhythm Ride tutorial).
    // It does not play during the cart ride. Recordings made by Claude from public-domain MIDI and sheet music.
    music: {
      title: 'assets/music/main-theme/spirit-town-rag-main-theme.mp3',
    },
    // Sound effects (Dec 2, .kiro/steering/sfx-2026-12-02.md), made with ElevenLabs. Played by audio.js, not
    // loaded as images. A file that fails falls back to the small code-made sound. A null slot = code-made only.
    sfx: {
      lantern: 'assets/sfx/pickup_lantern.mp3',
      gem: 'assets/sfx/pickup_gem.mp3',
      key: 'assets/sfx/pickup_key.mp3',
      roll: 'assets/sfx/cart_roll_loop.mp3',
      whoosh: 'assets/sfx/ghost_whoosh.mp3',
      station: 'assets/sfx/station_chime.mp3',
      rhythmHit: 'assets/sfx/rhythm_hit.mp3',
      rhythmMiss: 'assets/sfx/rhythm_miss.mp3',
      ending: 'assets/sfx/ending_sting.mp3',
      giggle: 'assets/sfx/bunny_giggle.mp3',
    },
    // Voice (ElevenLabs). Director's play test, Dec 3 8 pm: Ghost Girl, as the conductor, explains steering and
    // grabbing as the FIRST cart ride starts (main.js). The music is turned down while she speaks.
    voice: {
      tutorial: 'assets/voice/ghost_girl_tutorial_full.mp3',
    },
    // Pickups: the 12/1 art, ruled final by the Director (replaces the temp lantern and the old -2 gems).
    // Loaded in the background right after Start is ready; drawn shapes stand in for the first moment.
    // No key art exists yet: the slot is null, and a drawn key is used. To swap in, put the file path here.
    pickups: {
      lan_basic: 'assets/lanterns/lantern-basic.png',
      lan_lit: 'assets/lanterns/lantern-lit.png',
      lan_spirit: 'assets/lanterns/lantern-spirit.png',
      lan_purpleCrystal: 'assets/lanterns/lantern-purple-crystal.png',
      lan_starGold: 'assets/lanterns/lantern-star-gold.png',
      lan_starPink: 'assets/lanterns/lantern-star-pink.png',
      lan_starPurple: 'assets/lanterns/lantern-star-purple.png',
      lan_moonBlue: 'assets/lanterns/lantern-moon-blue.png',
      lan_butterflyTeal: 'assets/lanterns/lantern-butterfly-teal.png',
      pKey: 'assets/props/gems/key.png', // the Director's key (added Dec 1, 00:07): gold heart key with a ghost and purple bow
      gemBlue: 'assets/gems/gem-blue.png',
      gemGold: 'assets/gems/gem-gold.png',
      gemPurple: 'assets/gems/gem-purple.png',
      // NOTE: these two files hold each other's picture (checked Dec 1 by eye and by colour):
      // gem-rare-star.png is the PINK HEART, gem-pink-heart.png is the STAR. Mapped by picture, not by name.
      // The Director asked Kiro to handle it here; the source files are not renamed (project rule).
      gemPink: 'assets/gems/gem-rare-star.png',
      gemStar: 'assets/gems/gem-pink-heart.png',
    },
    // Cart and passenger: the approved rear-view cart (docs/ART_APPROVED_2026-11-29.md: "THE straight-on
    // gameplay cart"), with Cat Girl drawn BEHIND it so her head and shoulders show above the seat-back.
    // Director, Dec 1: "use that for now".
    // Passenger offsets: x = from the cart's centre and w = width, both as fractions of the cart's width;
    // y = where the passenger's bottom sits, as a fraction of the cart's height up from its bottom
    // (below the top of the cart's back, so the back hides their lower body).
    cart: {
      body: 'assets/approved-2026-11-29/cart/cart-rear-empty.png',
      passengers: ['assets/track-world/librarian-v2/cat-rear-sit.png'],
      // Dec 3 evening: y was 0.55 (only her ears showed above the seat-back); raised so she shows from the
      // shoulders up. Tune y if the screenshot shows too much or too little of her.
      passengerOffsets: [{ x: 0, y: 0.8, w: 0.5 }],
    },
  };

  const images = {};                     // key -> HTMLImageElement
  const counts = {};                     // group -> { loaded, failed, total }

  function loadOne(key, src) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(true);
      img.onerror = () => resolve(false); // never reject: a missing file means "use the placeholder"
      img.src = src;
      images[key] = img;
    });
  }

  ST.Assets = {
    // Load one group. onProgress(loadedOrFailed, total) after each file.
    load(group, onProgress) {
      const entries = group === 'cart'
        ? cartEntries()
        : Object.entries(ST.MANIFEST[group] || {}).filter(([, src]) => !!src); // empty slots are never requested
      const c = counts[group] = { loaded: 0, failed: 0, total: entries.length };
      if (!entries.length) return Promise.resolve(c);
      return Promise.all(entries.map(([key, src]) => loadOne(key, src).then((good) => {
        if (good) c.loaded++; else c.failed++;
        if (onProgress) onProgress(c.loaded + c.failed, c.total);
      }))).then(() => c);
    },

    // The image, only if it really loaded. Otherwise null (draw the placeholder).
    get(key) {
      const img = images[key];
      return img && img.complete && img.naturalWidth > 0 ? img : null;
    },

    // True when every listed file in a group has loaded.
    ready(group) {
      const c = counts[group];
      return !!c && c.total > 0 && c.loaded === c.total;
    },

    counts(group) { return counts[group] || { loaded: 0, failed: 0, total: 0 }; },
  };

  // Only non-null cart slots are requested, so an empty slot causes no failed request.
  function cartEntries() {
    const m = ST.MANIFEST.cart, out = [];
    if (m.body) out.push(['cartBody', m.body]);
    m.passengers.forEach((p, i) => { if (p) out.push(['passenger' + i, p]); });
    return out;
  }
})(window.SpiritTown = window.SpiritTown || {});
